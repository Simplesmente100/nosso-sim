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
