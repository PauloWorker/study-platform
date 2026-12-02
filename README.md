# Caderno de estudos · study-platform

Planeje estudos por área, crie uma trilha e adicione tarefas direto ao plano ou dentro de etapas, módulos e aulas. **O que estudar agora?** recomenda atividades elegíveis do seu planejamento. Use **Kanban**, **Calendário**, **Metas** e **Estatísticas** para acompanhar as mesmas atividades. Em **Dados de estudo**, exporte ou restaure um backup JSON.

Em **Aparência**, escolha o tema azul padrão, outras paletas, claro, escuro, automático e as prévias Aero. O navegador guarda os temas e os estudos separadamente. A aplicação funciona sem conta e os estudos ficam no navegador usado para criá-los.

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

A branch `feat/study-system` gera a demonstração no GitHub Pages depois que as verificações passam. Preferências de aparência e dados de estudo são locais ao navegador. Para testar o fluxo completo, crie um primeiro plano, inicie uma atividade e acompanhe a mudança no Kanban.

[Abrir demonstração](https://pauloworker.github.io/study-platform/)

Uma sessão em andamento continua contando durante a suspensão ou troca de aba. Pause o cronômetro durante os intervalos.
