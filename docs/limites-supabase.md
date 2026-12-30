# Limites do plano gratuito do Supabase e pausa por inatividade (item 5.9)

## Limites acompanhados

| Recurso | Limite gratuito | Onde ver |
| --- | --- | --- |
| Banco de dados | 500 MB | Painel `/#/admin` → Uso do plano gratuito |
| Arquivos (Storage) | 1 GB | Painel `/#/admin` → Uso do plano gratuito |
| Tráfego | 5 GB/mês | Painel do Supabase → Reports |

Confira os valores atuais em [supabase.com/pricing](https://supabase.com/pricing).

As fotos enviadas pelo casal e pelos convidados são comprimidas no navegador antes do envio, e o álbum de convidados tem limite de 150 fotos registradas e 200 arquivos por casamento.

## Pausa após 1 semana sem uso

Projetos gratuitos do Supabase podem ser pausados após cerca de 7 dias sem atividade ([fonte](https://supabase.com/docs/guides/platform/cost-control#free-plan-pausing)). Para evitar:

- O próprio uso do site (visitas, RSVP, painel) conta como atividade.
- Uma opção gratuita é um monitor externo como [cron-job.org](https://cron-job.org) chamando, a cada 2 ou 3 dias, uma leitura pública simples, por exemplo:
  `GET https://utvzekxyiuzdleptnljc.supabase.co/rest/v1/fornecedores?select=id&limit=1`
  com o cabeçalho `apikey` igual à chave pública (anon/publishable). Não use a chave secreta.
- O GitHub Actions também poderia fazer isso, mas está parado pela pendência de cobrança do GitHub.

Se o banco estiver pausado ou indisponível, o site mostra um aviso no topo: "Não conseguimos falar com o servidor do Nosso Sim agora...". Para reativar um projeto pausado, use **Restore project** no painel do Supabase.

## Cotas por casamento (29/12/2026)

Para que um único casamento não consuma a cota de todos, o banco aplica limites por casamento (migração `20261230010000_otimizacao_armazenamento_consultas.sql`):

| Cota | Limite | Como é aplicada |
| --- | --- | --- |
| Fotos e arquivos | 30 MB por casamento, somando os buckets `fotos-casamento` e `album-convidados` | Gatilho `trg_cota_arquivos_casamento` em `storage.objects` (insert e update), com trava por casamento |
| Dados no banco | 5 MB por casamento, somando a linha do casamento e todas as tabelas ligadas a ele | Gatilho `trg_cota_dados_casamento` em inserts e updates que aumentam o tamanho |
| Plataforma inteira | Novos envios bloqueados a partir de 90% de 1 GB de arquivos | Mesmo gatilho do Storage |

- O site de exemplo (Ana Clara & Bruno) é isento.
- Quem já estiver acima do limite não perde nada: leitura, exclusão e alterações que não aumentam o tamanho continuam funcionando; só novos envios e crescimentos são recusados.
- Os limites de quantidade do álbum (150 fotos registradas e 200 arquivos) continuam valendo.
- O casal vê o uso em **Painel → Visão Geral → Espaço usado pelo casamento**, com aviso a partir de 70% e alerta a partir de 90%. A administração vê o uso de cada casamento em `/#/admin` → Uso.
- No modo demonstração as mesmas cotas valem, calculadas sobre os dados salvos no navegador.

## Imagens fora do banco

A capa, as fotos dos padrinhos e as fotos da galeria enviadas pelo casal vão para o bucket `fotos-casamento`, na pasta do casamento, depois de comprimidas no navegador. O banco guarda só o endereço.

- Se o envio falhar, a imagem **não** é mais gravada em base64 no banco; o painel mostra o motivo em português.
- Ao excluir uma foto ou um padrinho, ou ao trocar/remover a capa, o arquivo correspondente é apagado do Storage, desde que nenhum outro registro do casamento use o mesmo endereço.
- O banco recusa `data:` nas colunas de imagem (`capa_url`, `fotos.url`, `padrinhos.foto_url`, `paginas_extras.imagem_url`, `presentes.imagem`, `fotos_convidados.url`).
- Em 29/12/2026 não havia nenhuma imagem em base64 no banco (só o site de exemplo, com ilustrações em `/exemplo/`), então não houve dados para migrar. Mesmo assim, o painel migra automaticamente qualquer imagem antiga em base64 para o Storage quando o casal entra.
- Os buckets são públicos para quem tem o link do arquivo. Em sites com senha, quem receber o link direto de uma foto consegue abri-la.

## Menos consultas repetidas

- O telão da festa consulta a cada 30 segundos apenas fotos, fotos de convidados, recados e gravata, e só os itens novos ou alterados desde a última consulta (função `telao_atualizacoes`, que respeita a senha do site). Antes, recarregava o casamento inteiro a cada 25 segundos, com duas chamadas.
- O telão e o aviso de servidor indisponível pausam quando a aba fica escondida e atualizam quando ela volta. Depois de falhas seguidas, a espera cresce (30 s, 1, 2, 5 e 10 min) e para após 5 falhas ou em erro permanente.
