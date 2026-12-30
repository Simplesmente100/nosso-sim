# Nosso Sim 💍

**Nosso Sim** é uma plataforma gratuita de planejamento e sites de casamento, inspirada no [iCasei](https://www.icasei.com.br) e no [Casar.com](https://www.casar.com), construída 100% com recursos gratuitos.

- **Site publicado (Netlify):** https://nosso-sim-casamento.netlify.app/
- **Site publicado (GitHub Pages):** https://simplesmente100.github.io/nosso-sim/
- **Site exemplo de casal (Ana Clara & Bruno):** https://nosso-sim-casamento.netlify.app/#/casal/ana-e-bruno

## O que já está no MVP

- **Plataforma pública:** página inicial, busca de casais, cadastro e login de casais, criação de site com endereço personalizado (`slug`).
- **Temas e personalização:** 5 temas de casamento responsivos (*Clássico Dourado*, *Jardim Botânico*, *Romance Rosé*, *Minimalista Editorial* e *Brisa do Mar*), com escolha de cor principal e combinação de fontes.
- **Site do casal:** capa com contagem regressiva ao vivo, *Nossa História*, *Cerimônia & Festa* (com mapa interativo OpenStreetMap + links Google Maps e Waze), *Dress Code*, *Dicas & Hospedagem* e *Galeria de Fotos* com lightbox.
- **Confirmação de presença (RSVP aberto):** nome, presença, adultos, crianças, contato, observações, proteção honeypot e painel de respostas com exportação CSV.
- **Mural de recados:** envio pelos convidados e moderação completa (aprovar, ocultar, excluir e responder) no painel.
- **Lista de presentes em dinheiro via PIX (taxa zero):** listas prontas (*Lua de Mel*, *Casa Nova*, *Cotas Divertidas*), presentes personalizados e cotas, geração de **PIX Copia e Cola (EMV BR Code com CRC16)** e **QR Code** direto no navegador com a chave PIX do casal, recado do convidado e confirmação de recebimento no painel.
- **Compartilhamento por WhatsApp** em um clique.

## Modo demonstração vs. Supabase

Sem as variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`, o aplicativo funciona automaticamente em **modo demonstração** usando `localStorage` (com o site de exemplo **Ana Clara & Bruno** pré-carregado e login de demonstração em 1 clique).

Para conectar seu projeto gratuito do Supabase, siga o passo a passo em [docs/configurar-supabase.md](docs/configurar-supabase.md) usando o script [supabase/schema.sql](supabase/schema.sql).

## Rodando localmente

```bash
npm install
npm test
npm run dev
```

Para gerar o build de produção:

```bash
npm run build
npm run preview
```

## Publicação

O GitHub Pages usa por padrão o caminho `/nosso-sim/`. No Netlify, o arquivo `netlify.toml` configura o build na raiz do domínio (`/`). Para definir outro caminho, use a variável de ambiente `VITE_BASE`:

```bash
VITE_BASE=/ npm run build
```

### GitHub Pages

O GitHub Pages publica a raiz da branch `gh-pages`, que contém apenas os arquivos compilados. Para publicar uma nova versão, defina `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` no ambiente ou no arquivo `.env.local` (ignorado pelo Git). Use somente a chave pública **anon** ou **publishable**, nunca a chave **secret** ou **service_role**.

```bash
npm ci
npm test
npm run deploy:gh-pages -- --dry-run   # gera e verifica o build sem publicar
npm run deploy:gh-pages
SMOKE_URL=https://simplesmente100.github.io/nosso-sim npm run smoke:live
```

O script gera o build com `/nosso-sim/`, cria `.nojekyll` e `404.html` e envia os arquivos para `gh-pages`, sem trocar a branch atual nem alterar a `main`. A publicação exige um diretório de trabalho sem alterações pendentes, acesso de escrita ao repositório e o [GitHub CLI](https://cli.github.com/) autenticado.

Se precisar configurar novamente a origem no GitHub Pages (configuração inicial, feita uma única vez):

```bash
gh api -X PUT repos/Simplesmente100/nosso-sim/pages -f build_type=legacy -f 'source[branch]=gh-pages' -f 'source[path]=/'
gh api -X POST repos/Simplesmente100/nosso-sim/pages/builds   # solicita um build inicial, se necessário
gh api repos/Simplesmente100/nosso-sim/pages/builds/latest --jq '{status,error,commit}'
```

Os envios seguintes para `gh-pages` atualizam o GitHub Pages automaticamente. O workflow `.github/workflows/deploy.yml` ficou apenas com execução manual e só deve ser usado se a origem do Pages voltar a ser GitHub Actions.

O deploy no Netlify é feito manualmente; envios para o GitHub não publicam automaticamente uma nova versão nesse endereço.

## Documentação

- [Como configurar o Supabase](docs/configurar-supabase.md)
- [Levantamento de recursos do iCasei e do Casar.com](docs/levantamento-de-recursos.md)
- [Roadmap dos próximos passos (Fases 5 a 8)](docs/roadmap.md)
- [Plano do projeto](docs/plano-do-projeto.md)
- [Acessibilidade](docs/acessibilidade.md)
- [Desempenho](docs/desempenho.md)
- [Beta fechado](docs/beta.md)

## Recursos da Fase 2 (entregues)

- **12 temas personalizáveis**, capa com foto ou vídeo, slideshow automático, galeria de vídeos (YouTube, Vimeo, MP4) e player flutuante de música de fundo (Spotify, YouTube ou MP3).
- **Padrinhos & Homenagens**, **eventos pré-casamento** (chá de panela, chá bar, chá de lingerie, despedida, jantar) e **páginas extras personalizadas**.
- **Ordenar, renomear e ocultar páginas** do menu do site do casal.
- **Proteção por senha aplicada no banco (Supabase RLS + pgcrypto + RPCs)** sem vazar conteúdo para leituras anônimas.
- **Lista de convidados** com grupos/famílias, **importação e exportação CSV**, **RSVP fechado** por lista com limite por convite e **campos personalizados**.
- **Presentes**: listas em **lojas externas**, registro manual e confirmação de contribuições, e **agradecimento por WhatsApp ou e-mail** com controle de quem já foi agradecido.
- **Save the Date e Convite Digital** (geração de PNG em alta resolução para Feed e Stories com QR Code), **QR Code do site** para download, **busca de casais aprimorada** e **Central de Ajuda** (`/ajuda`).

## Recursos da Fase 3 (entregues)

- **Checklist interativo de tarefas** com cronograma pronto de 24 etapas (12 meses antes até a reta final), prazos calculados automaticamente a partir da data do casamento, responsáveis, categorias, filtros e barra de progresso.
- **Planejador de orçamento interativo** com meta geral, previsto, contratado, pago, saldo a pagar, reserva de emergência configurável, cálculo de **quanto guardar por mês**, distribuição por categoria e **exportação CSV**.
- **Calculadora de custos do casamento** (por número de convidados, região e estilo da festa, com importação em 1 clique para o orçamento) e **Calculadora de comidas, bebidas e doces** (por convidados, duração, serviço e perfil de bebidas, com cópia rápida).
- **Listas extras & presentes flexíveis**: modelos prontos de **Chá de Panela**, **Chá Bar**, **Doações solidárias** e **Contribuição livre** (valor escolhido pelo convidado), múltiplas listas agrupadas em link único e **valor extra opcional** no checkout PIX.
- **Enquetes para convidados** com votação no site do casal (respeitando proteção por senha) e resultados em tempo real no painel e no site.
- **Previsão do tempo gratuita (Open-Meteo, sem chave de API)** exibida na página inicial e nos eventos do casal (previsão real até 15 dias antes; referência climática histórica para datas mais distantes).
- **Transmissão ao vivo (YouTube / Vimeo)** incorporada na página inicial do casal.
- **Estatísticas, contador de visitas por página/dia e Central de Notificações** no painel (RSVPs, recados, presentes e enquetes, com marcar tudo como lido e envio de resumo por e-mail via `mailto:` para o casal ou assessoria).
- **Múltiplos administradores / assessoria** com convites por e-mail, papéis (`casal`, `parceiro`, `assessoria`, `editor`), aceite pelo painel e **controle de acesso aplicado via RLS** no Supabase.
- **Editor de convites expandido** com 6 modelos visuais, 4 tipos de arte (**Save the Date**, **Convite Oficial**, **Evento Pré-Casamento** e **Comunicado de Adiamento** com nova data) e **biblioteca de textos e frases prontas**.
- *Deliberadamente adiado*: disparo automático de e-mail transacional a cada RSVP (#61) — exige provedor SMTP/API externo pago ou com credencial própria; coberto no plano gratuito pela Central de Notificações no painel + resumo por e-mail em 1 clique (`mailto:`).


## Recursos da Fase 4 (entregues)

- **PWA instalável** (`manifest.webmanifest`, ícones 192/512 px, `sw.js` e aviso de instalação), substituindo aplicativos nativos pagos.
- **Telão interativo da festa** (`/casal/:slug/telao`) em tela cheia com rotação automática de fotos, fotos aprovadas dos convidados, recados, gravata digital e QR Codes ao vivo.
- **Gravata digital via PIX** (`/casal/:slug/gravata`) com valores sugeridos, valor livre, meta, ranking/feed de participantes e geração de PIX Copia e Cola + QR Code direto para a chave do casal.
- **Linha do tempo do grande dia** (cronograma com ícones, horários, locais e roteiro pronto em 1 clique).
- **Álbum colaborativo de convidados** (`/casal/:slug/album`) com compressão automática no navegador (JPEG até 1280px, respeitando o limite gratuito de 1 GB do Supabase Storage), limite de tipo/tamanho e fila de moderação no painel.
- **Gerador de monograma** (5 estilos em SVG com download), **introdução animada** (envelope, cortina ou fade) e **tradução do site do casal** (`PT / EN / ES`).
- **Diretório de fornecedores e assessorias** (`/fornecedores`) com filtros, avaliações por estrelas e cadastros fictícios claramente marcados como *Exemplo*.
- **Blog e guias de inspiração** (`/blog`) com artigos editoriais gratuitos sobre planejamento, orçamento, etiqueta, PIX e tendências.
- **Exportação completa e recordação do site** (`/painel/exportar`): backup completo em JSON, planilhas CSV (recados e contribuições) e **Recordação do Site / Livro de Recados** pronto para imprimir ou salvar em PDF.


## Recursos da Fase 5 (estabilização, acesso e privacidade)

- **Recuperação de senha:** link "Esqueci minha senha" no login (`/recuperar-senha`) e tela de nova senha (`/redefinir-senha`) compatível com rotas em `#`. O envio real dos e-mails depende da configuração de URLs e do SMTP (ver [docs/configurar-supabase.md](docs/configurar-supabase.md)).
- **Exclusão de conta (LGPD):** em `/painel/conta`, com oferta de exportação antes, confirmação digitando `EXCLUIR`, remoção dos casamentos, dados dos convidados e arquivos de fotos.
- **Privacidade:** [Política de Privacidade](https://nosso-sim-casamento.netlify.app/#/privacidade) e [Termos de Uso](https://nosso-sim-casamento.netlify.app/#/termos) em rascunho, aceite obrigatório no cadastro, aviso sobre armazenamento local e aviso de uso de dados nos formulários de convidados.
- **Anti-spam:** limites de frequência no banco por casamento e por IP (guardado só como hash), limites de tamanho, honeypots nos formulários públicos e CAPTCHA Turnstile opcional (desligado por padrão).
- **Segurança:** revisão documentada em [docs/seguranca.md](docs/seguranca.md), privilégios reduzidos, cabeçalhos de segurança no Netlify e correção do envio de fotos do casal para o Storage.
- **Moderação da plataforma:** botão **Denunciar** nos sites, recados, fotos de convidados, fornecedores e avaliações, e painel restrito `/admin` com registro de ações e indicadores de uso do plano gratuito.
- **Backups:** script [scripts/backup/backup.sh](scripts/backup/backup.sh) e guia em [docs/backups.md](docs/backups.md).
- **Limites e pausa do Supabase:** [docs/limites-supabase.md](docs/limites-supabase.md).
- [Moderação da plataforma: como indicar o administrador](docs/moderacao-plataforma.md)

## Recursos da Fase 6 (qualidade e lançamento beta)

- **Cadastro guiado (6.1):** depois do primeiro acesso, o casal novo é levado a `/painel/primeiros-passos`: nomes, data, cidade/local, tema, chave PIX, primeira lista de presentes e publicação, com barra de progresso, opção de pular e retomada de onde parou. A data do cadastro não vem mais preenchida. Os menus do painel foram agrupados (Comece aqui, Site do casal, Convidados, Planejamento, Conta) e as telas vazias mostram botões de ação.
- **Testes de ponta a ponta (6.4):** Playwright em modo demonstração, desktop e celular: `npm run test:e2e` (instale o navegador com `npx playwright install chromium`).
- **Acessibilidade (6.5):** auditoria com axe e correções de contraste, rótulos, foco, link para pular ao conteúdo e movimento reduzido. Ver [docs/acessibilidade.md](docs/acessibilidade.md).
- **Desempenho (6.6):** páginas carregadas sob demanda, fontes hospedadas no próprio site, imagens com carregamento tardio. Lighthouse no celular ≥ 93. Ver [docs/desempenho.md](docs/desempenho.md). Análise do pacote: `npm run analyze`.
- **Registro de erros (6.6):** erros do navegador e da interface são gravados no Supabase sem dados pessoais e aparecem em `/admin` → **Erros do site**. Se a tela quebrar, aparece uma mensagem amigável. O Sentry é opcional e fica desligado (ative com `VITE_SENTRY_ENABLED=true` e `VITE_SENTRY_DSN`).
- **Beta (6.7):** selo **Beta**, botão **Feedback** e aba **Feedback do beta** em `/admin`. Roteiro de testes, rascunho de convite e passos dos itens 6.2 e 6.3 em [docs/beta.md](docs/beta.md).

## Otimização de armazenamento e consultas

- Capa, fotos dos padrinhos e galeria ficam no Supabase Storage (`fotos-casamento`), sem base64 no banco; o arquivo é apagado quando a foto é excluída ou trocada.
- Cotas por casamento: 30 MB de arquivos e 5 MB de dados, aplicadas no banco, com medidor no painel do casal e uso por casamento em `/#/admin`.
- Telão atualizado a cada 30 s só com o que mudou; consultas periódicas pausam com a aba escondida e usam espera progressiva em falhas.
- Exportações CSV protegidas contra injeção de fórmulas.
- `npm run deploy:gh-pages` e `npm run deploy:netlify` rodam os testes de unidade antes de publicar.

Veja [docs/limites-supabase.md](docs/limites-supabase.md).
