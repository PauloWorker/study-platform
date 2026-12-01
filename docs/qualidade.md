# Interface e validação

A disposição inicial tem uma coluna. A partir de 42rem há espaço para roteiro e aparência lado a lado. A largura de leitura tem limite de 76rem. A navegação quebra linhas e todos os controles seguem o fluxo do documento. A arte decorativa em CSS cede espaço ao conteúdo em telas estreitas. O viewport permite zoom. Usam-se unidades relativas, áreas seguras e altura dinâmica. Quadros Kanban futuros terão lista equivalente e rolagem interna quando necessária. Container queries serão úteis para cartões reutilizados em contêineres de larguras diferentes.

Os componentes consomem tokens semânticos. Claro e escuro compartilham o HTML. A seleção automática acompanha o sistema inclusive quando ele muda durante o uso. Uma preferência inválida volta a automático. O painel dispensa animações. Futuras paletas devem passar pelo teste de contraste e as qualidades Econômico, Equilibrado e Completo poderão limitar sombras, transparência e animação. O catálogo de cosméticos poderá liberar identificadores de tema, sem injetar CSS de terceiros.

## Cobertura

- Playwright verifica os links e a largura do documento em cada dimensão do briefing e nas orientações invertidas. A matriz usa pixels CSS. A emulação Pixel 7 exercita densidade e toque separadamente.
- O teste de ampliação usa zoom CSS de 200% e navegação por teclado. O equivalente de reflow a 320px também integra a matriz. Conferência manual de zoom nativo, leitor de tela e dispositivos físicos continua sendo uma rota de validação.
- axe-core examina o painel nos dois temas. A auditoria automática é inicial.
- O protótipo carrega módulos pequenos, sem mídia remota, fontes externas ou SDKs. Quando houver tráfego autorizado, agregar métricas reais por dispositivo no p75, com minimização de dados. Alvos LCP ≤ 2,5s, INP ≤ 200ms e CLS ≤ 0,1. Tempos de testes de laboratório não medem essa distribuição.

Fontes técnicas: [web.dev](https://web.dev/articles/responsive-web-design-basics), [reflow W3C](https://www.w3.org/WAI/WCAG22/Understanding/reflow), [MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Containment/Container_queries), [emulação](https://playwright.dev/docs/emulation), [Web Vitals](https://web.dev/articles/vitals), [autorização OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html). As duas discussões comunitárias indicadas no briefing ficaram indisponíveis na consulta. As dimensões servem como casos de teste e o comportamento observado determina ajustes.

## Execução da Etapa 01

Em 1 de dezembro de 2026, build, lint e verificação estrita de tipos passaram. Passaram os 2 testes unitários e os 24 testes Playwright, incluindo 19 dimensões sem overflow e zero violações detectadas pelo axe-core nos dois temas. Foi usado Chromium headless 143 porque o download do binário padrão do Playwright falhou neste ambiente. O workflow usa Ubuntu 24.04 para instalar as dependências do Chromium. O histórico de execução fica na aba Actions. As métricas de campo dependem de tráfego real.
