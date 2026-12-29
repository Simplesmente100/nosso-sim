# Acessibilidade do Nosso Sim (Fase 6, item 6.5)

Auditoria automática com **axe-core** (`@axe-core/playwright`), regras WCAG 2.0/2.1 A e AA e boas práticas, em desktop e celular (Pixel 7), no build de demonstração servido pelo `vite preview`.

## Como repetir

```bash
npx playwright install chromium   # só na primeira vez
npx playwright test e2e/acessibilidade.spec.ts
```

O teste falha se alguma página tiver violação **séria** ou **crítica**. As violações moderadas e leves são apenas listadas.

## Resultado

| Momento | Páginas com violação séria/crítica | Observação |
| --- | --- | --- |
| Antes (site publicado, Lighthouse acessibilidade) | — | landing 96, site do casal 94, criar site 90 |
| Primeira passada do axe (depois da divisão de código, antes das correções) | 12 de 23 execuções (desktop) | contraste do dourado da marca, campos sem rótulo, botões só com ícone sem nome, selects sem nome |
| Depois das correções | **0 de 46** (23 páginas × 2 telas) | sobra 1 aviso moderado no mapa do Google incorporado (ver abaixo) |

Páginas verificadas: landing, criar, entrar, buscar, ajuda, blog, fornecedores, site do casal (início, presentes, confirmação de presença, recados, evento), painel (visão geral, primeiros passos, site, confirmações, presentes, recados, checklist, orçamento, fotos, conta) e `/admin`.

Depois: Lighthouse acessibilidade **100** na landing, no site do casal e em criar site (celular).

## Correções feitas

- **Contraste**
  - Dourado da marca `#B08D57` com texto branco (3,09:1) passou a usar `#7D6136` (5,78:1) em botões; textos dourados usam `#75592F`.
  - As cores dos temas do casal são aplicadas por estilo inline. O CSS agora escurece os fundos claros dos temas (dourado, rosé e terracota) quando há texto branco e escurece o texto na cor primária clara, sem afetar fundos escuros nem texto sobre a própria cor primária.
  - Verde esmeralda `#059669` com branco (3,65:1) → `#047857` (5,48:1).
  - Botão do WhatsApp `#25D366` com branco (1,98:1) → `#0F7A3D` (5,42:1).
  - Cinza claro `stone-400` → `#6B6560`; textos com opacidade 60% no rodapé do site do casal → 85%; `stone-500` sobre o fundo do tema → `#6B6560`.
- **Rótulos:** cerca de 70 campos (inputs, selects, campos de cor e de arquivo) ganharam `label` associado por `htmlFor`/`id`; selects sem rótulo visível (fornecedores, filtro do checklist, troca de casamento) ganharam `aria-label`.
- **Nomes de botões:** botões só com ícone (excluir, fechar etc.) ganharam `aria-label`.
- **Marcos e teclado:** link "Pular para o conteúdo" no topo (é um botão que move o foco para o conteúdo principal, sem mexer na rota com `#`); contorno visível de foco (`:focus-visible`); telas de carregamento, "não encontrado" e senha do site do casal usam `<main>`.
- **Movimento reduzido:** com `prefers-reduced-motion: reduce`, animações e transições são praticamente desligadas e a rolagem suave é desativada.
- **Barra de progresso** do cadastro guiado com `role="progressbar"` e valores.

## Pendências conhecidas

- Moderado: o mapa incorporado do Google na página de evento cria um quadro sem nome único (`landmark-unique`). Vem do próprio conteúdo do Google; não é sério.
- A auditoria automática cobre parte dos critérios. Ainda vale uma revisão manual com teclado e leitor de tela (NVDA/TalkBack) e a conferência dos 12 temas com cores personalizadas pelo casal, que podem escolher combinações de baixo contraste.
- Teste em aparelhos reais (item 6.4) depende do Lucas.
