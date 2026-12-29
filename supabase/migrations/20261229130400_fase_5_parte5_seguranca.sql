-- Fase 5 (parte 5): revisão de segurança — privilégios mínimos.

-- TRUNCATE não passa por RLS; nenhum papel público precisa de TRUNCATE/TRIGGER/REFERENCES.
do $$
declare
  t record;
begin
  for t in
    select tablename from pg_tables where schemaname = 'public'
  loop
    execute format('revoke truncate, trigger, references on public.%I from anon, authenticated', t.tablename);
  end loop;
end;
$$;

-- Visitantes não precisam escrever em tabelas de fornecedores/avaliações.
revoke insert, update, delete on public.fornecedores from anon;
revoke insert, update, delete on public.avaliacoes_fornecedores from anon;
revoke insert, update, delete on public.fotos_convidados from anon;
revoke insert, update, delete on public.gravata_contribuicoes from anon;
revoke insert, update, delete on public.linha_tempo_itens from anon;
revoke insert, update, delete on public.lojas_externas from anon;
revoke insert, update, delete on public.padrinhos from anon;
revoke insert, update, delete on public.paginas_extras from anon;
revoke insert, update, delete, select on public.convidados from anon;

-- Envio de fotos do álbum: o site protegido por senha não deve aceitar uploads anônimos
-- (o envio legítimo passa pela função enviar_foto_convidado_publica, que confere a senha).
-- Mantemos o upload direto apenas para álbuns de sites publicados e sem senha.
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
       and c.album_colaborativo_ativo = true
       and (
         (c.publicado = true and c.protegido_senha = false)
         or private.eh_membro_casamento(c.id)
       )
  );
end;
$$;

-- Fotos do casal: bucket correto é fotos-casamento; membros da equipe também podem enviar
-- para a pasta do casamento (além da própria pasta do usuário).
drop policy if exists "Membros enviam fotos do casamento" on storage.objects;
create policy "Membros enviam fotos do casamento"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'fotos-casamento'
    and (storage.foldername(name))[1] ~* '^[0-9a-f-]{36}$'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or private.eh_membro_casamento(((storage.foldername(name))[1])::uuid)
    )
  );

drop policy if exists "Membros leem fotos do casamento" on storage.objects;
create policy "Membros leem fotos do casamento"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'fotos-casamento'
    and (
      (select auth.uid()) = owner
      or (
        (storage.foldername(name))[1] ~* '^[0-9a-f-]{36}$'
        and private.eh_membro_casamento(((storage.foldername(name))[1])::uuid)
      )
    )
  );

drop policy if exists "Membros removem fotos do casamento" on storage.objects;
create policy "Membros removem fotos do casamento"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'fotos-casamento'
    and (
      (select auth.uid()) = owner
      or (
        (storage.foldername(name))[1] ~* '^[0-9a-f-]{36}$'
        and private.eh_membro_casamento(((storage.foldername(name))[1])::uuid)
      )
    )
  );
