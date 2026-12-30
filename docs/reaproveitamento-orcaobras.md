# Reaproveitamento de soluções do OrçaObras Pro no Nosso Sim

Data: 29/12/2026. Levantamento para o Lucas, somente de pesquisa: nenhum código do aplicativo, banco ou serviço foi alterado.

Regra fixa: usar somente recursos gratuitos e nunca ultrapassar a cota grátis de nenhum serviço. O OrçaObras também adotou essa regra (conversa, posição 213).

## Resumo

O Nosso Sim já tem várias das soluções do OrçaObras Pro: compressão de fotos, limites por quantidade, limpeza de registros, indicador de uso, modo demonstração, testes e publicação pelo branch `gh-pages`. O que mais vale trazer são **cotas em megabytes por casal**, **menos chamadas repetidas ao servidor** e a **correção de três pontos das fotos** que consomem espaço sem necessidade. Monetização, gateway de pagamento e um servidor próprio podem esperar até depois do beta.

O Nosso Sim está no momento certo para essas mudanças: em 29/12/2026 o banco ocupava 14 MB, havia 1 casamento e nenhum arquivo armazenado nos dois buckets.

## O que o OrçaObras fez sobre SaaS, 100 horas e 1 GB

As posições abaixo são da conversa com o assistente que construiu o OrçaObras Pro.

Comparação feita entre o Nosso Sim (commit `2414644`) e o OrçaObras. O OrçaObras analisado inclui a versão publicada no GitHub (`bdb2efa`) e 14 commits posteriores, até `a436218`, que na data deste levantamento existiam apenas na cópia local. Esses commits estão marcados e não têm link.

- **SaaS.** Na posição 41 começou a transformação do OrçaObras em uma plataforma SaaS comercial: servidor FastAPI, PostgreSQL com várias empresas, login com papéis de acesso, auditoria, planos e cobrança. Na posição 103, o Lucas pediu: "Quero que haja um teste grátis de 7 dias e que todo o restante obedeça o plano Premium pago". O cadastro passou a exigir e-mail, CPF, telefone e cartão, com bloqueio antifraude de 12 meses (posição 116). Depois, a cobrança ficou só no Asaas (posição 256: "Vamos deixar tudo no asaas, remova o stripe"), em um plano único Premium de R$ 60/mês ou R$ 600/ano (posições 259 a 267). Na última mensagem (posição 287), a cobrança ainda aguardava a chave do Asaas.
- **100 horas.** É o limite de computação do plano gratuito do **Neon PostgreSQL**, o banco do OrçaObras. Posição 223: "O plano dá 100 horas de computação por mês. Se um navegador ficar tentando sincronizar pendências a cada 15 segundos, o banco não desliga e pode gastar a cota." O Neon desliga após uns 5 minutos sem pedidos e só conta horas enquanto está ligado (posição 251).
- **1 GB.** É o armazenamento do mesmo banco **Neon**. Posição 246: "Uma empresa podia ir enchendo o banco com obras e backups até passar de 1 GB." O valor coincide com o 1 GB de arquivos do Supabase, mas são limites de serviços diferentes. No Nosso Sim, o Supabase gratuito tem 500 MB de banco, 1 GB de arquivos e 5 GB de tráfego por mês, além de 5 GB de tráfego em cache.

Solução aplicada no OrçaObras (commits [`fe6c036`](https://github.com/Simplesmente100/orcamento-obras/commit/fe6c036) e `38944cb`, ainda não enviado ao GitHub):

1. As novas tentativas passaram a esperar 30 segundos, 1, 2, 5 e 10 minutos, e param depois de 5 falhas seguidas. Não há tentativas com a aba escondida nem quando o erro é permanente, e quem só lê não envia dados (posição 251).
2. Cada **empresa**, e não cada usuário, ganhou um teto de 15 MB somando obras, revisões e backups, dos quais no máximo 5 MB para backups; cada envio de orçamento tem teto de 2 MB (posição 249). O site avisa em português e preserva a cópia no navegador.
3. Registros antigos são apagados aproveitando acessos que já aconteceriam: chaves contra envios duplicados após 7 dias e registros de excesso de acessos após 24 horas (posições 246 e 251).
4. A primeira versão permitia ultrapassar o teto ao atualizar orçamentos ou restaurar cópias. A correção aplicou o limite a todas as gravações e passou a calcular o espaço dentro do próprio banco (posição 252). Essa correção ainda está entre os commits locais.

Na época, o banco usava 10,4 MB de 1 GB (posição 223). Portanto, não houve uma medição de quanto o consumo diminuiu: foram proteções preventivas.

**Diferença importante:** o Neon deve dormir sempre que possível para economizar horas. O Supabase gratuito, ao contrário, **pausa o projeto inteiro após cerca de 1 semana sem atividade**. No Nosso Sim, reduzir chamadas desnecessárias economiza tráfego, mas ainda é preciso gerar uma atividade mínima para o projeto não pausar. O Supabase gratuito não cobra por horas de computação como o Neon.

## Soluções reaproveitáveis

Esforço, como no [roadmap](roadmap.md): P = até 1 dia, M = 2 a 3 dias, G = 4 dias ou mais.

### 1. Cota de armazenamento por casamento, em megabytes

- **No OrçaObras:** [`backend/app/routers/budgets.py`](https://github.com/Simplesmente100/orcamento-obras/blob/main/backend/app/routers/budgets.py) soma o tamanho dos dados direto no banco, recusa gravações acima do teto com mensagem em português. Testes em [`backend/tests/test_neon_quota_protections.py`](https://github.com/Simplesmente100/orcamento-obras/blob/main/backend/tests/test_neon_quota_protections.py). A extensão para atualizações, restaurações e importações está no commit `38944cb` (ainda não enviado ao GitHub).
- **No Nosso Sim:** hoje o álbum de convidados limita **quantidade**: 150 fotos registradas e 200 arquivos de até 1,5 MB por casamento, ou seja, até 300 MB só no álbum de um casal, em teoria. As fotos do casal não têm teto total, e o arquivo pode ter até 5 MB. Essa cota faz parte do item 5.9 do roadmap, ainda parcial. Proposta inicial, a confirmar com o beta: **30 MB de arquivos por casamento**, somando os dois buckets, e **5 MB de dados no banco**. Com 30 MB, o 1 GB comporta cerca de 34 casamentos mesmo se todos usarem tudo; a maioria usará bem menos. Fotos costumam ficar bem abaixo do máximo depois de comprimidas.
- **Como implementar:** gatilhos no Supabase usando o tamanho real registrado em `storage.objects`, com trava por casamento para envios simultâneos. Também bloquear novos envios quando a plataforma inteira chegar a 90% da cota. Mostrar ao casal, no painel, quanto espaço ele usa, com aviso em 70% e 90%. Leitura, exclusão, confirmação de presença e exportação continuam funcionando.
- **Benefício:** um único casamento, ou um abuso, não enche o plano de todos.
- **Esforço:** M.
- **Grátis:** sim.
- **Riscos:** o Supabase pode registrar o tamanho do arquivo em uma etapa posterior ao envio, então é preciso testar o gatilho com envios reais; se não der para conferir no momento do envio, usar uma reserva pelo tamanho máximo e ajustar depois. Um álbum movimentado no dia da festa pode atingir o limite: a mensagem deve oferecer links externos para vídeos e álbuns grandes (Google Fotos, YouTube). Não apagar dados de quem já estiver acima do limite.

### 2. Tirar imagens do banco, impedir cópias em base64 e apagar arquivos órfãos

- **No OrçaObras:** separa os arquivos do banco de dados. [`backend/app/storage.py`](https://github.com/Simplesmente100/orcamento-obras/blob/main/backend/app/storage.py) guarda mídia em armazenamento de arquivos, confere a assinatura binária do arquivo e remove o objeto quando ele é excluído. As bases públicas grandes do SINAPI ficam fora do banco, em uma Release do GitHub com verificação SHA-256 (posição 102).
- **No Nosso Sim:** a revisão do código encontrou três pontos:
  1. A capa enviada pelo casal (1600 px, `src/pages/dashboard/DashboardSitePage.tsx`) e as fotos dos padrinhos (800 px, `src/pages/dashboard/DashboardPadrinhosPage.tsx`) são gravadas como texto base64 dentro das tabelas `casamentos` e `padrinhos`. Base64 aumenta o tamanho em cerca de um terço, consome o banco de 500 MB e é baixado de novo a cada leitura, inclusive na busca de casais.
  2. Em `addPhoto` (`src/services/supabaseDataService.ts`), se o envio ao Storage falhar, a foto também é salva em base64 no banco, sem aviso. Uma cota recusada só deslocaria a foto para o banco.
  3. `deletePhoto`, no mesmo arquivo, apaga apenas o registro; o arquivo continua no Storage. As fotos do álbum de convidados já removem o arquivo.
- **Recomendação:** enviar capa e padrinhos para o bucket `fotos-casamento`, recusar base64 no banco de produção (mantendo-o só no modo demonstração), mostrar um erro se o envio falhar e remover o arquivo ao excluir a foto, depois de conferir que nenhum outro registro usa o mesmo endereço. Migrar dados existentes, se houver.
- **Benefício:** protege o recurso mais escasso, que é o banco de 500 MB, e libera espaço de verdade quando o casal apaga uma foto.
- **Esforço:** P a M.
- **Grátis:** sim.
- **Riscos:** os buckets são públicos para quem tem o link do arquivo; isso já vale para as fotos atuais, mas deve continuar explicado nos sites com senha. Exclusões precisam respeitar as permissões da equipe.

### 3. Reduzir consultas repetidas e usar espera progressiva (equivalente às 100 horas)

- **No OrçaObras:** [`src/lib/syncEngine.ts`](https://github.com/Simplesmente100/orcamento-obras/blob/main/src/lib/syncEngine.ts) e [`src/context/AppContext.tsx`](https://github.com/Simplesmente100/orcamento-obras/blob/main/src/context/AppContext.tsx), commit [`fe6c036`](https://github.com/Simplesmente100/orcamento-obras/commit/fe6c036). Veja a seção anterior.
- **No Nosso Sim:** há duas rotinas periódicas que consultam o servidor:
  - `src/components/BackendStatusNotice.tsx` verifica a saúde do servidor a cada 5 minutos, inclusive com a aba em segundo plano. Usa o endereço `/auth/v1/health`.
  - O telão da festa (`src/pages/couple/CoupleLiveWallPage.tsx`) recarrega o casamento inteiro a cada 25 segundos. Cada atualização faz duas chamadas: uma para o acesso e outra para os dados. São 288 chamadas por hora, ou 1.728 em uma festa de 6 horas.
- **Recomendação:** pausar as consultas quando a aba estiver escondida e atualizar assim que ela voltar; aumentar o intervalo após falhas e parar em erros permanentes; no telão, consultar só o que mudou ou buscar apenas fotos, recados e gravata. Um telão visível durante a festa continua se atualizando.
- **Benefício:** menos tráfego e menos carga, principalmente no dia do casamento, quando muitos convidados acessam ao mesmo tempo.
- **Esforço:** P a M.
- **Grátis:** sim.
- **Riscos:** atualizar com pouca frequência deixa o telão atrasado; criar uma consulta incremental exige cuidado para manter as regras dos sites com senha.

### 4. Limpeza automática e arquivamento após o casamento

- **No OrçaObras:** limpeza oportunista durante acessos normais ([`backend/app/security.py`](https://github.com/Simplesmente100/orcamento-obras/blob/main/backend/app/security.py)), histórico limitado a 25 revisões por orçamento, backups do próprio orçamento compactados e retenção da auditoria ([`backend/worker/maintenance.py`](https://github.com/Simplesmente100/orcamento-obras/blob/main/backend/worker/maintenance.py)). Antes de apagar contas de teste, foi feito backup (posição 223).
- **No Nosso Sim:** já existe limpeza parecida para limites de acesso (2 dias) e um teto de 2.000 erros registrados; as visitas já são agregadas por página e dia. Estender a limpeza a arquivos enviados ao álbum que nunca viraram foto registrada, fotos reprovadas e feedback já resolvido, conforme a política de privacidade. O modo pós-casamento (roadmap 8.6) deve oferecer o download de todas as fotos antes de qualquer exclusão.
- **Benefício:** impede que o banco cresça sem controle e ajuda a cumprir a LGPD.
- **Esforço:** P para arquivos órfãos; M para o modo pós-casamento.
- **Grátis:** sim.
- **Riscos:** perda de fotos se o prazo não for bem definido. O prazo de retenção ainda depende do Lucas (roadmap 5.4). Nunca apagar conteúdo do casal sem aviso prévio.

### 5. Compressão de fotos, miniaturas e cache

- **No OrçaObras:** [`src/lib/imageCompression.ts`](https://github.com/Simplesmente100/orcamento-obras/blob/main/src/lib/imageCompression.ts) reduz fotos no navegador para 1280 px e qualidade 0,78, com alternativa em JPEG quando o navegador não gera WebP.
- **No Nosso Sim:** `src/utils/imageCompress.ts` já usa praticamente a mesma técnica para o álbum, e as fotos do casal são reduzidas para 1000 px. Não é necessário trocar esse código. Os próximos ganhos são:
  - gerar no navegador uma miniatura (por exemplo, 400 px) para a galeria, a pesquisa e a grade do álbum, baixando a foto maior só quando o convidado abrir;
  - definir `cacheControl` longo nos envios ao Storage, já que os arquivos novos recebem nomes novos;
  - unificar as duas funções de compressão e converter para WebP quando houver ganho, com JPEG como alternativa;
  - usar `loading="lazy"` onde ainda não houver.
- **Benefício:** reduz o tráfego de 5 GB/mês. Como exemplo, 100 convidados vendo 30 fotos de 250 KB baixam cerca de 750 MB; miniaturas de 30 KB reduzem essa grade para cerca de 90 MB. São estimativas, não medições.
- **Esforço:** M para miniaturas; P para cache.
- **Grátis:** sim. Gerar miniaturas no navegador evita depender de transformação de imagens em servidor.
- **Riscos:** duas versões ocupam um pouco mais de armazenamento e precisam ser apagadas juntas; contar as duas na cota. Cache longo atrasa a retirada de uma foto já baixada de um site que ficou privado.

### 6. Armazenamento externo gratuito

- **No OrçaObras:** [`backend/app/storage.py`](https://github.com/Simplesmente100/orcamento-obras/blob/main/backend/app/storage.py) suporta Cloudflare R2/S3 com envio direto por URL assinada. Também foi mencionado Vercel Blob. Na posição 282, as fotos e os anexos ainda aguardavam a configuração desse armazenamento. As bases públicas ficam em Releases do GitHub.
- **No Nosso Sim:** começar pelas soluções 1, 2, 4 e 5, e usar armazenamento externo somente se a cota chegar a 70%. Opções, com valores consultados em 29/12/2026:
  - **GitHub Pages do próprio site:** já é usado para as ilustrações em `public/exemplo/`. Ampliar para imagens fixas, como presentes e ilustrações do blog, resolvendo também o M23 (imagens do Unsplash). **Somente arquivos da própria plataforma**, nunca fotos de casais ou convidados: o repositório é público. O site publicado pode ter até 1 GB.
  - **Cloudflare R2:** 10 GB por mês e sem cobrança de saída de dados. Acima da cota, há cobrança, e a ativação normalmente exige cartão.
  - **Cloudinary** (não é usado no OrçaObras; avaliado como alternativa): 25 créditos por mês, compartilhados entre armazenamento, transformações e tráfego.
  - **ImageKit** (também avaliado à parte): plano gratuito com 3 GB de armazenamento e 20 GB de tráfego.
  - **Link para o álbum do próprio casal:** o casal pode guardar o álbum completo no Google Fotos ou outro serviço dele e colocar o link no site. É a opção com menor custo e menor responsabilidade para a plataforma.
- **Benefício:** amplia a capacidade sem pagar hospedagem adicional quando a necessidade aparecer.
- **Esforço:** P para arquivos fixos no GitHub e links externos; G para outro provedor de fotos.
- **Grátis:** parcialmente. Arquivos fixos no GitHub e links externos, sim. R2 não garante custo zero acima da franquia; só usar com teto próprio bem abaixo de 10 GB e aprovação do Lucas.
- **Riscos:** mais um operador de dados pessoais para incluir na política de privacidade, exclusão de conta e backups distribuídos entre serviços, chaves que exigem servidor e perda de disponibilidade do serviço gratuito.

### 7. Evitar a pausa do Supabase

- **No OrçaObras:** não foi encontrada uma solução para impedir pausas, porque o objetivo lá era o oposto: deixar o Neon desligar. Há um aviso mensal de cotas, todo dia 20, que destaca serviços acima de 70% ou com previsão de estouro (posição 221). Esse aviso depende do assistente e para quando o plano do assistente acabar (posição 240).
- **No Nosso Sim:** ativar de fato o monitor externo já descrito em [limites-supabase.md](limites-supabase.md), como o cron-job.org, fazendo uma leitura pública simples a cada 2 ou 3 dias com a chave pública. O monitor externo não depende do GitHub Actions, que está bloqueado. O painel de administração já mostra 70% e 90%; acrescentar um lembrete na tela de administração para conferir também o tráfego, que só aparece no painel do Supabase.
- **Benefício:** os convidados não encontram o site fora do ar depois de uma semana parada. A necessidade diminui quando houver casais ativos.
- **Esforço:** P.
- **Grátis:** sim.
- **Riscos:** a conta do Lucas já usa o limite de 2 projetos gratuitos do Supabase; além disso, não há garantia de que uma leitura mínima evite todas as pausas. Monitor externo exige uma conta a mais. Nunca usar a chave secreta no monitor. Para uso normal, a redução de consultas da solução 3 não impede as visitas reais.

### 8. Modelo SaaS: planos e Premium

- **No OrçaObras:** um único plano Premium, com teste grátis de 7 dias; depois disso, a API responde 402 e mostra a tela de assinatura. Multiempresa com papéis de acesso e auditoria. Atualmente em `backend/app/plans.py` (versão local do commit `b021b4e` (ainda não enviado ao GitHub)). Quando a assinatura expira, o histórico do projeto previa bloquear apenas escritas e preservar a leitura (posição 87). [`backend/app/antifraud.py`](https://github.com/Simplesmente100/orcamento-obras/blob/main/backend/app/antifraud.py) guarda impressões digitais em vez de dados de cartão.
- **No Nosso Sim:** não copiar o bloqueio total após 7 dias. O Nosso Sim é uma plataforma para qualquer casal, e a principal promessa é a lista de presentes por PIX direto, sem taxa. Sugestão, somente depois do beta e se o Lucas quiser monetizar:
  - **Gratuito, para sempre:** site, os 12 temas atuais, confirmação de presença, lista de convidados, planejamento, álbum dentro da cota e **todos os presentes por PIX direto, com 0% de taxa**.
  - **Pacote Premium opcional, com pagamento único por casamento.** Casamento é um evento temporário, então um pagamento único combina mais do que uma assinatura mensal. Poderia incluir temas exclusivos novos, remoção do rodapé "Criado com Nosso Sim", mais modelos de convite e papelaria para imprimir e página de recordações por mais tempo. Definir o preço depois de perguntar aos casais do beta.
  - **Mais tarde:** plano para assessorias que administram vários casamentos; destaque **identificado como patrocinado** para fornecedores reais (roadmap 7.3).
  - Reaproveitar o padrão de catálogo único de planos, controle no servidor (no Nosso Sim, via RLS e funções do banco) e expiração que preserva leitura e exportação.
  - **Não reaproveitar** a exigência de CPF, telefone e cartão no cadastro nem o antifraude por dispositivo. Isso afastaria casais e coletaria dados pessoais desnecessários. Manter o antispam atual e, se preciso, só o bloqueio de e-mails temporários.
  - Vender espaço extra exige cuidado: mais fotos aumentam o consumo do plano gratuito.
- **Benefício:** possibilidade de receita sem tocar nos presentes.
- **Esforço:** P para uma pergunta de interesse no painel durante o beta; G para implementar planos e liberação de recursos.
- **Grátis:** o desenvolvimento pode ser gratuito, mas **cobrar muda a natureza da plataforma**. O GitHub Pages não permite usar o serviço para um site voltado principalmente a comércio ou a um SaaS comercial; o Vercel Hobby é só para uso pessoal ou não comercial; e a API gratuita do Open-Meteo, usada no clima, é para uso não comercial, como registra o roadmap. Antes de cobrar, seria preciso revisar hospedagem e clima. A Netlify tem plano gratuito; conferir os termos atuais antes.
- **Riscos:** frustração se recursos hoje gratuitos passarem a ser pagos; perda de cadastros; obrigações legais e fiscais. Manter para sempre no plano gratuito tudo o que os casais do beta já usam.

### 9. Integração com meios de pagamento (Asaas e Stripe)

- **No OrçaObras:** inicialmente Asaas atendia cartão, boleto e Pix acima de R$ 160, e Stripe atendia Pix até R$ 160 (posição 112). Em seguida, ficou tudo no Asaas (commits `0079a26` (ainda não enviado ao GitHub) e `3d1a540` (ainda não enviado ao GitHub)). O pagamento abre na página do próprio gateway, sem o número do cartão passar pelo servidor; o webhook confere um token secreto, registra cada evento para não processar duas vezes e libera ou encerra a assinatura. Sem chaves, o site funciona e não faz cobrança real.
- **No Nosso Sim:** usar **somente** para cobrar um eventual pacote Premium do próprio casal. Os presentes devem continuar indo direto para a chave PIX dos noivos. Se um dia houver cobrança, o Asaas é a escolha mais simples, porque o Lucas já criou conta nele. Antes de automatizar, dá para testar o interesse com um levantamento no beta.
- **Custos (consultados em 29/12/2026):** os dois não cobram para começar, mas cobram por transação.
  - **Asaas:** sem mensalidade. Padrão de R$ 1,99 por Pix ou boleto recebido (promocional de R$ 0,99 nos primeiros meses) e cartão à vista de 2,99% + R$ 0,49 (promocional de 1,99% + R$ 0,49). Há serviços adicionais cobrados à parte, como notificações e nota fiscal de R$ 0,49.
  - **Stripe Brasil:** 1,19% por Pix, 3,99% + R$ 0,39 por cartão nacional e R$ 3,45 por boleto.
  - Em uma compra pequena, a taxa fixa pesa: R$ 1,99 em R$ 20 é quase 10%. Passar os presentes por um gateway contrariaria a promessa de taxa zero; só resolveria a confirmação automática do M15 ao custo de uma taxa.
- **Aspectos legais:** vender um pacote é atividade comercial. É preciso definir com um contador a forma de receber (pessoa física ou empresa), impostos e emissão de nota. Aplicam-se o Código de Defesa do Consumidor, incluindo preço total claro e direito de arrependimento em 7 dias nas compras pela internet (art. 49), a identificação do fornecedor no comércio eletrônico (Decreto 7.962/2013), cancelamento simples e a LGPD. Se a plataforma intermediasse o dinheiro dos presentes, também assumiria responsabilidade por valores de terceiros, reembolsos e contestações. Este documento não substitui orientação jurídica ou contábil.
- **Benefício:** liberação automática do Premium e confirmação confiável do pagamento.
- **Esforço:** G.
- **Grátis:** sem mensalidade, mas não sem custo por venda. Incompatível com uma plataforma totalmente gratuita para os dois lados.
- **Riscos:** estornos, fraude, liberação indevida se o webhook for mal protegido e necessidade de revisar termos e privacidade, que ainda são rascunho.

### 10. Servidor em funções na Vercel

- **No OrçaObras:** [`backend/api/index.py`](https://github.com/Simplesmente100/orcamento-obras/blob/main/backend/api/index.py) publica a API FastAPI na Vercel (commit [`acdf7f6`](https://github.com/Simplesmente100/orcamento-obras/commit/acdf7f6)). Ela é necessária porque guarda segredos do gateway, faz cálculos e consultas às bases de orçamento e serve várias empresas. No início usou SQLite temporário, até ser ligado ao Neon (posição 119).
- **No Nosso Sim:** **não é necessário agora.** O navegador fala direto com o Supabase, e o banco já aplica autenticação, RLS e funções para os formulários públicos. Se surgir uma necessidade de servidor, como webhook de pagamento, e-mail automático de confirmação (roadmap 8.1) ou prévia de links (7.1), a primeira opção é uma **Supabase Edge Function** ou uma função da Netlify.
- **Benefício de não adicionar:** menos serviços, menos chaves e menos pontos de falha.
- **Esforço:** G para migrar para um servidor próprio; M para uma função pontual quando for preciso.
- **Grátis:** sim, dentro das cotas; o Vercel Hobby só permite uso não comercial.
- **Riscos:** atrasos de inicialização, disco temporário e duplicação das regras de segurança.

### 11. Testes e integração contínua

- **No OrçaObras:** [`.github/workflows/backend-ci.yml`](https://github.com/Simplesmente100/orcamento-obras/blob/main/.github/workflows/backend-ci.yml) sobe um PostgreSQL real e aplica as migrações antes dos testes, somente quando o servidor muda. [`playwright.config.ts`](https://github.com/Simplesmente100/orcamento-obras/blob/main/playwright.config.ts) roda na subpasta do GitHub Pages e permite ativar Firefox e WebKit com uma variável. Há também [`backend/scripts/test_restore.sh`](https://github.com/Simplesmente100/orcamento-obras/blob/main/backend/scripts/test_restore.sh), que restaura um backup em banco temporário e confere o conteúdo, e [`backend/loadtests/k6_smoke.js`](https://github.com/Simplesmente100/orcamento-obras/blob/main/backend/loadtests/k6_smoke.js). O teste de uso completo como cliente encontrou 42 problemas (posição 230). O assistente propôs fazer uma única publicação para economizar a cota do GitHub (posição 230), e o Lucas concordou.
- **No Nosso Sim:** já existem testes de unidade, testes de ponta a ponta no computador e no celular, acessibilidade e `npm run smoke:live`. O script `scripts/deploy-gh-pages.mjs` faz o build, mas não roda os testes de unidade antes de publicar.
- **Recomendação:**
  1. Fazer o script de publicação rodar `npm test` antes do build (P).
  2. Criar um script local, também utilizável em CI, que aplica as migrações em um Supabase local ou PostgreSQL de teste e verifica cotas e isolamento entre dois casais, sem tocar na produção (M).
  3. Adicionar Firefox e WebKit opcionais, rodando sob o caminho `/nosso-sim/` (P).
  4. Criar o teste automático de restauração de backup (P a M).
  5. Repetir um percurso completo de cadastro a exportação antes do beta, usando `docs/beta.md` (P).
- **Benefício:** pega falhas que o modo demonstração não mostra, como as que já aconteceram com o banco real.
- **Grátis:** sim, rodando localmente enquanto o GitHub Actions estiver bloqueado.
- **Riscos:** aumentar o tempo de publicação; testes de carga devem rodar só localmente para não consumir a cota do Supabase.

### 12. Modo demonstração

- **No OrçaObras:** funciona localmente no navegador ou conectado à nuvem. O botão de demonstração foi removido ao criar o cadastro Premium (posição 116). O teste de uso mostrou contas novas abrindo com obra e empresa fictícias, e esses dados apareciam nas exportações (posição 230); isso foi corrigido no commit [`91b82c9`](https://github.com/Simplesmente100/orcamento-obras/commit/91b82c9). As bases são identificadas como oficiais ou de demonstração.
- **No Nosso Sim:** a solução atual é melhor para visitantes: demonstração local, site exemplo somente leitura no banco real e site novo nascendo como rascunho. Manter assim.
- **Recomendação:** acrescentar um teste garantindo que um casal novo não recebe dados fictícios e que suas exportações não contêm dados do exemplo. Manter a identificação clara do site exemplo.
- **Esforço:** P.
- **Benefício:** evita misturar dados fictícios com os de um casal real.
- **Grátis:** sim.
- **Riscos:** baixos.

### 13. Utilitários e componentes compartilhados

- **Planilhas:** o OrçaObras lê arquivos `.xlsx` e `.csv` no navegador com limites de tamanho e de linhas ([`src/lib/safeSpreadsheet.ts`](https://github.com/Simplesmente100/orcamento-obras/blob/main/src/lib/safeSpreadsheet.ts)) e neutraliza células que poderiam ser interpretadas como fórmulas (proteção nas exportações em [`src/lib/exportExcel.ts`](https://github.com/Simplesmente100/orcamento-obras/blob/main/src/lib/exportExcel.ts); o commit `b61a8ad`, ainda não enviado ao GitHub, acrescenta a mesma proteção em `backend/worker/queue.py`). No Nosso Sim, `src/utils/exportData.ts`, `src/utils/guestCsv.ts` e `exportBudgetToCsv` apenas colocam aspas nos campos; isso não impede que um recado de convidado iniciado por `=`, `+`, `-` ou `@` seja tratado como fórmula ao abrir a planilha. Criar uma função única de proteção para todas as exportações, preservando telefones e números negativos quando apropriado. Esforço P. Depois, opcionalmente, aceitar listas de convidados em `.xlsx`, carregando a biblioteca só quando usada; a ExcelJS é pesada. Esforço M.
- **Rascunhos e várias abas:** o OrçaObras salva automaticamente, sincroniza abas com BroadcastChannel ([`src/lib/tabSync.ts`](https://github.com/Simplesmente100/orcamento-obras/blob/main/src/lib/tabSync.ts)) e detecta conflitos de edição (HTTP 409). No Nosso Sim, dois administradores podem editar o mesmo site. Salvar rascunho local do editor e avisar quando outra pessoa tiver alterado o site evitaria perda de texto. Esforço M.
- **Histórico da equipe:** [`backend/app/audit.py`](https://github.com/Simplesmente100/orcamento-obras/blob/main/backend/app/audit.py) registra ações. O Nosso Sim já registra ações de moderação; um histórico simples de alterações da equipe seria útil, com retenção limitada. Esforço M.
- **Página inicial:** a página inicial do OrçaObras tem perguntas frequentes em seções expansíveis. A página inicial do Nosso Sim poderia ter uma seção curta de dúvidas sobre PIX, privacidade e gratuidade, levando à central de ajuda que já existe. Esforço P.
- **Assistente de IA:** [`backend/app/routers/assistant.py`](https://github.com/Simplesmente100/orcamento-obras/blob/main/backend/app/routers/assistant.py) usa modelos gratuitos do OpenRouter e agrupa perguntas. Poderia ajudar a escrever votos ou a história do casal, mas exige servidor e envia textos pessoais a terceiros. Prioridade baixa; os textos prontos atuais já atendem. Esforço M.
- **Já existentes nos dois projetos, sem necessidade de copiar:** PWA, onboarding guiado, tema visual, cálculo de orçamento e portal compartilhado por link.

Todos os itens desta seção são gratuitos. O risco geral é trazer dependências pesadas ou acopladas ao outro projeto. Recomenda-se copiar apenas ideias e funções pequenas, adaptando-as, em vez de criar uma biblioteca compartilhada entre os dois repositórios.

## O que não reaproveitar

- Bloqueio de toda a plataforma depois de 7 dias.
- Cadastro com CPF, telefone, cartão e identificação de dispositivo.
- Qualquer intermediário ou taxa sobre os presentes dos convidados.
- Servidor Python separado, Docker, Redis e filas de trabalho.
- Fazer o banco ficar sem acesso para economizar horas, sem considerar a pausa do Supabase.
- Guardar fotos de usuários ou backups no GitHub público.

## Plano de adoção recomendado

1. **P — Corrigir o ciclo das fotos:** mover capa e padrinhos para o Storage, remover o salvamento de reserva em base64 no banco e apagar o arquivo quando a foto for excluída.
2. **P — Reduzir consultas:** ignorar abas escondidas, adicionar espera progressiva e tornar a atualização do telão mais leve.
3. **P — Proteger exportações CSV** contra fórmulas.
4. **P — Exigir testes de unidade na publicação** e acrescentar o teste de conta nova sem dados fictícios.
5. **M — Criar cotas em megabytes por casamento**, teto global para novos envios e indicador de uso no painel do casal, com testes em banco local.
6. **P — Ativar o monitor contra pausa**, se o Lucas aprovar a criação da conta no serviço externo.
7. **M — Adicionar cache longo e miniaturas**, medindo o tráfego antes e depois.
8. **M — Acrescentar testes locais do banco e das permissões**, navegadores opcionais e teste de restauração de backup.
9. **M — Modo pós-casamento e limpeza de arquivos**, depois que o Lucas definir o prazo de retenção.
10. **P — Durante o beta, perguntar aos casais** se pagariam por algum recurso extra. Não implementar cobrança antes disso.
11. **Somente se necessário:** armazenamento externo ao chegar perto de 70% da cota; Premium com Asaas somente após decisão do Lucas e revisão das condições de hospedagem e das obrigações legais.

Os passos 1 a 5 podem ser feitos antes do beta. Publicar em lotes, depois dos testes, para economizar cotas.

## Decisões do Lucas

1. Aprovar ou ajustar as cotas sugeridas: 30 MB de arquivos e 5 MB de dados por casamento.
2. Definir por quanto tempo guardar os dados e as fotos depois do casamento.
3. Autorizar um monitor externo gratuito para evitar a pausa do Supabase.
4. Decidir se o Nosso Sim continuará totalmente gratuito ou terá, no futuro, um pacote Premium opcional. Por enquanto, a recomendação é continuar gratuito durante o beta.
5. Se houver cobrança, aprovar o provedor, o preço e a mudança de hospedagem que for necessária, depois de verificar as condições dos serviços.

## Fontes externas

- [Supabase: preços](https://supabase.com/pricing) e [pausa de projetos gratuitos](https://supabase.com/docs/guides/platform/free-project-pausing)
- [Neon: limites do plano gratuito](https://neon.com/faqs/free-plan-limits-and-quotas)
- [Asaas: preços e taxas](https://www.asaas.com/precos-e-taxas)
- [Stripe Brasil: preços](https://stripe.com/br/pricing)
- [GitHub Pages: limites e uso permitido](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)
- [Vercel: termos de uso](https://vercel.com/legal/terms)
- [Cloudflare R2: preços](https://developers.cloudflare.com/r2/pricing/)
- [Cloudinary: créditos](https://cloudinary.com/documentation/billing_and_plans)
- [ImageKit: planos](https://imagekit.io/plans/)

## Status da aplicação (29/12/2026)

O Lucas aprovou as cotas sugeridas (30 MB de arquivos e 5 MB de dados por casamento) e a aplicação dos passos 1 a 5 da ordem sugerida.

| Passo | Status |
| --- | --- |
| 1. Tirar imagens do banco, remover fallback base64 e apagar arquivos excluídos | Feito. Sem dados em base64 para migrar; migração automática no painel caso apareçam. |
| 2. Pausar consultas em abas escondidas, espera progressiva e telão leve | Feito (telão incremental a cada 30 s; aviso do servidor a cada 5 min). |
| 3. Proteger exportações CSV contra fórmulas | Feito em todas as exportações CSV (convidados, confirmações, recados, presentes/gravata e orçamento). |
| 4. Testes de unidade antes de publicar | Feito: `deploy:gh-pages` roda `vitest`; Netlify usa `npm test && npm run build`; novo `deploy:netlify`. |
| 5. Cotas em MB por casamento, teto global e indicador de uso | Feito, com indicador no painel do casal e uso por casamento no `/admin`. |
| 6. Monitor contra pausa | Fora deste lote. |
