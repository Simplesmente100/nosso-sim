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

-- ============================================================================
-- FASE 2: Site do casal completo, proteção por senha (RLS/RPC), RSVP fechado
-- ============================================================================
-- ============================================================================
-- Fase 2: Site do casal completo (temas, mídia, padrinhos, eventos pré-casamento,
-- páginas extras, ordenação de páginas, proteção por senha em RLS/RPC,
-- lista de convidados, RSVP fechado + campos personalizados, lojas externas)
-- ============================================================================

-- 1. Novas colunas em public.casamentos
alter table public.casamentos
  add column if not exists capa_tipo text not null default 'foto'
    check (capa_tipo in ('foto', 'video')),
  add column if not exists capa_video_url text not null default '',
  add column if not exists slideshow_ativo boolean not null default false,
  add column if not exists musica_url text not null default '',
  add column if not exists musica_titulo text not null default '',
  add column if not exists videos jsonb not null default '[]'::jsonb,
  add column if not exists paginas_config jsonb not null default '[]'::jsonb,
  add column if not exists protegido_senha boolean not null default false,
  add column if not exists rsvp_fechado boolean not null default false,
  add column if not exists rsvp_campos_personalizados jsonb not null default '[]'::jsonb;

-- 2. Expandir tipos de eventos para suportar eventos pré-casamento
alter table public.eventos drop constraint if exists eventos_tipo_check;
alter table public.eventos
  add constraint eventos_tipo_check
  check (tipo in ('cerimonia', 'festa', 'cha_panela', 'cha_bar', 'cha_lingerie', 'despedida', 'jantar', 'outro'));

-- 3. Tabela privada de senhas (nunca exposta na API pública)
create table if not exists private.casamento_senhas (
  casamento_id uuid primary key references public.casamentos (id) on delete cascade,
  senha_hash text not null,
  atualizado_em timestamptz not null default now()
);

create or replace function private.verificar_senha_casamento(cid uuid, senha text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.casamentos c
      left join private.casamento_senhas s on s.casamento_id = c.id
     where c.id = cid
       and (
         c.protegido_senha = false
         or (
           senha is not null
           and s.senha_hash is not null
           and extensions.crypt(senha, s.senha_hash) = s.senha_hash
         )
       )
  );
$$;

-- 4. Padrinhos & Homenagens
create table if not exists public.padrinhos (
  id uuid primary key default gen_random_uuid(),
  casamento_id uuid not null references public.casamentos (id) on delete cascade,
  nome text not null,
  papel text not null default 'padrinho'
    check (papel in ('padrinho', 'madrinha', 'daminha', 'pajem', 'homenagem')),
  lado text not null default 'ambos'
    check (lado in ('noiva', 'noivo', 'ambos')),
  foto_url text not null default '',
  mensagem text not null default '',
  ordem integer not null default 1
);

create index if not exists idx_padrinhos_casamento on public.padrinhos (casamento_id, ordem);
alter table public.padrinhos enable row level security;

create policy "Publico le padrinhos de casamentos abertos"
  on public.padrinhos for select to anon
  using (
    exists (
      select 1 from public.casamentos c
       where c.id = padrinhos.casamento_id
         and c.publicado = true
         and c.protegido_senha = false
    )
  );

create policy "Autenticados leem padrinhos"
  on public.padrinhos for select to authenticated
  using (
    private.eh_membro_casamento(casamento_id)
    or exists (
      select 1 from public.casamentos c
       where c.id = padrinhos.casamento_id
         and c.publicado = true
         and c.protegido_senha = false
    )
  );

create policy "Membros inserem padrinhos"
  on public.padrinhos for insert to authenticated
  with check (private.eh_membro_casamento(casamento_id));

create policy "Membros atualizam padrinhos"
  on public.padrinhos for update to authenticated
  using (private.eh_membro_casamento(casamento_id))
  with check (private.eh_membro_casamento(casamento_id));

create policy "Membros excluem padrinhos"
  on public.padrinhos for delete to authenticated
  using (private.eh_membro_casamento(casamento_id));

-- 5. Páginas extras personalizadas
create table if not exists public.paginas_extras (
  id uuid primary key default gen_random_uuid(),
  casamento_id uuid not null references public.casamentos (id) on delete cascade,
  slug text not null,
  titulo text not null,
  conteudo text not null default '',
  imagem_url text not null default '',
  visivel boolean not null default true,
  ordem integer not null default 1,
  unique (casamento_id, slug)
);

create index if not exists idx_paginas_extras_casamento on public.paginas_extras (casamento_id, ordem);
alter table public.paginas_extras enable row level security;

create policy "Publico le paginas extras de casamentos abertos"
  on public.paginas_extras for select to anon
  using (
    visivel = true
    and exists (
      select 1 from public.casamentos c
       where c.id = paginas_extras.casamento_id
         and c.publicado = true
         and c.protegido_senha = false
    )
  );

create policy "Autenticados leem paginas extras"
  on public.paginas_extras for select to authenticated
  using (
    private.eh_membro_casamento(casamento_id)
    or (
      visivel = true
      and exists (
        select 1 from public.casamentos c
         where c.id = paginas_extras.casamento_id
           and c.publicado = true
           and c.protegido_senha = false
      )
    )
  );

create policy "Membros inserem paginas extras"
  on public.paginas_extras for insert to authenticated
  with check (private.eh_membro_casamento(casamento_id));

create policy "Membros atualizam paginas extras"
  on public.paginas_extras for update to authenticated
  using (private.eh_membro_casamento(casamento_id))
  with check (private.eh_membro_casamento(casamento_id));

create policy "Membros excluem paginas extras"
  on public.paginas_extras for delete to authenticated
  using (private.eh_membro_casamento(casamento_id));

-- 6. Lista de convidados (somente membros acessam diretamente; convidados usam RPC)
create table if not exists public.convidados (
  id uuid primary key default gen_random_uuid(),
  casamento_id uuid not null references public.casamentos (id) on delete cascade,
  nome text not null,
  familia_grupo text not null default '',
  telefone text not null default '',
  email text not null default '',
  max_pessoas integer not null default 1 check (max_pessoas >= 1 and max_pessoas <= 20),
  codigo text not null default '',
  status text not null default 'pendente' check (status in ('pendente', 'confirmado', 'recusado')),
  confirmacao_id uuid references public.confirmacoes (id) on delete set null,
  criado_em timestamptz not null default now()
);

create index if not exists idx_convidados_casamento on public.convidados (casamento_id, familia_grupo, nome);
create index if not exists idx_convidados_confirmacao on public.convidados (confirmacao_id);
alter table public.convidados enable row level security;

create policy "Membros leem convidados"
  on public.convidados for select to authenticated
  using (private.eh_membro_casamento(casamento_id));

create policy "Membros inserem convidados"
  on public.convidados for insert to authenticated
  with check (private.eh_membro_casamento(casamento_id));

create policy "Membros atualizam convidados"
  on public.convidados for update to authenticated
  using (private.eh_membro_casamento(casamento_id))
  with check (private.eh_membro_casamento(casamento_id));

create policy "Membros excluem convidados"
  on public.convidados for delete to authenticated
  using (private.eh_membro_casamento(casamento_id));

-- 7. Novas colunas em public.confirmacoes
alter table public.confirmacoes
  add column if not exists convidado_id uuid references public.convidados (id) on delete set null,
  add column if not exists respostas_extras jsonb not null default '{}'::jsonb;

create index if not exists idx_confirmacoes_convidado on public.confirmacoes (convidado_id);

-- 8. Lojas externas de presentes
create table if not exists public.lojas_externas (
  id uuid primary key default gen_random_uuid(),
  casamento_id uuid not null references public.casamentos (id) on delete cascade,
  nome_loja text not null,
  url text not null,
  descricao text not null default '',
  ordem integer not null default 1
);

create index if not exists idx_lojas_externas_casamento on public.lojas_externas (casamento_id, ordem);
alter table public.lojas_externas enable row level security;

create policy "Publico le lojas externas de casamentos abertos"
  on public.lojas_externas for select to anon
  using (
    exists (
      select 1 from public.casamentos c
       where c.id = lojas_externas.casamento_id
         and c.publicado = true
         and c.protegido_senha = false
    )
  );

create policy "Autenticados leem lojas externas"
  on public.lojas_externas for select to authenticated
  using (
    private.eh_membro_casamento(casamento_id)
    or exists (
      select 1 from public.casamentos c
       where c.id = lojas_externas.casamento_id
         and c.publicado = true
         and c.protegido_senha = false
    )
  );

create policy "Membros inserem lojas externas"
  on public.lojas_externas for insert to authenticated
  with check (private.eh_membro_casamento(casamento_id));

create policy "Membros atualizam lojas externas"
  on public.lojas_externas for update to authenticated
  using (private.eh_membro_casamento(casamento_id))
  with check (private.eh_membro_casamento(casamento_id));

create policy "Membros excluem lojas externas"
  on public.lojas_externas for delete to authenticated
  using (private.eh_membro_casamento(casamento_id));

-- 9. Novas colunas em public.contribuicoes (agradecimento + registro manual)
alter table public.contribuicoes
  add column if not exists contato_convidado text not null default '',
  add column if not exists agradecido_em timestamptz;

alter table public.contribuicoes
  alter column presente_id drop not null;

-- Atualizar trigger de cotas para suportar contribuições manuais sem presente_id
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
  if new.presente_id is not null then
    update public.presentes
       set cotas_vendidas = least(cotas_total, cotas_vendidas + new.cotas)
     where id = new.presente_id and casamento_id = new.casamento_id;
    if not found then
      raise exception 'O presente não pertence a este casamento';
    end if;
  end if;
  return new;
end;
$$;

-- ============================================================================
-- Fase 2 (parte 2): RLS para sites protegidos por senha / RSVP fechado + RPCs
-- ============================================================================

-- 1. Atualizar políticas de leitura pública para exigir protegido_senha = false
drop policy if exists "Publico le casamentos publicados" on public.casamentos;
create policy "Publico le casamentos publicados"
  on public.casamentos for select to anon
  using (publicado = true and protegido_senha = false);

drop policy if exists "Casais leem casamentos publicados ou proprios" on public.casamentos;
create policy "Casais leem casamentos publicados ou proprios"
  on public.casamentos for select to authenticated
  using (
    private.eh_membro_casamento(id)
    or (publicado = true and protegido_senha = false)
  );

-- Eventos
drop policy if exists "Publico le eventos de casamentos publicados" on public.eventos;
create policy "Publico le eventos de casamentos publicados"
  on public.eventos for select to anon
  using (
    exists (
      select 1 from public.casamentos c
       where c.id = eventos.casamento_id
         and c.publicado = true
         and c.protegido_senha = false
    )
  );

drop policy if exists "Casais leem eventos" on public.eventos;
create policy "Casais leem eventos"
  on public.eventos for select to authenticated
  using (
    private.eh_membro_casamento(casamento_id)
    or exists (
      select 1 from public.casamentos c
       where c.id = eventos.casamento_id
         and c.publicado = true
         and c.protegido_senha = false
    )
  );

-- Fotos
drop policy if exists "Publico le fotos de casamentos publicados" on public.fotos;
create policy "Publico le fotos de casamentos publicados"
  on public.fotos for select to anon
  using (
    exists (
      select 1 from public.casamentos c
       where c.id = fotos.casamento_id
         and c.publicado = true
         and c.protegido_senha = false
    )
  );

drop policy if exists "Casais leem fotos" on public.fotos;
create policy "Casais leem fotos"
  on public.fotos for select to authenticated
  using (
    private.eh_membro_casamento(casamento_id)
    or exists (
      select 1 from public.casamentos c
       where c.id = fotos.casamento_id
         and c.publicado = true
         and c.protegido_senha = false
    )
  );

-- Presentes
drop policy if exists "Publico le presentes de casamentos publicados" on public.presentes;
create policy "Publico le presentes de casamentos publicados"
  on public.presentes for select to anon
  using (
    exists (
      select 1 from public.casamentos c
       where c.id = presentes.casamento_id
         and c.publicado = true
         and c.protegido_senha = false
    )
  );

drop policy if exists "Casais leem presentes" on public.presentes;
create policy "Casais leem presentes"
  on public.presentes for select to authenticated
  using (
    private.eh_membro_casamento(casamento_id)
    or exists (
      select 1 from public.casamentos c
       where c.id = presentes.casamento_id
         and c.publicado = true
         and c.protegido_senha = false
    )
  );

-- Recados
drop policy if exists "Publico le recados aprovados" on public.recados;
create policy "Publico le recados aprovados"
  on public.recados for select to anon
  using (
    status = 'aprovado'
    and exists (
      select 1 from public.casamentos c
       where c.id = recados.casamento_id
         and c.publicado = true
         and c.protegido_senha = false
    )
  );

drop policy if exists "Casais leem recados" on public.recados;
create policy "Casais leem recados"
  on public.recados for select to authenticated
  using (
    private.eh_membro_casamento(casamento_id)
    or (
      status = 'aprovado'
      and exists (
        select 1 from public.casamentos c
         where c.id = recados.casamento_id
           and c.publicado = true
           and c.protegido_senha = false
      )
    )
  );

drop policy if exists "Convidado envia recado pendente" on public.recados;
create policy "Convidado envia recado pendente"
  on public.recados for insert to anon, authenticated
  with check (
    status = 'pendente'
    and resposta is null
    and length(btrim(nome)) between 1 and 200
    and length(btrim(mensagem)) between 1 and 5000
    and exists (
      select 1 from public.casamentos c
       where c.id = recados.casamento_id
         and c.publicado = true
         and c.protegido_senha = false
    )
  );

-- Confirmações: bloqueia INSERT direto se site for protegido por senha ou RSVP fechado
drop policy if exists "Convidado envia RSVP" on public.confirmacoes;
create policy "Convidado envia RSVP"
  on public.confirmacoes for insert to anon, authenticated
  with check (
    length(btrim(nome)) between 1 and 200
    and adultos between 0 and 20
    and criancas between 0 and 20
    and exists (
      select 1 from public.casamentos c
       where c.id = confirmacoes.casamento_id
         and c.publicado = true
         and c.protegido_senha = false
         and c.rsvp_fechado = false
    )
  );

-- Contribuições: permite INSERT direto para sites abertos OU registro manual por membros
drop policy if exists "Convidado informa contribuicao" on public.contribuicoes;
create policy "Convidado informa contribuicao"
  on public.contribuicoes for insert to anon, authenticated
  with check (
    length(btrim(nome_convidado)) between 1 and 200
    and valor >= 0
    and cotas >= 1
    and (
      private.eh_membro_casamento(casamento_id)
      or (
        status = 'informado'
        and exists (
          select 1 from public.casamentos c
           where c.id = contribuicoes.casamento_id
             and c.publicado = true
             and c.protegido_senha = false
        )
      )
    )
  );

-- ============================================================================
-- 2. RPCs seguras (SECURITY DEFINER com search_path = '')
-- ============================================================================

-- 2a. Definir ou remover senha do casamento (somente membros autenticados)
create or replace function public.definir_senha_casamento(
  p_casamento_id uuid,
  p_senha text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_clean text;
begin
  if not private.eh_membro_casamento(p_casamento_id) then
    raise exception 'Sem permissão para alterar a senha deste casamento.';
  end if;

  v_clean := btrim(coalesce(p_senha, ''));
  if v_clean = '' then
    delete from private.casamento_senhas where casamento_id = p_casamento_id;
    update public.casamentos set protegido_senha = false where id = p_casamento_id;
    return false;
  else
    if length(v_clean) < 4 then
      raise exception 'A senha do site deve ter pelo menos 4 caracteres.';
    end if;
    insert into private.casamento_senhas (casamento_id, senha_hash, atualizado_em)
    values (p_casamento_id, extensions.crypt(v_clean, extensions.gen_salt('bf')), now())
    on conflict (casamento_id)
    do update set senha_hash = excluded.senha_hash, atualizado_em = now();

    update public.casamentos set protegido_senha = true where id = p_casamento_id;
    return true;
  end if;
end;
$$;

revoke all on function public.definir_senha_casamento(uuid, text) from public;
grant execute on function public.definir_senha_casamento(uuid, text) to authenticated;

-- 2b. Busca pública de casais (sem vazar conteúdo de sites protegidos)
create or replace function public.buscar_casamentos_publicos(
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
  protegido_senha boolean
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
    c.protegido_senha
  from public.casamentos c
  where c.publicado = true
    and (
      btrim(coalesce(p_termo, '')) = ''
      or c.nome_1 ilike '%' || btrim(p_termo) || '%'
      or c.nome_2 ilike '%' || btrim(p_termo) || '%'
      or c.slug ilike '%' || btrim(p_termo) || '%'
    )
  order by c.data asc
  limit 100;
$$;

revoke all on function public.buscar_casamentos_publicos(text) from public;
grant execute on function public.buscar_casamentos_publicos(text) to anon, authenticated;

-- 2c. Status mínimo do site por slug (mostra tela de senha sem vazar conteúdo)
create or replace function public.obter_status_casamento(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select jsonb_build_object(
        'existe', true,
        'protegido_senha', c.protegido_senha,
        'nome_1', c.nome_1,
        'nome_2', c.nome_2,
        'tema', c.tema,
        'cores', c.cores
      )
      from public.casamentos c
      where c.slug = lower(btrim(p_slug))
        and (c.publicado = true or private.eh_membro_casamento(c.id))
      limit 1
    ),
    jsonb_build_object('existe', false, 'protegido_senha', false)
  );
$$;

revoke all on function public.obter_status_casamento(text) from public;
grant execute on function public.obter_status_casamento(text) to anon, authenticated;

-- 2d. Desbloquear site protegido por senha (retorna pacote completo se senha válida)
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
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.desbloquear_casamento(text, text) from public;
grant execute on function public.desbloquear_casamento(text, text) to anon, authenticated;

-- 2e. Buscar convidado na lista para RSVP fechado (mínimo 3 caracteres, sem vazar telefone/e-mail)
create or replace function public.buscar_convidado_rsvp(
  p_casamento_id uuid,
  p_busca text,
  p_senha text default null
)
returns table (
  id uuid,
  nome text,
  familia_grupo text,
  max_pessoas integer,
  status text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_termo text := btrim(coalesce(p_busca, ''));
  v_pub boolean;
begin
  if length(v_termo) < 3 then
    return;
  end if;

  select c.publicado into v_pub
    from public.casamentos c
   where c.id = p_casamento_id;

  if not found or (not v_pub and not private.eh_membro_casamento(p_casamento_id)) then
    return;
  end if;

  if not private.eh_membro_casamento(p_casamento_id)
     and not private.verificar_senha_casamento(p_casamento_id, p_senha) then
    raise exception 'Senha do site inválida.';
  end if;

  return query
  select
    g.id,
    g.nome,
    g.familia_grupo,
    g.max_pessoas,
    g.status
  from public.convidados g
  where g.casamento_id = p_casamento_id
    and (
      g.nome ilike '%' || v_termo || '%'
      or g.familia_grupo ilike '%' || v_termo || '%'
      or (g.codigo <> '' and lower(g.codigo) = lower(v_termo))
    )
  order by g.nome asc
  limit 5;
end;
$$;

revoke all on function public.buscar_convidado_rsvp(uuid, text, text) from public;
grant execute on function public.buscar_convidado_rsvp(uuid, text, text) to anon, authenticated;

-- 2f. Enviar confirmação de presença (suporta aberto, fechado, campos extras e site com senha)
create or replace function public.enviar_confirmacao_rsvp(
  p_casamento_id uuid,
  p_nome text,
  p_vai_comparecer boolean,
  p_adultos integer,
  p_criancas integer,
  p_contato text default '',
  p_observacoes text default '',
  p_convidado_id uuid default null,
  p_respostas_extras jsonb default '{}'::jsonb,
  p_senha text default null
)
returns public.confirmacoes
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_casamento public.casamentos%rowtype;
  v_convidado public.convidados%rowtype;
  v_adultos integer := case when p_vai_comparecer then greatest(0, least(20, coalesce(p_adultos, 1))) else 0 end;
  v_criancas integer := case when p_vai_comparecer then greatest(0, least(20, coalesce(p_criancas, 0))) else 0 end;
  v_row public.confirmacoes%rowtype;
begin
  select * into v_casamento from public.casamentos where id = p_casamento_id;
  if not found or (not v_casamento.publicado and not private.eh_membro_casamento(p_casamento_id)) then
    raise exception 'Casamento não encontrado.';
  end if;

  if not private.eh_membro_casamento(p_casamento_id)
     and not private.verificar_senha_casamento(p_casamento_id, p_senha) then
    raise exception 'Senha do site inválida.';
  end if;

  if length(btrim(coalesce(p_nome, ''))) < 1 or length(btrim(p_nome)) > 200 then
    raise exception 'Informe um nome válido.';
  end if;

  if v_casamento.rsvp_fechado then
    if p_convidado_id is null then
      raise exception 'Este casamento utiliza confirmação fechada. Selecione seu nome na lista de convidados.';
    end if;
    select * into v_convidado
      from public.convidados
     where id = p_convidado_id and casamento_id = p_casamento_id;
    if not found then
      raise exception 'Convidado não encontrado na lista deste casamento.';
    end if;
    if p_vai_comparecer and (v_adultos + v_criancas) > v_convidado.max_pessoas then
      raise exception 'O número de pessoas excede o limite de % para este convite.', v_convidado.max_pessoas;
    end if;
  elsif p_convidado_id is not null then
    select * into v_convidado
      from public.convidados
     where id = p_convidado_id and casamento_id = p_casamento_id;
  end if;

  insert into public.confirmacoes (
    casamento_id, nome, vai_comparecer, adultos, criancas,
    contato, observacoes, convidado_id, respostas_extras
  )
  values (
    p_casamento_id, btrim(p_nome), p_vai_comparecer, v_adultos, v_criancas,
    coalesce(p_contato, ''), coalesce(p_observacoes, ''),
    case when v_convidado.id is not null then v_convidado.id else null end,
    coalesce(p_respostas_extras, '{}'::jsonb)
  )
  returning * into v_row;

  if v_convidado.id is not null then
    update public.convidados
       set status = case when p_vai_comparecer then 'confirmado' else 'recusado' end,
           confirmacao_id = v_row.id
     where id = v_convidado.id;
  end if;

  return v_row;
end;
$$;

revoke all on function public.enviar_confirmacao_rsvp(uuid, text, boolean, integer, integer, text, text, uuid, jsonb, text) from public;
grant execute on function public.enviar_confirmacao_rsvp(uuid, text, boolean, integer, integer, text, text, uuid, jsonb, text) to anon, authenticated;

-- 2g. Enviar recado (suporta site aberto e site protegido por senha)
create or replace function public.enviar_recado_publico(
  p_casamento_id uuid,
  p_nome text,
  p_mensagem text,
  p_senha text default null
)
returns public.recados
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_casamento public.casamentos%rowtype;
  v_row public.recados%rowtype;
begin
  select * into v_casamento from public.casamentos where id = p_casamento_id;
  if not found or (not v_casamento.publicado and not private.eh_membro_casamento(p_casamento_id)) then
    raise exception 'Casamento não encontrado.';
  end if;

  if not private.eh_membro_casamento(p_casamento_id)
     and not private.verificar_senha_casamento(p_casamento_id, p_senha) then
    raise exception 'Senha do site inválida.';
  end if;

  if length(btrim(coalesce(p_nome, ''))) < 1 or length(btrim(p_nome)) > 200 then
    raise exception 'Informe um nome válido.';
  end if;
  if length(btrim(coalesce(p_mensagem, ''))) < 1 or length(btrim(p_mensagem)) > 5000 then
    raise exception 'Escreva um recado válido.';
  end if;

  insert into public.recados (casamento_id, nome, mensagem, status)
  values (p_casamento_id, btrim(p_nome), btrim(p_mensagem), 'pendente')
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.enviar_recado_publico(uuid, text, text, text) from public;
grant execute on function public.enviar_recado_publico(uuid, text, text, text) to anon, authenticated;

-- 2h. Enviar contribuição de presente (suporta site aberto e site protegido por senha)
create or replace function public.enviar_contribuicao_publica(
  p_casamento_id uuid,
  p_presente_id uuid,
  p_nome_presente text,
  p_nome_convidado text,
  p_valor numeric,
  p_cotas integer,
  p_mensagem text default '',
  p_contato_convidado text default '',
  p_senha text default null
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

  insert into public.contribuicoes (
    casamento_id, presente_id, nome_presente, nome_convidado,
    valor, cotas, mensagem, contato_convidado, status
  )
  values (
    p_casamento_id, p_presente_id, btrim(coalesce(p_nome_presente, 'Presente')),
    btrim(p_nome_convidado), p_valor, p_cotas,
    coalesce(p_mensagem, ''), coalesce(p_contato_convidado, ''), 'informado'
  )
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.enviar_contribuicao_publica(uuid, uuid, text, text, numeric, integer, text, text, text) from public;
grant execute on function public.enviar_contribuicao_publica(uuid, uuid, text, text, numeric, integer, text, text, text) to anon, authenticated;

revoke execute on function public.definir_senha_casamento(uuid, text) from anon;
