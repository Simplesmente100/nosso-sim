# Moderação da plataforma (item 5.10)

## Como funciona

- Qualquer visitante pode usar o botão **Denunciar** no rodapé do site do casal, em cada recado, em cada foto do álbum de convidados (ao ampliar), em fornecedores e em avaliações.
- As denúncias ficam em `public.denuncias` e só administradores da plataforma conseguem lê-las.
- O painel fica em `/#/admin` (https://nosso-sim-casamento.netlify.app/#/admin) e só abre para contas listadas em `public.administradores_plataforma`.
- Ações possíveis: ocultar/restaurar sites (o site é despublicado e o casal não consegue republicar), recados, fotos de convidados, fornecedores e avaliações; marcar denúncias como resolvidas ou descartadas.
- Toda ação fica registrada em `public.moderacao_log`.
- A aba **Uso do plano gratuito** mostra o tamanho do banco e do Storage em relação aos limites gratuitos.

No modo demonstração (sem Supabase), qualquer usuário logado vê o painel, apenas para demonstração.

## Como indicar a conta administradora (Lucas)

1. A pessoa precisa ter uma conta criada no Nosso Sim (cadastro normal).
2. No Supabase, abra o **SQL Editor** e rode, trocando o e-mail:

```sql
insert into public.administradores_plataforma (user_id, observacao)
select id, 'Administrador indicado pelo Lucas'
  from auth.users
 where lower(email) = lower('EMAIL-DA-CONTA-ADMIN')
on conflict (user_id) do nothing;
```

3. Para conferir:

```sql
select a.user_id, u.email, a.criado_em
  from public.administradores_plataforma a
  join auth.users u on u.id = a.user_id;
```

4. Para remover:

```sql
delete from public.administradores_plataforma
 where user_id = (select id from auth.users where lower(email) = lower('EMAIL-DA-CONTA-ADMIN'));
```

Não é possível se tornar administrador pelo site: a tabela não aceita inserções de usuários, e as funções de moderação conferem a tabela no banco.
