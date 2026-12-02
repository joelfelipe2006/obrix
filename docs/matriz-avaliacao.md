# Matriz de avaliação

Cada item da lista de avaliação do Projeto Integrador, com o lugar exato do repositório
em que está a evidência. Os caminhos são relativos à raiz do repositório
<https://github.com/joelfelipe2006/obrix>.

Sistema publicado: <https://obrix-hu25.onrender.com> (plano gratuito: a primeira
abertura depois de 15 minutos parado leva de 1 a 3 minutos).

## Interação humano-computador

| Item avaliado | Evidência no repositório | O que mostrar |
|---|---|---|
| Análise contextual e modelo de usuário | [docs/ihc/analise-contextual.md](ihc/analise-contextual.md) e [docs/ihc/personas.md](ihc/personas.md) | Contexto de uso separado para cliente e prestador (onde, quando, dispositivo, familiaridade digital); proto-personas Ana e Carlos; seção "Modelo de usuário (síntese)" |
| Modelagem de tarefas | [docs/ihc/modelo-de-tarefas.md](ihc/modelo-de-tarefas.md) | Análise hierárquica de tarefas (HTA) do cliente e do prestador, com diagramas e planos |
| Projeto de diálogo | [docs/ihc/projeto-de-dialogo.md](ihc/projeto-de-dialogo.md) | Mapa de navegação, botões que dependem do status (`acoesDisponiveis`) e o diálogo de cada ação com as mensagens reais |
| Prototipação de baixa fidelidade | [docs/ihc/prototipos/baixa-fidelidade/](ihc/prototipos/baixa-fidelidade/) | 5 telas em SVG, só estrutura |
| Prototipação de média fidelidade | [docs/ihc/prototipos/media-fidelidade/](ihc/prototipos/media-fidelidade/) | As mesmas 5 telas, em tons de cinza, com os textos reais |
| Prototipação de alta fidelidade | [docs/ihc/prototipos/alta-fidelidade/](ihc/prototipos/alta-fidelidade/) e o sistema publicado | 13 capturas do sistema real, incluindo o painel em 683 px com zoom de 200% |
| Teste num celular real | [docs/ihc/teste-celular.md](ihc/teste-celular.md) | Capturas das telas do cliente num celular e o resultado do teste (CR-017) |
| Heurísticas de Nielsen | [docs/ihc/heuristicas-nielsen.md](ihc/heuristicas-nielsen.md) | As 10 heurísticas aplicadas, 22 problemas com severidade e a situação de cada um depois do CR-015 |
| Correções de usabilidade | [docs/mcs/cr/CR-015.md](mcs/cr/CR-015.md) e o pull request #4 | Um commit por problema corrigido (H-01, H-03 a H-06, H-08 a H-14, H-16, H-19, H-20, H-22), com testes |
| Acessibilidade | [docs/ihc/acessibilidade.md](ihc/acessibilidade.md) | Auditoria WCAG 2.2 nível AA em 17 critérios, razões de contraste calculadas e a situação depois do CR-011 |
| Correções de acessibilidade | [docs/mcs/cr/CR-011.md](mcs/cr/CR-011.md) e o pull request #2 | Um commit por correção (A-01 a A-17): contraste, foco no modal, erros ligados aos campos, "Pular para o conteúdo", abas, `autocomplete` |
| Validação com usuários | [docs/ihc/analise-contextual.md](ihc/analise-contextual.md#validação-prevista) | Planejada como próxima etapa, com o questionário SUS pelo link público |

## Gerência de configuração de software

| Item avaliado | Evidência no repositório | O que mostrar |
|---|---|---|
| Change Requests (mínimo de 5) | [docs/mcs/change-requests.md](mcs/change-requests.md) e [docs/mcs/cr/](mcs/cr/) | 18 CRs, um arquivo por CR, com tipo, prioridade, solicitante, ICs afetados e situação; modelo de issue em [.github/ISSUE_TEMPLATE/change-request.yml](../.github/ISSUE_TEMPLATE/change-request.yml) |
| Avaliação de impacto | Seção "Análise de impacto" de cada arquivo em [docs/mcs/cr/](mcs/cr/) | Módulos, riscos, esforço e testes necessários de cada mudança |
| Fluxo de aprovação do CCB | [docs/mcs/processo.md](mcs/processo.md) e [docs/mcs/ccb.md](mcs/ccb.md) | Fluxo em 9 etapas, membros e papéis, regra de decisão por maioria e a ata da reunião com os votos |
| Controle de versão | Aba **Pull requests** (fechados), aba **Branches**, [docs/mcs/processo.md](mcs/processo.md#política-de-branches) | Uma branch por CR, PR com revisão de outro membro, `main` protegida (exige aprovação e o check **Testes de regressão**) |
| Itens de configuração | [docs/mcs/itens-de-configuracao.md](mcs/itens-de-configuracao.md) | Lista de ICs com caminho, tipo, responsável e forma de versionamento |
| Baselines | [docs/mcs/baselines.md](mcs/baselines.md) e a aba **Tags** | Versionamento semântico e as tags `v0.1.0`, `v0.2.0`, `v0.3.0` e `v1.0.0`, cada uma com os CRs incluídos |
| Qualidade de código e modularização | [README.md](../README.md#arquitetura) e [docs/CONTEXTO.md](CONTEXTO.md#5-organização-dos-pacotes) | Monolito em camadas organizado por funcionalidade (9 pacotes), regra de negócio só nos services, migrations Flyway versionadas |
| Documentação técnica | [README.md](../README.md) e [docs/CONTEXTO.md](CONTEXTO.md) | Como rodar, deploy, arquitetura, ciclo da solicitação, API, segurança, LGPD, testes e pontos conhecidos |
| Testes de regressão | [.github/workflows/ci.yml](../.github/workflows/ci.yml) e a aba **Actions** | CI em todo pull request e em todo push na `main`: back-end (JUnit 5) e front-end (`node:test`); resultado em [README.md](../README.md#testes) |
| Cobertura | Artifact `relatorio-jacoco` de cada execução do CI | 89,4% das linhas do back-end; `solicitacao` e `cobranca`, onde está a regra da comissão, acima de 98% |
| Auditoria de configuração | [docs/mcs/processo.md](mcs/processo.md#auditoria-de-configuração) e [docs/mcs/auditoria-v1.0.0.md](mcs/auditoria-v1.0.0.md) | Auditoria funcional, física e de rastreabilidade feita antes da tag `v1.0.0` (CR-016) |
| Validação de commits, branches e PRs | <https://github.com/joelfelipe2006/obrix> | Histórico de commits pequenos em português, branches por CR, PRs com revisão e CI verde |
