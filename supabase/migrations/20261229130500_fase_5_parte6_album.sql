-- Fase 5 (parte 6): mantém o envio de fotos ao álbum em sites protegidos por senha.
-- O upload ao Storage acontece antes da função que confere a senha; bloquear aqui quebraria
-- o álbum de sites com senha. O limite de arquivos por álbum e por IP continua valendo.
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
