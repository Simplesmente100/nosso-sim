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
