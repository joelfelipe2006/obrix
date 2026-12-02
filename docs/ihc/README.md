# Interação humano-computador

Artefatos de IHC do Obrix, produzidos a partir do sistema implementado.

| Artefato | Conteúdo |
|---|---|
| [Análise contextual](analise-contextual.md) | Contexto de uso do cliente e do prestador (onde, quando, dispositivo, familiaridade digital, restrições) e modelo de usuário |
| [Proto-personas](personas.md) | Ana (cliente) e Carlos (eletricista autônomo), com objetivos, frustrações, uso de tecnologia e cenários |
| [Modelagem de tarefas](modelo-de-tarefas.md) | Análise hierárquica de tarefas (HTA) do cliente e do prestador, com diagramas e planos |
| [Projeto de diálogo](projeto-de-dialogo.md) | Mapa de navegação entre as telas, botões por status (`acoesDisponiveis`) e o diálogo de cada ação, com as mensagens reais |
| [Prototipação](prototipos.md) | Wireframes de baixa e média fidelidade (SVG) e capturas de alta fidelidade do sistema real |
| [Avaliação heurística](heuristicas-nielsen.md) | As 10 heurísticas de Nielsen aplicadas ao sistema: evidências, 22 problemas, a severidade de cada um e a situação depois do CR-015 |
| [Acessibilidade](acessibilidade.md) | Auditoria pela WCAG 2.2 nível AA, com as razões de contraste calculadas, as correções para o CR-011 e a situação de cada uma depois dele |

## Limites

- **Ainda não houve pesquisa com usuários.** As personas são proto-personas baseadas em
  dados secundários (IBGE) e nas hipóteses da equipe. O teste com usuários, com o
  questionário SUS aplicado pelo link público do sistema, continua como a próxima etapa
  (ver [analise-contextual.md](analise-contextual.md#validação-prevista)).
- **O sistema ainda não foi testado num celular real.** As capturas foram feitas no
  computador, e o reflow foi simulado em 683 px com zoom de 200%. O teste num celular
  real entra pelo CR-017, com as capturas e o resultado em `teste-celular.md`.
- A avaliação heurística foi feita por um avaliador; Nielsen recomenda de 3 a 5.
- A auditoria de acessibilidade foi feita pela leitura do código e pelas telas, sem
  leitor de tela e sem varredura automatizada.
- Os wireframes de baixa e média fidelidade foram documentados a partir do sistema já
  implementado. Os mockups originais do documento do PI não estão no repositório: não
  estavam disponíveis, e por isso o CCB trocou o escopo do CR-017 para o teste num
  celular real.

## Como os achados viram mudança

Os documentos de análise não corrigem nada: cada achado vira mudança por um Change
Request, pelo processo de gerência de configuração (`docs/mcs/`).

- **Acessibilidade (A-01 a A-17):** corrigida pelo
  [CR-011](../mcs/cr/CR-011.md) (pull request #2), um commit por item. A A-15
  (acentuação) entrou pelo CR-015, junto com a H-05. A A-17 ficou parcialmente
  corrigida (ver [acessibilidade.md](acessibilidade.md#situação-depois-do-cr-011)).
- **Usabilidade (H-01 a H-22):** corrigida pelo [CR-015](../mcs/cr/CR-015.md)
  (pull request #4), um commit por problema; H-02 e H-21 foram resolvidos por correções do
  CR-011. Ficaram pendentes H-07, H-15, H-17 e H-18, cada um com o motivo em
  [heuristicas-nielsen.md](heuristicas-nielsen.md#situação-depois-do-cr-015).

A análise original de cada documento não foi reescrita depois das correções: a situação
de cada item foi acrescentada no fim, para que se veja o antes e o depois.
