# Revisão de segurança do Nosso Sim (item 5.7)

Data: 29/12/2026. Escopo: RLS, funções RPC, Storage, privilégios e cabeçalhos do site.

## Resumo

| Área | Situação |
| --- | --- |
| RLS | Ativo em todas as tabelas públicas. Tabelas do schema `private` não são expostas pela API. |
| Separação entre casais | Políticas usam `private.eh_membro_casamento` / dono; UPDATE tem `USING` e `WITH CHECK`. |
| Funções privilegiadas | `SECURITY DEFINER` com `search_path = ''`; as restritas conferem `auth.uid()` ou o papel de administrador. |
| Storage | Buckets públicos apenas para leitura por URL; escrita e exclusão limitadas por pasta. |
| Cabeçalhos | CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy e Permissions-Policy adicionados no `netlify.toml`. |

## Problemas encontrados e corrigidos

1. **Fotos do casal não iam para o Storage.** O código enviava para um bucket inexistente (`fotos`) e a política exigia a pasta do usuário, enquanto o caminho usava o id do casamento. O upload falhava em silêncio e a imagem virava data URL dentro do banco, gastando o limite de 500 MB. Corrigido: bucket `fotos-casamento` e políticas que aceitam a pasta do casamento para membros.
2. **Privilégios excessivos.** Várias tabelas davam a `anon`/`authenticated` permissões como `TRUNCATE` (que não passa por RLS), `TRIGGER` e `REFERENCES`, e `anon` tinha escrita em tabelas de fornecedores, avaliações, convidados etc. Removidos os privilégios desnecessários.
3. **Funções novas executáveis por visitantes.** Os privilégios padrão do projeto concedem `EXECUTE` a `anon`. As funções de administração, exclusão de conta e aceite de termos tiveram o acesso anônimo revogado. Mesmo antes disso, elas recusavam chamadas sem login.
4. **Sem limite de tentativas na senha do site.** Agora há limite por IP (hash) e por casamento: 10 falhas por IP e 150 por casamento a cada 15 minutos.
5. **Envios públicos sem limite de frequência.** Gatilhos no banco limitam RSVP, recados, presentes, gravata, votos, fotos de convidados, avaliações, cadastro de fornecedores, denúncias e uploads do álbum, por IP (hash) + casamento e por casamento. Também valem para inserções diretas pela API.
6. **Textos sem limite em alguns campos.** Limites adicionados para contato/observações do RSVP, mensagens e valores de presentes.

## Alertas do Supabase (advisors)

Antes: 11 funções `SECURITY DEFINER` executáveis por `anon` e 13 por `authenticated`.
Depois da Fase 5: as funções públicas continuam aparecendo como alerta porque **precisam** ser chamáveis por visitantes (formulários públicos, desbloqueio por senha, busca de casais, denúncia). Todas validam publicação, senha do site e limites. As funções administrativas e de conta não são mais executáveis por `anon`.

Alertas INFO `rls_enabled_no_policy` em `private.casamento_senhas` e `private.limites_taxa`: esperado, pois essas tabelas só são acessadas por funções internas e nenhum papel público tem acesso ao schema.

## Riscos aceitos / próximos passos

- **Uploads no álbum de sites com senha:** o arquivo é enviado ao Storage antes da função que confere a senha, então um visitante que conheça o id do casamento pode enviar arquivos ao álbum de um site protegido. A foto não aparece sem aprovação do casal, e há limite de arquivos por álbum e por IP. Solução futura: upload por URL assinada emitida após conferir a senha.
- **Buckets públicos:** quem tiver a URL de uma foto consegue abri-la, mesmo pendente. Os nomes são aleatórios (UUID).
- **Limite por IP:** usa hash do IP informado pelo proxy; não substitui CAPTCHA contra ataques distribuídos.
- **CAPTCHA (Cloudflare Turnstile, gratuito):** preparado no cadastro e na recuperação de senha, **desligado por padrão**. Para ativar: criar o widget no Cloudflare, definir `VITE_CAPTCHA_ENABLED=true` e `VITE_TURNSTILE_SITE_KEY` no build, e ativar a proteção CAPTCHA (Turnstile + secret key) em Supabase → Authentication → Attack Protection, que valida o token no servidor.
- **Exclusão de conta:** feita por função no banco que só age sobre o próprio usuário; os arquivos são apagados antes pela API do Storage com a sessão do usuário. Não usa `service_role` no navegador.
