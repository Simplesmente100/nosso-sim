# Backups do Nosso Sim (item 5.8)

O plano gratuito do Supabase **não faz backup automático** ([fonte](https://supabase.com/kb/faqs/platform/free-plan-backups)). Por isso existe o script [`scripts/backup/backup.sh`](../scripts/backup/backup.sh).

## O que o script faz

1. Exporta os schemas `public` e `private` com `pg_dump` (formato custom).
2. Exporta os dados de `auth.users` e `auth.identities` (contas de login), se a permissão permitir.
3. Baixa os arquivos dos buckets `fotos-casamento` e `album-convidados` pela API do Storage, usando a chave `service_role` (somente se informada).
4. Compacta tudo em `.tar.gz` e, se `BACKUP_PASSPHRASE` estiver definida, criptografa com GPG (AES256).

## Credenciais (nunca no repositório)

- `SUPABASE_DB_URL`: string de conexão do banco (Supabase → **Connect** → Session pooler). Contém a senha do banco.
- `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`: necessários só para baixar as fotos. A `service_role` ignora RLS; use apenas no seu computador.
- `BACKUP_DIR`: pasta de destino (padrão `~/nosso-sim-backups`).
- `BACKUP_PASSPHRASE`: senha para criptografar o arquivo.

Exemplo:

```bash
export SUPABASE_DB_URL='postgresql://...'
export SUPABASE_URL='https://utvzekxyiuzdleptnljc.supabase.co'
export SUPABASE_SERVICE_ROLE_KEY='...'
export BACKUP_PASSPHRASE='uma-senha-forte'
./scripts/backup/backup.sh
```

Requisito: `pg_dump` (postgresql-client) e Node.js 18+.

## Restauração (teste recomendado)

Restaure sempre em um projeto de teste, nunca por cima da produção sem necessidade:

```bash
gpg --decrypt nosso-sim-backup-AAAAMMDD-HHMMSS.tar.gz.gpg > backup.tar.gz   # se criptografado
tar -xzf backup.tar.gz
pg_restore --no-owner --no-privileges -d "$SUPABASE_DB_URL_TESTE" <pasta>/banco-public-private.dump
```

Os usuários do Auth podem ser restaurados com `pg_restore --data-only` do arquivo `banco-auth-usuarios.dump` antes dos dados públicos (há chaves estrangeiras para `auth.users`). As fotos voltam pelo painel do Storage ou pela API.

## Pendente com o Lucas

- **Onde guardar as cópias**: precisa ser um local privado (nunca o repositório público), por exemplo uma pasta privada no computador do Lucas ou um drive privado.
- **Frequência**: sugestão semanal e antes de mudanças grandes.
- O teste real de backup e restauração depende dessas credenciais e do destino.
