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
