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
as $$
begin
  update public.presentes
     set cotas_vendidas = least(cotas_total, cotas_vendidas + new.cotas)
   where id = new.presente_id;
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

-- Função auxiliar: verifica se o usuário autenticado é dono/membro do casamento
create or replace function public.eh_membro_casamento(cid uuid)
returns boolean
language sql
stable
security definer
as $$
  select exists (
    select 1 from public.casamentos c
     where c.id = cid and c.owner_id = auth.uid()
  ) or exists (
    select 1 from public.membros m
     where m.casamento_id = cid and m.perfil_id = auth.uid()
  );
$$;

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

-- Perfis
create policy "Usuario gerencia proprio perfil"
  on public.perfis for all
  using (id = auth.uid())
  with check (id = auth.uid());

-- Casamentos
create policy "Publico le casamentos publicados"
  on public.casamentos for select
  using (publicado = true or owner_id = auth.uid() or public.eh_membro_casamento(id));

create policy "Usuario cria proprio casamento"
  on public.casamentos for insert
  with check (owner_id = auth.uid());

create policy "Membros editam casamento"
  on public.casamentos for update
  using (public.eh_membro_casamento(id));

create policy "Dono exclui casamento"
  on public.casamentos for delete
  using (owner_id = auth.uid());

-- Membros
create policy "Membros leem membros do casamento"
  on public.membros for select
  using (public.eh_membro_casamento(casamento_id));

create policy "Dono gerencia membros"
  on public.membros for all
  using (public.eh_membro_casamento(casamento_id))
  with check (public.eh_membro_casamento(casamento_id));

-- Eventos
create policy "Publico le eventos de casamentos publicados"
  on public.eventos for select
  using (
    exists (
      select 1 from public.casamentos c
       where c.id = casamento_id and (c.publicado = true or public.eh_membro_casamento(c.id))
    )
  );

create policy "Membros gerenciam eventos"
  on public.eventos for all
  using (public.eh_membro_casamento(casamento_id))
  with check (public.eh_membro_casamento(casamento_id));

-- Fotos
create policy "Publico le fotos de casamentos publicados"
  on public.fotos for select
  using (
    exists (
      select 1 from public.casamentos c
       where c.id = casamento_id and (c.publicado = true or public.eh_membro_casamento(c.id))
    )
  );

create policy "Membros gerenciam fotos"
  on public.fotos for all
  using (public.eh_membro_casamento(casamento_id))
  with check (public.eh_membro_casamento(casamento_id));

-- Confirmações (RSVP): convidado só insere; só membros leem/excluem
create policy "Convidado envia RSVP"
  on public.confirmacoes for insert
  with check (
    exists (select 1 from public.casamentos c where c.id = casamento_id and c.publicado = true)
  );

create policy "Membros leem e gerenciam RSVP"
  on public.confirmacoes for select
  using (public.eh_membro_casamento(casamento_id));

create policy "Membros excluem RSVP"
  on public.confirmacoes for delete
  using (public.eh_membro_casamento(casamento_id));

-- Presentes
create policy "Publico le presentes de casamentos publicados"
  on public.presentes for select
  using (
    exists (
      select 1 from public.casamentos c
       where c.id = casamento_id and (c.publicado = true or public.eh_membro_casamento(c.id))
    )
  );

create policy "Membros gerenciam presentes"
  on public.presentes for all
  using (public.eh_membro_casamento(casamento_id))
  with check (public.eh_membro_casamento(casamento_id));

-- Contribuições: convidado insere como informado; só membros leem e confirmam
create policy "Convidado informa contribuicao"
  on public.contribuicoes for insert
  with check (
    status = 'informado'
    and exists (select 1 from public.casamentos c where c.id = casamento_id and c.publicado = true)
  );

create policy "Membros leem e atualizam contribuicoes"
  on public.contribuicoes for select
  using (public.eh_membro_casamento(casamento_id));

create policy "Membros confirmam contribuicoes"
  on public.contribuicoes for update
  using (public.eh_membro_casamento(casamento_id));

-- Recados: público lê apenas aprovados; convidado insere como pendente; membros moderam
create policy "Publico le recados aprovados"
  on public.recados for select
  using (status = 'aprovado' or public.eh_membro_casamento(casamento_id));

create policy "Convidado envia recado pendente"
  on public.recados for insert
  with check (
    status = 'pendente'
    and exists (select 1 from public.casamentos c where c.id = casamento_id and c.publicado = true)
  );

create policy "Membros moderam recados"
  on public.recados for update
  using (public.eh_membro_casamento(casamento_id));

create policy "Membros excluem recados"
  on public.recados for delete
  using (public.eh_membro_casamento(casamento_id));

-- ============================================================================
-- Storage: bucket público para fotos dos casais
-- ============================================================================

insert into storage.buckets (id, name, public)
values ('fotos-casamento', 'fotos-casamento', true)
on conflict (id) do nothing;

create policy "Publico visualiza fotos do bucket"
  on storage.objects for select
  using (bucket_id = 'fotos-casamento');

create policy "Usuarios autenticados enviam fotos"
  on storage.objects for insert
  with check (bucket_id = 'fotos-casamento' and auth.role() = 'authenticated');

create policy "Usuarios autenticados removem proprias fotos"
  on storage.objects for delete
  using (bucket_id = 'fotos-casamento' and auth.uid() = owner);
