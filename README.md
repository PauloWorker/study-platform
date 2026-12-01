# Caderno de estudos · study-platform

Fundação da plataforma para decidir o que estudar em seguida. O painel mostra um roteiro ilustrativo e permite escolher entre aparência clara, escura ou do sistema. A preferência fica neste navegador. O protótipo funciona sem conta ou serviços externos.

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
npx playwright install chromium
npm run test:e2e
```

No Linux, use `npx playwright install --with-deps chromium` se faltarem bibliotecas do sistema. Para um Chromium existente, defina `CHROMIUM_PATH` com seu caminho.

## Documentação

- [Requisitos confirmados e tecnologias candidatas](docs/produto.md)
- [Decisões, contratos, fluxos e permissões](docs/arquitetura.md)
- [Validação e estratégia visual](docs/qualidade.md)
- [Roadmap e quadro de trabalho](docs/backlog.md)
- [Histórico](CHANGELOG.md)
