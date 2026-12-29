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
