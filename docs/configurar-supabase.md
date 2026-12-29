# Como conectar o Supabase gratuito ao Nosso Sim

Sem o Supabase configurado, o **Nosso Sim** funciona automaticamente em **modo demonstração** (com os dados salvos no `localStorage` do navegador).

Para ativar login real de casais, banco de dados na nuvem e persistência compartilhada entre todos os convidados, siga estes passos:

## 1. Criar o projeto gratuito no Supabase

1. Acesse [supabase.com](https://supabase.com) e crie uma conta gratuita (pode entrar com o GitHub).
2. Clique em **New project**.
3. Escolha um nome (ex.: `nosso-sim`), defina uma senha forte para o banco, escolha a região **South America (São Paulo)** e clique em **Create new project**.

## 2. Criar as tabelas e regras de segurança (RLS)

1. No painel do seu projeto Supabase, abra **SQL Editor** no menu lateral.
2. Clique em **New query**.
3. Copie todo o conteúdo do arquivo [`supabase/schema.sql`](../supabase/schema.sql) deste repositório, cole no editor e clique em **Run**.
4. Confirme que o script terminou sem erros (`Success`).

## 3. Configurar autenticação (Auth)

1. No menu lateral do Supabase, vá em **Authentication → URL Configuration**.
2. Em **Site URL**, coloque:
   `https://simplesmente100.github.io/nosso-sim/`
3. Em **Redirect URLs**, adicione:
   `https://simplesmente100.github.io/nosso-sim/**`
4. *(Opcional, recomendado para o plano gratuito)* Em **Authentication → Providers → Email**, se quiser permitir que casais entrem logo após o cadastro sem depender do limite de envio de e-mails do plano grátis, desative **Confirm email**.

## 4. Copiar a URL e a chave pública (`anon key`)

1. No Supabase, vá em **Project Settings → API**.
2. Copie:
   - **Project URL** (ex.: `https://abcdefghijk.supabase.co`)
   - **anon / public** key (nunca use a chave `service_role` no front-end!).

## 5. Adicionar no GitHub Actions

1. No repositório [Simplesmente100/nosso-sim](https://github.com/Simplesmente100/nosso-sim), acesse **Settings → Secrets and variables → Actions**.
2. Na aba **Secrets** (ou **Variables**), clique em **New repository secret** e crie dois itens:
   - Nome: `VITE_SUPABASE_URL` → Valor: a **Project URL** copiada.
   - Nome: `VITE_SUPABASE_ANON_KEY` → Valor: a chave **anon / public** copiada.
3. Vá na aba **Actions**, abra o workflow **Deploy Nosso Sim para GitHub Pages** e clique em **Run workflow** (ou faça um novo push na `main`).

Assim que o deploy terminar, o aviso de modo demonstração desaparecerá automaticamente e o Nosso Sim passará a usar o seu banco Supabase!
