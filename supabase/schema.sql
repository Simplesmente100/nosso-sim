-- ============================================================================
-- Nosso Sim — Schema completo para Supabase (Postgres + RLS + Storage)
-- Execute este arquivo no SQL Editor do seu projeto gratuito no Supabase.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Perfis de usuários (casais)
create table if not exists public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null default '',
  telefone text default '',
  criado_em timestamptz not null default now()
);

-- 2. Casamentos (sites dos casais)
create table if not exists public.casamentos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  slug text not null unique,
  nome_1 text not null,
  nome_2 text not null,
  data date not null,
  hora text not null default '17:00',
  tema text not null default 'classico',
  cores jsonb not null default '{"primaria":"#B08D57","fundo":"#FAF7F2","texto":"#2C2621"}'::jsonb,
  fontes jsonb not null default '{"par":"playfair-lato","titulo":"\"Playfair Display\", Georgia, serif","corpo":"\"Lato\", system-ui, sans-serif"}'::jsonb,
  publicado boolean not null default true,
  chave_pix text not null default '',
  nome_recebedor_pix text not null default '',
  cidade_pix text not null default 'Brasil',
  capa_url text not null default '',
  mensagem_boas_vindas text not null default '',
  historia_titulo text not null default 'Nossa História',
  historia_texto text not null default '',
  dress_code_titulo text not null default 'Esporte Fino',
  dress_code_texto text not null default '',
  dicas_texto text not null default '',
  hospedagem_texto text not null default '',
  criado_em timestamptz not null default now()
);

create index if not exists idx_casamentos_slug on public.casamentos (slug);
create index if not exists idx_casamentos_owner on public.casamentos (owner_id);

-- 3. Membros do casamento (casal, assessoria)
create table if not exists public.membros (
  casamento_id uuid not null references public.casamentos (id) on delete cascade,
  perfil_id uuid not null references auth.users (id) on delete cascade,
  papel text not null default 'casal',
  primary key (casamento_id, perfil_id)
);

-- 4. Eventos (cerimônia e festa)
create table if not exists public.eventos (
  id uuid primary key default gen_random_uuid(),
  casamento_id uuid not null references public.casamentos (id) on delete cascade,
  tipo text not null check (tipo in ('cerimonia', 'festa')),
  nome text not null,
  data date not null,
  hora text not null default '',
  local text not null,
  endereco text not null default '',
  mapa_url text not null default '',
  lat double precision,
  lng double precision,
  dress_code text not null default ''
);

-- 5. Galeria de fotos
create table if not exists public.fotos (
  id uuid primary key default gen_random_uuid(),
  casamento_id uuid not null references public.casamentos (id) on delete cascade,
  url text not null,
  legenda text not null default '',
  ordem integer not null default 1
);

-- 6. Confirmações de presença (RSVP aberto)
create table if not exists public.confirmacoes (
  id uuid primary key default gen_random_uuid(),
  casamento_id uuid not null references public.casamentos (id) on delete cascade,
  nome text not null,
  vai_comparecer boolean not null default true,
  adultos integer not null default 1,
  criancas integer not null default 0,
  contato text not null default '',
  observacoes text not null default '',
  criado_em timestamptz not null default now()
);

-- 7. Lista de presentes e cotas
create table if not exists public.presentes (
  id uuid primary key default gen_random_uuid(),
  casamento_id uuid not null references public.casamentos (id) on delete cascade,
  lista text not null default 'Personalizada',
  nome text not null,
  descricao text not null default '',
  imagem text not null default '',
  valor numeric(10, 2) not null default 0,
  cotas_total integer not null default 1,
  cotas_vendidas integer not null default 0,
  ordem integer not null default 1
);

-- 8. Contribuições de presentes (PIX informado / confirmado)
create table if not exists public.contribuicoes (
  id uuid primary key default gen_random_uuid(),
  casamento_id uuid not null references public.casamentos (id) on delete cascade,
  presente_id uuid not null references public.presentes (id) on delete cascade,
  nome_presente text not null,
  nome_convidado text not null,
  valor numeric(10, 2) not null,
  cotas integer not null default 1,
  mensagem text not null default '',
  status text not null default 'informado' check (status in ('informado', 'confirmado')),
  criado_em timestamptz not null default now()
);

-- Trigger para incrementar cotas_vendidas quando um convidado informa um presente
create or replace function public.incrementar_cotas_presente()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.cotas < 1 or new.valor < 0 then
    raise exception 'Contribuição inválida';
  end if;
  update public.presentes
     set cotas_vendidas = least(cotas_total, cotas_vendidas + new.cotas)
   where id = new.presente_id and casamento_id = new.casamento_id;
  if not found then
    raise exception 'O presente não pertence a este casamento';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_incrementar_cotas on public.contribuicoes;
create trigger trg_incrementar_cotas
after insert on public.contribuicoes
for each row execute function public.incrementar_cotas_presente();

-- 9. Mural de recados (com moderação)
create table if not exists public.recados (
  id uuid primary key default gen_random_uuid(),
  casamento_id uuid not null references public.casamentos (id) on delete cascade,
  nome text not null,
  mensagem text not null,
  status text not null default 'pendente' check (status in ('pendente', 'aprovado', 'oculto')),
  resposta text,
  criado_em timestamptz not null default now()
);

-- ============================================================================
-- Funções auxiliares (schema privado, não exposto pela API)
-- ============================================================================
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

create or replace function private.eh_membro_casamento(cid uuid)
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
     where m.casamento_id = cid and m.perfil_id = (select auth.uid())
  );
$$;

-- Impede que um membro transfira a propriedade do casamento
create or replace function private.proteger_dono_casamento()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.owner_id is distinct from old.owner_id then
    raise exception 'Não é permitido alterar o dono do casamento';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_proteger_dono_casamento on public.casamentos;
create trigger trg_proteger_dono_casamento
before update of owner_id on public.casamentos
for each row execute function private.proteger_dono_casamento();

-- Cria o perfil mesmo quando o cadastro exige confirmação de e-mail
create or replace function private.criar_perfil_novo_usuario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfis (id, nome)
  values (new.id, coalesce(nullif(btrim(new.raw_user_meta_data ->> 'nome'), ''), 'Casal'))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists trg_criar_perfil_novo_usuario on auth.users;
create trigger trg_criar_perfil_novo_usuario
after insert on auth.users
for each row execute function private.criar_perfil_novo_usuario();

-- Índices das chaves estrangeiras
drop index if exists public.idx_casamentos_slug; -- a restrição unique de slug já cria este índice
create index if not exists idx_confirmacoes_casamento on public.confirmacoes (casamento_id);
create index if not exists idx_contribuicoes_casamento on public.contribuicoes (casamento_id);
create index if not exists idx_contribuicoes_presente on public.contribuicoes (presente_id);
create index if not exists idx_eventos_casamento on public.eventos (casamento_id);
create index if not exists idx_fotos_casamento on public.fotos (casamento_id);
create index if not exists idx_membros_perfil on public.membros (perfil_id);
create index if not exists idx_presentes_casamento on public.presentes (casamento_id);
create index if not exists idx_recados_casamento on public.recados (casamento_id);

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================
alter table public.perfis enable row level security;
alter table public.casamentos enable row level security;
alter table public.membros enable row level security;
alter table public.eventos enable row level security;
alter table public.fotos enable row level security;
alter table public.confirmacoes enable row level security;
alter table public.presentes enable row level security;
alter table public.contribuicoes enable row level security;
alter table public.recados enable row level security;

-- Permissões explícitas para a Data API; as linhas continuam protegidas por RLS
grant usage on schema public to anon, authenticated;
revoke all on public.perfis from anon, authenticated;
revoke all on public.casamentos from anon, authenticated;
revoke all on public.membros from anon, authenticated;
revoke all on public.eventos from anon, authenticated;
revoke all on public.fotos from anon, authenticated;
revoke all on public.confirmacoes from anon, authenticated;
revoke all on public.presentes from anon, authenticated;
revoke all on public.contribuicoes from anon, authenticated;
revoke all on public.recados from anon, authenticated;
grant select, insert, update, delete on public.perfis, public.casamentos, public.membros, public.eventos, public.fotos, public.confirmacoes, public.presentes, public.contribuicoes, public.recados to authenticated;
grant select on public.casamentos, public.eventos, public.fotos, public.presentes, public.recados to anon;
grant insert on public.confirmacoes, public.recados, public.contribuicoes to anon;
grant select, insert, update, delete on public.perfis, public.casamentos, public.membros, public.eventos, public.fotos, public.confirmacoes, public.presentes, public.contribuicoes, public.recados to service_role;

drop policy if exists "Usuario gerencia proprio perfil" on public.perfis;
drop policy if exists "Publico le casamentos publicados" on public.casamentos;
drop policy if exists "Usuario cria proprio casamento" on public.casamentos;
drop policy if exists "Membros editam casamento" on public.casamentos;
drop policy if exists "Dono exclui casamento" on public.casamentos;
drop policy if exists "Membros leem membros do casamento" on public.membros;
drop policy if exists "Dono gerencia membros" on public.membros;
drop policy if exists "Publico le eventos de casamentos publicados" on public.eventos;
drop policy if exists "Membros gerenciam eventos" on public.eventos;
drop policy if exists "Publico le fotos de casamentos publicados" on public.fotos;
drop policy if exists "Membros gerenciam fotos" on public.fotos;
drop policy if exists "Convidado envia RSVP" on public.confirmacoes;
drop policy if exists "Membros leem e gerenciam RSVP" on public.confirmacoes;
drop policy if exists "Membros excluem RSVP" on public.confirmacoes;
drop policy if exists "Publico le presentes de casamentos publicados" on public.presentes;
drop policy if exists "Membros gerenciam presentes" on public.presentes;
drop policy if exists "Convidado informa contribuicao" on public.contribuicoes;
drop policy if exists "Membros leem e atualizam contribuicoes" on public.contribuicoes;
drop policy if exists "Membros confirmam contribuicoes" on public.contribuicoes;
drop policy if exists "Publico le recados aprovados" on public.recados;
drop policy if exists "Convidado envia recado pendente" on public.recados;
drop policy if exists "Membros moderam recados" on public.recados;
drop policy if exists "Membros excluem recados" on public.recados;
drop policy if exists "Publico visualiza fotos do bucket" on storage.objects;
drop policy if exists "Usuarios autenticados enviam fotos" on storage.objects;
drop policy if exists "Usuarios autenticados removem proprias fotos" on storage.objects;

drop policy if exists "Usuario gerencia proprio perfil" on public.perfis;
create policy "Usuario gerencia proprio perfil" on public.perfis for all to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

drop policy if exists "Publico le casamentos publicados" on public.casamentos;
create policy "Publico le casamentos publicados" on public.casamentos for select to anon
  using (publicado = true);

drop policy if exists "Casais leem casamentos publicados ou proprios" on public.casamentos;
create policy "Casais leem casamentos publicados ou proprios" on public.casamentos for select to authenticated
  using (publicado = true or owner_id = (select auth.uid()) or private.eh_membro_casamento(id));

drop policy if exists "Usuario cria proprio casamento" on public.casamentos;
create policy "Usuario cria proprio casamento" on public.casamentos for insert to authenticated
  with check (owner_id = (select auth.uid()));

drop policy if exists "Membros editam casamento" on public.casamentos;
create policy "Membros editam casamento" on public.casamentos for update to authenticated
  using (private.eh_membro_casamento(id))
  with check (private.eh_membro_casamento(id));

drop policy if exists "Dono exclui casamento" on public.casamentos;
create policy "Dono exclui casamento" on public.casamentos for delete to authenticated
  using (owner_id = (select auth.uid()));

drop policy if exists "Membros leem membros do casamento" on public.membros;
create policy "Membros leem membros do casamento" on public.membros for select to authenticated
  using (private.eh_membro_casamento(casamento_id));

drop policy if exists "Dono adiciona membros" on public.membros;
create policy "Dono adiciona membros" on public.membros for insert to authenticated
  with check (exists (select 1 from public.casamentos c where c.id = membros.casamento_id and c.owner_id = (select auth.uid())));

drop policy if exists "Dono edita membros" on public.membros;
create policy "Dono edita membros" on public.membros for update to authenticated
  using (exists (select 1 from public.casamentos c where c.id = membros.casamento_id and c.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.casamentos c where c.id = membros.casamento_id and c.owner_id = (select auth.uid())));

drop policy if exists "Dono remove membros" on public.membros;
create policy "Dono remove membros" on public.membros for delete to authenticated
  using (exists (select 1 from public.casamentos c where c.id = membros.casamento_id and c.owner_id = (select auth.uid())));

drop policy if exists "Publico le eventos de casamentos publicados" on public.eventos;
create policy "Publico le eventos de casamentos publicados" on public.eventos for select to anon
  using (exists (select 1 from public.casamentos c where c.id = eventos.casamento_id and c.publicado = true));

drop policy if exists "Casais leem eventos" on public.eventos;
create policy "Casais leem eventos" on public.eventos for select to authenticated
  using (exists (select 1 from public.casamentos c where c.id = eventos.casamento_id and (c.publicado = true or private.eh_membro_casamento(c.id))));

drop policy if exists "Membros criam eventos" on public.eventos;
create policy "Membros criam eventos" on public.eventos for insert to authenticated
  with check (private.eh_membro_casamento(casamento_id));

drop policy if exists "Membros editam eventos" on public.eventos;
create policy "Membros editam eventos" on public.eventos for update to authenticated
  using (private.eh_membro_casamento(casamento_id))
  with check (private.eh_membro_casamento(casamento_id));

drop policy if exists "Membros excluem eventos" on public.eventos;
create policy "Membros excluem eventos" on public.eventos for delete to authenticated
  using (private.eh_membro_casamento(casamento_id));

drop policy if exists "Publico le fotos de casamentos publicados" on public.fotos;
create policy "Publico le fotos de casamentos publicados" on public.fotos for select to anon
  using (exists (select 1 from public.casamentos c where c.id = fotos.casamento_id and c.publicado = true));

drop policy if exists "Casais leem fotos" on public.fotos;
create policy "Casais leem fotos" on public.fotos for select to authenticated
  using (exists (select 1 from public.casamentos c where c.id = fotos.casamento_id and (c.publicado = true or private.eh_membro_casamento(c.id))));

drop policy if exists "Membros criam fotos" on public.fotos;
create policy "Membros criam fotos" on public.fotos for insert to authenticated
  with check (private.eh_membro_casamento(casamento_id));

drop policy if exists "Membros editam fotos" on public.fotos;
create policy "Membros editam fotos" on public.fotos for update to authenticated
  using (private.eh_membro_casamento(casamento_id))
  with check (private.eh_membro_casamento(casamento_id));

drop policy if exists "Membros excluem fotos" on public.fotos;
create policy "Membros excluem fotos" on public.fotos for delete to authenticated
  using (private.eh_membro_casamento(casamento_id));

drop policy if exists "Publico le presentes de casamentos publicados" on public.presentes;
create policy "Publico le presentes de casamentos publicados" on public.presentes for select to anon
  using (exists (select 1 from public.casamentos c where c.id = presentes.casamento_id and c.publicado = true));

drop policy if exists "Casais leem presentes" on public.presentes;
create policy "Casais leem presentes" on public.presentes for select to authenticated
  using (exists (select 1 from public.casamentos c where c.id = presentes.casamento_id and (c.publicado = true or private.eh_membro_casamento(c.id))));

drop policy if exists "Membros criam presentes" on public.presentes;
create policy "Membros criam presentes" on public.presentes for insert to authenticated
  with check (private.eh_membro_casamento(casamento_id));

drop policy if exists "Membros editam presentes" on public.presentes;
create policy "Membros editam presentes" on public.presentes for update to authenticated
  using (private.eh_membro_casamento(casamento_id))
  with check (private.eh_membro_casamento(casamento_id));

drop policy if exists "Membros excluem presentes" on public.presentes;
create policy "Membros excluem presentes" on public.presentes for delete to authenticated
  using (private.eh_membro_casamento(casamento_id));

drop policy if exists "Convidado envia RSVP" on public.confirmacoes;
create policy "Convidado envia RSVP" on public.confirmacoes for insert to anon, authenticated
  with check (length(btrim(nome)) between 1 and 200
  and adultos between 0 and 100 and criancas between 0 and 100
  and length(contato) <= 300 and length(observacoes) <= 5000
  and exists (select 1 from public.casamentos c where c.id = confirmacoes.casamento_id and c.publicado = true));

drop policy if exists "Membros leem e gerenciam RSVP" on public.confirmacoes;
create policy "Membros leem e gerenciam RSVP" on public.confirmacoes for select to authenticated
  using (private.eh_membro_casamento(casamento_id));

drop policy if exists "Membros excluem RSVP" on public.confirmacoes;
create policy "Membros excluem RSVP" on public.confirmacoes for delete to authenticated
  using (private.eh_membro_casamento(casamento_id));

drop policy if exists "Convidado informa contribuicao" on public.contribuicoes;
create policy "Convidado informa contribuicao" on public.contribuicoes for insert to anon, authenticated
  with check (status = 'informado'
  and cotas >= 1 and valor >= 0
  and exists (select 1 from public.casamentos c where c.id = contribuicoes.casamento_id and c.publicado = true)
  and exists (select 1 from public.presentes p where p.id = contribuicoes.presente_id and p.casamento_id = contribuicoes.casamento_id));

drop policy if exists "Membros leem e atualizam contribuicoes" on public.contribuicoes;
create policy "Membros leem e atualizam contribuicoes" on public.contribuicoes for select to authenticated
  using (private.eh_membro_casamento(casamento_id));

drop policy if exists "Membros confirmam contribuicoes" on public.contribuicoes;
create policy "Membros confirmam contribuicoes" on public.contribuicoes for update to authenticated
  using (private.eh_membro_casamento(casamento_id))
  with check (private.eh_membro_casamento(casamento_id)
  and exists (select 1 from public.presentes p where p.id = contribuicoes.presente_id and p.casamento_id = contribuicoes.casamento_id));

drop policy if exists "Publico le recados aprovados" on public.recados;
create policy "Publico le recados aprovados" on public.recados for select to anon
  using (status = 'aprovado'
  and exists (select 1 from public.casamentos c where c.id = recados.casamento_id and c.publicado = true));

drop policy if exists "Casais leem recados" on public.recados;
create policy "Casais leem recados" on public.recados for select to authenticated
  using (private.eh_membro_casamento(casamento_id)
  or (status = 'aprovado' and exists (select 1 from public.casamentos c where c.id = recados.casamento_id and c.publicado = true)));

drop policy if exists "Convidado envia recado pendente" on public.recados;
create policy "Convidado envia recado pendente" on public.recados for insert to anon, authenticated
  with check (status = 'pendente' and resposta is null
  and length(btrim(nome)) between 1 and 200
  and length(btrim(mensagem)) between 1 and 5000
  and exists (select 1 from public.casamentos c where c.id = recados.casamento_id and c.publicado = true));

drop policy if exists "Membros moderam recados" on public.recados;
create policy "Membros moderam recados" on public.recados for update to authenticated
  using (private.eh_membro_casamento(casamento_id))
  with check (private.eh_membro_casamento(casamento_id));

drop policy if exists "Membros excluem recados" on public.recados;
create policy "Membros excluem recados" on public.recados for delete to authenticated
  using (private.eh_membro_casamento(casamento_id));

drop policy if exists "Usuarios visualizam proprias fotos do bucket" on storage.objects;
create policy "Usuarios visualizam proprias fotos do bucket" on storage.objects for select to authenticated
  using (bucket_id = 'fotos-casamento' and (select auth.uid()) = owner);

drop policy if exists "Usuarios autenticados enviam fotos" on storage.objects;
create policy "Usuarios autenticados enviam fotos" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos-casamento' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Usuarios autenticados removem proprias fotos" on storage.objects;
create policy "Usuarios autenticados removem proprias fotos" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos-casamento' and (select auth.uid()) = owner);

-- ============================================================================
-- Storage: URLs públicas das fotos; upload somente na pasta do próprio usuário
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos-casamento', 'fotos-casamento', true, 5242880, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update
set file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

revoke all on function private.eh_membro_casamento(uuid) from public, anon, authenticated;
grant execute on function private.eh_membro_casamento(uuid) to anon, authenticated, service_role;
revoke all on function private.proteger_dono_casamento() from public, anon, authenticated;
revoke all on function private.criar_perfil_novo_usuario() from public, anon, authenticated;
revoke all on function public.incrementar_cotas_presente() from public, anon, authenticated;

drop function if exists public.eh_membro_casamento(uuid);

-- Função de proteção automática criada pelo Supabase em alguns projetos
do $$
begin
  if exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'rls_auto_enable' and p.pronargs = 0
  ) then
    revoke all on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end;
$$;
