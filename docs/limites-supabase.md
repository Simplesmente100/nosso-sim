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
