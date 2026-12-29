# Desempenho do Nosso Sim (Fase 6, item 6.6)

Medição com **Lighthouse** (CLI, Chrome headless, perfil **celular**), categorias desempenho, acessibilidade, boas práticas e SEO.

## Antes e depois

Antes: site publicado https://nosso-sim-casamento.netlify.app/ antes da Fase 6.
Depois: build de produção da Fase 6 servido localmente pelo `vite preview` (mesmos arquivos publicados depois).

| Página | Desempenho | Acessibilidade | Boas práticas | SEO | LCP | Peso |
| --- | --- | --- | --- | --- | --- | --- |
| Landing — antes | 85 | 96 | 92 | 100 | 4,3 s | 448 KiB |
| Landing — depois | **96** | **100** | **100** | 100 | 2,8 s | 236 KiB |
| Site do casal — antes | 91 | 94 | 92 | 100 | 3,5 s | — |
| Site do casal — depois | **93** | **100** | **100** | 100 | 3,0 s | 249 KiB |
| Criar site — antes | 88 | 90 | 92 | 100 | 3,8 s | — |
| Criar site — depois | **98** | **100** | **100** | 100 | 2,4 s | 207 KiB |

Meta de desempenho ≥ 90 atingida nas três páginas. Os números do site publicado depois do deploy estão no README/relatório da entrega, se medidos.

## O que mudou

- **Divisão de código por página:** todas as páginas passaram a ser carregadas com `React.lazy` + `Suspense`. Antes havia um único arquivo JavaScript de **1.093 kB (290 kB gzip)**.
- **Camada de dados sob demanda:** o modo demonstração (`localDataService`, 55 kB / 15 kB gzip) e o Supabase (`supabaseDataService`, 268 kB / 69 kB gzip) são carregados separadamente; só um deles é baixado.
- Arquivo inicial agora: **370 kB / 117 kB gzip**, mais o chunk da camada de dados. O gerador de QR Code já era um chunk separado.
- **Fontes hospedadas no próprio site** (arquivos `.woff2`, subconjuntos latin e latin-ext, licença SIL OFL), eliminando a folha de estilo bloqueante do Google Fonts (economia estimada de 600–880 ms).
- **Imagens:** `loading="lazy"` e `decoding="async"` em fotos, QR Codes e galerias; a capa da landing e a capa do site do casal usam `fetchpriority="high"`.

## Análise do pacote

```bash
npm run analyze
```

Gera o relatório do `rollup-plugin-visualizer`. No arquivo inicial, o maior peso vem de React/React DOM, do roteador e dos componentes compartilhados; o cliente do Supabase fica no chunk carregado só quando o banco está configurado.

## Como medir de novo

```bash
npm run build && npx vite preview --port 4319
CHROME_PATH=<chrome> npx lighthouse http://localhost:4319/nosso-sim/ --form-factor=mobile --view
```
