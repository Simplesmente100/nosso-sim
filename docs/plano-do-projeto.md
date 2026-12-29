# Plano do projeto Nosso Sim

> Plataforma de planejamento de casamento com todos os recursos do iCasei e do Casar.com, construída **somente com recursos gratuitos** e publicada no endereço gratuito do GitHub Pages.
> Veja também: [Levantamento de recursos](levantamento-de-recursos.md).

## 1. Objetivo

Permitir que um casal:
1. crie e personalize o **site do casamento**;
2. receba **confirmações de presença** e gerencie a **lista de convidados**;
3. monte uma **lista de presentes** recebidos por PIX direto na conta do casal;
4. receba **recados** dos convidados;
5. **planeje** o casamento com checklist, orçamento e calculadoras.

E permitir que os convidados encontrem todas as informações do evento num só lugar.

## 2. Restrições

- Usar apenas recursos gratuitos. Nada de serviços pagos.
- Hospedagem no GitHub Pages: **https://simplesmente100.github.io/nosso-sim**
- O GitHub Pages serve apenas arquivos estáticos (HTML, CSS e JS). Não roda servidor nem banco de dados.
- O repositório `Simplesmente100/nosso-sim` hoje é **privado**.

## 3. Pontos de atenção antes de começar

### 3.1 O repositório precisa ser público
Segundo a [documentação do GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits), o Pages está disponível em repositórios **públicos** no plano GitHub Free. Em repositórios privados, só com plano pago (Pro, Team ou Enterprise).

Para usar o endereço gratuito, o repositório precisa ser **tornado público**. Essa mudança **não foi feita** e depende da aprovação do Lucas.

Com o repositório público, qualquer pessoa consegue ver o **código**. Isso não expõe dados dos casais, que ficam no banco de dados, nem senhas, desde que nenhuma chave secreta seja colocada no código. A chave pública do Supabase (anon key) pode ficar no código, porque a proteção vem das regras de acesso do banco.

### 3.2 Uso comercial do GitHub Pages
A mesma documentação diz que o GitHub Pages não deve ser usado como hospedagem de um negócio online, site de e-commerce ou SaaS comercial, nem para transações sensíveis. Para um projeto pessoal ou demonstrativo, tudo bem. Se o Nosso Sim virar um serviço comercial, será preciso migrar para outra hospedagem estática gratuita, como Cloudflare Pages ou Netlify.

### 3.3 Limites do GitHub Pages
- Site publicado de até 1 GB.
- Banda de até 100 GB por mês (limite flexível).
- Publicação por GitHub Actions não tem o limite de 10 builds por hora.

## 4. Arquitetura proposta

```
┌────────────────────────────┐        ┌─────────────────────────────────┐
│  Navegador do casal ou     │        │  Supabase (plano gratuito)      │
│  do convidado              │ ─────► │  • Postgres (dados)             │
│                            │  API   │  • Auth (login do casal)        │
│  Site estático (React)     │ ◄───── │  • Storage (fotos)              │
│  GitHub Pages              │        │  • Regras RLS (segurança)       │
└────────────────────────────┘        └─────────────────────────────────┘
          │
          └──► PIX "copia e cola" e QR Code gerados no próprio navegador,
               com a chave PIX do casal (o dinheiro vai direto para o casal)
```

- **Front-end estático** publicado no GitHub Pages por GitHub Actions a cada push na `main`.
- **Back-end como serviço (BaaS)**: o Supabase gratuito cobre login, banco, fotos e regras de acesso, sem servidor próprio.
- **Pagamentos**: sem intermediador. O site gera o código PIX com a chave do casal, e o casal confirma o recebimento manualmente.

### Rotas no GitHub Pages
O GitHub Pages não redireciona rotas internas de uma SPA. Por isso, usaremos **rotas com hash** (`/#/casal/ana-e-bruno`), que funcionam sem configuração extra. A alternativa é o truque do `404.html`, que funciona, mas devolve status 404.

Como o site fica em `/nosso-sim/`, o Vite deve usar `base: '/nosso-sim/'`.

## 5. Stack gratuita

| Camada | Escolha | Por quê | Limites do plano gratuito |
| --- | --- | --- | --- |
| Hospedagem | GitHub Pages + GitHub Actions | Gratuito, integrado ao repositório | Site de até 1 GB, 100 GB/mês de banda, repositório público no plano Free |
| Front-end | Vite + React + TypeScript | Simples, rápido, gera arquivos estáticos | Sem custo |
| Rotas | React Router (modo hash) | Compatível com hospedagem estática | Sem custo |
| Estilo | CSS Modules ou Tailwind CSS | Temas e personalização de cores e fontes | Sem custo |
| Back-end | Supabase (plano Free) | Postgres, login, armazenamento de fotos e regras de segurança num só lugar | 2 projetos ativos; banco de 500 MB; 1 GB de arquivos; 5 GB de tráfego/mês; 50.000 usuários ativos/mês; **projeto pausado após 1 semana sem atividade** ([preços](https://supabase.com/pricing)) |
| Login | Supabase Auth (e-mail e senha, link mágico) | Já incluído | Dentro dos limites acima. O envio de e-mails pelo serviço padrão do Supabase é limitado; para muitos cadastros, usar confirmação simplificada |
| Fotos | Supabase Storage, com compressão no navegador antes do envio | Evita estourar 1 GB | 1 GB de arquivos |
| PIX | Geração do BR Code (PIX copia e cola) e QR Code no navegador, com biblioteca open source | Sem intermediador, sem taxa | Sem custo |
| QR Code do site | Biblioteca open source de QR Code | Compartilhamento | Sem custo |
| PDF (convites, exportações) | Bibliotecas open source (ex.: jsPDF) ou impressão pelo navegador | Geração no navegador | Sem custo |
| Planilhas | Exportação CSV gerada no navegador | Lista de convidados e confirmações | Sem custo |
| Mapas | Link ou iframe do Google Maps / Waze | Sem chave de API | Sem custo |
| Previsão do tempo | Open-Meteo | API gratuita para uso não comercial, sem chave | Uso não comercial |
| Gráficos (orçamento) | Biblioteca leve ou SVG próprio | Painel de orçamento | Sem custo |

### Alternativa considerada: Firebase (plano Spark)
- Firestore: 1 GiB de dados, 50 mil leituras e 20 mil gravações por dia.
- Login: até 50 mil usuários ativos por mês.
- **Armazenamento de arquivos**: nos projetos novos, o Cloud Storage for Firebase passou a exigir o plano Blaze (com cartão cadastrado). Por isso o Supabase é a recomendação.

### Recursos dinâmicos e o que cada um exige

| Funcionalidade | Precisa de back-end? | Solução gratuita |
| --- | --- | --- |
| Site do casal (conteúdo, fotos, tema) | Sim | Supabase (banco + Storage) |
| Login do casal e painel | Sim | Supabase Auth |
| RSVP e lista de convidados | Sim | Supabase, com regras que permitem ao convidado apenas inserir a resposta |
| Mural de recados | Sim | Supabase, com moderação pelo casal |
| Lista de presentes | Sim | Supabase para a lista; PIX direto para o pagamento |
| Pagamento dos presentes | Não | PIX copia e cola / QR Code com a chave do casal |
| Checklist, orçamento, calculadoras | Sim, para salvar entre dispositivos | Supabase (ou só no navegador, numa primeira versão) |
| Convites e save the date | Não | Geração de imagem/PDF no navegador |
| Contador de visitas | Sim | Supabase |

## 6. Modelo de dados (rascunho)

```
perfis            (id = auth.users.id, nome, telefone, criado_em)
casamentos        (id, slug, nome_1, nome_2, data, hora, tema, cores, fontes,
                   senha_hash?, publicado, chave_pix, nome_recebedor_pix, cidade_pix)
membros           (casamento_id, perfil_id, papel)            -- casal, assessoria
paginas           (id, casamento_id, tipo, titulo, slug, conteudo_json, ordem, visivel)
                  -- tipos: inicio, historia, cerimonia, festa, dicas, padrinhos,
                  --        cha, presentes, rsvp, recados, personalizada
fotos             (id, casamento_id, pagina_id?, caminho_storage, legenda, ordem)
eventos           (id, casamento_id, tipo, nome, data, hora, local, endereco, mapa_url, dress_code)
convidados        (id, casamento_id, nome, grupo, email, telefone, acompanhantes_permitidos, codigo)
confirmacoes      (id, casamento_id, convidado_id?, nome, vai_comparecer,
                   adultos, criancas, acompanhantes_json, contato, observacoes, criado_em)
config_rsvp       (casamento_id, modo [aberto|fechado], prazo, campos_extras_json)
presentes         (id, casamento_id, lista, nome, descricao, imagem, valor, cotas_total, cotas_vendidas, ordem)
contribuicoes     (id, presente_id, nome_convidado, valor, cotas, mensagem, status [informado|confirmado], criado_em)
recados           (id, casamento_id, nome, mensagem, status [pendente|aprovado|oculto], resposta, criado_em)
tarefas           (id, casamento_id, titulo, categoria, prazo, responsavel, concluida)
orcamento_itens   (id, casamento_id, categoria, descricao, previsto, contratado, pago, fornecedor)
fornecedores      (id, nome, categoria, cidade, estado, faixa_preco, contato, descricao)   -- diretório
visitas           (casamento_id, data, total)
```

**Segurança (RLS no Supabase):**
- O público lê apenas casamentos publicados e conteúdos visíveis. Sites com senha exigem validação da senha.
- Convidados podem **inserir** confirmações, recados (como pendentes) e contribuições informadas, mas não podem ler dados de outros convidados.
- Só membros do casamento podem ler e editar convidados, confirmações, recados, orçamento e tarefas.

## 7. Páginas e rotas

### Área pública (visitantes e convidados)
| Rota | Conteúdo |
| --- | --- |
| `/#/` | Página inicial do Nosso Sim: apresentação, recursos, exemplos, criar site |
| `/#/criar` | Cadastro do casal |
| `/#/entrar` | Login do casal |
| `/#/buscar` | Buscar o site de um casal |
| `/#/casal/:slug` | Site do casal: capa, contagem regressiva, história |
| `/#/casal/:slug/:pagina` | Páginas do site: cerimônia, festa, dicas, padrinhos, chá etc. |
| `/#/casal/:slug/presentes` | Lista de presentes e pagamento por PIX |
| `/#/casal/:slug/confirmar` | Confirmação de presença |
| `/#/casal/:slug/recados` | Mural de recados |
| `/#/ferramentas/checklist`, `/#/ferramentas/orcamento`, `/#/ferramentas/calculadoras` | Ferramentas de planejamento |
| `/#/fornecedores` | Diretório de fornecedores (fase posterior) |
| `/#/ajuda`, `/#/privacidade`, `/#/termos` | Ajuda e páginas legais (LGPD) |

### Painel do casal (logado)
| Rota | Conteúdo |
| --- | --- |
| `/#/painel` | Visão geral: contagem regressiva, confirmações, presentes, recados |
| `/#/painel/site` | Tema, cores, fontes, endereço, senha, publicação |
| `/#/painel/paginas` | Editar, criar, ordenar, renomear e ocultar páginas |
| `/#/painel/fotos` | Álbuns e galeria |
| `/#/painel/convidados` | Lista de convidados, importação e exportação |
| `/#/painel/confirmacoes` | RSVP: respostas e configuração (aberto/fechado) |
| `/#/painel/presentes` | Lista de presentes, chave PIX, contribuições recebidas |
| `/#/painel/recados` | Moderação do mural |
| `/#/painel/convites` | Save the date e convite digital |
| `/#/painel/planejamento` | Checklist e orçamento |
| `/#/painel/configuracoes` | Dados da conta e membros |

## 8. Escopo do MVP

O MVP entrega um site de casamento funcional de ponta a ponta:

1. Página inicial do Nosso Sim e cadastro/login do casal.
2. Criação do site com endereço (`slug`) escolhido pelo casal.
3. De 3 a 5 temas, com escolha de cores e fontes, e layout responsivo.
4. Páginas: início com contagem regressiva, nossa história, cerimônia e festa com mapa, dress code, dicas e hospedagem.
5. Galeria de fotos simples.
6. Mural de recados com moderação.
7. RSVP aberto: formulário com nome, presença, adultos, crianças e observações, e lista de respostas no painel.
8. Lista de presentes em dinheiro: listas prontas, presentes personalizados e cotas, com PIX copia e cola e QR Code da chave do casal, e mensagem do convidado.
9. Compartilhamento por WhatsApp.
10. Painel do casal com visão geral.
11. Publicação automática no GitHub Pages por GitHub Actions.

## 9. Roadmap

### Fase 0: Preparação
- Decisões do Lucas (seção 12).
- Tornar o repositório público (somente com aprovação) e ativar o GitHub Pages com GitHub Actions.
- Criar o projeto no Supabase (Lucas cria a conta e informa a URL e a chave pública).
- Estrutura inicial: Vite + React + TypeScript, rotas com hash, workflow de deploy.
- **Marco:** página inicial publicada em https://simplesmente100.github.io/nosso-sim

### Fase 1: MVP
- Itens da seção 8.
- **Marco:** um casal consegue criar o site, publicar, receber confirmações, recados e presentes por PIX.

### Fase 2: Site do casal completo ✅ (Concluída)
- Mais temas, capa com foto ou vídeo, slideshow, vídeos e música de fundo.
- Páginas de padrinhos, homenagens, eventos pré-casamento e páginas extras.
- Ordenar, renomear e ocultar páginas.
- Proteção por senha.
- RSVP fechado, lista de convidados com importação e exportação, campos personalizados.
- Presentes: listas de lojas externas, registro e confirmação manual das contribuições, agradecimento por WhatsApp ou e-mail.
- Save the date e convite digital (imagem para baixar e enviar).
- Busca de casais, QR Code do site, página de ajuda.
- **Marco:** paridade com o site do casal do Casar.com.

### Fase 3: Planejamento ✅ (Concluída — exceto disparo SMTP automático por RSVP, adiado por exigir provedor de e-mail externo; coberto por notificações no painel + resumo por e-mail em 1 clique)
- Checklist interativo com prazos e responsáveis.
- Orçamento: previsto, contratado e pago, por categoria.
- Calculadora de custos e calculadora de comidas, bebidas e doces.
- Listas para chá de panela e chá bar, várias listas, contribuição livre.
- Enquetes, previsão do tempo, transmissão ao vivo.
- Estatísticas, contador de visitas e notificações no painel.
- Múltiplos administradores (assessoria).
- Editor de convites com mais modelos e comunicado de adiamento.
- **Marco:** ferramentas de planejamento equivalentes às planilhas e calculadoras dos dois sites.

### Fase 4: Recursos avançados *(entregue)*
- PWA instalável (substitui os aplicativos).
- Telão interativo para a festa, gravata digital via PIX, linha do tempo.
- Álbum colaborativo (convidados enviam fotos, com aprovação).
- Monograma, introdução animada, tradução do site.
- Diretório de fornecedores e assessorias, blog e guias.
- Exportação dos dados e recordação do site.
- **Marco:** cobertura de todos os recursos viáveis do levantamento.

### Recursos que não serão replicados (e alternativas)
| Recurso | Motivo | Alternativa |
| --- | --- | --- |
| Domínio próprio | Registro de domínio é pago | Endereço gratuito do GitHub Pages |
| Pagamento por cartão e boleto, carteira e resgate | Exige intermediador de pagamento e operação financeira regulada | PIX direto para a chave do casal |
| RSVP por telefone e atendimento humano | Exige equipe | RSVP online e página de ajuda |
| RSVP ativo por WhatsApp | API oficial do WhatsApp é paga | Link de RSVP para enviar pelo WhatsApp |
| Cartões físicos de mensagens | Impressão e envio são pagos | Exportar recados em PDF |
| Shopping com cashback, clube de vantagens, seguros | Dependem de parceiros comerciais | Links para lojas externas |
| Álbum por hashtag do Instagram | API exige aprovação | Álbum colaborativo |
| Agradecimentos por IA | APIs de IA têm custo ou limites | Modelos de texto prontos |

## 10. Presentes por PIX: como vai funcionar

1. O casal cadastra a **chave PIX**, o nome do recebedor e a cidade.
2. O convidado escolhe um presente ou cota e informa nome e mensagem.
3. O site gera o **PIX copia e cola** e o **QR Code** com o valor, usando o padrão BR Code do Banco Central, direto no navegador.
4. O convidado paga pelo app do banco. O dinheiro vai **direto para a conta do casal**, sem intermediador e sem taxa.
5. A contribuição fica como "informada". O casal confere no extrato do banco e marca como "confirmada".

Vantagens: gratuito, sem taxa e sem guardar dinheiro de terceiros.
Limitações: a confirmação é manual, e não há cartão nem boleto.

## 11. Riscos e mitigação

| Risco | Impacto | Mitigação |
| --- | --- | --- |
| Repositório privado impede o Pages gratuito | Site não publica | Tornar público, com aprovação do Lucas |
| Projeto gratuito do Supabase pausa após 1 semana sem uso | Site fica sem dados temporariamente | Retomar no painel; manter uso regular; exportar backups periódicos |
| Limite de 1 GB de fotos no Supabase | Uploads falham | Comprimir e redimensionar imagens no navegador; limitar fotos por casal |
| Limite de e-mails do Supabase Auth | Cadastros sem confirmação | Link mágico com uso moderado; avaliar confirmação manual |
| Uso comercial do GitHub Pages | Site pode ser restringido | Manter como projeto pessoal; migrar para outra hospedagem estática gratuita se virar negócio |
| Spam em RSVP e recados | Dados falsos | Moderação, campo honeypot, limite de envios, RSVP fechado |
| Privacidade (LGPD) | Dados de convidados expostos | RLS bem configurada, política de privacidade, coletar só o necessário |
| PIX com valor divergente ou não pago | Controle de presentes impreciso | Status "informado/confirmado" e conferência pelo casal |
| Senha do site protegido em site estático | Senha pode ser contornada por usuário técnico | Deixar claro que é proteção simples; dados sensíveis ficam protegidos por RLS |

## 12. Decisões pendentes do Lucas

1. **Tornar o repositório público** para usar o GitHub Pages gratuito? (Não foi alterado.)
2. **Ativar o GitHub Pages** com publicação por GitHub Actions depois disso?
3. **Back-end:** confirmar o Supabase (recomendado) ou preferir o Firebase?
4. **Conta no Supabase:** criar a conta gratuita e compartilhar a URL do projeto e a chave pública (anon key).
5. **Presentes:** aprovar o modelo de PIX direto para a chave do casal?
6. **Escopo do MVP:** aprovar a lista da seção 8.

## 13. Passos de configuração (quando aprovados)

1. No GitHub: **Settings → General → Danger Zone → Change visibility → Public**.
2. Em **Settings → Pages → Build and deployment → Source**, escolher **GitHub Actions**.
3. Adicionar o workflow `.github/workflows/deploy.yml`, que faz o build do Vite e publica o conteúdo de `dist/`.
4. Criar o projeto no Supabase, executar o script de criação das tabelas e das regras RLS, e configurar as URLs de redirecionamento do login.
5. Guardar a URL e a chave pública do Supabase como variáveis do repositório (não são secretas, mas ficam organizadas). Nunca colocar a chave `service_role` no código.
6. Conferir o site em https://simplesmente100.github.io/nosso-sim
