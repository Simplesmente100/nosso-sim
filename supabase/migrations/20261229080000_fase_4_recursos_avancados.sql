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
