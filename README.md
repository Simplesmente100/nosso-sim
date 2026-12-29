# Nosso Sim 💍

**Nosso Sim** é uma plataforma de planejamento de casamento, inspirada em sites como [iCasei](https://www.icasei.com.br) e [Casar.com](https://www.casar.com).

## Objetivo

Reunir, num só lugar, todos os recursos desses dois sites:

- site personalizado do casal, com temas, história, cerimônia, festa, mapas, dicas e contagem regressiva;
- confirmação de presença (RSVP) e lista de convidados;
- lista de presentes em dinheiro, recebidos por PIX direto na conta do casal;
- mural de recados;
- save the date e convite digital;
- checklist, orçamento e calculadoras de planejamento.

O levantamento completo, com 115 recursos, está em [docs/levantamento-de-recursos.md](docs/levantamento-de-recursos.md).

## Princípios

- Usar **somente recursos gratuitos**.
- Publicar no endereço gratuito do GitHub Pages: **https://simplesmente100.github.io/nosso-sim**

## Stack prevista

| Camada | Tecnologia |
| --- | --- |
| Front-end | Vite + React + TypeScript, com rotas em hash |
| Hospedagem | GitHub Pages, com publicação por GitHub Actions |
| Back-end (login, banco, fotos) | Supabase, plano gratuito |
| Presentes | PIX copia e cola e QR Code gerados no navegador, com a chave PIX do casal |

## Documentação

- [Levantamento de recursos do iCasei e do Casar.com](docs/levantamento-de-recursos.md)
- [Plano do projeto: arquitetura, stack, modelo de dados, MVP, roadmap e riscos](docs/plano-do-projeto.md)

## Status

Fase de planejamento. O próximo passo é aprovar as decisões listadas no plano, incluindo tornar o repositório público para ativar o GitHub Pages gratuito.
