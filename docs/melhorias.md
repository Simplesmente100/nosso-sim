# Levantamento de melhorias — Nosso Sim

Data: 29/12/2026. Revisão feita no site publicado (https://nosso-sim-casamento.netlify.app/), no modo demonstração local (build de demonstração servido pelo `vite preview`), no código do repositório (commit 81a5d13) e nas páginas públicas do iCasei e do casar.com.

As capturas de tela citadas estão em `/workspace/nosso-sim-review/` no computador de trabalho (não foram versionadas).

## Resumo executivo

O Nosso Sim já tem um conjunto de recursos comparável ao dos concorrentes e uma vantagem clara: a lista de presentes por PIX vai direto para a conta dos noivos, sem taxa, enquanto o iCasei cobra a partir de 3,69% e o casar.com cobra 3,89% por presente. O visual é consistente e elegante, e os testes passam (66 de unidade).

Porém, a revisão encontrou **2 problemas graves no site publicado**:

1. Todos os links "Site exemplo" / "Ver site exemplo (Ana & Bruno)" (menu, página inicial e cartão de demonstração) levam a **"Site não encontrado"**, porque o casal de exemplo não existe no banco do Supabase.
2. A página **Buscar casal** aparece vazia ("Nenhum site encontrado para “”"), sem nenhum casamento listado.

Também há problemas que afetam justamente o casal novo: o site nasce **publicado** antes de estar pronto, mostra a previsão do tempo de **Brasília** quando a cidade não foi informada e exibe **"Local a definir"** com botões de mapa que buscam esse texto. No computador, o cabeçalho do site do casal **corta os nomes** e esconde itens do menu, e o aviso de armazenamento local **cobre formulários** no celular e no computador.

Foram registradas **35 melhorias**: 2 P0, 7 P1, 12 P2 e 14 P3. Todas são compatíveis com recursos gratuitos.

Os itens que dependem do Lucas continuam pendentes e não foram repetidos como achados novos: URLs de autenticação do Supabase, SMTP gratuito (Brevo), contato e aprovação dos textos de LGPD, conta administradora da plataforma, ligação Netlify↔GitHub, bloqueio de cobrança do GitHub, testes em aparelhos reais e escolha dos casais do beta.

## Legenda

- **Impacto**: alto, médio ou baixo.
- **Esforço**: P (pequeno, até algumas horas), M (médio, 1 a 3 dias), G (grande, mais de 3 dias).
- **Prioridade**: P0 (corrigir já), P1 (antes do beta), P2 (antes do lançamento público), P3 (quando houver tempo).
- **Grátis**: compatível com recursos gratuitos.

## Ganhos rápidos (alto ou médio impacto, esforço P)

| # | Melhoria | Prioridade |
| --- | --- | --- |
| M01 | Consertar os links do site exemplo no site publicado | P0 |
| M02 | Fazer a busca de casais listar os casamentos publicados | P0 |
| M03 | Não publicar o site automaticamente ao criar a conta | P1 |
| M04 | Não mostrar clima de Brasília quando a cidade não foi informada | P1 |
| M05 | Esconder "Local a definir" e os botões de mapa sem endereço | P1 |
| M06 | Parar de cortar os nomes e o menu no cabeçalho do site do casal | P1 |
| M07 | Impedir que o aviso de armazenamento cubra formulários | P1 |
| M08 | Atualizar "5 temas" para 12 temas na página inicial | P2 |
| M09 | Trocar o termo técnico "RLS" por linguagem simples no painel | P2 |
| M10 | Corrigir a mensagem de busca vazia com aspas “” | P2 |
| M11 | Deixar o campo de valor extra do PIX vazio em vez de "0" | P3 |

## Lista completa

| # | Categoria | Melhoria | Evidência | Impacto | Esforço | Prioridade | Grátis | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| M01 | funcionalidade | **Site exemplo quebrado no ar.** Os links "Site exemplo" do menu, "Ver site exemplo (Ana & Bruno)" da página inicial e o cartão de demonstração apontam para `/casal/ana-e-bruno`, que mostra "Site não encontrado" no site publicado, porque o casal de exemplo só existe no modo demonstração. É o principal caminho para um visitante ver como fica um site. Correção: criar o casal de exemplo no Supabase (marcado como exemplo) ou apontar o link para um site real autorizado; adicionar teste que abre o link no build de produção. | live-desktop-casal-ana-e-bruno.png; src/services/demoConstants.ts:1; src/pages/platform/LandingPage.tsx:97,129,270; src/components/PlatformHeader.tsx:33,97 | alto | P | P0 | sim | **Corrigido** — site exemplo Ana Clara & Bruno criado no Supabase (vitrine somente leitura, `eh_exemplo`), com ilustrações próprias |
| M02 | funcionalidade | **Busca de casais vazia no ar.** Abrindo "Buscar casal" sem digitar nada, a página mostra "Nenhum site encontrado para “”". Convidado que perdeu o link não encontra o casamento. Verificar se não há casamentos publicados no banco ou se a função `buscar_casamentos_publicos` está falhando; mostrar um estado vazio amigável quando realmente não houver resultados. | live-desktop-buscar-sem-termo.png; live-desktop-buscar-resultado.png; src/pages/platform/SearchPage.tsx:17 | alto | P | P0 | sim | **Corrigido** — causa: o banco real não tinha nenhum casamento (0 linhas em `casamentos`); a busca funcionava. Agora lista os sites publicados, com o exemplo em destaque, e tem estado vazio amigável |
| M03 | funcionalidade | **Site nasce publicado.** Ao criar a conta, o casamento já fica `publicado = true`, antes de o casal preencher local, fotos ou história. Sites incompletos ficam visíveis para qualquer pessoa com o link e aparecem na busca. Sugestão: criar como rascunho e publicar no passo 7 do assistente. | supabase/schema.sql:28 (`publicado boolean not null default true`); src/services/supabaseDataService.ts:353; src/services/localDataService.ts:383 | alto | P | P1 | sim | **Corrigido** — sites novos nascem como rascunho (`publicado` padrão `false`) e são publicados no passo final do assistente ou em Site |
| M04 | funcionalidade | **Clima de Brasília para casal sem cidade.** O padrão da cidade do PIX é "Brasil", e a busca de cidade do serviço de clima transforma "Brasil" em "Brasília, Distrito Federal". Um casal novo vê "Clima típico na data — Brasília" na página inicial e nos eventos. Confirmado: a API de geocodificação do Open-Meteo devolve Brasília para "Brasil". | demo-desktop-novo-inicio.png; demo-desktop-novo-evento.png; src/pages/couple/CoupleHomePage.tsx:16; src/services/supabaseDataService.ts:356; src/utils/weather.ts:33 | alto | P | P1 | sim | **Corrigido** — o clima só aparece com cidade do clima, endereço/local real do evento ou coordenadas; não usa mais `cidade_pix` |
| M05 | UX/visual | **Placeholder "Local a definir" público, com botões de mapa.** No site de um casal novo, a página de eventos mostra "Local a definir" e oferece "Abrir no Google Maps" e "Abrir no Waze", que pesquisam esse texto. Esconder o local e os botões enquanto não houver endereço. | demo-desktop-novo-evento.png; src/services/supabaseDataService.ts:391; src/pages/couple/CoupleEventsPage.tsx:33,105 | médio | P | P1 | sim | **Corrigido** — "Local a definir" e botões Maps/Waze ficam ocultos sem local/endereço |
| M06 | UX/visual | **Cabeçalho do site do casal corta nomes e menu no computador.** Em 1366 px, "Ana Clara & Bruno" aparece como "Ana Clara …" e "Marina & Pedro" como "Marina & P…"; itens do fim do menu ("Gravata Digital", páginas extras) ficam escondidos numa rolagem horizontal sem indicação, e em inglês o último item aparece cortado. Dar mais espaço ao nome, reduzir espaçamentos ou usar o menu compacto antes. | vp-demo-desktop-casal-inicio.png; demo-desktop-novo-inicio.png; demo-desktop-casal-inicio-en.png; src/pages/couple/CoupleLayout.tsx:354,365,372 | médio | P | P1 | sim | **Corrigido** — nomes sem corte e itens que não cabem vão para o menu "Mais" |
| M07 | UX/visual | **Aviso de armazenamento local cobre o conteúdo.** O aviso fixo no canto inferior direito cobre campos do RSVP no celular, a caixa de aceite dos termos no cadastro e o QR Code do painel no computador. No celular ele ocupa boa parte da primeira tela. Reduzir o aviso, colocá-lo como faixa no rodapé ou reservar espaço para ele. | vp-demo-mobile-casal-confirmar.png; demo-desktop-criar.png; demo-desktop-painel-inicio.png; vp-demo-mobile-landing.png | médio | P | P1 | sim | **Corrigido** — aviso virou faixa compacta no topo, dentro do fluxo da página |
| M08 | conteúdo/copy | **Página inicial diz "5 temas"**, mas o site tem 12 temas desde a Fase 2. | src/pages/platform/LandingPage.tsx:178 | médio | P | P2 | sim | **Corrigido** — página inicial mostra 12 temas |
| M09 | conteúdo/copy | **Jargão técnico no painel do casal.** A página Equipe diz "O acesso é protegido por RLS no banco." e a configuração de senha do site também cita "RLS". Trocar por texto simples, como "Só quem você convidar consegue editar". | src/pages/dashboard/DashboardTeamPage.tsx:100; src/pages/dashboard/DashboardSitePage.tsx:930 | baixo | P | P2 | sim | Pendente |
| M10 | conteúdo/copy | **Mensagem de busca vazia com aspas vazias**: "Nenhum site encontrado para “”" quando não há termo. Mostrar "Ainda não há sites publicados" ou listar os sites. | live-desktop-buscar-sem-termo.png; src/pages/platform/SearchPage.tsx:83 | baixo | P | P2 | sim | **Corrigido** — junto com M02 |
| M11 | UX/visual | **Campo "valor extra" do PIX começa com "0"**, o que parece um valor preenchido. Deixar vazio com placeholder. | vp-demo-desktop-pix-modal.png; vp-demo-mobile-pix-modal.png | baixo | P | P3 | sim | Pendente |
| M12 | conversão | **Página inicial sem prova social nem comparação.** O iCasei destaca "8.828 casais já avaliaram, nota 4,97" e depoimentos; o casar.com compara taxas numa tabela. O Nosso Sim não mostra depoimentos nem destaca a vantagem de taxa zero. Sugestão: seção "Por que o Nosso Sim" comparando taxa da lista (0% contra ~3,7–3,9%) e, depois do beta, depoimentos reais autorizados. | vp-live-desktop-landing.png; https://www.icasei.com.br ; https://www.casar.com | alto | M | P1 | sim | **Corrigido** — seção "Lista de presentes com taxa zero" (0% contra ~3,7% a 3,9% em outras plataformas, levantamento de 29/12/2026, sem citar nomes) |
| M13 | conversão | **Vitrine de modelos pouco visual.** Os concorrentes mostram vários sites de exemplo navegáveis ("Ver site"). O Nosso Sim mostra o tema só como amostra de cor no cadastro e tem um único site exemplo (hoje quebrado). Mostrar prévias reais dos 12 temas. | demo-desktop-criar.png; https://www.casar.com | médio | M | P2 | sim | Pendente |
| M14 | conversão | **Selo "BETA" no logotipo** passa impressão de produto inacabado. Manter durante o beta e remover no lançamento público (roadmap 7.6). | vp-live-desktop-landing.png | baixo | P | P3 | sim | Pendente |
| M15 | funcionalidade | **Confirmação de presente PIX é declarada pelo convidado.** Como o PIX vai direto ao banco dos noivos, a plataforma não sabe se o pagamento aconteceu; o convidado informa nome e recado. Deixar claro para o convidado o passo a passo e facilitar para o casal marcar "recebido" conferindo o extrato. | vp-demo-desktop-pix-modal.png | médio | M | P2 | sim | Pendente |
| M16 | funcionalidade | **Presentes só por PIX.** iCasei e casar.com aceitam cartão e boleto, cobrando taxa. Sem taxa não há como intermediar cartão de graça; manter PIX e listas em lojas externas, e explicar isso ao convidado na lista. | https://ajuda.casar.com/support/solutions/articles/73000559928-como-funciona-a-lista-de-presentes-do-casar-com- ; vp-demo-desktop-casal-presentes.png | baixo | P | P3 | sim | Pendente |
| M17 | funcionalidade | **Tradução para inglês incompleta.** Com EN selecionado, continuam em português: a data ("19 de junho de 2027"), os rótulos da contagem (DIAS, HORAS…), os botões "Confirmar Presença" e "Ver Lista de Presentes", "Enquetes do Casamento", os cartões de atalho e o formulário de RSVP. Formatar datas pelo idioma e completar o dicionário. | demo-desktop-casal-inicio-en.png; demo-desktop-casal-confirmar-en.png | médio | M | P2 | sim | Pendente |
| M18 | funcionalidade | **Páginas vazias de casal novo sem chamada para ação útil ao convidado.** História, fotos, presentes e padrinhos de um casal novo mostram textos de espaço reservado ("Conte aqui como vocês se conheceram…"), escritos para o casal, não para o convidado. Esconder páginas vazias do menu ou usar texto neutro. | demo-desktop-novo-historia.png; demo-desktop-novo-fotos.png; demo-desktop-novo-presentes.png | médio | P | P2 | sim | Pendente |
| M19 | funcionalidade | **Vídeo do site exemplo indisponível.** O vídeo da galeria de Ana & Bruno (jfKfPfyJRdk) apareceu como "Vídeo indisponível" no navegador de teste. Trocar por um vídeo que permita incorporação. | demo-desktop-casal-fotos.png; src/services/demoSeed.ts:96 | baixo | P | P3 | sim | Pendente |
| M20 | funcionalidade | **Informações de hospedagem e dicas para convidados.** O casar.com destaca "Hospedagem e dicas" com hotéis próximos. No Nosso Sim isso só é possível por página extra. Um bloco próprio de hospedagem facilitaria. | https://www.casar.com | baixo | M | P3 | sim | Pendente |
| M21 | SEO | **Sem título por página, sem Open Graph, sem robots.txt e sitemap.** Todas as rotas usam o título "Nosso Sim — Site de Casamento Gratuito"; o código nunca altera `document.title`; `/robots.txt` e `/sitemap.xml` respondem 404. Links de casais compartilhados no WhatsApp não têm prévia própria, agravado pelo uso de rotas com "#". Já previsto no roadmap 7.1. | index.html:9; https://nosso-sim-casamento.netlify.app/robots.txt (404); src/App.tsx:57 | alto | G | P2 | sim | Pendente |
| M22 | SEO | **Rotas com "#" (HashRouter)** dificultam indexação e prévias. Avaliar BrowserRouter com redirecionamento SPA do Netlify (`/* /index.html 200`). | src/App.tsx:57 | médio | M | P2 | sim | Pendente |
| M23 | desempenho | **Imagens externas do Unsplash.** Capas, presentes, fornecedores e blog carregam imagens de images.unsplash.com, o que depende de terceiro e baixa arquivos grandes. Hospedar versões otimizadas (WebP, tamanhos menores) no próprio site. | src/services/demoSeed.ts (14 URLs); src/data/presetGifts.ts; src/data/demoVendors.ts | médio | M | P2 | sim | Pendente |
| M24 | desempenho | **46 arquivos de fonte (2,0 MB) no pacote**, de 5 famílias com variantes itálicas e latin-ext. O navegador só baixa o necessário, mas vale conferir se todas as famílias e itálicos são usados e remover os demais para reduzir o deploy. | src/assets/fonts (46 arquivos) | baixo | P | P3 | sim | Pendente |
| M25 | acessibilidade | **Botão de arquivo em inglês.** O seletor de foto de capa mostra "Choose File / No file chosen", texto padrão do navegador em inglês. Usar um botão personalizado em português. | demo-desktop-painel-site.png | baixo | P | P3 | sim | Pendente |
| M26 | acessibilidade | **Menu do site do casal com rolagem horizontal escondida** (ver M06): itens fora da área visível podem passar despercebidos por quem usa teclado ou leitor de tela. | src/pages/couple/CoupleLayout.tsx:372 | médio | P | P2 | sim | Pendente |
| M27 | segurança | **Vulnerabilidades em dependências de teste.** `npm audit` aponta 3 vulnerabilidades (2 críticas em tinypool, 1 moderada em @vitest/mocker), todas via vitest, que é dependência de desenvolvimento; `npm audit --omit=dev` mostra 0. A correção exige vitest 5 (mudança incompatível). Atualizar e rodar os testes. | npm audit | baixo | M | P3 | sim | Pendente |
| M28 | segurança | **CSP bloqueia script injetado pela Netlify.** No site publicado, o console registra violação de CSP por script inline; a origem é o script `/.netlify/scripts/hud` que a Netlify injeta. Não afeta o site, mas polui o registro de erros. Desativar o snippet da Netlify se não for usado. | crawl.json (landing live); HTML publicado, linha 27 | baixo | P | P3 | sim | Pendente |
| M29 | segurança | **Busca pública lista todos os casamentos publicados** (até 100) para qualquer visitante, com termo vazio. Avaliar exigir pelo menos 3 letras e respeitar casais que não querem aparecer na busca. | supabase/migrations/20261229043500_fase_2_site_completo.sql:544-553 | médio | P | P2 | sim | Pendente |
| M30 | código/qualidade | **Camadas de dados grandes e duplicadas.** `localDataService.ts` tem 1.954 linhas e `supabaseDataService.ts` 1.578, com a mesma lógica repetida (padrões, validações, sementes). Extrair regras comuns e dados de exemplo para módulos compartilhados. | wc -l src/services/*.ts | médio | G | P3 | sim | Pendente |
| M31 | código/qualidade | **Páginas muito grandes.** `DashboardSitePage.tsx` (972 linhas), `DashboardPartyPage.tsx` (723), `DashboardRsvpPage.tsx` (547) e `CoupleLayout.tsx` (480) concentram várias abas e formulários. Dividir em componentes por aba. | wc -l src/pages/** | baixo | M | P3 | sim | Pendente |
| M32 | código/qualidade | **Erros engolidos.** Há 8 `catch(() => undefined)`/`catch(() => {})`, inclusive no carregamento do assistente de primeiros passos, o que pode esconder falhas sem aviso ao casal nem registro. | src/pages/dashboard/DashboardOnboardingPage.tsx:59-60; src/components/OnboardingCard.tsx:32 | baixo | P | P3 | sim | Pendente |
| M33 | código/qualidade | **Endereço antigo do GitHub Pages como reserva.** `getPublicCoupleUrl` usa `https://simplesmente100.github.io/nosso-sim/` quando não há janela, endereço que não está publicado. Usar o endereço do Netlify. | src/utils/format.ts:43 | baixo | P | P3 | sim | Pendente |
| M34 | código/qualidade | **Lacunas de teste.** Os testes de ponta a ponta rodam só contra o build de demonstração; nada verifica o site publicado nem o modo Supabase (foi assim que M01 e M02 passaram). Adicionar uma verificação simples pós-publicação (links do exemplo, busca, páginas principais) e testes de paridade entre as duas camadas de dados. | playwright.config.ts; e2e/ | alto | M | P1 | sim | **Corrigido** — `npm run smoke:live` verifica o site publicado contra o Supabase real |
| M35 | operação | **Dependências principais atrasadas em versões maiores** (Vite 6→8, Vitest 3→5, TypeScript 5→7, plugin React 4→6, lucide 0.487→1.x). Planejar atualização gradual com testes. | npm outdated | baixo | M | P3 | sim | Pendente |

## Comparação com iCasei e casar.com

| Aspecto | iCasei | casar.com | Nosso Sim |
| --- | --- | --- | --- |
| Preço do site | Planos; concorrente citado oferece 15 dias grátis | Grátis | Grátis |
| Taxa da lista de presentes | A partir de 3,69% | 3,89% | 0% (PIX direto para os noivos) |
| Pagamento de presentes | Processado pela plataforma | PIX, boleto e cartão | PIX direto; confirmação declarada pelo convidado |
| Prova social | 8.828 avaliações, nota 4,97, depoimentos | Credibilidade "desde 2001" | Nenhuma ainda |
| Modelos | Layouts premium com introdução, save the date e convite | Vários temas com "Ver site" | 12 temas, prévia só por amostra de cor |
| Site exemplo | — | — | Link quebrado no site publicado (M01) |
| Hospedagem e dicas | — | Seção própria | Só por página extra |

Fontes: https://www.icasei.com.br , https://suporte.icasei.com.br/hc/pt-br/articles/360004474992 , https://www.casar.com , https://ajuda.casar.com/support/solutions/articles/73000559928

Onde o Nosso Sim está melhor: taxa zero na lista, ferramentas de planejamento (checklist, orçamento, calculadoras), telão da festa, álbum dos convidados e tradução da interface. Onde está pior: confiança (sem prova social), vitrine de modelos, prévia de links e o site exemplo quebrado.

## Ordem sugerida

1. M01 e M02 (site publicado com links quebrados e busca vazia).
2. M03, M04, M05, M06, M07 (experiência do casal novo e leitura no celular).
3. M34 (verificação pós-publicação) e M12 (conversão).
4. Demais P2 antes do lançamento público, junto com o roadmap da Fase 7.
5. P3 quando houver tempo.

Publicação contínua: a ligação Netlify↔GitHub (roadmap 6.2) continua pendente e depende do Lucas; não foi contada como achado novo.


## Status das correções (29/12/2026)

Todos os itens P0 (M01, M02) e P1 (M03, M04, M05, M06, M07, M12, M34) foram corrigidos, além de M08 e M10, que eram pequenos e ligados a eles.

- **M01:** o casal fictício Ana Clara & Bruno foi criado no Supabase pelo arquivo `supabase/seed_site_exemplo.sql`. Ele pertence a um usuário de sistema sem senha e banido, está marcado com `eh_exemplo = true` e é somente leitura (o banco bloqueia alterações, exclusão e envios de convidados: RSVP, recados, presentes, gravata, enquetes e álbum). O site mostra a faixa "Site de exemplo" e avisos amigáveis no lugar dos formulários. As imagens são ilustrações próprias em `public/exemplo/`. O exemplo e seu usuário não entram nas estatísticas de uso da plataforma. No modo demonstração o exemplo continua interativo, para os testes.
- **M02:** a função de busca não estava falhando; o banco real simplesmente não tinha nenhum casamento cadastrado. Com o site exemplo, a busca sem termo passa a listar os sites publicados (exemplo primeiro, depois os mais recentes).
- **M03:** o padrão de `publicado` passou a ser `false` (migração `20261229210000_melhorias_p0_p1_exemplo_rascunho_busca.sql`). Sites já existentes não mudam. O casal vê a faixa "Rascunho" ao pré-visualizar.
- **M34:** `npm run smoke:live` abre o site publicado com Playwright headless e confere página inicial, site exemplo e suas páginas, busca, entrar, criar site e os ajustes visuais.

## Otimização de armazenamento e consultas (29/12/2026)

As recomendações de [reaproveitamento-orcaobras.md](reaproveitamento-orcaobras.md) (passos 1 a 5) foram aplicadas: imagens no Storage sem base64 e com exclusão do arquivo, consultas pausadas em abas escondidas, telão incremental, cotas de 30 MB de arquivos e 5 MB de dados por casamento, CSV protegido contra fórmulas e testes de unidade antes de publicar. Detalhes em [limites-supabase.md](limites-supabase.md).
