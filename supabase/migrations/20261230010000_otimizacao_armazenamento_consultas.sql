-- ============================================================================
-- Otimização de armazenamento e consultas (reaproveitamento do OrçaObras Pro)
-- 1) Imagens (capa, padrinhos, galeria) fora do banco: recusa base64 nas colunas.
-- 2) Telão leve: consulta incremental só do que mudou.
-- 3) Cotas por casamento: 30 MB de arquivos e 5 MB de dados (site exemplo isento).
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Recusa imagens em base64 (data URL) gravadas no banco.
--    Não há dados existentes em base64 (verificado em 29/12/2026); nada a migrar.
-- ---------------------------------------------------------------------------
create or replace function private.trg_recusar_base64()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_valor text;
  v_coluna text;
begin
  foreach v_coluna in array tg_argv loop
    execute format('select ($1).%I::text', v_coluna) into v_valor using new;
    if v_valor is not null and (v_valor ilike 'data:%' or v_valor ilike '%data:image/%') then
      raise exception 'Imagens enviadas precisam ir para o armazenamento de arquivos, não para o banco. Envie a foto novamente pelo painel.'
        using errcode = 'P0001';
    end if;
  end loop;
  return new;
end;
$$;
revoke all on function private.trg_recusar_base64() from public, anon, authenticated;

drop trigger if exists trg_recusar_base64 on public.casamentos;
create trigger trg_recusar_base64 before insert or update on public.casamentos
  for each row execute function private.trg_recusar_base64('capa_url', 'capa_video_url', 'videos');

drop trigger if exists trg_recusar_base64 on public.fotos;
create trigger trg_recusar_base64 before insert or update on public.fotos
  for each row execute function private.trg_recusar_base64('url');

drop trigger if exists trg_recusar_base64 on public.padrinhos;
create trigger trg_recusar_base64 before insert or update on public.padrinhos
  for each row execute function private.trg_recusar_base64('foto_url');

drop trigger if exists trg_recusar_base64 on public.paginas_extras;
create trigger trg_recusar_base64 before insert or update on public.paginas_extras
  for each row execute function private.trg_recusar_base64('imagem_url');

drop trigger if exists trg_recusar_base64 on public.presentes;
create trigger trg_recusar_base64 before insert or update on public.presentes
  for each row execute function private.trg_recusar_base64('imagem');

drop trigger if exists trg_recusar_base64 on public.fotos_convidados;
create trigger trg_recusar_base64 before insert or update on public.fotos_convidados
  for each row execute function private.trg_recusar_base64('url');

-- ---------------------------------------------------------------------------
-- 3a. Uso de arquivos e dados por casamento
-- ---------------------------------------------------------------------------
create or replace function private.bytes_arquivos_casamento(p_casamento_id uuid)
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(coalesce((o.metadata ->> 'size')::bigint, 0)), 0)::bigint
    from storage.objects o
   where o.bucket_id in ('fotos-casamento', 'album-convidados')
     and (storage.foldername(o.name))[1] = p_casamento_id::text;
$$;
revoke all on function private.bytes_arquivos_casamento(uuid) from public, anon, authenticated;

create or replace function private.bytes_dados_casamento(p_casamento_id uuid)
returns bigint
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_tabelas text[] := array[
    'confirmacoes', 'contribuicoes', 'convidados', 'convites_membros', 'enquete_votos', 'enquetes',
    'eventos', 'fotos', 'fotos_convidados', 'gravata_contribuicoes', 'itens_orcamento',
    'linha_tempo_itens', 'lojas_externas', 'membros', 'padrinhos', 'paginas_extras', 'presentes',
    'recados', 'tarefas_checklist', 'visitas_site'
  ];
  v_tabela text;
  v_parcial bigint;
  v_total bigint := 0;
begin
  select coalesce(pg_column_size(c.*), 0) into v_total from public.casamentos c where c.id = p_casamento_id;
  v_total := coalesce(v_total, 0);
  foreach v_tabela in array v_tabelas loop
    execute format('select coalesce(sum(pg_column_size(t.*)), 0) from public.%I t where t.casamento_id = $1', v_tabela)
      into v_parcial using p_casamento_id;
    v_total := v_total + coalesce(v_parcial, 0);
  end loop;
  return v_total;
end;
$$;
revoke all on function private.bytes_dados_casamento(uuid) from public, anon, authenticated;

-- Limites (constantes): 30 MB de arquivos, 5 MB de dados.
create or replace function private.limite_arquivos_casamento() returns bigint
language sql immutable set search_path = '' as $$ select (30 * 1024 * 1024)::bigint $$;
create or replace function private.limite_dados_casamento() returns bigint
language sql immutable set search_path = '' as $$ select (5 * 1024 * 1024)::bigint $$;
revoke all on function private.limite_arquivos_casamento() from public, anon, authenticated;
revoke all on function private.limite_dados_casamento() from public, anon, authenticated;

-- Cota de arquivos: gatilho em storage.objects (insert e update de metadados).
create or replace function private.trg_cota_arquivos_casamento()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pasta text := (storage.foldername(new.name))[1];
  v_id uuid;
  v_exemplo boolean;
  v_novo bigint := coalesce((new.metadata ->> 'size')::bigint, 0);
  v_antigo bigint := 0;
  v_total bigint;
  v_global bigint;
  v_limite bigint := private.limite_arquivos_casamento();
begin
  if new.bucket_id not in ('fotos-casamento', 'album-convidados') then
    return new;
  end if;
  if tg_op = 'UPDATE' then
    v_antigo := coalesce((old.metadata ->> 'size')::bigint, 0);
    if v_novo <= v_antigo and old.name = new.name and old.bucket_id = new.bucket_id then
      return new;
    end if;
  end if;

  -- Teto global: bloqueia novos envios quando a plataforma passa de 90% de 1 GB.
  select coalesce(sum(coalesce((o.metadata ->> 'size')::bigint, 0)), 0) into v_global
    from storage.objects o
   where not (tg_op = 'UPDATE' and o.id = new.id);
  if v_global + v_novo > (900 * 1024 * 1024)::bigint then
    raise exception 'O armazenamento da plataforma está quase cheio. Novos envios de fotos estão pausados; fale com a administração do Nosso Sim.'
      using errcode = 'P0001';
  end if;

  if v_pasta is null or v_pasta !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return new;
  end if;
  v_id := v_pasta::uuid;
  select c.eh_exemplo into v_exemplo from public.casamentos c where c.id = v_id;
  if not found or coalesce(v_exemplo, false) then
    return new; -- pasta antiga por usuário, ou site exemplo (isento)
  end if;

  perform pg_advisory_xact_lock(hashtextextended('cota-arquivos:' || v_id::text, 0));
  select coalesce(sum(coalesce((o.metadata ->> 'size')::bigint, 0)), 0) into v_total
    from storage.objects o
   where o.bucket_id in ('fotos-casamento', 'album-convidados')
     and (storage.foldername(o.name))[1] = v_id::text
     and not (tg_op = 'UPDATE' and o.id = new.id);
  if v_total + v_novo > v_limite then
    raise exception 'Limite de 30 MB de fotos deste casamento atingido (usando % de 30 MB). Apague fotos que não usa mais ou guarde vídeos e álbuns grandes em links externos, como Google Fotos ou YouTube.',
      pg_size_pretty(v_total)
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke all on function private.trg_cota_arquivos_casamento() from public, anon, authenticated;

drop trigger if exists trg_cota_arquivos_casamento on storage.objects;
create trigger trg_cota_arquivos_casamento
  before insert or update on storage.objects
  for each row execute function private.trg_cota_arquivos_casamento();

-- Cota de dados no banco: gatilho em inserts/updates que aumentam o tamanho.
create or replace function private.trg_cota_dados_casamento()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_exemplo boolean;
  v_antigo bigint := 0;
  v_novo bigint := pg_column_size(new);
  v_total bigint;
  v_limite bigint := private.limite_dados_casamento();
begin
  if tg_table_name = 'casamentos' then
    v_id := new.id;
  else
    v_id := new.casamento_id;
  end if;
  if v_id is null then
    return new;
  end if;
  if tg_op = 'UPDATE' then
    v_antigo := pg_column_size(old);
    if v_novo <= v_antigo then
      return new;
    end if;
  end if;
  select c.eh_exemplo into v_exemplo from public.casamentos c where c.id = v_id;
  if coalesce(v_exemplo, false) then
    return new;
  end if;

  perform pg_advisory_xact_lock(hashtextextended('cota-dados:' || v_id::text, 0));
  v_total := private.bytes_dados_casamento(v_id);
  if tg_op = 'INSERT' then
    v_total := v_total + v_novo;
  else
    v_total := v_total - v_antigo + v_novo;
  end if;
  -- Linha nova de casamento: a própria linha ainda não está somada.
  if v_total > v_limite then
    raise exception 'Este casamento atingiu o limite de 5 MB de dados. Apague conteúdos que não precisa mais (depois de exportar) para continuar adicionando.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke all on function private.trg_cota_dados_casamento() from public, anon, authenticated;

do $$
declare
  v_t text;
begin
  foreach v_t in array array[
    'casamentos', 'confirmacoes', 'contribuicoes', 'convidados', 'convites_membros', 'enquete_votos', 'enquetes',
    'eventos', 'fotos', 'fotos_convidados', 'gravata_contribuicoes', 'itens_orcamento',
    'linha_tempo_itens', 'lojas_externas', 'membros', 'padrinhos', 'paginas_extras', 'presentes',
    'recados', 'tarefas_checklist', 'visitas_site'
  ] loop
    execute format('drop trigger if exists trg_cota_dados_casamento on public.%I', v_t);
    execute format('create trigger trg_cota_dados_casamento before insert or update on public.%I for each row execute function private.trg_cota_dados_casamento()', v_t);
  end loop;
end;
$$;

-- Uso do casamento para o painel do casal.
create or replace function public.uso_do_casamento(p_casamento_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_exemplo boolean;
begin
  if (select auth.uid()) is null or not private.eh_membro_casamento(p_casamento_id) then
    raise exception 'Acesso restrito aos administradores deste casamento.';
  end if;
  select c.eh_exemplo into v_exemplo from public.casamentos c where c.id = p_casamento_id;
  return jsonb_build_object(
    'casamento_id', p_casamento_id,
    'isento', coalesce(v_exemplo, false),
    'arquivos_bytes', private.bytes_arquivos_casamento(p_casamento_id),
    'arquivos_limite_bytes', private.limite_arquivos_casamento(),
    'arquivos_quantidade', (
      select count(*) from storage.objects o
       where o.bucket_id in ('fotos-casamento', 'album-convidados')
         and (storage.foldername(o.name))[1] = p_casamento_id::text
    ),
    'dados_bytes', private.bytes_dados_casamento(p_casamento_id),
    'dados_limite_bytes', private.limite_dados_casamento(),
    'medido_em', now()
  );
end;
$$;
revoke all on function public.uso_do_casamento(uuid) from public, anon;
grant execute on function public.uso_do_casamento(uuid) to authenticated;

-- Uso por casamento para a administração da plataforma.
create or replace function public.admin_uso_por_casamento()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.eh_admin_plataforma() then
    raise exception 'Acesso restrito à moderação da plataforma.';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'casamento_id', c.id,
      'slug', c.slug,
      'nome', c.nome_1 || ' & ' || c.nome_2,
      'isento', c.eh_exemplo,
      'arquivos_bytes', private.bytes_arquivos_casamento(c.id),
      'arquivos_limite_bytes', private.limite_arquivos_casamento(),
      'dados_bytes', private.bytes_dados_casamento(c.id),
      'dados_limite_bytes', private.limite_dados_casamento()
    ) order by private.bytes_arquivos_casamento(c.id) + private.bytes_dados_casamento(c.id) desc)
    from public.casamentos c
  ), '[]'::jsonb);
end;
$$;
revoke all on function public.admin_uso_por_casamento() from public, anon;
grant execute on function public.admin_uso_por_casamento() to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Telão leve: devolve só fotos, recados e gravata, com as mesmas regras de acesso
--    do desbloqueio (publicado, senha do site ou membro).
-- ---------------------------------------------------------------------------

-- Coluna de alteração para a consulta incremental do telão.
alter table public.fotos add column if not exists atualizado_em timestamptz not null default now();
alter table public.fotos_convidados add column if not exists atualizado_em timestamptz not null default now();
alter table public.recados add column if not exists atualizado_em timestamptz not null default now();
alter table public.gravata_contribuicoes add column if not exists atualizado_em timestamptz not null default now();

create or replace function private.trg_marcar_atualizado_em()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em := clock_timestamp();
  return new;
end;
$$;
revoke all on function private.trg_marcar_atualizado_em() from public, anon, authenticated;

drop trigger if exists trg_marcar_atualizado_em on public.fotos;
create trigger trg_marcar_atualizado_em before insert or update on public.fotos
  for each row execute function private.trg_marcar_atualizado_em();
drop trigger if exists trg_marcar_atualizado_em on public.fotos_convidados;
create trigger trg_marcar_atualizado_em before insert or update on public.fotos_convidados
  for each row execute function private.trg_marcar_atualizado_em();
drop trigger if exists trg_marcar_atualizado_em on public.recados;
create trigger trg_marcar_atualizado_em before insert or update on public.recados
  for each row execute function private.trg_marcar_atualizado_em();
drop trigger if exists trg_marcar_atualizado_em on public.gravata_contribuicoes;
create trigger trg_marcar_atualizado_em before insert or update on public.gravata_contribuicoes
  for each row execute function private.trg_marcar_atualizado_em();

create or replace function public.telao_atualizacoes(p_slug text, p_senha text default null, p_desde timestamptz default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_casamento public.casamentos%rowtype;
  v_agora timestamptz := clock_timestamp();
begin
  select * into v_casamento
    from public.casamentos c
   where c.slug = lower(btrim(p_slug))
     and (c.publicado = true or private.eh_membro_casamento(c.id))
   limit 1;

  if not found then
    return null;
  end if;

  if not private.eh_membro_casamento(v_casamento.id)
     and not private.verificar_senha_com_limite(v_casamento.id, p_senha) then
    return null;
  end if;

  -- Sem p_desde: lista completa. Com p_desde: só itens novos/alterados desde então,
  -- mais a lista de ids visíveis (pequena) para o telão remover o que foi apagado ou reprovado.
  return jsonb_build_object(
    'servidor_em', v_agora,
    'completo', p_desde is null,
    'fotos', coalesce((
      select jsonb_agg(jsonb_build_object('id', f.id, 'url', f.url, 'legenda', f.legenda, 'ordem', f.ordem) order by f.ordem asc)
        from public.fotos f
       where f.casamento_id = v_casamento.id
         and (p_desde is null or f.atualizado_em > p_desde)
    ), '[]'::jsonb),
    'fotos_ids', coalesce((
      select jsonb_agg(f.id order by f.ordem asc) from public.fotos f where f.casamento_id = v_casamento.id
    ), '[]'::jsonb),
    'fotos_convidados', coalesce((
      select jsonb_agg(jsonb_build_object('id', fc.id, 'url', fc.url, 'legenda', fc.legenda, 'nome_convidado', fc.nome_convidado) order by fc.criado_em desc)
        from public.fotos_convidados fc
       where fc.casamento_id = v_casamento.id and fc.status = 'aprovado' and fc.oculto_plataforma = false
         and (p_desde is null or fc.atualizado_em > p_desde)
    ), '[]'::jsonb),
    'fotos_convidados_ids', coalesce((
      select jsonb_agg(fc.id order by fc.criado_em desc) from public.fotos_convidados fc
       where fc.casamento_id = v_casamento.id and fc.status = 'aprovado' and fc.oculto_plataforma = false
    ), '[]'::jsonb),
    'recados', coalesce((
      select jsonb_agg(jsonb_build_object('id', r.id, 'nome', r.nome, 'mensagem', r.mensagem) order by r.criado_em desc)
        from public.recados r
       where r.casamento_id = v_casamento.id and r.status = 'aprovado' and r.oculto_plataforma = false
         and (p_desde is null or r.atualizado_em > p_desde)
    ), '[]'::jsonb),
    'recados_ids', coalesce((
      select jsonb_agg(r.id order by r.criado_em desc) from public.recados r
       where r.casamento_id = v_casamento.id and r.status = 'aprovado' and r.oculto_plataforma = false
    ), '[]'::jsonb),
    'gravata_contribuicoes', coalesce((
      select jsonb_agg(jsonb_build_object('id', g.id, 'nome_convidado', g.nome_convidado, 'valor', g.valor, 'mensagem', g.mensagem) order by g.criado_em desc)
        from (
          select * from public.gravata_contribuicoes gc
           where gc.casamento_id = v_casamento.id
           order by gc.criado_em desc
           limit 8
        ) g
       where p_desde is null or g.atualizado_em > p_desde
    ), '[]'::jsonb),
    'gravata_ids', coalesce((
      select jsonb_agg(g.id order by g.criado_em desc)
        from (
          select gc.id, gc.criado_em from public.gravata_contribuicoes gc
           where gc.casamento_id = v_casamento.id
           order by gc.criado_em desc
           limit 8
        ) g
    ), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.telao_atualizacoes(text, text, timestamptz) from public;
grant execute on function public.telao_atualizacoes(text, text, timestamptz) to anon, authenticated;
