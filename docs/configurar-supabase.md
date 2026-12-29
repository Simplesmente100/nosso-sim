 # Como conectar o Supabase gratuito ao Nosso Sim

Sem o Supabase configurado, o **Nosso Sim** funciona automaticamente em **modo demonstração** (com os dados salvos no `localStorage` do navegador).

Para ativar login real de casais, banco de dados na nuvem e persistência compartilhada entre todos os convidados, siga estes passos:

## 1. Criar o projeto gratuito no Supabase

1. Acesse [supabase.com](https://supabase.com) e crie uma conta gratuita (pode entrar com o GitHub).
2. Clique em **New project**.
3. Escolha um nome (ex.: `nosso-sim`), defina uma senha forte para o banco, escolha a região **South America (São Paulo)** e clique em **Create new project**.

> O projeto atual do Nosso Sim é `utvzekxyiuzdleptnljc` (região us-east-2, EUA) e já tem o banco montado.

## 2. Criar as tabelas e regras de segurança (RLS)

1. No painel do seu projeto Supabase, abra **SQL Editor** no menu lateral.
2. Clique em **New query**.
3. Copie todo o conteúdo do arquivo [`supabase/schema.sql`](../supabase/schema.sql) deste repositório, cole no editor e clique em **Run**.
4. Confirme que o script terminou sem erros (`Success`).

As migrações aplicadas ficam registradas em [`supabase/migrations`](../supabase/migrations).

## 3. Configurar URLs de autenticação (item 5.1 — pendente do login do Lucas)

O endereço principal agora é o Netlify (o GitHub Pages está fora do ar por pendência de cobrança do GitHub).

1. Abra [Authentication → URL Configuration](https://supabase.com/dashboard/project/utvzekxyiuzdleptnljc/auth/url-configuration).
2. Em **Site URL**, coloque:
   `https://nosso-sim-casamento.netlify.app/`
3. Em **Redirect URLs**, adicione:
   - `https://nosso-sim-casamento.netlify.app/**`
   - `https://nosso-sim-casamento.netlify.app/?recuperar=1` (usado pela recuperação de senha, item 5.3)
   - opcional, se o GitHub Pages voltar: `https://simplesmente100.github.io/nosso-sim/**`
   - opcional, para testes locais: `http://localhost:5173/**`
4. Clique em **Save**.

Por que `?recuperar=1`: o site usa rotas com `#` (HashRouter). O link de recuperação volta com os tokens no fragmento (`#access_token=...&type=recovery`), então o app pede o retorno para a raiz com `?recuperar=1` e depois leva o usuário para `#/redefinir-senha`. Se a URL não estiver autorizada, o Supabase volta para a Site URL; o app ainda reconhece `type=recovery`, mas o parâmetro deixa o fluxo mais confiável.

Enquanto a Site URL apontar para outro endereço, os links de confirmação de cadastro e de recuperação podem levar o usuário para o lugar errado.

## 4. Configurar envio de e-mails gratuito (item 5.2 — pendente de conta do Lucas)

O serviço de e-mail padrão do Supabase **só entrega mensagens para os endereços da equipe do projeto** e limita o envio a **2 mensagens por hora**. Por isso, casais de verdade não recebem confirmação de cadastro nem recuperação de senha até configurar um SMTP próprio. Fonte: [Supabase — Send emails with custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp).

### Provedor recomendado: Brevo (gratuito)

- Plano gratuito: **até 300 e-mails por dia**, sem cartão. Fonte: [Brevo Pricing](https://www.brevo.com/pricing/) (consultado em 29/12/2026).
- Não exige domínio próprio: basta verificar um **remetente** (um endereço de e-mail seu). Com domínio próprio a entrega melhora, mas não é obrigatório para começar.

Passos:

1. Crie uma conta gratuita em [brevo.com](https://www.brevo.com) e aguarde a aprovação de envio, se solicitada.
2. Em **Senders, Domains & Dedicated IPs → Senders**, cadastre e verifique o e-mail remetente.
3. Em **SMTP & API → SMTP**, copie o **login** e gere uma **SMTP key** (não é a senha da conta).
4. No Supabase, abra [Authentication → Emails → SMTP Settings](https://supabase.com/dashboard/project/utvzekxyiuzdleptnljc/auth/smtp) e ative **Enable Custom SMTP**:
   - Sender email: o remetente verificado no Brevo
   - Sender name: `Nosso Sim`
   - Host: `smtp-relay.brevo.com`
   - Port: `587`
   - Username: o login SMTP do Brevo
   - Password: a SMTP key do Brevo
5. Salve. Ao ativar SMTP próprio pelo painel, o limite de e-mails do Auth passa a 30 por hora (ajustável em **Authentication → Rate Limits**).
6. Teste: crie uma conta com um e-mail externo e peça "Esqueci minha senha".

### Alternativa: Resend

- Plano gratuito: **100 e-mails por dia e 3.000 por mês**. Fonte: [Resend — Account quotas and limits](https://resend.com/docs/knowledge-base/account-quotas-and-limits) (consultado em 29/12/2026).
- Para enviar a qualquer destinatário, o Resend exige um **domínio verificado**. Sem domínio, só envia para o e-mail da própria conta, o que não serve para casais. Por isso o Brevo é a recomendação enquanto não houver domínio.
- SMTP do Resend: host `smtp.resend.com`, porta `465` ou `587`, usuário `resend`, senha = API key.

### E-mails em português (parte do item 5.3)

Em **Authentication → Emails → Templates**, substitua assunto e corpo. Modelos sugeridos:

**Confirm signup** — Assunto: `Confirme seu cadastro no Nosso Sim`
```html
<h2>Bem-vindo ao Nosso Sim!</h2>
<p>Para confirmar seu e-mail e ativar sua conta, clique no link abaixo:</p>
<p><a href="{{ .ConfirmationURL }}">Confirmar meu e-mail</a></p>
<p>Se você não criou esta conta, ignore esta mensagem.</p>
```

**Reset password** — Assunto: `Redefinir sua senha do Nosso Sim`
```html
<h2>Redefinição de senha</h2>
<p>Recebemos um pedido para redefinir a senha da sua conta no Nosso Sim.</p>
<p><a href="{{ .ConfirmationURL }}">Criar nova senha</a></p>
<p>Se você não fez este pedido, ignore esta mensagem. Sua senha continua a mesma.</p>
```

**Magic link** — Assunto: `Seu link de acesso ao Nosso Sim`
```html
<h2>Seu link de acesso</h2>
<p><a href="{{ .ConfirmationURL }}">Entrar no Nosso Sim</a></p>
```

**Change email address** — Assunto: `Confirme seu novo e-mail no Nosso Sim`
```html
<h2>Confirme seu novo e-mail</h2>
<p><a href="{{ .ConfirmationURL }}">Confirmar novo e-mail</a></p>
```

## 5. Copiar a URL e a chave pública (`anon key`)

1. No Supabase, vá em **Project Settings → API**.
2. Copie:
   - **Project URL** (ex.: `https://abcdefghijk.supabase.co`)
   - **anon / public** key (ou a publishable key; nunca use a chave `service_role`/secret no front-end!).

## 6. Adicionar no build

- **Netlify (publicação atual):** as variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` precisam estar presentes no build publicado.
- **GitHub Actions (GitHub Pages):** no repositório [Simplesmente100/nosso-sim](https://github.com/Simplesmente100/nosso-sim), acesse **Settings → Secrets and variables → Actions** e crie `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.

## 7. Administrador da plataforma (item 5.10)

Veja [moderacao-plataforma.md](moderacao-plataforma.md).
