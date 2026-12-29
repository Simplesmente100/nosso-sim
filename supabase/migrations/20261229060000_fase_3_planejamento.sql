-- ============================================================================
-- Fase 3: Ferramentas de Planejamento do Nosso Sim
-- Checklist, Orçamento, Enquetes, Visitas/Estatísticas, Live/Clima,
-- Múltiplas listas / Contribuição livre / Valor extra e Múltiplos Admins.
-- ============================================================================

-- 0. Defesa em profundidade: ativar RLS na tabela interna de senhas
alter table private.casamento_senhas enable row level security;

-- 1. Novas colunas em public.casamentos
alter table public.casamentos
  add column if not exists transmissao_url text not null default '',
  add column if not exists transmissao_titulo text not null default '',
  add column if not exists transmissao_ativa boolean not null default false,
  add column if not exists clima_cidade text not null default '',
  add column if not exists clima_ativo boolean not null default true,
  add column if not exists notificacoes_email text not null default '',
  add column if not exists notificacoes_lidas_em timestamptz,
  add column if not exists orcamento_meta numeric(12, 2) not null default 0 check (orcamento_meta >= 0),
  add column if not exists orcamento_reserva_pct integer not null default 10 check (orcamento_reserva_pct between 0 and 50);

-- 2. Novas colunas em public.presentes e public.contribuicoes (listas extras, contribuição livre, doações, valor extra)
alter table public.presentes
  add column if not exists tipo_presente text not null default 'padrao'
    check (tipo_presente in ('padrao', 'livre', 'doacao')),
  add column if not exists permite_valor_extra boolean not null default true;

alter table public.contribuicoes
  add column if not exists valor_extra numeric(10, 2) not null default 0 check (valor_extra >= 0);

-- 3. Evolução de public.membros + tabela de convites por e-mail (múltiplos administradores / assessoria)
alter table public.membros
  add column if not exists email text not null default '',
  add column if not exists nome text not null default '',
  add column if not exists criado_em timestamptz not null default now();

alter table public.membros drop constraint if exists membros_papel_check;
alter table public.membros
  add constraint membros_papel_check
  check (papel in ('casal', 'parceiro', 'assessoria', 'editor'));

-- Helper: dono ou parceiro pode gerenciar equipe do casamento
create or replace function private.pode_gerenciar_equipe(cid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.casamentos c
     where c.id = cid and c.owner_id = (select auth.uid())
  ) or exists (
    select 1 from public.membros m
     where m.casamento_id = cid
       and m.perfil_id = (select auth.uid())
       and m.papel in ('casal', 'parceiro')
  );
$$;

create table if not exists public.convites_membros (
  id uuid primary key default gen_random_uuid(),
  casamento_id uuid not null references public.casamentos (id) on delete cascade,
  email text not null,
  nome text not null default '',
  papel text not null default 'assessoria'
    check (papel in ('parceiro', 'assessoria', 'editor')),
  convidado_por uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pendente'
    check (status in ('pendente', 'aceito', 'revogado')),
  criado_em timestamptz not null default now()
);

create unique index if not exists uq_convites_membros_casamento_email
  on public.convites_membros (casamento_id, lower(email));
create index if not exists idx_convites_membros_email_lower
  on public.convites_membros (lower(email));
create index if not exists idx_convites_membros_casamento
  on public.convites_membros (casamento_id);
create index if not exists idx_convites_membros_convidado_por
  on public.convites_membros (convidado_por);

alter table public.convites_membros enable row level security;
revoke all on public.convites_membros from anon, authenticated;
grant select, insert, update, delete on public.convites_membros to authenticated;
grant select, insert, update, delete on public.convites_membros to service_role;

drop policy if exists "Membros ou convidado leem convites" on public.convites_membros;
create policy "Membros ou convidado leem convites"
  on public.convites_membros for select to authenticated
  using (
    private.eh_membro_casamento(casamento_id)
    or lower(email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
  );

drop policy if exists "Gestores criam convites" on public.convites_membros;
create policy "Gestores criam convites"
  on public.convites_membros for insert to authenticated
  with check (
    private.pode_gerenciar_equipe(casamento_id)
    and convidado_por = (select auth.uid())
  );

drop policy if exists "Gestores atualizam convites" on public.convites_membros;
create policy "Gestores atualizam convites"
  on public.convites_membros for update to authenticated
  using (private.pode_gerenciar_equipe(casamento_id))
  with check (private.pode_gerenciar_equipe(casamento_id));

drop policy if exists "Gestores excluem convites" on public.convites_membros;
create policy "Gestores excluem convites"
  on public.convites_membros for delete to authenticated
  using (private.pode_gerenciar_equipe(casamento_id));

-- Políticas de atualização/exclusão em public.membros permitindo gestores da equipe
drop policy if exists "Gestores gerenciam membros" on public.membros;
drop policy if exists "Dono insere membros" on public.membros;
drop policy if exists "Dono atualiza membros" on public.membros;
drop policy if exists "Dono exclui membros" on public.membros;
create policy "Gestores inserem membros"
  on public.membros for insert to authenticated
  with check (private.pode_gerenciar_equipe(casamento_id));

create policy "Gestores atualizam membros"
  on public.membros for update to authenticated
  using (private.pode_gerenciar_equipe(casamento_id))
  with check (private.pode_gerenciar_equipe(casamento_id));

create policy "Gestores ou proprio membro removem"
  on public.membros for delete to authenticated
  using (
    private.pode_gerenciar_equipe(casamento_id)
    or perfil_id = (select auth.uid())
  );

-- RPC para aceitar convite de colaborador (somente authenticated)
create or replace function public.aceitar_convite_membro(p_convite_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_email text := lower(btrim(coalesce((select auth.jwt() ->> 'email'), '')));
  v_nome text := coalesce((select p.nome from public.perfis p where p.id = v_uid), '');
  v_convite public.convites_membros%rowtype;
begin
  if v_uid is null or v_email = '' then
    raise exception 'Faça login para aceitar o convite.';
  end if;

  select * into v_convite
    from public.convites_membros
   where id = p_convite_id
     and status = 'pendente'
     and lower(email) = v_email;

  if not found then
    raise exception 'Convite não encontrado ou não pertence ao seu e-mail.';
  end if;

  insert into public.membros (casamento_id, perfil_id, papel, email, nome)
  values (
    v_convite.casamento_id,
    v_uid,
    v_convite.papel,
    v_email,
    case when btrim(v_nome) <> '' then v_nome else v_convite.nome end
  )
  on conflict (casamento_id, perfil_id) do update
    set papel = excluded.papel,
        email = excluded.email,
        nome = case when excluded.nome <> '' then excluded.nome else public.membros.nome end;

  update public.convites_membros
     set status = 'aceito'
   where id = v_convite.id;

  return v_convite.casamento_id;
end;
$$;

revoke all on function public.aceitar_convite_membro(uuid) from public;
grant execute on function public.aceitar_convite_membro(uuid) to authenticated;

-- 4. Checklist interativo de tarefas
create table if not exists public.tarefas_checklist (
  id uuid primary key default gen_random_uuid(),
  casamento_id uuid not null references public.casamentos (id) on delete cascade,
  titulo text not null,
  categoria text not null default 'Geral',
  meses_antes integer not null default 6,
  prazo date,
  responsavel text not null default 'Casal',
  status text not null default 'pendente'
    check (status in ('pendente', 'em_andamento', 'concluida')),
  notas text not null default '',
  ordem integer not null default 1,
  criado_em timestamptz not null default now()
);

create index if not exists idx_tarefas_checklist_casamento
  on public.tarefas_checklist (casamento_id, meses_antes desc, ordem);

alter table public.tarefas_checklist enable row level security;
revoke all on public.tarefas_checklist from anon, authenticated;
grant select, insert, update, delete on public.tarefas_checklist to authenticated;
grant select, insert, update, delete on public.tarefas_checklist to service_role;

create policy "Membros leem checklist"
  on public.tarefas_checklist for select to authenticated
  using (private.eh_membro_casamento(casamento_id));

create policy "Membros inserem checklist"
  on public.tarefas_checklist for insert to authenticated
  with check (private.eh_membro_casamento(casamento_id));

create policy "Membros atualizam checklist"
  on public.tarefas_checklist for update to authenticated
  using (private.eh_membro_casamento(casamento_id))
  with check (private.eh_membro_casamento(casamento_id));

create policy "Membros excluem checklist"
  on public.tarefas_checklist for delete to authenticated
  using (private.eh_membro_casamento(casamento_id));

-- 5. Planejador financeiro / orçamento
create table if not exists public.itens_orcamento (
  id uuid primary key default gen_random_uuid(),
  casamento_id uuid not null references public.casamentos (id) on delete cascade,
  categoria text not null default 'Outros',
  descricao text not null,
  fornecedor text not null default '',
  valor_previsto numeric(12, 2) not null default 0 check (valor_previsto >= 0),
  valor_contratado numeric(12, 2) not null default 0 check (valor_contratado >= 0),
  valor_pago numeric(12, 2) not null default 0 check (valor_pago >= 0),
  vencimento date,
  status text not null default 'orcando'
    check (status in ('orcando', 'contratado', 'parcial', 'pago')),
  notas text not null default '',
  criado_em timestamptz not null default now()
);

create index if not exists idx_itens_orcamento_casamento
  on public.itens_orcamento (casamento_id, categoria);

alter table public.itens_orcamento enable row level security;
revoke all on public.itens_orcamento from anon, authenticated;
grant select, insert, update, delete on public.itens_orcamento to authenticated;
grant select, insert, update, delete on public.itens_orcamento to service_role;

create policy "Membros leem orcamento"
  on public.itens_orcamento for select to authenticated
  using (private.eh_membro_casamento(casamento_id));

create policy "Membros inserem orcamento"
  on public.itens_orcamento for insert to authenticated
  with check (private.eh_membro_casamento(casamento_id));

create policy "Membros atualizam orcamento"
  on public.itens_orcamento for update to authenticated
  using (private.eh_membro_casamento(casamento_id))
  with check (private.eh_membro_casamento(casamento_id));

create policy "Membros excluem orcamento"
  on public.itens_orcamento for delete to authenticated
  using (private.eh_membro_casamento(casamento_id));

-- 6. Enquetes e votos dos convidados
create table if not exists public.enquetes (
  id uuid primary key default gen_random_uuid(),
  casamento_id uuid not null references public.casamentos (id) on delete cascade,
  pergunta text not null,
  opcoes jsonb not null default '[]'::jsonb,
  ativa boolean not null default true,
  ordem integer not null default 1,
  criado_em timestamptz not null default now()
);

create index if not exists idx_enquetes_casamento
  on public.enquetes (casamento_id, ordem);

alter table public.enquetes enable row level security;
revoke all on public.enquetes from anon, authenticated;
grant select on public.enquetes to anon;
grant select, insert, update, delete on public.enquetes to authenticated;
grant select, insert, update, delete on public.enquetes to service_role;

create policy "Publico le enquetes de casamentos abertos"
  on public.enquetes for select to anon
  using (
    exists (
      select 1 from public.casamentos c
       where c.id = enquetes.casamento_id
         and c.publicado = true
         and c.protegido_senha = false
    )
  );

create policy "Autenticados leem enquetes"
  on public.enquetes for select to authenticated
  using (
    private.eh_membro_casamento(casamento_id)
    or exists (
      select 1 from public.casamentos c
       where c.id = enquetes.casamento_id
         and c.publicado = true
         and c.protegido_senha = false
    )
  );

create policy "Membros inserem enquetes"
  on public.enquetes for insert to authenticated
  with check (private.eh_membro_casamento(casamento_id));

create policy "Membros atualizam enquetes"
  on public.enquetes for update to authenticated
  using (private.eh_membro_casamento(casamento_id))
  with check (private.eh_membro_casamento(casamento_id));

create policy "Membros excluem enquetes"
  on public.enquetes for delete to authenticated
  using (private.eh_membro_casamento(casamento_id));

create table if not exists public.enquete_votos (
  id uuid primary key default gen_random_uuid(),
  enquete_id uuid not null references public.enquetes (id) on delete cascade,
  casamento_id uuid not null references public.casamentos (id) on delete cascade,
  opcao_id text not null,
  nome_convidado text not null default '',
  criado_em timestamptz not null default now()
);

create index if not exists idx_enquete_votos_enquete on public.enquete_votos (enquete_id);
create index if not exists idx_enquete_votos_casamento on public.enquete_votos (casamento_id);

alter table public.enquete_votos enable row level security;
revoke all on public.enquete_votos from anon, authenticated;
grant select on public.enquete_votos to anon;
grant select, delete on public.enquete_votos to authenticated;
grant select, insert, update, delete on public.enquete_votos to service_role;

create policy "Publico le votos de casamentos abertos"
  on public.enquete_votos for select to anon
  using (
    exists (
      select 1 from public.casamentos c
       where c.id = enquete_votos.casamento_id
         and c.publicado = true
         and c.protegido_senha = false
    )
  );

create policy "Autenticados leem votos"
  on public.enquete_votos for select to authenticated
  using (
    private.eh_membro_casamento(casamento_id)
    or exists (
      select 1 from public.casamentos c
       where c.id = enquete_votos.casamento_id
         and c.publicado = true
         and c.protegido_senha = false
    )
  );

create policy "Membros excluem votos"
  on public.enquete_votos for delete to authenticated
  using (private.eh_membro_casamento(casamento_id));

-- RPC pública para votar em enquete (respeita publicação e senha do site)
create or replace function public.votar_enquete_publica(
  p_casamento_id uuid,
  p_enquete_id uuid,
  p_opcao_id text,
  p_nome_convidado text default '',
  p_senha text default null
)
returns public.enquete_votos
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_casamento public.casamentos%rowtype;
  v_enquete public.enquetes%rowtype;
  v_row public.enquete_votos%rowtype;
begin
  select * into v_casamento from public.casamentos where id = p_casamento_id;
  if not found or (not v_casamento.publicado and not private.eh_membro_casamento(p_casamento_id)) then
    raise exception 'Casamento não encontrado.';
  end if;

  if not private.eh_membro_casamento(p_casamento_id)
     and not private.verificar_senha_casamento(p_casamento_id, p_senha) then
    raise exception 'Senha do site inválida.';
  end if;

  select * into v_enquete
    from public.enquetes
   where id = p_enquete_id
     and casamento_id = p_casamento_id;

  if not found then
    raise exception 'Enquete não encontrada.';
  end if;

  if not v_enquete.ativa then
    raise exception 'Esta enquete já foi encerrada.';
  end if;

  if not exists (
    select 1
      from jsonb_array_elements(v_enquete.opcoes) as elem
     where elem ->> 'id' = p_opcao_id
  ) then
    raise exception 'Opção inválida para esta enquete.';
  end if;

  insert into public.enquete_votos (enquete_id, casamento_id, opcao_id, nome_convidado)
  values (
    p_enquete_id,
    p_casamento_id,
    p_opcao_id,
    left(btrim(coalesce(p_nome_convidado, '')), 120)
  )
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.votar_enquete_publica(uuid, uuid, text, text, text) from public;
grant execute on function public.votar_enquete_publica(uuid, uuid, text, text, text) to anon, authenticated;

-- 7. Contador de visitas e estatísticas por página/dia
create table if not exists public.visitas_site (
  id uuid primary key default gen_random_uuid(),
  casamento_id uuid not null references public.casamentos (id) on delete cascade,
  pagina text not null default 'inicio',
  data date not null default current_date,
  visitas integer not null default 1 check (visitas >= 0),
  unique (casamento_id, pagina, data)
);

create index if not exists idx_visitas_site_casamento_data
  on public.visitas_site (casamento_id, data desc);

alter table public.visitas_site enable row level security;
revoke all on public.visitas_site from anon, authenticated;
grant select on public.visitas_site to authenticated;
grant select, insert, update, delete on public.visitas_site to service_role;

create policy "Membros leem visitas"
  on public.visitas_site for select to authenticated
  using (private.eh_membro_casamento(casamento_id));

-- RPC pública para incrementar visita em casamento publicado
create or replace function public.registrar_visita_casamento(
  p_casamento_id uuid,
  p_pagina text default 'inicio'
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pagina text := left(regexp_replace(lower(btrim(coalesce(p_pagina, 'inicio'))), '[^a-z0-9_-]', '', 'g'), 40);
  v_total integer;
begin
  if v_pagina = '' then
    v_pagina := 'inicio';
  end if;

  if not exists (
    select 1 from public.casamentos c
     where c.id = p_casamento_id and c.publicado = true
  ) then
    return 0;
  end if;

  insert into public.visitas_site (casamento_id, pagina, data, visitas)
  values (p_casamento_id, v_pagina, current_date, 1)
  on conflict (casamento_id, pagina, data) do update
    set visitas = public.visitas_site.visitas + 1;

  select coalesce(sum(visitas), 0)::integer into v_total
    from public.visitas_site
   where casamento_id = p_casamento_id;

  return v_total;
end;
$$;

revoke all on function public.registrar_visita_casamento(uuid, text) from public;
grant execute on function public.registrar_visita_casamento(uuid, text) to anon, authenticated;

-- 8. Atualizar desbloquear_casamento para incluir enquetes e votos
create or replace function public.desbloquear_casamento(
  p_slug text,
  p_senha text
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_casamento public.casamentos%rowtype;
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
     and not private.verificar_senha_casamento(v_casamento.id, p_senha) then
    return null;
  end if;

  return jsonb_build_object(
    'casamento', to_jsonb(v_casamento),
    'eventos', coalesce((
      select jsonb_agg(to_jsonb(e) order by e.data asc, e.hora asc)
        from public.eventos e where e.casamento_id = v_casamento.id
    ), '[]'::jsonb),
    'fotos', coalesce((
      select jsonb_agg(to_jsonb(f) order by f.ordem asc)
        from public.fotos f where f.casamento_id = v_casamento.id
    ), '[]'::jsonb),
    'presentes', coalesce((
      select jsonb_agg(to_jsonb(p) order by p.ordem asc)
        from public.presentes p where p.casamento_id = v_casamento.id
    ), '[]'::jsonb),
    'recados', coalesce((
      select jsonb_agg(to_jsonb(r) order by r.criado_em desc)
        from public.recados r where r.casamento_id = v_casamento.id and r.status = 'aprovado'
    ), '[]'::jsonb),
    'padrinhos', coalesce((
      select jsonb_agg(to_jsonb(pa) order by pa.ordem asc)
        from public.padrinhos pa where pa.casamento_id = v_casamento.id
    ), '[]'::jsonb),
    'paginas_extras', coalesce((
      select jsonb_agg(to_jsonb(pe) order by pe.ordem asc)
        from public.paginas_extras pe where pe.casamento_id = v_casamento.id and pe.visivel = true
    ), '[]'::jsonb),
    'lojas_externas', coalesce((
      select jsonb_agg(to_jsonb(le) order by le.ordem asc)
        from public.lojas_externas le where le.casamento_id = v_casamento.id
    ), '[]'::jsonb),
    'enquetes', coalesce((
      select jsonb_agg(to_jsonb(en) order by en.ordem asc, en.criado_em desc)
        from public.enquetes en where en.casamento_id = v_casamento.id
    ), '[]'::jsonb),
    'enquete_votos', coalesce((
      select jsonb_agg(to_jsonb(ev) order by ev.criado_em desc)
        from public.enquete_votos ev where ev.casamento_id = v_casamento.id
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.desbloquear_casamento(text, text) from public;
grant execute on function public.desbloquear_casamento(text, text) to anon, authenticated;

-- 9. Atualizar enviar_contribuicao_publica com suporte a valor_extra
drop function if exists public.enviar_contribuicao_publica(uuid, uuid, text, text, numeric, integer, text, text, text);
create or replace function public.enviar_contribuicao_publica(
  p_casamento_id uuid,
  p_presente_id uuid,
  p_nome_presente text,
  p_nome_convidado text,
  p_valor numeric,
  p_cotas integer,
  p_mensagem text default '',
  p_contato_convidado text default '',
  p_senha text default null,
  p_valor_extra numeric default 0
)
returns public.contribuicoes
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_casamento public.casamentos%rowtype;
  v_row public.contribuicoes%rowtype;
begin
  select * into v_casamento from public.casamentos where id = p_casamento_id;
  if not found or (not v_casamento.publicado and not private.eh_membro_casamento(p_casamento_id)) then
    raise exception 'Casamento não encontrado.';
  end if;

  if not private.eh_membro_casamento(p_casamento_id)
     and not private.verificar_senha_casamento(p_casamento_id, p_senha) then
    raise exception 'Senha do site inválida.';
  end if;

  if length(btrim(coalesce(p_nome_convidado, ''))) < 1 or length(btrim(p_nome_convidado)) > 200 then
    raise exception 'Informe seu nome.';
  end if;

  if coalesce(p_valor, 0) < 0 or coalesce(p_valor_extra, 0) < 0 then
    raise exception 'Valores inválidos.';
  end if;

  insert into public.contribuicoes (
    casamento_id, presente_id, nome_presente, nome_convidado,
    valor, valor_extra, cotas, mensagem, contato_convidado, status
  )
  values (
    p_casamento_id, p_presente_id, btrim(coalesce(p_nome_presente, 'Presente')),
    btrim(p_nome_convidado), p_valor, coalesce(p_valor_extra, 0), p_cotas,
    coalesce(p_mensagem, ''), coalesce(p_contato_convidado, ''), 'informado'
  )
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.enviar_contribuicao_publica(uuid, uuid, text, text, numeric, integer, text, text, text, numeric) from public;
grant execute on function public.enviar_contribuicao_publica(uuid, uuid, text, text, numeric, integer, text, text, text, numeric) to anon, authenticated;

-- Hardening Fase 3: revogar anon em aceitar_convite_membro e otimizar initplan
revoke execute on function public.aceitar_convite_membro(uuid) from anon;

drop policy if exists "Membros ou convidado leem convites" on public.convites_membros;
create policy "Membros ou convidado leem convites"
  on public.convites_membros for select to authenticated
  using (
    private.eh_membro_casamento(casamento_id)
    or lower(email) = lower(coalesce(((select auth.jwt()) ->> 'email'), ''))
  );
