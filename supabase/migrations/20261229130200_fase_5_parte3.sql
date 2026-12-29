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
