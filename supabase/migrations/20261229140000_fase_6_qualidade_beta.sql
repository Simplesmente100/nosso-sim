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
