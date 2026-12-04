# Decisões e fronteiras

**ADR 001 · adotada.** Um repositório e uma aplicação modular. HTML semântico, CSS e módulos TypeScript compilados em JavaScript nativo atendem ao painel estático com zero dependência de produção. A API do navegador resolve preferência e navegação por fragmentos. React e Next.js passam por reavaliação quando edição de planos e sessões exigirem estado compartilhado ou rotas de servidor. Tailwind duplicaria neste estágio a camada pequena de tokens. TypeScript estrito, Biome, node:test e Playwright cobrem tipos, lint, regras e navegador. O lockfile fixa a árvore de ferramentas.

**ADR 002 · provisória.** Evoluir para monólito com módulos de aplicação no servidor e PostgreSQL para transações relacionais. Avaliar Supabase Auth para senha, OAuth Google/GitHub, recuperação e verificação de e-mail quando houver ambiente autorizado. Analisar cotas, LGPD, região, exclusão de dados e custos antes da contratação. O protótipo usa armazenamento local apenas para o tema. Não há banco, login ou API ativa.

```mermaid
flowchart TD
  UI["Painel web"] --> T["Preferência visual local"]
  UI -. "futuro" .-> S["Servidor da aplicação"]
  S --> P["Planejamento e progresso"]
  S --> A["Autorização e administração"]
  S --> G["Economia e inventário"]
  P --> I["Adaptador de IA"]
  P --> D["PostgreSQL"]
  G --> D
  A --> D
```

## Contratos futuros

| Operação | Entrada | Resultado e garantia |
|---|---|---|
| Propor plano | Objetivo, nível inicial, agenda, preferências de mídia | Rascunho editável com pré-requisitos e fontes verificáveis. Adaptador por fornecedor, orçamento máximo por solicitação e cache isolado por usuário. |
| Salvar plano | Versão esperada e atividades editadas | Nova revisão ou conflito. IDs estáveis mantêm conclusões existentes ao trocar de modalidade. |
| Concluir atividade | Identidade da sessão, atividade e chave de repetição | Conclusão única e lançamentos atômicos. Restrição única por estudante, atividade e regra evita duplicação inclusive sob concorrência. |
| Comprar cosmético | Item e chave de repetição | Preço lido no servidor. Débito e inventário na mesma transação, com trava ou atualização condicional do saldo. |
| Importar faculdade | Documento ou calendário selecionado | Prévia, validação de formato, confirmação e deduplicação. Integrações institucionais dependem de autorização. |

## Modelo conceitual futuro

```mermaid
erDiagram
  ESTUDANTE ||--o{ PLANO : edita
  PLANO ||--o{ ATIVIDADE_PLANEJADA : agenda
  ATIVIDADE ||--o{ ATIVIDADE_PLANEJADA : referencia
  ESTUDANTE ||--o{ CONCLUSAO : registra
  ATIVIDADE ||--o{ CONCLUSAO : identifica
  CONCLUSAO ||--o{ LANCAMENTO : origina
  ESTUDANTE ||--o{ INVENTARIO : possui
  COSMETICO ||--o{ INVENTARIO : compoe
  SEMESTRE ||--o{ DISCIPLINA : organiza
  DISCIPLINA ||--o{ AVALIACAO : inclui
```

O catálogo organiza área, trilha, etapa, módulo, aula e atividade. Metas e sessões pertencem ao estudante. Lançamentos distinguem XP de moeda e referenciam a regra de recompensa vigente. Uma disciplina agrupa materiais, avaliações, notas e entregas.

## Criação de planos

```mermaid
flowchart TD
  O["Objetivo e disponibilidade"] --> M{"Modalidade"}
  M -->|Manual| E["Editar roteiro"]
  M -->|Assistida| R["Revisar sugestões"]
  R --> E
  M -->|Automática| V["Validar fontes, datas e pré-requisitos"]
  E --> V
  V -->|Válido| P["Salvar versão e preservar progresso"]
  V -->|Requer ajuste| E
  P -->|Replanejar| M
```

## Conclusão de aula e recompensas

```mermaid
flowchart TD
  C["Solicitar conclusão"] --> A{"Pode concluir?"}
  A -->|Não| F["Recusar"]
  A -->|Sim| U{"Já registrada?"}
  U -->|Sim| L["Ler resultado anterior"]
  U -->|Não| T["Gravar conclusão, XP e moeda na transação"]
  T -->|Conflito de unicidade| L
  T -->|Commit| R["Exibir progresso e recompensa"]
  L --> R
```

## Matriz de permissões futura

| Ação | Estudante | Administrador | Simulação de estudante |
|---|---|---|---|
| Editar plano e progresso | Próprios | Próprios | Dados de teste isolados |
| Usar cosmético | Inventário próprio | Todo o catálogo | Inventário simulado |
| Comprar | Com saldo próprio | Acesso direto aos itens | Saldo fictício isolado |
| Gerir catálogo, preços e conquistas | Bloqueado | Permitido | Bloqueado |
| Atribuir privilégios ou lançar saldo pelo navegador | Bloqueado | Bloqueado | Bloqueado |

O servidor obtém a identidade da sessão, valida propriedade e autorização em cada operação e limita abuso. O modo de simulação deve usar dados descartáveis, com identidade efetiva de estudante e registro administrativo da entrada e saída.

**ADR 003 · adotada na Etapa 02.** O Design System compartilha HTML, componentes nativos e tokens CSS. Preferências ficam no registro local `study.appearance`. Ele valida opções, cores e paletas e migra o esquema antigo `study.theme`. O script clássico no cabeçalho aplica a preferência antes de carregar a folha de estilos. A camada TypeScript sincroniza os controles e acompanha mudanças no esquema do sistema. A prévia Aero determina temporariamente seu esquema claro ou escuro e voltar para Padrão retoma a escolha do usuário. Futuros temas desbloqueáveis podem acrescentar valores aos tokens dos mesmos componentes. A propriedade dos temas será validada quando o módulo de economia existir.

## ADR 004 · Estudos locais

`src/study` separa modelo, planejamento, progresso, interface, validação e persistência. O contrato `PlanDraft` prevê origem manual, assistida ou automática. Todas as origens devem passar pelas mesmas regras de parentesco, dependência e validação. O caminho rápido pode ligar a atividade diretamente à trilha. A hierarquia completa continua disponível na edição.

`StudyRepository` oferece leitura e mudança atômica. O adaptador IndexedDB usa o banco `study.planning` na versão 1, com uma versão explícita do payload. Cada transação lê a revisão mais recente e valida antes de gravar. Abas recebem avisos de alteração quando BroadcastChannel está disponível. O editor mantém a aparência em armazenamento separado.

O Kanban, o calendário e as recomendações consultam a mesma coleção de itens. Pré-requisitos podem apontar para aulas ou atividades existentes e são herdados pela hierarquia. O grafo rejeita ciclos, e a movimentação que ignora um pré-requisito exige confirmação. Concluir uma atividade registra no máximo um evento `activity.completed` por identificador. Excluir uma árvore limpa referências e metas vinculadas. O histórico registrado mantém o rótulo salvo no momento do estudo.

Uma sessão usa timestamps e acumula apenas trechos em execução. A suspensão conta como tempo corrido até a próxima pausa. As metas de tempo atribuem o total da sessão ao período de encerramento. Metas de conclusão usam a primeira conclusão registrada. O backup exporta uma sessão ativa como pausada e preserva o tempo acumulado. A importação valida versão, referências, tipos e limite de 4 MB antes de pedir confirmação. Vídeos e documentos abrem por links externos, e imagens só carregam após solicitação.

### Navegação a partir da Etapa 03.1

O App Shell usa fragmentos e um roteador nativo para identificar a página, atualizar a navegação e transferir o foco. O controlador de estudos mantém o repositório e o relógio compartilhados e atualiza as visualizações conforme a rota e a revisão dos dados. As preferências de apresentação são independentes das preferências de aparência. As regras de experiência estão em [UX/UI](ux-ui.md).

### Redesign da Etapa 03.2

O roteador aceita um identificador de área ou trilha no fragmento. A visualização usa o mesmo grafo IndexedDB e o cache de página considera revisão, dia local e identificador. Rascunhos transitórios ficam em sessionStorage com armazenamento em memória quando a sessão não pode gravar. O pacote de estudos preserva o esquema de backup existente.
