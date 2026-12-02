# Caderno de estudos · study-platform

Painel de estudos com três recomendações demonstrativas, metas e progresso. Em **Aparência**, é possível testar os temas claro, escuro, automático e as prévias Aero, escolher cores, salvar paletas e ajustar a densidade, o texto e os efeitos. As preferências ficam neste navegador. O protótipo funciona sem conta ou serviços externos.

## Executar

Na raiz do repositório, com Node 24 e npm:

```sh
npm ci
npm run build
npm start
```

Abra http://127.0.0.1:4173. O servidor de desenvolvimento escuta apenas na interface local. O build em `dist/` pode ser servido por um servidor HTTP estático.

## Validar

```sh
npm run lint
npm run typecheck
npm run build
npm test
npx playwright install chromium firefox webkit
npm run test:e2e
```

No Linux, use `npx playwright install --with-deps chromium firefox webkit` se faltarem bibliotecas do sistema. Para um Chromium existente, defina `CHROMIUM_PATH` com seu caminho. Use `npm run test:e2e -- --project=chromium` para executar apenas a matriz Chromium. As capturas são geradas em `test-results/capturas/`.

## Documentação

- [Requisitos confirmados e tecnologias candidatas](docs/produto.md)
- [Decisões, contratos, fluxos e permissões](docs/arquitetura.md)
- [Validação e estratégia visual](docs/qualidade.md)
- [Roadmap e quadro de trabalho](docs/backlog.md)
- [Histórico](CHANGELOG.md)

## Demonstração

A branch `feat/design-system` gera a demonstração no GitHub Pages depois que as verificações passam. Preferências de aparência são locais ao navegador.

[Abrir demonstração](https://pauloworker.github.io/study-platform/)
