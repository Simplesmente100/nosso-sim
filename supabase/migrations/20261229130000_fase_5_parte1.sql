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
