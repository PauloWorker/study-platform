## 1. Objetivo do projeto

Desenvolver uma plataforma inteligente de estudos cujo principal objetivo seja eliminar a indecisão do estudante sobre o que estudar, quando estudar e em qual ordem.

Áreas prioritárias:

- Tecnologia da Informação.
- Programação.
- Inteligência Artificial.
- Faculdade.

A plataforma deverá combinar planejamento de estudos, inteligência artificial, produtividade, gamificação e personalização visual.

## 4. Requisitos gerais do produto

Documente e preserve os seguintes requisitos para as próximas etapas.

### Sistema de estudos

- Áreas, trilhas, etapas, módulos, aulas e atividades.
- Metas diárias, semanais e mensais.
- Calendário.
- Kanban.
- Roadmaps.
- Histórico e progresso.
- Sessões de estudo.
- Exercícios e revisões.
- Recomendações sobre o que estudar agora.

### Complexidade dos estudos

Classificações iniciais:

- Essencial.
- Intermediário.
- Intensivo.

A classificação deverá considerar a complexidade do conteúdo e o conhecimento do estudante.

Dificuldade, duração e profundidade devem ser propriedades independentes.

Não implementar classificação emocional, monitoramento de humor ou sistema de dias bons e ruins.

### Planejamento

Preparar suporte para três modalidades:

- Manual.
- Assistido por IA.
- Automático por IA.

O estudante deverá poder editar qualquer planejamento gerado e alternar entre modalidades sem perder seu progresso.

### Agente de inteligência artificial

Planejar futuramente um agente capaz de:

- Compreender os objetivos do estudante.
- Identificar conhecimentos prévios.
- Criar trilhas organizadas por pré-requisitos.
- Pesquisar fontes reais e confiáveis.
- Selecionar vídeos e tutoriais relevantes.
- Incluir imagens, documentações e exercícios.
- Definir datas e metas realistas.
- Reorganizar atividades atrasadas.
- Recomendar a próxima atividade.
- Respeitar as preferências do estudante.

Vídeos, imagens e outros materiais complementares deverão possuir opções independentes de inclusão.

Não inventar fontes, links, vídeos ou integrações.

Preparar arquitetura independente do fornecedor de IA, com controle de consumo, limites de utilização, cache quando apropriado e proteção de credenciais.

Não implementar o agente completo nesta etapa.

### Faculdade

Preparar um módulo acadêmico universal.

Considerar disciplinas, semestres, avaliações, trabalhos, notas, materiais e prazos.

Investigar futuramente integrações autorizadas com instituições de ensino, incluindo a UNIASSELVI.

Prever importação manual, documentos e calendários como alternativas.

Não presumir que a faculdade possui uma API pública.

### Gamificação

Preparar suporte para:

- XP.
- Níveis.
- Ranks.
- Moeda virtual.
- Conquistas.
- Loja.
- Inventário de itens desbloqueados.
- Recompensas cosméticas.

Ranks iniciais:

1. Novato.
2. Estudioso.
3. Avançado.
4. Profissional.
5. Crack.
6. Gênio.
7. Mestre.

O XP representa dedicação e não certificação de competência.

A moeda virtual será independente do XP e poderá ser utilizada para adquirir itens cosméticos.

Impedir recompensas duplicadas indevidamente.

Não retirar experiência por inatividade.

Valores, preços e curvas de progressão deverão ser configuráveis, pois ainda serão balanceados.

### Administração

Preparar papéis de estudante e administrador.

O administrador deverá ter acesso a todos os desbloqueáveis sem precisar comprá-los.

Prever gerenciamento de temas, recompensas, preços, conquistas e catálogo.

Permissões administrativas deverão ser validadas pelo servidor.

Preparar um ambiente seguro de simulação da experiência de estudante para testes administrativos.

## 5. Arquitetura de software

Avalie uma arquitetura modular monolítica, inicialmente.

Tecnologias candidatas:

- TypeScript.
- React.
- Next.js.
- PostgreSQL.
- Supabase Auth.
- CSS moderno.
- Tailwind CSS, se contribuir para a manutenção.
- Vitest.
- Playwright.
- GitHub Actions.

Analise compatibilidade, segurança, desempenho, custos e manutenção antes de confirmar a stack.

Utilize versões estáveis e compatíveis.

Evite microsserviços, bibliotecas redundantes, gerenciamento de estado excessivamente complexo e abstrações prematuras.

Separe adequadamente:

- Interface.
- Componentes compartilhados.
- Regras de negócio.
- Persistência.
- Autenticação.
- Integrações externas.
- Agente de IA.
- Gamificação.
- Temas.
- Administração.
- Testes.

Prepare contratos e fronteiras entre módulos, sem implementar sistemas fictícios ou complexidade desnecessária.

## 6. Responsividade obrigatória

Desenvolva uma única interface responsiva para celulares, tablets e desktops.

Resoluções de referência:

- 240p: 426 × 240.
- 480p: 854 × 480.
- 720p: 1280 × 720.
- 1080p: 1920 × 1080.
- 1440p: 2560 × 1440.
- 2160p: 3840 × 2160.

Também considerar viewports de 240, 320, 360, 390, 430, 768 e 1024 pixels CSS de largura.

Testar orientações horizontal e vertical, zoom, densidade de pixels e diferentes proporções de tela.

Não utilizar a resolução física como único critério de adaptação.

### Diretrizes técnicas

- Mobile First.
- CSS Grid e Flexbox.
- Breakpoints orientados pelo conteúdo.
- Container Queries quando justificadas.
- Unidades relativas e tipografia fluida.
- Uso adequado de min(), max(), clamp() e minmax().
- Imagens e vídeos responsivos.
- Suporte a áreas seguras de celulares.
- Tratamento adequado da altura dinâmica do navegador.
- Componentes adaptáveis ao espaço disponível.
- Navegação compacta em telas pequenas.
- Aproveitamento equilibrado do espaço em monitores grandes.

Evite:

- Layouts separados para cada resolução.
- Dimensões fixas desnecessárias.
- Posicionamento absoluto como estrutura principal.
- Detecção de dispositivos por JavaScript quando CSS for suficiente.
- Rolagem horizontal global.
- Componentes sobrepostos.
- Textos ilegíveis.
- Dependências exclusivas de mouse ou hover.
- Bloqueio do zoom do navegador.

Tabelas, diagramas e quadros Kanban poderão possuir rolagem localizada quando necessária, oferecendo alternativas acessíveis para telas pequenas.

As funcionalidades essenciais deverão permanecer disponíveis em todas as resoluções.

### Referências técnicas

Utilize como base:

- https://web.dev/articles/responsive-web-design-basics
- https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Responsive_Design
- https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Containment/Container_queries
- https://stackoverflow.com/questions/8564752/
- https://stackoverflow.com/questions/6370690/
- https://www.w3.org/WAI/WCAG22/Understanding/reflow
- https://web.dev/articles/vitals
- https://playwright.dev/docs/emulation

Avalie criticamente as recomendações das comunidades. Priorize documentação oficial, padrões modernos e resultados verificáveis.

Não repita pesquisas já consolidadas sem necessidade.

## 7. Design System e personalização

Prepare a arquitetura visual para suportar múltiplos temas sem duplicar componentes.

Utilize Design Tokens semânticos e variáveis CSS para controlar:

- Cores.
- Tipografia.
- Espaçamento.
- Bordas.
- Sombras.
- Gradientes.
- Transparência.
- Arredondamento.
- Animações.
- Ícones.
- Densidade visual.

Prever:

- Tema claro.
- Tema escuro.
- Tema automático conforme o sistema.
- Paletas personalizadas.
- Temas desbloqueáveis.
- Fundos personalizados.
- Avatares e molduras.
- Efeitos sonoros opcionais.
- Animações de recompensas.

Temas iniciais planejados:

- Aero Light, inspirado no Windows 7.
- Aero Dark, utilizando tons azulados e acinzentados mais suaves.
- Retro XP.
- Terminal.
- Cyberpunk.
- Pixel World.
- Midnight.
- Aurora.

Utilizar recursos visuais próprios ou devidamente licenciados.

Preparar níveis de qualidade visual:

- Econômico.
- Equilibrado.
- Completo.

Permitir redução ou desativação de efeitos pesados.

Respeitar preferências de movimento reduzido, acessibilidade e contraste.

Não desenvolver todos os temas nesta etapa.

## 8. Segurança e cadastro

Preparar os fundamentos de segurança desde o início.

O cadastro definitivo deverá ser simples, com poucas etapas.

Considerar:

- E-mail e senha.
- Autenticação Google.
- Autenticação GitHub.
- Recuperação de acesso.
- Verificação de e-mail.
- Sessões seguras.
- Isolamento dos dados dos usuários.
- Proteção contra abuso.
- Validação de entradas.
- Controle de permissões.
- Proteção de dados pessoais.
- Princípios da LGPD e recomendações OWASP.

Não criar mecanismos próprios de criptografia ou armazenamento inseguro de senhas.

Não permitir que o cliente atribua privilégios administrativos, altere saldos ou conceda recompensas diretamente.

## 9. Desempenho

Priorize:

- Carregamento sob demanda.
- Divisão de código.
- Imagens otimizadas.
- Cache apropriado.
- Redução de JavaScript.
- Renderizações desnecessárias mínimas.
- Carregamento de vídeos somente quando necessário.
- Animações eficientes.
- Dependências reduzidas.
- Consultas e estruturas de dados eficientes.

Metas de desempenho real no percentil 75:

- LCP: até 2,5 segundos.
- INP: até 200 milissegundos.
- CLS: até 0,1.

Utilize ferramentas de análise para identificar gargalos.

Diferencie resultados de laboratório de métricas coletadas em utilização real.

