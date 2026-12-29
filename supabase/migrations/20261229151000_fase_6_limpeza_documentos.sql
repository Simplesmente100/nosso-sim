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
