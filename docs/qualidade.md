# Interface e validação

## Cobertura

- Playwright verifica os links e a largura do documento em cada dimensão do briefing e nas orientações invertidas. A matriz usa pixels CSS. A emulação Pixel 7 exercita densidade e toque separadamente.
- O teste de ampliação usa zoom CSS de 200% e navegação por teclado. O equivalente de reflow a 320px também integra a matriz. Conferência manual de zoom nativo, leitor de tela e dispositivos físicos continua sendo uma rota de validação.
- axe-core examina os temas claro, escuro e Aero com a cor padrão e os extremos branco e preto. A auditoria automática é inicial.
- O protótipo carrega módulos pequenos, sem mídia remota, fontes externas ou SDKs. Quando houver tráfego autorizado, agregar métricas reais por dispositivo no p75, com minimização de dados. Alvos LCP ≤ 2,5s, INP ≤ 200ms e CLS ≤ 0,1. Tempos de testes de laboratório não medem essa distribuição.

Fontes técnicas: [web.dev](https://web.dev/articles/responsive-web-design-basics), [reflow W3C](https://www.w3.org/WAI/WCAG22/Understanding/reflow), [MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Containment/Container_queries), [emulação](https://playwright.dev/docs/emulation), [Web Vitals](https://web.dev/articles/vitals), [autorização OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html). As duas discussões comunitárias indicadas no briefing ficaram indisponíveis na consulta. As dimensões servem como casos de teste e o comportamento observado determina ajustes.

## Execução da Etapa 01

Em 1 de dezembro de 2026, build, lint e verificação estrita de tipos passaram. Passaram os 2 testes unitários e os 24 testes Playwright, incluindo 19 dimensões sem overflow e zero violações detectadas pelo axe-core nos dois temas. Foi usado Chromium headless 143 porque o download do binário padrão do Playwright falhou neste ambiente. O workflow usa Ubuntu 24.04 para instalar as dependências do Chromium. O histórico de execução fica na aba Actions. As métricas de campo dependem de tráfego real.

## Design System

A barra superior concentra navegação e aparência. A partir de 64em, o menu vira uma barra lateral recolhível. As recomendações entram na frente dos indicadores de progresso. Grid usa tamanho mínimo flexível nos cartões, o dashboard pode crescer até 155rem e as linhas de leitura continuam limitadas dentro das regiões editoriais. As dimensões ultracompactas usam rolagem vertical e omitem a arte decorativa.

Os tokens começam pelas superfícies, textos, estados e foco. O HEX personalizado entra em proporções limitadas nas cores de texto e de controles. Os componentes preservam rótulos mesmo quando a paleta muda. Os painéis Aero ganham desfoque quando suportado e conservam superfícies opacas como fallback. Econômico usa o fundo sólido. O movimento reduzido zera a duração das transições.

A matriz Chromium testa as resoluções pedidas e os estados visuais. Firefox e WebKit executam os testes essenciais de personalização, navegação e movimento. As capturas produzidas no Chromium cobrem 240p, celular, tablet e desktop com as duas prévias Aero.

## Demonstração publicada

O GitHub Actions valida a aplicação e publica apenas o conteúdo estático de `dist/` quando há um push em `feat/study-system`. Os testes de navegador servem o build sob `/study-platform/`, incluindo a matriz de resoluções, os dois Aero com texto extra em 320 px e a persistência após recarregar a página. O deploy usa o ambiente `github-pages`.

A instalação dos navegadores usa a imagem oficial do Playwright com a mesma versão do lockfile. Nas configurações do Pages, a fonte é **GitHub Actions**. O ambiente permite a branch exata `feat/study-system` para o workflow da Etapa 03.

A Etapa 03 testa DOM em subdiretório, reflow com planos em 240 CSS px, navegação, persistência do relógio, falha de gravação, importação e exclusão confirmada. Os testes de domínio cobrem ciclos, dependências herdadas, metas por período e conclusões únicas. A interface mostra o calendário como agenda mensal e usa seletores nativos no Kanban.
