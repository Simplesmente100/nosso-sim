# Roadmap do Nosso Sim

Próximos passos da plataforma gratuita de planejamento de casamento, da preparação para o beta à evolução do produto.

## Visão geral

As quatro fases do plano original estão publicadas em https://nosso-sim-casamento.netlify.app/. A próxima prioridade é deixar a plataforma segura e pronta para casais reais antes de divulgar e ampliar os recursos.

Há 31 itens futuros. Na Fase 5, os itens 5.3, 5.5, 5.6, 5.7 e 5.10 foram implementados (5.3 depende do envio de e-mails e 5.4/5.10 aguardam definições do Lucas), 5.8 e 5.9 estão parciais, e 5.1 continua bloqueado.

Situação em 29/12/2026. Regra fixa: usar somente recursos gratuitos e conferir os limites atuais de cada serviço antes de adotá-lo. Os esforços são estimativas de trabalho, não prazos: P = até 1 dia, M = 2 a 3 dias, G = 4 dias ou mais. Prioridades: P0 = essencial para o beta, P1 = alta, P2 = média, P3 = baixa. Bloqueado indica um impedimento atual; itens pendentes podem depender de outras tarefas.

## O que já foi entregue

O site está no ar no Netlify gratuito, com dados no Supabase. Os 40 testes automatizados passaram nesta revisão.

| Fase | Entregas | Status |
| --- | --- | --- |
| Fase 1 — MVP | Cadastro de casais, site com temas, contagem regressiva, mapa, galeria, RSVP, mural de recados, presentes por PIX e painel. | Feito |
| Fase 2 — Site completo | 12 temas, vídeo e música, padrinhos, eventos, páginas extras, site com senha, lista de convidados, save the date, convite digital e QR Code. | Feito |
| Fase 3 — Planejamento | Checklist, orçamento, calculadoras, enquetes, previsão do tempo, transmissão ao vivo, estatísticas, notificações e vários administradores. | Feito |
| Fase 4 — Recursos avançados | PWA instalável, telão da festa, gravata digital, álbum dos convidados, linha do tempo, monograma, tradução da interface, diretório de fornecedores, blog e exportação. | Feito |

## Distribuição por prioridade

| Fase | P0 | P1 | P2 | P3 | Total |
| --- | --- | --- | --- | --- | --- |
| Fase 5 — Estabilização, acesso e privacidade | 8 | 2 | 0 | 0 | 10 |
| Fase 6 — Qualidade e lançamento beta | 2 | 4 | 1 | 0 | 7 |
| Fase 7 — Lançamento público e crescimento | 0 | 4 | 2 | 1 | 7 |
| Fase 8 — Evolução do produto | 0 | 1 | 5 | 1 | 7 |

## Fase 5 — Estabilização, acesso e privacidade

**Marco:** Qualquer casal consegue se cadastrar, recuperar a conta e excluir seus dados, com a plataforma protegida contra perda de dados e abuso.

| Item | Prioridade | Esforço | Status | Dependências e bloqueios | Ação do Lucas |
| --- | --- | --- | --- | --- | --- |
| **5.1 — Configurar URLs de autenticação.** Definir https://nosso-sim-casamento.netlify.app/ como Site URL e https://nosso-sim-casamento.netlify.app/** nos redirecionamentos. Atualizar o guia do Supabase, que hoje só cita o GitHub Pages. | P0 | P | Bloqueado | Falta o login do Lucas no painel do Supabase; foi adiado por ele. | Sim: entrar no Supabase |
| **5.2 — Configurar envio de e-mails gratuito.** Conectar SMTP próprio, de preferência Brevo, ou Resend, e testar cadastro com um e-mail externo. Segundo a documentação do Supabase, o envio padrão só atende a equipe do projeto e limita a 2 mensagens por hora. Conferir limites e exigência de domínio antes de escolher. | P0 | P | Pendente | 5.1 ajuda no teste completo; cadastro em um provedor de e-mail. | Sim: criar a conta gratuita |
| **5.3 — Criar recuperação de senha.** Adicionar pedido de redefinição e tela de nova senha. O login atual só aceita e-mail e senha, sem recuperação. Traduzir os e-mails de autenticação para português. | P0 | P | Feito no código (pedido em /recuperar-senha e nova senha em /redefinir-senha); envio real do e-mail depende de 5.1 e 5.2; modelos de e-mail em português em docs/configurar-supabase.md | 5.2 para enviar os e-mails de recuperação. | Não |
| **5.4 — Publicar política de privacidade e termos (LGPD).** Criar as páginas de privacidade e termos, registrar o aceite no cadastro e avisar os convidados sobre o uso de seus dados. Os dados ficam no Supabase em us-east-2, nos EUA. | P0 | M | Feito como rascunho (/privacidade, /termos, aceite no cadastro, aviso de armazenamento local e aviso aos convidados); falta Lucas definir o contato [contato a definir], o prazo de retenção e aprovar os textos | Definir um contato de privacidade e o prazo de retenção dos dados. | Sim: definir contato e aprovar os textos |
| **5.5 — Permitir exclusão da conta e do casamento.** O painel exporta os dados em JSON e CSV, mas não há exclusão completa da conta. Apagar o casamento, os dados dos convidados e os arquivos de fotos, com confirmação e oferta de exportação antes. | P0 | M | Feito (/painel/conta: exportação antes, confirmação digitando EXCLUIR, apaga dados e fotos) | 5.4, para seguir a política de retenção. | Não |
| **5.6 — Reforçar proteção contra spam e abuso.** Já existem honeypot no RSVP e nos recados, moderação pelo casal e limite de fotos no álbum. Adicionar limites de frequência no banco para envios públicos e tentativas de senha do site, e CAPTCHA gratuito no cadastro. | P0 | M | Feito (limites de frequência no banco por IP-hash/casamento, limites de tamanho, honeypots extras); CAPTCHA Turnstile preparado e desligado por padrão | Se usar CAPTCHA, criar a configuração gratuita do provedor. | Sim: aprovar e ativar o CAPTCHA, se adotado |
| **5.7 — Revisar segurança e cabeçalhos do site.** Revisar as regras de acesso entre casais e papéis da equipe e os alertas do Supabase: 11 funções privilegiadas executáveis por visitantes e 13 por usuários logados, muitas necessárias aos formulários públicos. Adicionar cabeçalhos de segurança no Netlify. | P1 | M | Feito (revisão em docs/seguranca.md, privilégios reduzidos, cabeçalhos no Netlify, correção do upload de fotos do casal) | Nenhuma; começar pelas funções de acesso a convidados, fotos e chave PIX. | Não |
| **5.8 — Criar backups da plataforma e testar restauração.** O Supabase gratuito não faz backup automático. Fazer cópias periódicas do banco e das fotos, criptografadas e guardadas em local privado, nunca no repositório público, e testar uma restauração. Automatizar quando houver uma opção gratuita. | P0 | M | Parcial: script scripts/backup/backup.sh e docs/backups.md prontos; falta Lucas escolher o destino privado e rodar/testar a restauração | Escolher onde guardar as cópias privadas. | Sim: aprovar o local de armazenamento |
| **5.9 — Acompanhar limites e evitar pausa do Supabase.** Monitorar banco (500 MB), arquivos (1 GB) e tráfego (5 GB/mês), e definir cotas por casal com aviso de uso no painel. Criar uma rotina periódica de atividade contra a pausa após 1 semana sem uso e mostrar um aviso claro se o banco estiver indisponível. | P1 | M | Parcial: indicadores de uso no painel /#/admin, aviso de banco indisponível e docs/limites-supabase.md; cotas por casal e rotina keep-alive ainda pendentes | Nenhuma. O projeto está ativo no momento. | Não |
| **5.10 — Criar moderação básica da plataforma.** Adicionar botão de denúncia e um painel restrito para despublicar sites, fotos, fornecedores e avaliações abusivas, com registro das ações. Hoje só o casal modera o próprio site, e usuários cadastrados publicam fornecedores diretamente. | P0 | G | Feito no código (botão Denunciar, painel /#/admin, registro de ações); falta Lucas indicar a conta administradora (SQL em docs/moderacao-plataforma.md) | Definir qual conta será administradora da plataforma. | Sim: indicar a conta administradora |

## Fase 6 — Qualidade e lançamento beta

**Marco:** Um grupo pequeno de casais reais publica seu site e recebe confirmações sem erros graves.

| Item | Prioridade | Esforço | Status | Dependências e bloqueios | Ação do Lucas |
| --- | --- | --- | --- | --- | --- |
| **6.1 — Criar onboarding guiado.** Mostrar no painel os primeiros passos: data, local, história, lista de presentes, convidados e publicação, com progresso. Não preencher a data do cadastro com uma data fixa (hoje 18/09/2027), para evitar publicação com data errada. Organizar os 15 menus do painel. | P1 | M | Feito (assistente em /painel/primeiros-passos com progresso, pular e retomar; data do cadastro vazia; menus do painel agrupados; estados vazios com botões de ação) | Nenhuma. | Não |
| **6.2 — Automatizar testes e publicação no Netlify.** Conectar o Netlify ao repositório e mudar o comando de build para rodar os testes antes do build, com prévia de cada alteração e plano de reversão. Hoje a publicação é manual. | P1 | P | Pendente — passos documentados em docs/beta.md | Autorização para vincular o Netlify ao GitHub. O Netlify faz o próprio build, independente do GitHub Actions; ainda é preciso confirmar que a conexão funciona com a conta do GitHub bloqueada. | Sim: autorizar a conexão |
| **6.3 — Reativar GitHub Actions e GitHub Pages.** Depois de liberada a conta, rodar de novo o workflow existente. O GitHub Pages fica como hospedagem alternativa, e o Netlify continua como endereço principal. | P2 | P | Bloqueado — passos documentados em docs/beta.md | Conta do GitHub bloqueada por pendência de cobrança; as últimas execuções não iniciaram. Não bloqueia o Netlify. | Sim: resolver a pendência com o GitHub |
| **6.4 — Testar de ponta a ponta em dispositivos reais.** Percorrer cadastro, confirmação, criação, publicação, RSVP, PIX, álbum, site com senha e instalação do PWA em Android, iPhone e computador, incluindo o navegador interno do WhatsApp. Criar testes automatizados com Playwright, que é gratuito. | P0 | G | Parcial — testes Playwright automatizados (desktop e celular, `npm run test:e2e`) prontos; falta o teste manual em aparelhos reais | 5.1 e 5.2 para o cadastro completo; os demais fluxos podem ser testados antes. | Sim: testar no próprio celular ou indicar aparelhos |
| **6.5 — Auditar acessibilidade.** Verificar os 12 temas quanto a contraste, navegação por teclado, rótulos, leitores de tela e redução de movimento, usando ferramentas gratuitas como axe e Lighthouse, e corrigir os problemas. | P1 | M | Feito — axe sem violações sérias/críticas em 23 páginas (desktop e celular); ver docs/acessibilidade.md | Nenhuma. | Não |
| **6.6 — Melhorar desempenho e registrar erros.** Medir com Lighthouse no celular, dividir o código por página e avaliar hospedar as fontes no próprio site. Hoje todas as páginas são importadas no início. Adicionar tratamento de erros na interface e monitoramento gratuito, como o Sentry, sem enviar dados pessoais. | P1 | M | Feito — código dividido por página, fontes próprias, Lighthouse celular ≥ 93; registro próprio de erros no Supabase visível em /admin; Sentry opcional desligado | Conta gratuita somente se um serviço externo de erros for adotado. | Sim: criar a conta do monitoramento, se adotado |
| **6.7 — Fazer beta fechado com casais reais.** Convidar de 3 a 5 casais, acompanhando o cadastro e a publicação, e colocar no painel um formulário privado de feedback. Corrigir erros graves antes de abrir para o público. | P0 | M | Preparado — selo Beta, botão de feedback, painel de feedback e roteiro em docs/beta.md; falta convidar os casais (e itens 5.1 e 5.2) | Toda a Fase 5, além de 6.1, 6.4 e 6.5. | Sim: convidar os casais e aprovar o início |

## Fase 7 — Lançamento público e crescimento

**Marco:** A plataforma abre ao público com conteúdo real, boa apresentação nos buscadores e no WhatsApp, e métricas básicas de uso.

| Item | Prioridade | Esforço | Status | Dependências e bloqueios | Ação do Lucas |
| --- | --- | --- | --- | --- | --- |
| **7.1 — Criar SEO e prévia de links por casal.** Gerar rotas ou páginas com título, descrição e imagem próprios para cada casamento, principalmente para o WhatsApp. Adicionar sitemap e cadastrar no Google Search Console. Manter sites com senha fora da indexação. Hoje o site usa rotas com # e um único conjunto de metadados. | P1 | G | Pendente | Manter os links e QR Codes atuais funcionando por redirecionamento. | Sim: autorizar o cadastro no Google Search Console |
| **7.2 — Medir o uso da plataforma.** Adicionar métricas sem dados pessoais, no próprio Supabase ou com Cloudflare Web Analytics gratuito: visita, cadastro, site publicado e primeiro RSVP. Os contadores atuais são por site de casal. | P1 | M | Pendente | 5.4, para informar as métricas na política de privacidade. | Não |
| **7.3 — Incluir fornecedores reais.** Adicionar aprovação prévia de fornecedores e avaliações, substituir os cadastros fictícios e permitir remoção a pedido do fornecedor. O banco já aceita cadastro por usuários logados. | P1 | M | Pendente | 5.10; autorização dos próprios fornecedores. | Sim: ajudar a encontrar os primeiros fornecedores |
| **7.4 — Ampliar o blog e a vitrine de casamentos.** Revisar os 6 guias existentes e acrescentar artigos e relatos reais, com imagens de uso livre. Criar uma vitrine opcional de sites reais, somente com autorização do casal. Hoje o exemplo é o casal fictício Ana Clara & Bruno. | P2 | M | Pendente | 6.7 ou 7.6, para ter casais reais; manter o exemplo identificado. | Sim: aprovar o conteúdo e pedir depoimentos |
| **7.5 — Medir indicações e divulgar gratuitamente.** Aproveitar o rodapé "Criado gratuitamente com Nosso Sim", que já existe nos sites dos casais, adicionando origem do cadastro. Preparar materiais para WhatsApp e Instagram, sem recompensas pagas. | P2 | P | Pendente | 7.2 e lançamento público. | Sim: aprovar e fazer a divulgação |
| **7.6 — Abrir o lançamento público.** Consolidar o retorno do beta, conferir capacidade e publicar o anúncio no próprio site. | P1 | P | Pendente | Conclusão das Fases 5 e 6; recomendável ter 7.1 e 7.2. | Sim: aprovar o lançamento |
| **7.7 — Definir opções de endereço e domínio.** Manter o endereço gratuito do Netlify como padrão. Oferecer links mais curtos na mesma plataforma. Avaliar conectar à hospedagem, sem custo adicional de hospedagem, um domínio que o casal já possua. Não comprar domínios. | P3 | G | Pendente | 7.1. Registrar um domínio novo é pago; qualquer domínio próprio fica opcional e fora do padrão. | Sim: decidir se haverá suporte a domínios que já existam |

## Fase 8 — Evolução do produto

**Marco:** Novos recursos priorizados pelo retorno dos casais, sempre dentro dos limites gratuitos.

| Item | Prioridade | Esforço | Status | Dependências e bloqueios | Ação do Lucas |
| --- | --- | --- | --- | --- | --- |
| **8.1 — Enviar e-mail automático de RSVP e resumo diário.** Usar uma função do Supabase e o SMTP gratuito para avisar o casal de novas confirmações, com opção de resumo diário e cancelamento. Reservar a cota primeiro para e-mails de cadastro e recuperação. | P1 | M | Pendente | 5.2 e quota gratuita disponível. | Não |
| **8.2 — Organizar mesas e recepção do grande dia.** Adicionar mapa de mesas e lista de chegada dos convidados no dia da festa, e permitir adicionar a cerimônia ao calendário por arquivo .ics. | P2 | G | Pendente | Retorno do beta (6.7). | Não |
| **8.3 — Ampliar login social e verificação em duas etapas.** Adicionar login com Google e verificação em duas etapas opcional pelo Supabase Auth, que são recursos previstos no levantamento e ainda ausentes. | P2 | M | Pendente | 5.1; criar credenciais OAuth gratuitas no Google Cloud. | Sim: criar e autorizar o projeto no Google Cloud |
| **8.4 — Permitir traduzir o conteúdo escrito pelo casal.** Hoje a interface do site do casal tem português, inglês e espanhol por meio de um dicionário fixo. Adicionar campos para o casal escrever versões do próprio conteúdo, sem IA paga. | P2 | M | Pendente | Nenhuma. | Não |
| **8.5 — Ampliar comunicação e papelaria.** Adicionar mural de novidades do casal para convidados, com link de calendário, e modelos gratuitos para imprimir: menus, tags e cartões. Permitir recortar e ajustar fotos no navegador antes do envio. | P2 | G | Pendente | Conteúdo novo deve respeitar a proteção por senha do site. | Não |
| **8.6 — Criar modo pós-casamento e arquivamento.** Transformar o site em página de recordações, com agradecimento e opção de baixar as fotos, e aplicar o prazo de retenção com aviso prévio ao casal, liberando espaço no plano gratuito. | P2 | M | Pendente | 5.4, 5.5 e 5.8. | Sim: aprovar o prazo de retenção |
| **8.7 — Adaptar a plataforma para outros eventos.** Criar modelos para bodas, noivado, chá de bebê e formatura, reutilizando as páginas, confirmações e presentes. | P3 | G | Pendente | 7.6 e demanda observada no uso. | Não |

## Alternativas mantidas e limites gratuitos

| Tema | Decisão |
| --- | --- |
| Aplicativos nativos | O PWA instalável continua sendo a versão para Android e iPhone. Publicar nas lojas pode gerar custos. |
| Tradução por IA | Mantida a tradução da interface; o item 8.4 permite traduzir o conteúdo manualmente. |
| Importação por hashtag do Instagram | A API exige aprovação do Instagram. A alternativa é o álbum colaborativo, já entregue. |
| Cartão, boleto, WhatsApp automático e serviços comerciais | Continuam fora do escopo. Os presentes seguem por PIX direto, sem taxa, com confirmação manual pelo casal. |
| Limites dos serviços gratuitos | Se o uso se aproximar dos limites, reduzir armazenamento e dados ou pausar novos cadastros. A plataforma continua sem finalidade comercial, pois a API gratuita do Open-Meteo é para uso não comercial. |

## Fontes

- [README](../README.md), [plano original](plano-do-projeto.md) e [levantamento de recursos](levantamento-de-recursos.md).
- [Supabase: SMTP personalizado](https://supabase.com/docs/guides/auth/auth-smtp).
- [Supabase: backups no plano gratuito](https://supabase.com/kb/faqs/platform/free-plan-backups).
