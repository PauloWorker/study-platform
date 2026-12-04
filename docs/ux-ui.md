# Experiência do estudante

O Início oferece uma ação principal de estudo. A agenda, o calendário, o Kanban, as metas, o histórico e a aparência têm endereços próprios. No celular, Início, Estudos e Agenda aparecem na navegação inferior quando há altura suficiente. O menu superior continua disponível em telas menores.

## Identidade

Blue Focus combina superfícies azuladas, texto de alto contraste e um destaque azul controlado por tokens. Claro, Escuro, Aero e as paletas salvas compartilham a mesma estrutura. Ícones SVG complementam rótulos. Conteúdos de leitura têm largura limitada.

## Organização

- Início prioriza a sessão atual ou a próxima atividade, depois compromissos de hoje, alternativas e progresso diário.
- Meus estudos abre níveis da árvore sob demanda. A busca por título encontra trilhas, aulas e atividades e mantém visíveis os ancestrais necessários. Faculdade apresenta os itens da área acadêmica cadastrada.
- Planejamento separa Agenda, Calendário, Kanban e Metas. O calendário usa grade mensal em telas largas e lista em telas estreitas.
- O Modo Foco mostra os materiais de uma aula ou atividade e mantém a mesma sessão ao navegar. A saída devolve o estudante à página de origem durante a visita.
- As preferências de apresentação são independentes da densidade, do tamanho de texto, dos efeitos e do nível das atividades. A opção Simples reduz o contexto. A opção Detalhado dá mais destaque ao contexto durante a sessão.
- Dados e backup ficam nas configurações. A disponibilidade de recursos futuros aparece somente quando relevante.

O roteador usa fragmentos para funcionar em hospedagem estática. Links antigos continuam reconhecidos. Formulários modais são mantidos abertos durante a navegação por histórico. O Modo Foco preserva temporariamente rascunhos dos formulários de material e checklist durante a navegação na mesma aba. Para fechar ou recarregar com edição em curso, o navegador pode pedir confirmação.

## Referências e validação

[Linear](https://linear.app/) e [Todoist](https://todoist.com/) informaram a hierarquia da navegação e a prioridade do próximo passo. [Notion](https://www.notion.com/), [Khan Academy](https://www.khanacademy.org/) e [Duolingo](https://www.duolingo.com/) orientaram a estrutura em trilhas, com abertura por nível. [MyStudyLife](https://mystudylife.com/) orientou a separação da agenda acadêmica. [NN/g](https://www.nngroup.com/articles/progressive-disclosure/), [GOV.UK](https://design-system.service.gov.uk/) e [Atlassian](https://atlassian.design/) orientaram a divulgação progressiva e a consistência de componentes.

As metas de tempo e interações são critérios para avaliação, incluindo criação de atividade em cerca de 30 segundos e retomada em uma interação. Os testes automatizados cobrem fluxos, estados vazios, responsividade e foco. As metas de LCP, INP e CLS no percentil 75 exigem dados de uso em produção.

## Redesign da Etapa 03.2

A versão anterior foi auditada em navegador e capturada com dados isolados. O Início tinha uma coluna única mesmo em desktop. A Biblioteca dependia de uma árvore e a aula mostrava edição junto ao material. O novo Início reserva uma região para a agenda em telas largas. A Biblioteca usa URLs de área e trilha e mantém busca global. Em telas curtas, a prioridade é chegar à ação principal ou abrir o menu. A barra inferior substitui o botão superior de menu quando tem espaço.

O Modo Foco usa uma superfície de leitura e um controle próprio para revelar a edição. Os rascunhos de materiais, checklist e anotações sobrevivem à navegação e ao recarregamento na mesma aba quando o navegador permite armazenamento de sessão. Conteúdo de vídeo com URL direta MP4, WebM ou OGV pode ser carregado sob demanda. Outros formatos mantêm o acesso externo. Faculdade usa as trilhas da área acadêmica como disciplinas e mantém a criação no contexto selecionado.

Agenda reúne itens atrasados, de hoje, de amanhã e dos próximos dias. O calendário permite filtrar um dia pela grade ou pelo campo de data. O Kanban usa seletor de estado no celular. O gráfico semanal usa tempo registrado. A hierarquia entre aula e materiais aproveita os padrões de aprendizagem da [Coursera](https://www.coursera.org/).

O artefato de validação contém capturas `antes` e `depois` geradas em Chromium com bases independentes de 0, 5, 50 e 500 atividades. As capturas representam as páginas principais em desktop, tablet e celular, mais verificações em 240p e 4K. A inspeção encontrou e corrigiu a competição entre cronômetro e atalho de aparência no cabeçalho móvel. A aprovação visual cabe ao proprietário.
