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
  publicado boolean not null default false,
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


-- ============================================================================
-- Nosso Sim — Fase 4: Recursos avançados
-- - Monograma, introdução animada, tradução do site (pt-BR / en / es)
-- - Linha do tempo do dia do casamento (public.linha_tempo_itens)
-- - Álbum colaborativo moderado (public.fotos_convidados + bucket album-convidados)
-- - Gravata digital via PIX (public.gravata_contribuicoes)
-- - Telão interativo (usa fotos, fotos_convidados aprovadas, recados e gravata)
-- - Diretório de fornecedores e assessorias com avaliações (public.fornecedores, public.avaliacoes_fornecedores)
-- ============================================================================

-- 1. Novas colunas em public.casamentos
alter table public.casamentos
  add column if not exists monograma_ativo boolean not null default true,
  add column if not exists monograma_iniciais text not null default '',
  add column if not exists monograma_estilo text not null default 'classico'
    check (monograma_estilo in ('classico', 'floral', 'minimalista', 'brasao', 'moderno')),
  add column if not exists intro_animada_ativa boolean not null default false,
  add column if not exists intro_estilo text not null default 'envelope'
    check (intro_estilo in ('envelope', 'cortina', 'fade')),
  add column if not exists idioma_padrao text not null default 'pt-BR'
    check (idioma_padrao in ('pt-BR', 'en', 'es')),
  add column if not exists idiomas_ativos jsonb not null default '["pt-BR","en","es"]'::jsonb,
  add column if not exists gravata_ativa boolean not null default true,
  add column if not exists gravata_titulo text not null default 'Operação Lua de Mel — Gravata Digital',
  add column if not exists gravata_descricao text not null default 'Participe da tradicional gravata! Escolha um valor, deixe um recado divertido e faça o PIX direto para o casal.',
  add column if not exists gravata_meta numeric(12, 2) not null default 0 check (gravata_meta >= 0),
  add column if not exists gravata_valores_sugeridos jsonb not null default '[25, 50, 100, 150, 200]'::jsonb,
  add column if not exists album_colaborativo_ativo boolean not null default true,
  add column if not exists telao_ativo boolean not null default true;

-- 2. Linha do tempo do dia do casamento
create table if not exists public.linha_tempo_itens (
  id uuid primary key default gen_random_uuid(),
  casamento_id uuid not null references public.casamentos (id) on delete cascade,
  hora text not null default '',
  titulo text not null,
  descricao text not null default '',
  local text not null default '',
  icone text not null default 'sparkles'
    check (icone in ('sparkles', 'heart', 'camera', 'utensils', 'music', 'cake', 'wine', 'clock')),
  ordem integer not null default 0,
  criado_em timestamptz not null default now()
);

create index if not exists idx_linha_tempo_casamento_ordem
  on public.linha_tempo_itens (casamento_id, ordem asc, hora asc);

alter table public.linha_tempo_itens enable row level security;

drop policy if exists "Leitura publica ou membro linha_tempo" on public.linha_tempo_itens;
create policy "Leitura publica ou membro linha_tempo"
  on public.linha_tempo_itens for select to anon, authenticated
  using (
    private.eh_membro_casamento(casamento_id)
    or exists (
      select 1 from public.casamentos c
       where c.id = casamento_id
         and c.publicado = true
         and c.protegido_senha = false
    )
  );

drop policy if exists "Membros inserem linha_tempo" on public.linha_tempo_itens;
create policy "Membros inserem linha_tempo"
  on public.linha_tempo_itens for insert to authenticated
  with check (private.eh_membro_casamento(casamento_id));

drop policy if exists "Membros atualizam linha_tempo" on public.linha_tempo_itens;
create policy "Membros atualizam linha_tempo"
  on public.linha_tempo_itens for update to authenticated
  using (private.eh_membro_casamento(casamento_id))
  with check (private.eh_membro_casamento(casamento_id));

drop policy if exists "Membros removem linha_tempo" on public.linha_tempo_itens;
create policy "Membros removem linha_tempo"
  on public.linha_tempo_itens for delete to authenticated
  using (private.eh_membro_casamento(casamento_id));

-- 3. Álbum colaborativo (fotos enviadas por convidados, com moderação)
create table if not exists public.fotos_convidados (
  id uuid primary key default gen_random_uuid(),
  casamento_id uuid not null references public.casamentos (id) on delete cascade,
  nome_convidado text not null,
  legenda text not null default '',
  url text not null,
  storage_path text not null default '',
  tamanho_bytes integer not null default 0 check (tamanho_bytes >= 0 and tamanho_bytes <= 2097152),
  status text not null default 'pendente' check (status in ('pendente', 'aprovado', 'rejeitado')),
  criado_em timestamptz not null default now()
);

create index if not exists idx_fotos_convidados_casamento_status
  on public.fotos_convidados (casamento_id, status, criado_em desc);

alter table public.fotos_convidados enable row level security;

drop policy if exists "Leitura aprovadas ou membro fotos_convidados" on public.fotos_convidados;
create policy "Leitura aprovadas ou membro fotos_convidados"
  on public.fotos_convidados for select to anon, authenticated
  using (
    private.eh_membro_casamento(casamento_id)
    or (
      status = 'aprovado'
      and exists (
        select 1 from public.casamentos c
         where c.id = casamento_id
           and c.publicado = true
           and c.protegido_senha = false
      )
    )
  );

drop policy if exists "Membros inserem fotos_convidados" on public.fotos_convidados;
create policy "Membros inserem fotos_convidados"
  on public.fotos_convidados for insert to authenticated
  with check (private.eh_membro_casamento(casamento_id));

drop policy if exists "Membros atualizam fotos_convidados" on public.fotos_convidados;
create policy "Membros atualizam fotos_convidados"
  on public.fotos_convidados for update to authenticated
  using (private.eh_membro_casamento(casamento_id))
  with check (private.eh_membro_casamento(casamento_id));

drop policy if exists "Membros removem fotos_convidados" on public.fotos_convidados;
create policy "Membros removem fotos_convidados"
  on public.fotos_convidados for delete to authenticated
  using (private.eh_membro_casamento(casamento_id));

-- Helper para validar upload no bucket album-convidados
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
  );
end;
$$;

-- Bucket dedicado para fotos de convidados (limite 1,5 MB, apenas imagens)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'album-convidados',
  'album-convidados',
  true,
  1572864,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Convidados enviam fotos para album ativo" on storage.objects;
create policy "Convidados enviam fotos para album ativo"
  on storage.objects for insert to anon, authenticated
  with check (
    bucket_id = 'album-convidados'
    and private.casamento_aceita_album((storage.foldername(name))[1])
  );

drop policy if exists "Membros visualizam fotos do album-convidados" on storage.objects;
create policy "Membros visualizam fotos do album-convidados"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'album-convidados'
    and (storage.foldername(name))[1] ~* '^[0-9a-f-]{36}$'
    and private.eh_membro_casamento(((storage.foldername(name))[1])::uuid)
  );

drop policy if exists "Membros removem fotos do album-convidados" on storage.objects;
create policy "Membros removem fotos do album-convidados"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'album-convidados'
    and (storage.foldername(name))[1] ~* '^[0-9a-f-]{36}$'
    and private.eh_membro_casamento(((storage.foldername(name))[1])::uuid)
  );

-- RPC pública para registrar foto de convidado (sempre entra como 'pendente')
create or replace function public.enviar_foto_convidado_publica(
  p_casamento_id uuid,
  p_nome_convidado text,
  p_url text,
  p_legenda text default '',
  p_storage_path text default '',
  p_tamanho_bytes integer default 0,
  p_senha text default null
)
returns public.fotos_convidados
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_casamento public.casamentos%rowtype;
  v_total integer;
  v_row public.fotos_convidados%rowtype;
begin
  select * into v_casamento from public.casamentos where id = p_casamento_id;
  if not found or (not v_casamento.publicado and not private.eh_membro_casamento(p_casamento_id)) then
    raise exception 'Casamento não encontrado.';
  end if;

  if not v_casamento.album_colaborativo_ativo then
    raise exception 'O álbum colaborativo está desativado para este casamento.';
  end if;

  if not private.eh_membro_casamento(p_casamento_id)
     and not private.verificar_senha_casamento(p_casamento_id, p_senha) then
    raise exception 'Senha do site inválida.';
  end if;

  if length(btrim(coalesce(p_nome_convidado, ''))) < 1 or length(btrim(p_nome_convidado)) > 120 then
    raise exception 'Informe seu nome.';
  end if;

  if length(btrim(coalesce(p_url, ''))) < 8 then
    raise exception 'URL da foto inválida.';
  end if;

  if coalesce(p_tamanho_bytes, 0) < 0 or coalesce(p_tamanho_bytes, 0) > 2097152 then
    raise exception 'A foto excede o limite permitido de 2 MB.';
  end if;

  select count(*) into v_total from public.fotos_convidados where casamento_id = p_casamento_id;
  if v_total >= 150 then
    raise exception 'Limite de fotos do álbum colaborativo atingido para este casamento.';
  end if;

  insert into public.fotos_convidados (
    casamento_id, nome_convidado, legenda, url, storage_path, tamanho_bytes, status
  )
  values (
    p_casamento_id,
    btrim(p_nome_convidado),
    left(btrim(coalesce(p_legenda, '')), 280),
    btrim(p_url),
    btrim(coalesce(p_storage_path, '')),
    coalesce(p_tamanho_bytes, 0),
    'pendente'
  )
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.enviar_foto_convidado_publica(uuid, text, text, text, text, integer, text) from public;
grant execute on function public.enviar_foto_convidado_publica(uuid, text, text, text, text, integer, text) to anon, authenticated;

-- 4. Gravata digital via PIX
create table if not exists public.gravata_contribuicoes (
  id uuid primary key default gen_random_uuid(),
  casamento_id uuid not null references public.casamentos (id) on delete cascade,
  nome_convidado text not null,
  valor numeric(10, 2) not null check (valor > 0 and valor <= 50000),
  mensagem text not null default '',
  contato_convidado text not null default '',
  status text not null default 'informado' check (status in ('informado', 'confirmado')),
  criado_em timestamptz not null default now()
);

create index if not exists idx_gravata_casamento_criado
  on public.gravata_contribuicoes (casamento_id, criado_em desc);

alter table public.gravata_contribuicoes enable row level security;

drop policy if exists "Leitura publica ou membro gravata" on public.gravata_contribuicoes;
create policy "Leitura publica ou membro gravata"
  on public.gravata_contribuicoes for select to anon, authenticated
  using (
    private.eh_membro_casamento(casamento_id)
    or exists (
      select 1 from public.casamentos c
       where c.id = casamento_id
         and c.publicado = true
         and c.protegido_senha = false
    )
  );

drop policy if exists "Membros inserem gravata" on public.gravata_contribuicoes;
create policy "Membros inserem gravata"
  on public.gravata_contribuicoes for insert to authenticated
  with check (private.eh_membro_casamento(casamento_id));

drop policy if exists "Membros atualizam gravata" on public.gravata_contribuicoes;
create policy "Membros atualizam gravata"
  on public.gravata_contribuicoes for update to authenticated
  using (private.eh_membro_casamento(casamento_id))
  with check (private.eh_membro_casamento(casamento_id));

drop policy if exists "Membros removem gravata" on public.gravata_contribuicoes;
create policy "Membros removem gravata"
  on public.gravata_contribuicoes for delete to authenticated
  using (private.eh_membro_casamento(casamento_id));

create or replace function public.enviar_gravata_publica(
  p_casamento_id uuid,
  p_nome_convidado text,
  p_valor numeric,
  p_mensagem text default '',
  p_contato_convidado text default '',
  p_senha text default null
)
returns public.gravata_contribuicoes
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_casamento public.casamentos%rowtype;
  v_row public.gravata_contribuicoes%rowtype;
begin
  select * into v_casamento from public.casamentos where id = p_casamento_id;
  if not found or (not v_casamento.publicado and not private.eh_membro_casamento(p_casamento_id)) then
    raise exception 'Casamento não encontrado.';
  end if;

  if not v_casamento.gravata_ativa then
    raise exception 'A gravata digital está desativada para este casamento.';
  end if;

  if not private.eh_membro_casamento(p_casamento_id)
     and not private.verificar_senha_casamento(p_casamento_id, p_senha) then
    raise exception 'Senha do site inválida.';
  end if;

  if length(btrim(coalesce(p_nome_convidado, ''))) < 1 or length(btrim(p_nome_convidado)) > 120 then
    raise exception 'Informe seu nome.';
  end if;

  if coalesce(p_valor, 0) <= 0 or p_valor > 50000 then
    raise exception 'Informe um valor válido para a gravata.';
  end if;

  insert into public.gravata_contribuicoes (
    casamento_id, nome_convidado, valor, mensagem, contato_convidado, status
  )
  values (
    p_casamento_id,
    btrim(p_nome_convidado),
    p_valor,
    left(btrim(coalesce(p_mensagem, '')), 280),
    left(btrim(coalesce(p_contato_convidado, '')), 120),
    'informado'
  )
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.enviar_gravata_publica(uuid, text, numeric, text, text, text) from public;
grant execute on function public.enviar_gravata_publica(uuid, text, numeric, text, text, text) to anon, authenticated;

-- 5. Diretório de fornecedores e assessorias com avaliações
create table if not exists public.fornecedores (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  categoria text not null
    check (categoria in ('assessoria', 'fotografia', 'buffet', 'espaco', 'decoracao', 'musica', 'vestido', 'doces', 'outro')),
  cidade text not null,
  estado text not null default '',
  faixa_preco text not null default '$$' check (faixa_preco in ('$', '$$', '$$$', '$$$$')),
  descricao text not null default '',
  site_url text not null default '',
  whatsapp text not null default '',
  instagram text not null default '',
  foto_url text not null default '',
  eh_exemplo boolean not null default false,
  criado_por uuid references public.perfis (id) on delete set null,
  criado_em timestamptz not null default now()
);

create index if not exists idx_fornecedores_categoria_cidade
  on public.fornecedores (categoria, cidade);

create index if not exists idx_fornecedores_criado_por
  on public.fornecedores (criado_por);

alter table public.fornecedores enable row level security;

drop policy if exists "Leitura publica fornecedores" on public.fornecedores;
create policy "Leitura publica fornecedores"
  on public.fornecedores for select to anon, authenticated
  using (true);

drop policy if exists "Autenticados cadastram fornecedores" on public.fornecedores;
create policy "Autenticados cadastram fornecedores"
  on public.fornecedores for insert to authenticated
  with check (criado_por = (select auth.uid()) and eh_exemplo = false);

drop policy if exists "Criador atualiza fornecedor" on public.fornecedores;
create policy "Criador atualiza fornecedor"
  on public.fornecedores for update to authenticated
  using (criado_por = (select auth.uid()))
  with check (criado_por = (select auth.uid()) and eh_exemplo = false);

drop policy if exists "Criador remove fornecedor" on public.fornecedores;
create policy "Criador remove fornecedor"
  on public.fornecedores for delete to authenticated
  using (criado_por = (select auth.uid()));

create table if not exists public.avaliacoes_fornecedores (
  id uuid primary key default gen_random_uuid(),
  fornecedor_id uuid not null references public.fornecedores (id) on delete cascade,
  autor_nome text not null,
  nota integer not null check (nota between 1 and 5),
  comentario text not null default '',
  criado_por uuid references public.perfis (id) on delete set null,
  criado_em timestamptz not null default now()
);

create index if not exists idx_avaliacoes_fornecedor
  on public.avaliacoes_fornecedores (fornecedor_id, criado_em desc);

create index if not exists idx_avaliacoes_criado_por
  on public.avaliacoes_fornecedores (criado_por);

alter table public.avaliacoes_fornecedores enable row level security;

drop policy if exists "Leitura publica avaliacoes_fornecedores" on public.avaliacoes_fornecedores;
create policy "Leitura publica avaliacoes_fornecedores"
  on public.avaliacoes_fornecedores for select to anon, authenticated
  using (true);

drop policy if exists "Autenticados avaliam fornecedores" on public.avaliacoes_fornecedores;
create policy "Autenticados avaliam fornecedores"
  on public.avaliacoes_fornecedores for insert to authenticated
  with check (criado_por = (select auth.uid()));

drop policy if exists "Autor atualiza avaliacao" on public.avaliacoes_fornecedores;
create policy "Autor atualiza avaliacao"
  on public.avaliacoes_fornecedores for update to authenticated
  using (criado_por = (select auth.uid()))
  with check (criado_por = (select auth.uid()));

drop policy if exists "Autor remove avaliacao" on public.avaliacoes_fornecedores;
create policy "Autor remove avaliacao"
  on public.avaliacoes_fornecedores for delete to authenticated
  using (criado_por = (select auth.uid()));

-- 6. Atualizar desbloquear_casamento para incluir linha_tempo, fotos_convidados (aprovadas) e gravata_contribuicoes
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
    ), '[]'::jsonb),
    'linha_tempo', coalesce((
      select jsonb_agg(to_jsonb(lt) order by lt.ordem asc, lt.hora asc)
        from public.linha_tempo_itens lt where lt.casamento_id = v_casamento.id
    ), '[]'::jsonb),
    'fotos_convidados', coalesce((
      select jsonb_agg(to_jsonb(fc) order by fc.criado_em desc)
        from public.fotos_convidados fc where fc.casamento_id = v_casamento.id and fc.status = 'aprovado'
    ), '[]'::jsonb),
    'gravata_contribuicoes', coalesce((
      select jsonb_agg(to_jsonb(gc) order by gc.criado_em desc)
        from public.gravata_contribuicoes gc where gc.casamento_id = v_casamento.id
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.desbloquear_casamento(text, text) from public;
grant execute on function public.desbloquear_casamento(text, text) to anon, authenticated;

-- 7. Seed de fornecedores fictícios de exemplo (nenhuma empresa real)
insert into public.fornecedores (id, nome, categoria, cidade, estado, faixa_preco, descricao, foto_url, eh_exemplo)
values
  ('10000000-0000-4000-8000-000000000001', 'Aurora Cerimonial & Assessoria (Exemplo)', 'assessoria', 'São Paulo', 'SP', '$$$', 'Assessoria completa e do dia para casamentos ao ar livre e mini weddings. Cadastro fictício apenas para demonstração da plataforma.', 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=900&q=80', true),
  ('10000000-0000-4000-8000-000000000002', 'Luz & Afeto Fotografia (Exemplo)', 'fotografia', 'Rio de Janeiro', 'RJ', '$$', 'Fotografia documental e ensaio pré-wedding com entrega digital em alta resolução. Cadastro fictício para demonstração.', 'https://images.unsplash.com/photo-1537633552985-df8429e8048b?auto=format&fit=crop&w=900&q=80', true),
  ('10000000-0000-4000-8000-000000000003', 'Villa das Oliveiras Espaço (Exemplo)', 'espaco', 'Campinas', 'SP', '$$$', 'Fazenda com jardim para cerimônia ao pôr do sol e salão climatizado para até 220 convidados. Cadastro fictício para demonstração.', 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=900&q=80', true),
  ('10000000-0000-4000-8000-000000000004', 'Mesa Afetiva Gastronomia (Exemplo)', 'buffet', 'Belo Horizonte', 'MG', '$$', 'Cardápios contemporâneos, ilhas gastronômicas e opções vegetarianas personalizadas. Cadastro fictício para demonstração.', 'https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=900&q=80', true),
  ('10000000-0000-4000-8000-000000000005', 'Jardim Botânico Floral Design (Exemplo)', 'decoracao', 'Curitiba', 'PR', '$$', 'Arranjos sazonais, buquês autorais e cenografia sustentável para cerimônia e recepção. Cadastro fictício para demonstração.', 'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=900&q=80', true),
  ('10000000-0000-4000-8000-000000000006', 'Orquestra & DJ Harmonia (Exemplo)', 'musica', 'Fortaleza', 'CE', '$$', 'Quarteto de cordas para cerimônia e pista animada com DJ e iluminação cênica. Cadastro fictício para demonstração.', 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=900&q=80', true),
  ('10000000-0000-4000-8000-000000000007', 'Ateliê Seda & Renda (Exemplo)', 'vestido', 'Porto Alegre', 'RS', '$$$', 'Vestidos sob medida, alfaiataria para noivos e consultoria de estilo para o grande dia. Cadastro fictício para demonstração.', 'https://images.unsplash.com/photo-1594552072238-b8a33785b261?auto=format&fit=crop&w=900&q=80', true),
  ('10000000-0000-4000-8000-000000000008', 'Confeitaria Bem-Casado & Cia (Exemplo)', 'doces', 'Salvador', 'BA', '$', 'Bolos artísticos, doces finos e bem-casados embalados sob medida. Cadastro fictício para demonstração.', 'https://images.unsplash.com/photo-1535254973040-607b474cb50d?auto=format&fit=crop&w=900&q=80', true)
on conflict (id) do nothing;

insert into public.avaliacoes_fornecedores (id, fornecedor_id, autor_nome, nota, comentario)
values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Casal Exemplo (SP)', 5, 'Organização impecável do começo ao fim, cronograma pontual e equipe acolhedora. (Avaliação ilustrativa)'),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', 'Casal Exemplo (RJ)', 5, 'Fotos espontâneas lindas e entrega super rápida das prévias no dia seguinte! (Avaliação ilustrativa)'),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000003', 'Casal Exemplo (Campinas)', 4, 'Lugar encantador no pôr do sol e ótimo estacionamento para os convidados. (Avaliação ilustrativa)'),
  ('20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000004', 'Casal Exemplo (BH)', 5, 'Todos os convidados elogiaram o jantar e o serviço de volante. (Avaliação ilustrativa)')
on conflict (id) do nothing;

-- ============================================================
-- Fase 5 — migrações aplicadas (ver supabase/migrations/2026122913*)
-- ============================================================

-- >>> supabase/migrations/20261229130000_fase_5_parte1.sql
-- Fase 5 — Estabilização, acesso e privacidade
-- LGPD (aceite de termos, exclusão de conta), anti-spam (limites de frequência),
-- moderação da plataforma (administradores, denúncias, ocultação) e uso do plano gratuito.

-- ============================================================
-- 1. Colunas novas
-- ============================================================
alter table public.perfis add column if not exists termos_aceitos_em timestamptz;
alter table public.perfis add column if not exists termos_versao text;

alter table public.casamentos add column if not exists oculto_moderacao boolean not null default false;
alter table public.recados add column if not exists oculto_plataforma boolean not null default false;
alter table public.fotos_convidados add column if not exists oculto_plataforma boolean not null default false;
alter table public.fornecedores add column if not exists oculto_moderacao boolean not null default false;
alter table public.avaliacoes_fornecedores add column if not exists oculto_moderacao boolean not null default false;

-- Registra o aceite dos termos informado no cadastro (metadados do usuário).
create or replace function private.criar_perfil_novo_usuario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfis (id, nome, termos_aceitos_em, termos_versao)
  values (
    new.id,
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'nome'), ''), 'Casal'),
    case when (new.raw_user_meta_data ->> 'termos_aceitos_em') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}'
         then (new.raw_user_meta_data ->> 'termos_aceitos_em')::timestamptz end,
    left(nullif(new.raw_user_meta_data ->> 'termos_versao', ''), 40)
  )
  on conflict (id) do nothing;
  return new;
exception when others then
  insert into public.perfis (id, nome)
  values (new.id, coalesce(nullif(btrim(new.raw_user_meta_data ->> 'nome'), ''), 'Casal'))
  on conflict (id) do nothing;
  return new;
end;
$$;

-- ============================================================
-- 2. Administração da plataforma e moderação
-- ============================================================
create table if not exists public.administradores_plataforma (
  user_id uuid primary key references auth.users(id) on delete cascade,
  observacao text not null default '',
  criado_em timestamptz not null default now()
);
alter table public.administradores_plataforma enable row level security;
revoke all on public.administradores_plataforma from anon, authenticated;
grant select on public.administradores_plataforma to authenticated;
grant all on public.administradores_plataforma to service_role;

create or replace function private.eh_admin_plataforma()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.administradores_plataforma a
     where a.user_id = (select auth.uid())
  );
$$;
revoke all on function private.eh_admin_plataforma() from public;
grant execute on function private.eh_admin_plataforma() to anon, authenticated, service_role;

drop policy if exists "Usuario ve se e admin da plataforma" on public.administradores_plataforma;
create policy "Usuario ve se e admin da plataforma" on public.administradores_plataforma
  for select to authenticated
  using (user_id = (select auth.uid()));

create table if not exists public.denuncias (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('casamento', 'recado', 'foto_convidado', 'fornecedor', 'avaliacao')),
  alvo_id uuid not null,
  casamento_id uuid references public.casamentos(id) on delete cascade,
  motivo text not null check (motivo in ('spam', 'conteudo_ofensivo', 'dados_pessoais', 'fraude', 'direitos_autorais', 'outro')),
  detalhes text not null default '' check (length(detalhes) <= 1000),
  contato_denunciante text not null default '' check (length(contato_denunciante) <= 200),
  status text not null default 'pendente' check (status in ('pendente', 'resolvida', 'descartada')),
  resolucao text not null default '' check (length(resolucao) <= 1000),
  resolvida_por uuid references auth.users(id) on delete set null,
  resolvida_em timestamptz,
  criado_em timestamptz not null default now()
);
create index if not exists idx_denuncias_status on public.denuncias (status, criado_em desc);
create index if not exists idx_denuncias_alvo on public.denuncias (tipo, alvo_id);
create index if not exists idx_denuncias_casamento on public.denuncias (casamento_id);
create index if not exists idx_denuncias_resolvida_por on public.denuncias (resolvida_por);
alter table public.denuncias enable row level security;
revoke all on public.denuncias from anon, authenticated;
grant select on public.denuncias to authenticated;
grant all on public.denuncias to service_role;

drop policy if exists "Admins da plataforma leem denuncias" on public.denuncias;
create policy "Admins da plataforma leem denuncias" on public.denuncias
  for select to authenticated
  using (private.eh_admin_plataforma());

create table if not exists public.moderacao_log (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references auth.users(id) on delete set null,
  acao text not null check (length(acao) <= 60),
  tipo text not null check (length(tipo) <= 40),
  alvo_id uuid,
  detalhes text not null default '' check (length(detalhes) <= 1000),
  criado_em timestamptz not null default now()
);
create index if not exists idx_moderacao_log_criado on public.moderacao_log (criado_em desc);
create index if not exists idx_moderacao_log_admin on public.moderacao_log (admin_id);
alter table public.moderacao_log enable row level security;
revoke all on public.moderacao_log from anon, authenticated;
grant select on public.moderacao_log to authenticated;
grant all on public.moderacao_log to service_role;

drop policy if exists "Admins da plataforma leem log" on public.moderacao_log;
create policy "Admins da plataforma leem log" on public.moderacao_log
  for select to authenticated
  using (private.eh_admin_plataforma());

-- Impede que o próprio casal/autor reverta uma ocultação feita pela plataforma.
create or replace function private.proteger_moderacao_plataforma()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if private.eh_admin_plataforma() then
    return new;
  end if;
  if tg_table_name = 'casamentos' then
    if new.oculto_moderacao is distinct from old.oculto_moderacao then
      raise exception 'Somente a moderação da plataforma pode alterar esta ocultação.';
    end if;
    if old.oculto_moderacao and new.publicado then
      raise exception 'Este site foi despublicado pela moderação da plataforma.';
    end if;
  elsif tg_table_name in ('recados', 'fotos_convidados') then
    if new.oculto_plataforma is distinct from old.oculto_plataforma then
      raise exception 'Somente a moderação da plataforma pode alterar esta ocultação.';
    end if;
    if old.oculto_plataforma and tg_table_name = 'recados' and new.status = 'aprovado' then
      raise exception 'Este recado foi ocultado pela moderação da plataforma.';
    end if;
    if old.oculto_plataforma and tg_table_name = 'fotos_convidados' and new.status = 'aprovado' then
      raise exception 'Esta foto foi ocultada pela moderação da plataforma.';
    end if;
  elsif tg_table_name in ('fornecedores', 'avaliacoes_fornecedores') then
    if new.oculto_moderacao is distinct from old.oculto_moderacao then
      raise exception 'Somente a moderação da plataforma pode alterar esta ocultação.';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.proteger_moderacao_plataforma() from public;

drop trigger if exists trg_proteger_moderacao_casamentos on public.casamentos;
create trigger trg_proteger_moderacao_casamentos before update on public.casamentos
  for each row execute function private.proteger_moderacao_plataforma();
drop trigger if exists trg_proteger_moderacao_recados on public.recados;
create trigger trg_proteger_moderacao_recados before update on public.recados
  for each row execute function private.proteger_moderacao_plataforma();
drop trigger if exists trg_proteger_moderacao_fotos_convidados on public.fotos_convidados;
create trigger trg_proteger_moderacao_fotos_convidados before update on public.fotos_convidados
  for each row execute function private.proteger_moderacao_plataforma();
drop trigger if exists trg_proteger_moderacao_fornecedores on public.fornecedores;
create trigger trg_proteger_moderacao_fornecedores before update on public.fornecedores
  for each row execute function private.proteger_moderacao_plataforma();
drop trigger if exists trg_proteger_moderacao_avaliacoes on public.avaliacoes_fornecedores;
create trigger trg_proteger_moderacao_avaliacoes before update on public.avaliacoes_fornecedores
  for each row execute function private.proteger_moderacao_plataforma();

-- Leitura pública respeita ocultações da plataforma.
drop policy if exists "Publico le recados aprovados" on public.recados;
create policy "Publico le recados aprovados" on public.recados for select to anon
  using (
    status = 'aprovado' and oculto_plataforma = false and exists (
      select 1 from public.casamentos c
       where c.id = recados.casamento_id and c.publicado = true and c.protegido_senha = false
    )
  );

drop policy if exists "Casais leem recados" on public.recados;
create policy "Casais leem recados" on public.recados for select to authenticated
  using (
    private.eh_membro_casamento(casamento_id) or (
      status = 'aprovado' and oculto_plataforma = false and exists (
        select 1 from public.casamentos c
         where c.id = recados.casamento_id and c.publicado = true and c.protegido_senha = false
      )
    )
  );

drop policy if exists "Leitura aprovadas ou membro fotos_convidados" on public.fotos_convidados;
create policy "Leitura aprovadas ou membro fotos_convidados" on public.fotos_convidados for select to anon, authenticated
  using (
    private.eh_membro_casamento(casamento_id) or (
      status = 'aprovado' and oculto_plataforma = false and exists (
        select 1 from public.casamentos c
         where c.id = fotos_convidados.casamento_id and c.publicado = true and c.protegido_senha = false
      )
    )
  );

drop policy if exists "Leitura publica fornecedores" on public.fornecedores;
create policy "Leitura publica fornecedores" on public.fornecedores for select to anon, authenticated
  using (oculto_moderacao = false or criado_por = (select auth.uid()) or private.eh_admin_plataforma());

drop policy if exists "Leitura publica avaliacoes_fornecedores" on public.avaliacoes_fornecedores;
create policy "Leitura publica avaliacoes_fornecedores" on public.avaliacoes_fornecedores for select to anon, authenticated
  using (oculto_moderacao = false or criado_por = (select auth.uid()) or private.eh_admin_plataforma());

-- >>> supabase/migrations/20261229130100_fase_5_parte2.sql
-- Fase 5 (parte 2): limites de frequência, denúncias, moderação, exclusão de conta e uso.

-- ============================================================
-- 3. Limites de frequência (anti-spam)
-- ============================================================
create table if not exists private.limites_taxa (
  chave text primary key,
  janela_inicio timestamptz not null default now(),
  contador integer not null default 0
);
alter table private.limites_taxa enable row level security;
revoke all on private.limites_taxa from anon, authenticated;

create or replace function private.hash_ip_requisicao()
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_headers json;
  v_ip text;
begin
  begin
    v_headers := nullif(current_setting('request.headers', true), '')::json;
  exception when others then
    v_headers := null;
  end;
  v_ip := coalesce(
    nullif(btrim(v_headers ->> 'cf-connecting-ip'), ''),
    nullif(btrim(split_part(coalesce(v_headers ->> 'x-forwarded-for', ''), ',', 1)), ''),
    nullif(btrim(v_headers ->> 'x-real-ip'), ''),
    'desconhecido'
  );
  -- Guarda apenas um hash (pseudonimização); o IP em si nunca é armazenado.
  return encode(extensions.digest('nosso-sim:' || v_ip, 'sha256'), 'hex');
end;
$$;
revoke all on function private.hash_ip_requisicao() from public;

-- Incrementa o contador da chave na janela e lança erro quando passa do limite.
create or replace function private.consumir_limite(p_chave text, p_max integer, p_janela interval)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_contador integer;
begin
  insert into private.limites_taxa as l (chave, janela_inicio, contador)
  values (p_chave, now(), 1)
  on conflict (chave) do update
    set contador = case when l.janela_inicio + p_janela < now() then 1 else l.contador + 1 end,
        janela_inicio = case when l.janela_inicio + p_janela < now() then now() else l.janela_inicio end
  returning contador into v_contador;

  if v_contador > p_max then
    raise exception 'Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.'
      using errcode = 'P0429';
  end if;

  -- limpeza oportunista de janelas antigas
  if random() < 0.02 then
    delete from private.limites_taxa where janela_inicio < now() - interval '2 days';
  end if;
end;
$$;
revoke all on function private.consumir_limite(text, integer, interval) from public;

-- Limite por IP + casamento e limite global por casamento.
create or replace function private.limitar_envio_publico(p_acao text, p_casamento uuid, p_max_ip integer, p_max_casamento integer, p_janela interval)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- membros do casal não são limitados (lançamentos manuais no painel)
  if p_casamento is not null and private.eh_membro_casamento(p_casamento) then
    return;
  end if;
  perform private.consumir_limite(p_acao || ':ip:' || coalesce(p_casamento::text, '-') || ':' || private.hash_ip_requisicao(), p_max_ip, p_janela);
  if p_casamento is not null then
    perform private.consumir_limite(p_acao || ':casamento:' || p_casamento::text, p_max_casamento, p_janela);
  end if;
end;
$$;
revoke all on function private.limitar_envio_publico(text, uuid, integer, integer, interval) from public;

create or replace function private.trg_limite_envio_publico()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_table_name = 'confirmacoes' then
    perform private.limitar_envio_publico('rsvp', new.casamento_id, 10, 300, interval '10 minutes');
    if length(coalesce(new.contato, '')) > 200 or length(coalesce(new.observacoes, '')) > 2000 then
      raise exception 'Texto longo demais.';
    end if;
    if length(coalesce(new.respostas_extras::text, '')) > 4000 then
      raise exception 'Respostas extras longas demais.';
    end if;
  elsif tg_table_name = 'recados' then
    perform private.limitar_envio_publico('recado', new.casamento_id, 5, 200, interval '10 minutes');
  elsif tg_table_name = 'contribuicoes' then
    perform private.limitar_envio_publico('presente', new.casamento_id, 10, 300, interval '10 minutes');
    if length(coalesce(new.mensagem, '')) > 1000 or length(coalesce(new.contato_convidado, '')) > 200
       or length(coalesce(new.nome_presente, '')) > 200 then
      raise exception 'Texto longo demais.';
    end if;
    if coalesce(new.valor, 0) > 1000000 or coalesce(new.valor_extra, 0) > 1000000 then
      raise exception 'Valor inválido.';
    end if;
  elsif tg_table_name = 'gravata_contribuicoes' then
    perform private.limitar_envio_publico('gravata', new.casamento_id, 10, 300, interval '10 minutes');
  elsif tg_table_name = 'enquete_votos' then
    perform private.limitar_envio_publico('voto', new.casamento_id, 30, 2000, interval '10 minutes');
  elsif tg_table_name = 'fotos_convidados' then
    perform private.limitar_envio_publico('foto', new.casamento_id, 20, 300, interval '1 hour');
  elsif tg_table_name = 'avaliacoes_fornecedores' then
    perform private.consumir_limite('avaliacao:usuario:' || coalesce(new.criado_por::text, private.hash_ip_requisicao()), 10, interval '1 hour');
    if length(coalesce(new.comentario, '')) > 1000 or length(coalesce(new.autor_nome, '')) > 120 then
      raise exception 'Texto longo demais.';
    end if;
  elsif tg_table_name = 'fornecedores' then
    perform private.consumir_limite('fornecedor:usuario:' || coalesce(new.criado_por::text, private.hash_ip_requisicao()), 5, interval '1 day');
  end if;
  return new;
end;
$$;
revoke all on function private.trg_limite_envio_publico() from public;

do $$
declare
  t text;
begin
  foreach t in array array['confirmacoes','recados','contribuicoes','gravata_contribuicoes','enquete_votos','fotos_convidados','avaliacoes_fornecedores','fornecedores']
  loop
    execute format('drop trigger if exists trg_limite_envio on public.%I', t);
    execute format('create trigger trg_limite_envio before insert on public.%I for each row execute function private.trg_limite_envio_publico()', t);
  end loop;
end;
$$;

-- Limite de uploads no álbum por casamento (evita encher o armazenamento gratuito).
create or replace function private.trg_limite_upload_album()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pasta text := (storage.foldername(new.name))[1];
  v_total integer;
begin
  if new.bucket_id <> 'album-convidados' then
    return new;
  end if;
  perform private.consumir_limite('upload:ip:' || coalesce(v_pasta, '-') || ':' || private.hash_ip_requisicao(), 30, interval '1 hour');
  select count(*) into v_total from storage.objects o
   where o.bucket_id = 'album-convidados' and (storage.foldername(o.name))[1] = v_pasta;
  if v_total >= 200 then
    raise exception 'Limite de arquivos do álbum atingido para este casamento.';
  end if;
  return new;
end;
$$;
revoke all on function private.trg_limite_upload_album() from public;
drop trigger if exists trg_limite_upload_album on storage.objects;
create trigger trg_limite_upload_album before insert on storage.objects
  for each row execute function private.trg_limite_upload_album();

-- Senha do site: limita tentativas por IP e por casamento (proteção contra força bruta).
create or replace function private.verificar_senha_com_limite(p_casamento_id uuid, p_senha text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ok boolean;
begin
  if private.eh_membro_casamento(p_casamento_id) then
    return true;
  end if;
  if not exists (select 1 from private.casamento_senhas s where s.casamento_id = p_casamento_id) then
    return true; -- site sem senha
  end if;
  v_ok := private.verificar_senha_casamento(p_casamento_id, p_senha);
  if not v_ok then
    perform private.consumir_limite('senha:ip:' || p_casamento_id::text || ':' || private.hash_ip_requisicao(), 10, interval '15 minutes');
    perform private.consumir_limite('senha:casamento:' || p_casamento_id::text, 150, interval '15 minutes');
  end if;
  return v_ok;
end;
$$;
revoke all on function private.verificar_senha_com_limite(uuid, text) from public;

-- >>> supabase/migrations/20261229130200_fase_5_parte3.sql
-- Fase 5 (parte 3): aplica limite de tentativas de senha nas funções públicas e oculta conteúdo moderado.

do $$
declare
  f record;
  v_def text;
begin
  for f in
    select p.oid
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and p.proname in (
         'desbloquear_casamento', 'buscar_convidado_rsvp', 'enviar_confirmacao_rsvp',
         'enviar_recado_publico', 'enviar_contribuicao_publica', 'enviar_foto_convidado_publica',
         'enviar_gravata_publica', 'votar_enquete_publica'
       )
  loop
    v_def := pg_get_functiondef(f.oid);
    v_def := replace(v_def, 'private.verificar_senha_casamento(', 'private.verificar_senha_com_limite(');
    execute v_def;
  end loop;
end;
$$;

-- Conteúdo ocultado pela plataforma não volta no pacote de site com senha.
do $$
declare
  v_def text := pg_get_functiondef('public.desbloquear_casamento(text,text)'::regprocedure);
begin
  v_def := replace(v_def,
    'where r.casamento_id = v_casamento.id and r.status = ''aprovado''',
    'where r.casamento_id = v_casamento.id and r.status = ''aprovado'' and r.oculto_plataforma = false');
  v_def := replace(v_def,
    'where fc.casamento_id = v_casamento.id and fc.status = ''aprovado''',
    'where fc.casamento_id = v_casamento.id and fc.status = ''aprovado'' and fc.oculto_plataforma = false');
  execute v_def;
end;
$$;


-- Visitas: limita inflar contadores.
create or replace function public.registrar_visita_casamento(p_casamento_id uuid, p_pagina text default 'inicio')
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

  begin
    perform private.consumir_limite('visita:ip:' || p_casamento_id::text || ':' || private.hash_ip_requisicao(), 120, interval '10 minutes');
  exception when sqlstate 'P0429' then
    select coalesce(sum(visitas), 0)::integer into v_total
      from public.visitas_site where casamento_id = p_casamento_id;
    return v_total;
  end;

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

-- >>> supabase/migrations/20261229130300_fase_5_parte4.sql
-- Fase 5 (parte 4): denúncias públicas, moderação da plataforma, exclusão de conta (LGPD) e uso do plano.

-- Limite de consultas à lista de convidados.
do $$
declare
  v_def text := pg_get_functiondef('public.buscar_convidado_rsvp(uuid,text,text)'::regprocedure);
begin
  if position('private.limitar_envio_publico(''busca_convidado''' in v_def) = 0 then
    v_def := replace(v_def,
      'return query',
      'perform private.limitar_envio_publico(''busca_convidado'', p_casamento_id, 30, 1500, interval ''10 minutes'');' || chr(10) || '  return query');
    execute v_def;
  end if;
end;
$$;

-- ============================================================
-- 4. Denúncias
-- ============================================================
create or replace function public.enviar_denuncia_publica(
  p_tipo text,
  p_alvo_id uuid,
  p_motivo text,
  p_detalhes text default '',
  p_contato text default '',
  p_casamento_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_casamento uuid := p_casamento_id;
  v_existe boolean := false;
begin
  if p_tipo not in ('casamento', 'recado', 'foto_convidado', 'fornecedor', 'avaliacao') then
    raise exception 'Tipo de denúncia inválido.';
  end if;
  if p_motivo not in ('spam', 'conteudo_ofensivo', 'dados_pessoais', 'fraude', 'direitos_autorais', 'outro') then
    raise exception 'Motivo inválido.';
  end if;
  if p_alvo_id is null then
    raise exception 'Conteúdo denunciado inválido.';
  end if;

  if p_tipo = 'casamento' then
    select true, c.id into v_existe, v_casamento from public.casamentos c where c.id = p_alvo_id;
  elsif p_tipo = 'recado' then
    select true, r.casamento_id into v_existe, v_casamento from public.recados r where r.id = p_alvo_id;
  elsif p_tipo = 'foto_convidado' then
    select true, f.casamento_id into v_existe, v_casamento from public.fotos_convidados f where f.id = p_alvo_id;
  elsif p_tipo = 'fornecedor' then
    select true into v_existe from public.fornecedores f where f.id = p_alvo_id;
    v_casamento := null;
  elsif p_tipo = 'avaliacao' then
    select true into v_existe from public.avaliacoes_fornecedores a where a.id = p_alvo_id;
    v_casamento := null;
  end if;

  if not coalesce(v_existe, false) then
    raise exception 'Conteúdo não encontrado.';
  end if;

  perform private.consumir_limite('denuncia:ip:' || private.hash_ip_requisicao(), 10, interval '1 hour');

  -- evita duplicar a mesma denúncia do mesmo IP em pouco tempo
  if exists (
    select 1 from public.denuncias d
     where d.tipo = p_tipo and d.alvo_id = p_alvo_id and d.status = 'pendente'
       and d.criado_em > now() - interval '1 hour'
       and d.contato_denunciante = left(btrim(coalesce(p_contato, '')), 200)
  ) and btrim(coalesce(p_contato, '')) <> '' then
    return null;
  end if;

  insert into public.denuncias (tipo, alvo_id, casamento_id, motivo, detalhes, contato_denunciante)
  values (
    p_tipo, p_alvo_id, v_casamento, p_motivo,
    left(btrim(coalesce(p_detalhes, '')), 1000),
    left(btrim(coalesce(p_contato, '')), 200)
  )
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.enviar_denuncia_publica(text, uuid, text, text, text, uuid) from public;
grant execute on function public.enviar_denuncia_publica(text, uuid, text, text, text, uuid) to anon, authenticated;

-- ============================================================
-- 5. Painel de moderação
-- ============================================================
create or replace function public.sou_admin_plataforma()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.eh_admin_plataforma();
$$;
revoke all on function public.sou_admin_plataforma() from public;
grant execute on function public.sou_admin_plataforma() to authenticated;

create or replace function public.admin_listar_moderacao()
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

  return jsonb_build_object(
    'denuncias', coalesce((
      select jsonb_agg(to_jsonb(d) order by d.criado_em desc)
        from (select * from public.denuncias order by (status = 'pendente') desc, criado_em desc limit 300) d
    ), '[]'::jsonb),
    'casamentos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'slug', c.slug, 'nome_1', c.nome_1, 'nome_2', c.nome_2,
        'publicado', c.publicado, 'oculto_moderacao', c.oculto_moderacao, 'criado_em', c.criado_em
      ) order by c.criado_em desc)
      from public.casamentos c
      where c.oculto_moderacao or c.id in (select casamento_id from public.denuncias where casamento_id is not null)
    ), '[]'::jsonb),
    'recados', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', r.id, 'casamento_id', r.casamento_id, 'slug', c.slug, 'nome', r.nome,
        'mensagem', left(r.mensagem, 500), 'status', r.status, 'oculto_plataforma', r.oculto_plataforma, 'criado_em', r.criado_em
      ) order by r.criado_em desc)
      from public.recados r join public.casamentos c on c.id = r.casamento_id
      where r.oculto_plataforma or r.id in (select alvo_id from public.denuncias where tipo = 'recado')
    ), '[]'::jsonb),
    'fotos_convidados', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', f.id, 'casamento_id', f.casamento_id, 'slug', c.slug, 'nome_convidado', f.nome_convidado,
        'url', f.url, 'status', f.status, 'oculto_plataforma', f.oculto_plataforma, 'criado_em', f.criado_em
      ) order by f.criado_em desc)
      from public.fotos_convidados f join public.casamentos c on c.id = f.casamento_id
      where f.oculto_plataforma or f.id in (select alvo_id from public.denuncias where tipo = 'foto_convidado')
    ), '[]'::jsonb),
    'fornecedores', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', f.id, 'nome', f.nome, 'categoria', f.categoria, 'cidade', f.cidade,
        'descricao', left(f.descricao, 400), 'eh_exemplo', f.eh_exemplo, 'oculto_moderacao', f.oculto_moderacao, 'criado_em', f.criado_em
      ) order by f.criado_em desc)
      from public.fornecedores f
      where f.oculto_moderacao or f.id in (select alvo_id from public.denuncias where tipo = 'fornecedor')
         or (f.eh_exemplo = false and f.criado_em > now() - interval '30 days')
    ), '[]'::jsonb),
    'avaliacoes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', a.id, 'fornecedor_id', a.fornecedor_id, 'fornecedor_nome', f.nome, 'autor_nome', a.autor_nome,
        'nota', a.nota, 'comentario', left(a.comentario, 500), 'oculto_moderacao', a.oculto_moderacao, 'criado_em', a.criado_em
      ) order by a.criado_em desc)
      from public.avaliacoes_fornecedores a join public.fornecedores f on f.id = a.fornecedor_id
      where a.oculto_moderacao or a.id in (select alvo_id from public.denuncias where tipo = 'avaliacao')
         or a.criado_em > now() - interval '30 days'
    ), '[]'::jsonb),
    'log', coalesce((
      select jsonb_agg(to_jsonb(l) order by l.criado_em desc)
        from (select * from public.moderacao_log order by criado_em desc limit 100) l
    ), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.admin_listar_moderacao() from public;
grant execute on function public.admin_listar_moderacao() to authenticated;

create or replace function public.admin_moderar_conteudo(
  p_tipo text,
  p_alvo_id uuid,
  p_ocultar boolean,
  p_denuncia_id uuid default null,
  p_nota text default ''
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.eh_admin_plataforma() then
    raise exception 'Acesso restrito à moderação da plataforma.';
  end if;

  if p_tipo = 'casamento' then
    update public.casamentos
       set oculto_moderacao = p_ocultar,
           publicado = case when p_ocultar then false else publicado end
     where id = p_alvo_id;
  elsif p_tipo = 'recado' then
    update public.recados
       set oculto_plataforma = p_ocultar,
           status = case when p_ocultar then 'oculto' else status end
     where id = p_alvo_id;
  elsif p_tipo = 'foto_convidado' then
    update public.fotos_convidados
       set oculto_plataforma = p_ocultar,
           status = case when p_ocultar then 'rejeitado' else status end
     where id = p_alvo_id;
  elsif p_tipo = 'fornecedor' then
    update public.fornecedores set oculto_moderacao = p_ocultar where id = p_alvo_id;
  elsif p_tipo = 'avaliacao' then
    update public.avaliacoes_fornecedores set oculto_moderacao = p_ocultar where id = p_alvo_id;
  else
    raise exception 'Tipo inválido.';
  end if;

  if not found then
    raise exception 'Conteúdo não encontrado.';
  end if;

  if p_denuncia_id is not null then
    update public.denuncias
       set status = 'resolvida', resolvida_por = (select auth.uid()), resolvida_em = now(),
           resolucao = left(coalesce(p_nota, ''), 1000)
     where id = p_denuncia_id;
  end if;

  insert into public.moderacao_log (admin_id, acao, tipo, alvo_id, detalhes)
  values ((select auth.uid()), case when p_ocultar then 'ocultar' else 'restaurar' end, p_tipo, p_alvo_id, left(coalesce(p_nota, ''), 1000));

  return true;
end;
$$;
revoke all on function public.admin_moderar_conteudo(text, uuid, boolean, uuid, text) from public;
grant execute on function public.admin_moderar_conteudo(text, uuid, boolean, uuid, text) to authenticated;

create or replace function public.admin_resolver_denuncia(p_denuncia_id uuid, p_status text, p_nota text default '')
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.eh_admin_plataforma() then
    raise exception 'Acesso restrito à moderação da plataforma.';
  end if;
  if p_status not in ('pendente', 'resolvida', 'descartada') then
    raise exception 'Status inválido.';
  end if;
  update public.denuncias
     set status = p_status,
         resolucao = left(coalesce(p_nota, ''), 1000),
         resolvida_por = case when p_status = 'pendente' then null else (select auth.uid()) end,
         resolvida_em = case when p_status = 'pendente' then null else now() end
   where id = p_denuncia_id;
  if not found then
    raise exception 'Denúncia não encontrada.';
  end if;
  insert into public.moderacao_log (admin_id, acao, tipo, alvo_id, detalhes)
  values ((select auth.uid()), 'denuncia_' || p_status, 'denuncia', p_denuncia_id, left(coalesce(p_nota, ''), 1000));
  return true;
end;
$$;
revoke all on function public.admin_resolver_denuncia(uuid, text, text) from public;
grant execute on function public.admin_resolver_denuncia(uuid, text, text) to authenticated;

-- ============================================================
-- 6. Uso do plano gratuito (somente admins da plataforma)
-- ============================================================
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
    'usuarios', (select count(*) from auth.users),
    'casamentos', (select count(*) from public.casamentos),
    'casamentos_publicados', (select count(*) from public.casamentos where publicado),
    'denuncias_pendentes', (select count(*) from public.denuncias where status = 'pendente'),
    'fotos_convidados', (select count(*) from public.fotos_convidados),
    'ultima_atividade', (select max(criado_em) from public.casamentos),
    'medido_em', now()
  );
end;
$$;
revoke all on function public.admin_uso_plataforma() from public;
grant execute on function public.admin_uso_plataforma() to authenticated;

-- ============================================================
-- 7. Exclusão de conta e dados (LGPD, direito de eliminação)
-- ============================================================
-- Lista arquivos que o próprio usuário deve apagar pelo Storage antes de excluir a conta.
create or replace function public.listar_arquivos_da_minha_conta()
returns table(bucket text, caminho text)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'Faça login para continuar.';
  end if;
  return query
  select o.bucket_id::text, o.name::text
    from storage.objects o
   where o.bucket_id = 'fotos-casamento'
     and ((storage.foldername(o.name))[1] = v_uid::text or o.owner_id = v_uid::text)
  union
  select o.bucket_id::text, o.name::text
    from storage.objects o
   where o.bucket_id = 'album-convidados'
     and (storage.foldername(o.name))[1] in (
       select c.id::text from public.casamentos c where c.owner_id = v_uid
     );
end;
$$;
revoke all on function public.listar_arquivos_da_minha_conta() from public;
grant execute on function public.listar_arquivos_da_minha_conta() to authenticated;

-- Exclui a conta do usuário logado e todos os casamentos dos quais é dono (cascata).
-- Os arquivos do Storage devem ser removidos antes pela API de Storage (o banco bloqueia exclusão direta).
create or replace function public.excluir_minha_conta(p_confirmacao text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_casamentos integer;
  v_arquivos integer;
begin
  if v_uid is null then
    raise exception 'Faça login para continuar.';
  end if;
  if upper(btrim(coalesce(p_confirmacao, ''))) <> 'EXCLUIR' then
    raise exception 'Digite EXCLUIR para confirmar a exclusão da conta.';
  end if;

  select count(*) into v_casamentos from public.casamentos where owner_id = v_uid;

  select count(*) into v_arquivos
    from storage.objects o
   where (o.bucket_id = 'fotos-casamento' and ((storage.foldername(o.name))[1] = v_uid::text or o.owner_id = v_uid::text))
      or (o.bucket_id = 'album-convidados' and (storage.foldername(o.name))[1] in (
            select c.id::text from public.casamentos c where c.owner_id = v_uid));

  -- conteúdo público criado pelo usuário fora dos próprios casamentos
  delete from public.avaliacoes_fornecedores where criado_por = v_uid;
  delete from public.fornecedores where criado_por = v_uid and eh_exemplo = false;

  -- participação como membro/assessoria em casamentos de outras pessoas
  delete from public.membros where perfil_id = v_uid;

  -- casamentos próprios (todas as tabelas filhas têm ON DELETE CASCADE)
  delete from public.casamentos where owner_id = v_uid;

  delete from public.administradores_plataforma where user_id = v_uid;

  -- remove o usuário; perfis e demais vínculos com auth.users caem em cascata
  delete from auth.users where id = v_uid;

  return jsonb_build_object('excluido', true, 'casamentos_excluidos', v_casamentos, 'arquivos_restantes', v_arquivos);
end;
$$;
revoke all on function public.excluir_minha_conta(text) from public;
grant execute on function public.excluir_minha_conta(text) to authenticated;

-- Registra aceite dos termos para contas criadas antes desta versão.
create or replace function public.registrar_aceite_termos(p_versao text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'Faça login para continuar.';
  end if;
  insert into public.perfis (id, nome, termos_aceitos_em, termos_versao)
  values (v_uid, 'Casal', now(), left(coalesce(p_versao, ''), 40))
  on conflict (id) do update
    set termos_aceitos_em = coalesce(public.perfis.termos_aceitos_em, now()),
        termos_versao = coalesce(public.perfis.termos_versao, excluded.termos_versao);
end;
$$;
revoke all on function public.registrar_aceite_termos(text) from public;
grant execute on function public.registrar_aceite_termos(text) to authenticated;

-- >>> supabase/migrations/20261229130400_fase_5_parte5_seguranca.sql
-- Fase 5 (parte 5): revisão de segurança — privilégios mínimos.

-- TRUNCATE não passa por RLS; nenhum papel público precisa de TRUNCATE/TRIGGER/REFERENCES.
do $$
declare
  t record;
begin
  for t in
    select tablename from pg_tables where schemaname = 'public'
  loop
    execute format('revoke truncate, trigger, references on public.%I from anon, authenticated', t.tablename);
  end loop;
end;
$$;

-- Visitantes não precisam escrever em tabelas de fornecedores/avaliações.
revoke insert, update, delete on public.fornecedores from anon;
revoke insert, update, delete on public.avaliacoes_fornecedores from anon;
revoke insert, update, delete on public.fotos_convidados from anon;
revoke insert, update, delete on public.gravata_contribuicoes from anon;
revoke insert, update, delete on public.linha_tempo_itens from anon;
revoke insert, update, delete on public.lojas_externas from anon;
revoke insert, update, delete on public.padrinhos from anon;
revoke insert, update, delete on public.paginas_extras from anon;
revoke insert, update, delete, select on public.convidados from anon;

-- Envio de fotos do álbum: o site protegido por senha não deve aceitar uploads anônimos
-- (o envio legítimo passa pela função enviar_foto_convidado_publica, que confere a senha).
-- Mantemos o upload direto apenas para álbuns de sites publicados e sem senha.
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
       and c.album_colaborativo_ativo = true
       and (
         (c.publicado = true and c.protegido_senha = false)
         or private.eh_membro_casamento(c.id)
       )
  );
end;
$$;

-- Fotos do casal: bucket correto é fotos-casamento; membros da equipe também podem enviar
-- para a pasta do casamento (além da própria pasta do usuário).
drop policy if exists "Membros enviam fotos do casamento" on storage.objects;
create policy "Membros enviam fotos do casamento"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'fotos-casamento'
    and (storage.foldername(name))[1] ~* '^[0-9a-f-]{36}$'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or private.eh_membro_casamento(((storage.foldername(name))[1])::uuid)
    )
  );

drop policy if exists "Membros leem fotos do casamento" on storage.objects;
create policy "Membros leem fotos do casamento"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'fotos-casamento'
    and (
      (select auth.uid()) = owner
      or (
        (storage.foldername(name))[1] ~* '^[0-9a-f-]{36}$'
        and private.eh_membro_casamento(((storage.foldername(name))[1])::uuid)
      )
    )
  );

drop policy if exists "Membros removem fotos do casamento" on storage.objects;
create policy "Membros removem fotos do casamento"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'fotos-casamento'
    and (
      (select auth.uid()) = owner
      or (
        (storage.foldername(name))[1] ~* '^[0-9a-f-]{36}$'
        and private.eh_membro_casamento(((storage.foldername(name))[1])::uuid)
      )
    )
  );

-- >>> supabase/migrations/20261229130500_fase_5_parte6_album.sql
-- Fase 5 (parte 6): mantém o envio de fotos ao álbum em sites protegidos por senha.
-- O upload ao Storage acontece antes da função que confere a senha; bloquear aqui quebraria
-- o álbum de sites com senha. O limite de arquivos por álbum e por IP continua valendo.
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
  );
end;
$$;

-- >>> supabase/migrations/20261229130600_fase_5_parte7_grants.sql
-- Fase 5 (parte 7): remove execução anônima das funções restritas a usuários logados.
-- (Os privilégios padrão do projeto concedem EXECUTE a anon em funções novas.)
revoke execute on function public.admin_listar_moderacao() from anon;
revoke execute on function public.admin_moderar_conteudo(text, uuid, boolean, uuid, text) from anon;
revoke execute on function public.admin_resolver_denuncia(uuid, text, text) from anon;
revoke execute on function public.admin_uso_plataforma() from anon;
revoke execute on function public.sou_admin_plataforma() from anon;
revoke execute on function public.excluir_minha_conta(text) from anon;
revoke execute on function public.listar_arquivos_da_minha_conta() from anon;
revoke execute on function public.registrar_aceite_termos(text) from anon;

-- Novas tabelas também recebem privilégios padrão amplos; restringe as da moderação.
revoke all on public.administradores_plataforma from anon;
revoke all on public.denuncias from anon;
revoke all on public.moderacao_log from anon;
revoke insert, update, delete, truncate on public.administradores_plataforma from authenticated;
revoke insert, update, delete, truncate on public.denuncias from authenticated;
revoke insert, update, delete, truncate on public.moderacao_log from authenticated;

-- ===========================================================================
-- Fase 6 (arquivo supabase/migrations/20261229140000_fase_6_qualidade_beta.sql)
-- ===========================================================================
-- ============================================================================
-- Nosso Sim — Fase 6: onboarding guiado, registro de erros e feedback do beta
-- ============================================================================.

-- 6.1 Progresso do assistente de primeiros passos.
-- Casamentos existentes ficam como "concluido"; os novos recebem "pendente" pelo app.
alter table public.casamentos
  add column if not exists onboarding jsonb not null default '{"status":"concluido","passo":6,"pulados":[]}'::jsonb;

alter table public.casamentos drop constraint if exists casamentos_onboarding_obj;
alter table public.casamentos
  add constraint casamentos_onboarding_obj check (jsonb_typeof(onboarding) = 'object');

-- 6.6 Registro de erros do navegador (sem dados pessoais).
create table if not exists public.erros_cliente (
  id uuid primary key default gen_random_uuid(),
  tipo text not null default 'erro' check (tipo in ('erro', 'promise', 'react', 'manual')),
  mensagem text not null,
  pilha text not null default '',
  rota text not null default '',
  origem text not null default '',
  versao text not null default '',
  navegador text not null default '',
  impressao text not null,
  ocorrencias integer not null default 1,
  resolvido boolean not null default false,
  criado_em timestamptz not null default now(),
  ultima_em timestamptz not null default now()
);
create index if not exists idx_erros_cliente_impressao on public.erros_cliente (impressao) where resolvido = false;
create index if not exists idx_erros_cliente_ultima on public.erros_cliente (ultima_em desc);
alter table public.erros_cliente enable row level security;
revoke all on public.erros_cliente from anon, authenticated;

-- 6.7 Feedback do beta.
create table if not exists public.feedback_beta (
  id uuid primary key default gen_random_uuid(),
  tipo text not null default 'outro' check (tipo in ('problema', 'sugestao', 'elogio', 'outro')),
  nota smallint check (nota is null or (nota between 1 and 5)),
  mensagem text not null check (char_length(mensagem) between 3 and 2000),
  pagina text not null default '',
  contato text not null default '',
  status text not null default 'novo' check (status in ('novo', 'em_analise', 'resolvido', 'descartado')),
  criado_em timestamptz not null default now()
);
create index if not exists idx_feedback_beta_criado on public.feedback_beta (criado_em desc);
alter table public.feedback_beta enable row level security;
revoke all on public.feedback_beta from anon, authenticated;

-- Remove padrões comuns de dados pessoais (defesa extra além da limpeza no navegador).
create or replace function private.limpar_dados_pessoais(p_texto text)
returns text
language sql
immutable
set search_path = ''
as $$
  select regexp_replace(
           regexp_replace(
             regexp_replace(
               regexp_replace(coalesce(p_texto, ''), 'eyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}', '[token]', 'g'),
               '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', '[email]', 'g'),
             '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}', '[id]', 'g'),
           '\d{8,}', '[numero]', 'g');
$$;
revoke all on function private.limpar_dados_pessoais(text) from public;

create or replace function public.registrar_erro_cliente(
  p_tipo text,
  p_mensagem text,
  p_pilha text default '',
  p_rota text default '',
  p_origem text default '',
  p_versao text default '',
  p_navegador text default ''
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_msg text;
  v_rota text;
  v_impressao text;
  v_total integer;
begin
  v_msg := left(private.limpar_dados_pessoais(btrim(coalesce(p_mensagem, ''))), 300);
  if v_msg = '' then
    return;
  end if;
  v_rota := left(private.limpar_dados_pessoais(split_part(coalesce(p_rota, ''), '?', 1)), 200);
  v_impressao := md5(v_msg || '|' || v_rota);

  -- limites: por IP e global, para não encher o banco gratuito
  perform private.consumir_limite('erro:ip:' || private.hash_ip_requisicao(), 20, interval '1 hour');
  perform private.consumir_limite('erro:global', 600, interval '1 hour');

  update public.erros_cliente
     set ocorrencias = ocorrencias + 1,
         ultima_em = now()
   where impressao = v_impressao and resolvido = false;
  if found then
    return;
  end if;

  select count(*) into v_total from public.erros_cliente;
  if v_total >= 2000 then
    delete from public.erros_cliente
     where id in (select id from public.erros_cliente order by ultima_em asc limit 200);
  end if;

  insert into public.erros_cliente (tipo, mensagem, pilha, rota, origem, versao, navegador, impressao)
  values (
    case when p_tipo in ('erro', 'promise', 'react', 'manual') then p_tipo else 'erro' end,
    v_msg,
    left(private.limpar_dados_pessoais(coalesce(p_pilha, '')), 2000),
    v_rota,
    left(split_part(split_part(coalesce(p_origem, ''), '?', 1), '#', 1), 300),
    left(coalesce(p_versao, ''), 40),
    left(coalesce(p_navegador, ''), 160),
    v_impressao
  );
end;
$$;
revoke all on function public.registrar_erro_cliente(text, text, text, text, text, text, text) from public;
grant execute on function public.registrar_erro_cliente(text, text, text, text, text, text, text) to anon, authenticated;

create or replace function public.enviar_feedback_beta(
  p_tipo text,
  p_mensagem text,
  p_nota integer default null,
  p_pagina text default '',
  p_contato text default ''
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_msg text := btrim(coalesce(p_mensagem, ''));
begin
  if char_length(v_msg) < 3 then
    raise exception 'Escreva pelo menos 3 caracteres.';
  end if;
  perform private.consumir_limite('feedback:ip:' || private.hash_ip_requisicao(), 5, interval '1 hour');
  perform private.consumir_limite('feedback:global', 200, interval '1 hour');

  insert into public.feedback_beta (tipo, nota, mensagem, pagina, contato)
  values (
    case when p_tipo in ('problema', 'sugestao', 'elogio', 'outro') then p_tipo else 'outro' end,
    case when p_nota between 1 and 5 then p_nota else null end,
    left(v_msg, 2000),
    left(split_part(coalesce(p_pagina, ''), '?', 1), 200),
    left(btrim(coalesce(p_contato, '')), 200)
  );
end;
$$;
revoke all on function public.enviar_feedback_beta(text, text, integer, text, text) from public;
grant execute on function public.enviar_feedback_beta(text, text, integer, text, text) to anon, authenticated;

create or replace function public.admin_listar_erros()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.eh_admin_plataforma() then
    raise exception 'Acesso restrito à administração da plataforma.';
  end if;
  return coalesce((
    select jsonb_agg(to_jsonb(e) - 'impressao' order by e.ultima_em desc)
      from (select * from public.erros_cliente order by ultima_em desc limit 300) e
  ), '[]'::jsonb);
end;
$$;
revoke all on function public.admin_listar_erros() from public, anon;
grant execute on function public.admin_listar_erros() to authenticated;

create or replace function public.admin_atualizar_erro(p_id uuid, p_resolvido boolean, p_excluir boolean default false)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.eh_admin_plataforma() then
    raise exception 'Acesso restrito à administração da plataforma.';
  end if;
  if p_excluir then
    delete from public.erros_cliente where id = p_id;
  else
    update public.erros_cliente set resolvido = coalesce(p_resolvido, false) where id = p_id;
  end if;
end;
$$;
revoke all on function public.admin_atualizar_erro(uuid, boolean, boolean) from public, anon;
grant execute on function public.admin_atualizar_erro(uuid, boolean, boolean) to authenticated;

create or replace function public.admin_listar_feedback()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.eh_admin_plataforma() then
    raise exception 'Acesso restrito à administração da plataforma.';
  end if;
  return coalesce((
    select jsonb_agg(to_jsonb(f) order by f.criado_em desc)
      from (select * from public.feedback_beta order by criado_em desc limit 500) f
  ), '[]'::jsonb);
end;
$$;
revoke all on function public.admin_listar_feedback() from public, anon;
grant execute on function public.admin_listar_feedback() to authenticated;

create or replace function public.admin_atualizar_feedback(p_id uuid, p_status text, p_excluir boolean default false)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.eh_admin_plataforma() then
    raise exception 'Acesso restrito à administração da plataforma.';
  end if;
  if p_excluir then
    delete from public.feedback_beta where id = p_id;
    return;
  end if;
  if p_status not in ('novo', 'em_analise', 'resolvido', 'descartado') then
    raise exception 'Status inválido.';
  end if;
  update public.feedback_beta set status = p_status where id = p_id;
end;
$$;
revoke all on function public.admin_atualizar_feedback(uuid, text, boolean) from public, anon;
grant execute on function public.admin_atualizar_feedback(uuid, text, boolean) to authenticated;

-- Fase 6: reforça a remoção de dados pessoais no registro de erros do navegador
-- (telefones com pontuação, CPF/CNPJ formatados e valores de parâmetros de URL).
create or replace function private.limpar_dados_pessoais(p_texto text)
returns text
language sql
immutable
set search_path = ''
as $$
  select regexp_replace(
           regexp_replace(
             regexp_replace(
               regexp_replace(
                 regexp_replace(
                   regexp_replace(coalesce(p_texto, ''), 'eyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}', '[token]', 'g'),
                   '([?&#][A-Za-z0-9_.-]+)=([^&#\s"'']+)', '\1=[oculto]', 'g'),
                 '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', '[email]', 'g'),
               '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}', '[id]', 'g'),
             '(\+?\d{1,3}[\s.-]?)?\(?\d{2}\)?[\s.-]?\d{4,5}[\s.-]?\d{4}\M', '[telefone]', 'g'),
           '\d{8,}', '[numero]', 'g');
$$;
revoke all on function private.limpar_dados_pessoais(text) from public, anon, authenticated;

-- Fase 6: inclui CPF e CNPJ formatados na limpeza de dados pessoais e não engole o ")" que fecha URLs.
create or replace function private.limpar_dados_pessoais(p_texto text)
returns text
language sql
immutable
set search_path = ''
as $$
  select regexp_replace(
           regexp_replace(
             regexp_replace(
               regexp_replace(
                 regexp_replace(
                   regexp_replace(
                     regexp_replace(coalesce(p_texto, ''), 'eyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}', '[token]', 'g'),
                     '([?&#][A-Za-z0-9_.-]+)=([^&#\s"''()]+)', '\1=[oculto]', 'g'),
                   '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', '[email]', 'g'),
                 '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}', '[id]', 'g'),
               '\d{2}\.?\d{3}\.?\d{3}/\d{4}-\d{2}|\d{3}\.?\d{3}\.?\d{3}-\d{2}', '[documento]', 'g'),
             '(\+?\d{1,3}[\s.-]?)?\(?\d{2}\)?[\s.-]?\d{4,5}[\s.-]?\d{4}\M', '[telefone]', 'g'),
           '\d{8,}', '[numero]', 'g');
$$;
revoke all on function private.limpar_dados_pessoais(text) from public, anon, authenticated;

-- ============================================================================
-- Melhorias P0/P1 (migração 20261229210000_melhorias_p0_p1_exemplo_rascunho_busca)
-- ============================================================================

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

-- Dados do site exemplo: ver supabase/seed_site_exemplo.sql

-- ============================================================================
-- Otimização de armazenamento e consultas (migração 20261230010000_otimizacao_armazenamento_consultas)
-- ============================================================================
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
