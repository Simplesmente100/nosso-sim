# Nosso Sim 💍

**Nosso Sim** é uma plataforma gratuita de planejamento e sites de casamento, inspirada no [iCasei](https://www.icasei.com.br) e no [Casar.com](https://www.casar.com), construída 100% com recursos gratuitos.

- **Site publicado (Netlify):** https://nosso-sim-casamento.netlify.app/
- **Endereço alternativo (GitHub Pages):** https://simplesmente100.github.io/nosso-sim/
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

O deploy no Netlify é feito manualmente; envios para o GitHub não publicam automaticamente uma nova versão nesse endereço.

## Documentação

- [Como configurar o Supabase](docs/configurar-supabase.md)
- [Levantamento de recursos do iCasei e do Casar.com](docs/levantamento-de-recursos.md)
- [Plano do projeto e roadmap](docs/plano-do-projeto.md)
