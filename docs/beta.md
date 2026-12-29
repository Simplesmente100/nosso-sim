# Beta fechado do Nosso Sim (Fase 6, item 6.7)

Objetivo: 3 a 5 casais reais criam e publicam o site, recebem confirmações de presença e presentes por PIX, e mandam feedback antes da abertura ao público.

Endereço: https://nosso-sim-casamento.netlify.app/

## O que já existe no site para o beta

- Selo **Beta** no cabeçalho da plataforma e no painel.
- Botão **Feedback** (canto inferior direito) em todas as páginas: tipo (problema, sugestão, elogio, outro), nota de 1 a 5, mensagem e contato opcional. Fica salvo no Supabase (tabela `feedback_beta`, com limite de envios por IP).
- Painel `/admin` → abas **Feedback do beta** (marcar como lido/resolvido ou excluir) e **Erros do site** (erros do navegador registrados automaticamente, sem dados pessoais; marcar como resolvido ou excluir).
- Cadastro guiado de primeiros passos para casais novos.

## Antes de convidar (pré-requisitos)

- [ ] Configurar as URLs de login no Supabase (item 5.1): Site URL `https://nosso-sim-casamento.netlify.app/` e Redirect URL `https://nosso-sim-casamento.netlify.app/**`.
- [ ] Ligar o envio de e-mails gratuito, por exemplo Brevo (item 5.2), e testar cadastro e recuperação de senha com um e-mail de fora da equipe.
- [ ] Definir o contato de privacidade e revisar os textos de Privacidade e Termos (item 5.4).
- [ ] Definir a conta administradora da plataforma para acessar `/admin` (ver docs/moderacao-plataforma.md).
- [ ] Fazer um backup antes do beta (docs/backups.md).

## Roteiro de teste para o Lucas (e para cada casal)

Faça no celular (Android e iPhone, se possível) e no computador, inclusive abrindo o link pelo navegador interno do WhatsApp.

1. [ ] Abrir a página inicial; conferir se carrega rápido e se o selo Beta aparece.
2. [ ] Criar conta com um e-mail real; confirmar o e-mail pelo link recebido; entrar.
3. [ ] Passar pelo cadastro guiado: nomes, data, cidade/local, tema, chave PIX, primeira lista de presentes, publicar. Sair no meio e voltar: o assistente deve continuar de onde parou. Testar também "pular".
4. [ ] Editar o site: foto de capa, história, cores/tema, música.
5. [ ] Abrir o site público do casal em outra aba ou celular, sem login.
6. [ ] Como convidado: confirmar presença, deixar um recado, presentear por PIX (copiar código e ler QR Code).
7. [ ] No painel: ver a confirmação na lista, aprovar o recado, ver o presente marcado.
8. [ ] Ativar "confirmação só para convidados da lista" e testar com um nome que não está na lista.
9. [ ] Proteger o site com senha e abrir em aba anônima: deve pedir a senha.
10. [ ] Testar recuperação de senha ("Esqueci minha senha").
11. [ ] Enviar um feedback pelo botão Feedback e conferir se aparece em `/admin`.
12. [ ] Conferir `/admin` → Erros do site depois dos testes.
13. [ ] Instalar o app pelo navegador ("Adicionar à tela inicial").
14. [ ] Exportar os dados do casamento.

Anotar para cada problema: aparelho, navegador, passo, o que aconteceu e print se possível.

## Critérios para abrir ao público

- Nenhum erro grave aberto em `/admin` → Erros do site.
- Cadastro, confirmação de e-mail e recuperação de senha funcionando com e-mails reais.
- Feedback dos casais do beta lido e problemas críticos corrigidos.

## Rascunho de mensagem de convite (não enviado)

> Oi, [nome]! Tudo bem?
>
> Estou criando o **Nosso Sim**, um site gratuito para casais planejarem o casamento e terem a própria página com confirmação de presença, lista de presentes por PIX, recados e fotos dos convidados.
>
> Vocês topariam testar a versão beta? É só criar o site de vocês em https://nosso-sim-casamento.netlify.app/ e usar normalmente. Leva uns 15 minutos para montar o básico.
>
> Se algo der errado ou vocês tiverem sugestões, é só usar o botão **Feedback** no canto da tela ou me mandar mensagem.
>
> Obrigado pela ajuda!
> Lucas

## Publicação contínua e GitHub (itens 6.2 e 6.3) — passos para o Lucas

Hoje a publicação na Netlify é manual e a publicação contínua está desligada.

**6.2 — Ligar a Netlify ao GitHub**
1. Entrar em https://app.netlify.com e abrir o site **nosso-sim-casamento**.
2. Ir em **Site configuration → Build & deploy → Continuous deployment → Link repository** (ou **Manage repository**).
3. Escolher **GitHub**, autorizar o acesso da Netlify ao GitHub e selecionar o repositório `Simplesmente100/nosso-sim`, branch `main`.
4. Build command: `npm run test && npm run build` (roda os testes unitários antes do build). Publish directory: `dist`.
5. Conferir em **Environment variables** se `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` continuam configuradas.
6. Fazer um commit de teste e ver se o deploy aparece em **Deploys**. Se a conta do GitHub estiver bloqueada, a conexão pode falhar; nesse caso a publicação manual continua funcionando.
7. Reversão: em **Deploys**, abrir um deploy anterior e usar **Publish deploy**.

**6.3 — Reativar GitHub Actions e GitHub Pages**
1. Resolver a pendência de cobrança em https://github.com/settings/billing.
2. Em https://github.com/Simplesmente100/nosso-sim/actions, abrir a última execução do workflow e clicar em **Re-run jobs**.
3. Em **Settings → Pages**, conferir se a fonte é **GitHub Actions**. O endereço `https://simplesmente100.github.io/nosso-sim/` fica como alternativa; a Netlify continua sendo o endereço principal.
