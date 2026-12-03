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
