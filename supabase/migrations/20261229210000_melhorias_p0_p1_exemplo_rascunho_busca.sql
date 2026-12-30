-- Melhorias P0/P1 (M01, M02, M03): site exemplo no banco real, busca pública e rascunho por padrão.

-- M03: sites novos nascem como rascunho. Linhas existentes não são alteradas.
alter table public.casamentos alter column publicado set default false;

-- M01: marca o site exemplo (vitrine somente leitura).
alter table public.casamentos add column if not exists eh_exemplo boolean not null default false;

-- Protege a vitrine: ninguém pelo app (anon/authenticated) cria, altera ou apaga o exemplo,
-- nem marca o próprio site como exemplo. Migrações e administração do banco (postgres) continuam podendo.
create or replace function private.proteger_site_exemplo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(current_setting('role', true), '') not in ('anon', 'authenticated') then
    if tg_op = 'DELETE' then return old; end if;
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.eh_exemplo then
      raise exception 'O site exemplo é gerenciado pela plataforma.';
    end if;
    return new;
  end if;

  if tg_op = 'DELETE' then
    if old.eh_exemplo then
      raise exception 'O site exemplo não pode ser excluído.';
    end if;
    return old;
  end if;

  if old.eh_exemplo or new.eh_exemplo is distinct from old.eh_exemplo then
    raise exception 'O site exemplo é somente leitura.';
  end if;
  return new;
end;
$$;
revoke all on function private.proteger_site_exemplo() from public, anon, authenticated;

drop trigger if exists trg_proteger_site_exemplo on public.casamentos;
create trigger trg_proteger_site_exemplo
  before insert or update or delete on public.casamentos
  for each row execute function private.proteger_site_exemplo();

-- Bloqueia envios de convidados (RSVP, recados, presentes, gravata, enquetes, álbum) no site exemplo.
create or replace function private.bloquear_envio_site_exemplo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Só bloqueia envios vindos do app (anon/authenticated). O seed e a administração do banco podem inserir.
  if coalesce(current_setting('role', true), '') in ('anon', 'authenticated')
     and exists (select 1 from public.casamentos c where c.id = new.casamento_id and c.eh_exemplo) then
    raise exception 'Este é um site de exemplo. No site do seu casamento, esta ação funciona normalmente.';
  end if;
  return new;
end;
$$;
revoke all on function private.bloquear_envio_site_exemplo() from public, anon, authenticated;

do $$
declare
  t text;
begin
  foreach t in array array['confirmacoes', 'recados', 'contribuicoes', 'gravata_contribuicoes', 'enquete_votos', 'fotos_convidados']
  loop
    execute format('drop trigger if exists trg_bloquear_envio_exemplo on public.%I', t);
    execute format('create trigger trg_bloquear_envio_exemplo before insert on public.%I for each row execute function private.bloquear_envio_site_exemplo()', t);
  end loop;
end;
$$;

-- Álbum: convidados não enviam arquivos para o site exemplo.
create or replace function private.casamento_aceita_album(p_casamento_id_text text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  begin
    v_id := p_casamento_id_text::uuid;
  exception when others then
    return false;
  end;

  return exists (
    select 1 from public.casamentos c
     where c.id = v_id
       and (c.publicado = true or private.eh_membro_casamento(c.id))
       and c.album_colaborativo_ativo = true
       and c.eh_exemplo = false
  );
end;
$$;

-- M02: a busca devolve também se o site é o exemplo, com o exemplo em destaque primeiro e depois os mais recentes.
drop function if exists public.buscar_casamentos_publicos(text);
create function public.buscar_casamentos_publicos(
  p_termo text default ''
)
returns table (
  id uuid,
  slug text,
  nome_1 text,
  nome_2 text,
  data date,
  tema text,
  cores jsonb,
  capa_url text,
  protegido_senha boolean,
  eh_exemplo boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    c.id,
    c.slug,
    c.nome_1,
    c.nome_2,
    c.data,
    c.tema,
    c.cores,
    case when c.protegido_senha then '' else c.capa_url end as capa_url,
    c.protegido_senha,
    c.eh_exemplo
  from public.casamentos c
  where c.publicado = true
    and (
      btrim(coalesce(p_termo, '')) = ''
      or c.nome_1 ilike '%' || btrim(p_termo) || '%'
      or c.nome_2 ilike '%' || btrim(p_termo) || '%'
      or c.slug ilike '%' || btrim(p_termo) || '%'
    )
  order by c.eh_exemplo desc, c.criado_em desc
  limit 100;
$$;
revoke all on function public.buscar_casamentos_publicos(text) from public;
grant execute on function public.buscar_casamentos_publicos(text) to anon, authenticated;

-- Estatísticas da plataforma sem contar o site exemplo e seu usuário de sistema.
create or replace function public.admin_uso_plataforma()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_storage bigint;
begin
  if not private.eh_admin_plataforma() then
    raise exception 'Acesso restrito à moderação da plataforma.';
  end if;
  select coalesce(sum(coalesce((o.metadata ->> 'size')::bigint, 0)), 0) into v_storage from storage.objects o;
  return jsonb_build_object(
    'banco_bytes', pg_database_size(current_database()),
    'banco_limite_bytes', 500 * 1024 * 1024,
    'storage_bytes', v_storage,
    'storage_limite_bytes', 1024 * 1024 * 1024,
    'storage_arquivos', (select count(*) from storage.objects),
    'usuarios', (select count(*) from auth.users u where not exists (select 1 from public.casamentos c where c.owner_id = u.id and c.eh_exemplo)),
    'casamentos', (select count(*) from public.casamentos where not eh_exemplo),
    'casamentos_publicados', (select count(*) from public.casamentos where publicado and not eh_exemplo),
    'denuncias_pendentes', (select count(*) from public.denuncias where status = 'pendente'),
    'fotos_convidados', (select count(*) from public.fotos_convidados f where not exists (select 1 from public.casamentos c where c.id = f.casamento_id and c.eh_exemplo)),
    'ultima_atividade', (select max(criado_em) from public.casamentos where not eh_exemplo),
    'medido_em', now()
  );
end;
$$;
