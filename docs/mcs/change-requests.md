
# Registro de Change Requests

Registro geral das solicitações de mudança do Obrix. Cada CR tem um arquivo em [cr/](cr/) com a descrição, a justificativa, os itens de configuração afetados, a análise de impacto e, quando implementado, os arquivos alterados e os commits. O fluxo está em [processo.md](processo.md), e a regra de decisão em [ccb.md](ccb.md).

## Classificação

| Tipo | Quando usar |
|---|---|
| Corretiva | Corrige um defeito ou uma regra que não cumpre o objetivo |
| Adaptativa | Adapta o sistema a um ambiente ou exigência externa (banco, hospedagem, professor) |
| Evolutiva | Acrescenta funcionalidade ou melhora uma existente |
| Preventiva | Reduz risco futuro sem mudar o comportamento: testes, qualidade, processo |

Prioridade: **alta** (bloqueia uma entrega ou afeta segurança ou cobrança), **média** (necessária na entrega seguinte), **baixa** (pode esperar).

## Registro

| CR | Título | Tipo | Prioridade | Situação | Implementação | Branch | Baseline | Decisão do CCB |
|---|---|---|---|---|---|---|---|---|
| [CR-001](cr/CR-001.md) | Corrige o carregamento das solicitações no painel | Corretiva | Alta | Implementado | 03/11/2026 | `main` | `v0.1.0` | Ratificada em 01/12/2026 |
| [CR-002](cr/CR-002.md) | Testes de integração da API e documento de contexto técnico | Preventiva | Alta | Implementado | 12/11/2026 | `correcoes` | `v0.2.0` | Ratificada em 01/12/2026 |
| [CR-003](cr/CR-003.md) | Segurança e LGPD da conta do usuário | Corretiva | Alta | Implementado | 12/11/2026 | `correcoes` | `v0.2.0` | Ratificada em 01/12/2026 |
| [CR-004](cr/CR-004.md) | Robustez da API e ajustes de regras de negócio | Corretiva | Média | Implementado | 12/11/2026 | `correcoes` | `v0.2.0` | Ratificada em 01/12/2026 |
| [CR-005](cr/CR-005.md) | Paginação nas listas e tratamento de falta de conexão no front-end | Evolutiva | Média | Implementado | 12/11/2026 | `correcoes` | `v0.2.0` | Ratificada em 01/12/2026 |
| [CR-006](cr/CR-006.md) | Migração do banco de MySQL para PostgreSQL | Adaptativa | Alta | Implementado | 13/11/2026 | `postgres` | `v0.2.0` | Ratificada em 01/12/2026 |
| [CR-007](cr/CR-007.md) | Banco na nuvem com dados de demonstração no perfil demo | Adaptativa | Média | Implementado | 13/11/2026 | `banco-nuvem` | `v0.2.0` | Ratificada em 01/12/2026 |
| [CR-008](cr/CR-008.md) | Medição de cobertura de testes com JaCoCo | Preventiva | Média | Implementado | 23/11/2026 | `cobertura` | `v0.3.0` | Ratificada em 01/12/2026 |
| [CR-009](cr/CR-009.md) | Confirmação da conclusão com o valor pago pelo cliente | Evolutiva | Alta | Implementado | 23/11/2026 | `confirmacao-valor` | `v0.3.0` | Ratificada em 01/12/2026 |
| [CR-010](cr/CR-010.md) | Confirmação às cegas | Corretiva | Alta | Implementado | 25/11/2026 | `confirmacao-cega` | `v0.3.0` | Ratificada em 01/12/2026 |
| [CR-011](cr/CR-011.md) | Acessibilidade: auditoria WCAG e correções | Evolutiva | Média | Implementado | 28/11/2026 | `cr-011-acessibilidade` (PR #2) | `v1.0.0` | Aprovada em 01/12/2026 |
| [CR-012](cr/CR-012.md) | Deploy da aplicação em nuvem | Adaptativa | Alta | Implementado | 29/11/2026 | `cr-012-deploy` (PR #5) | `v1.0.0` | Aprovada em 01/12/2026 |
| [CR-013](cr/CR-013.md) | Processo de gerência de configuração e CI de regressão | Preventiva | Alta | Implementado | 25/11/2026 | `mcs-processo` (PR #1) | `v1.0.0` | Aprovada em 01/12/2026 |
| [CR-014](cr/CR-014.md) | Artefatos de interação humano-computador | Preventiva | Alta | Implementado | 25/11/2026 | `ihc-documentacao` (PR #3) | `v1.0.0` | Aprovada em 01/12/2026 |
| [CR-015](cr/CR-015.md) | Usabilidade: correções da avaliação heurística de Nielsen | Corretiva | Alta | Implementado | 28/11/2026 | `cr-015-usabilidade` (PR #4) | `v1.0.0` | Aprovada em 01/12/2026 |
| [CR-016](cr/CR-016.md) | Auditoria de configuração da baseline v1.0.0 | Preventiva | Alta | Em implementação, aguardando revisão e integração | Iniciada em 03/12/2026 | `cr-016-auditoria` | `v1.0.0` (prevista) | Aprovada em 01/12/2026 |
| [CR-017](cr/CR-017.md) | Teste do Obrix num celular real | Preventiva | Média | Implementado (complemento de 04/12/2026) | 02/12/2026 | `cr-017-teste-celular-2` (PR #11) | `v1.0.0` (prevista) | Aprovada em 01/12/2026 |
| [CR-018](cr/CR-018.md) | Registro da reunião do CCB e preparação da baseline v1.0.0 | Preventiva | Alta | Implementado | 02/12/2026 | `registro-v1` (PR #8) | `v1.0.0` | Aprovada em 01/12/2026 |

As referências à baseline `v1.0.0` representam a versão prevista para as CRs correspondentes. A publicação definitiva da tag depende da conclusão da auditoria CR-016.

## Como os CRs CR-001 a CR-010 foram levantados

O processo formal foi instituído em 25/11/2026 (CR-013). As mudanças anteriores foram levantadas do histórico do git (`git log` e `git diff --stat` de cada branch) e registradas nessa data, com as datas reais de implementação, os hashes dos commits e os arquivos de fato alterados.

- A branch `correcoes` reuniu 18 commits de temas diferentes. Eles foram separados em quatro CRs pelo tema de cada commit (CR-002 a CR-005).
- As branches `correcoes` e `postgres` foram integradas na `main` por avanço rápido (fast-forward), sem commit de merge nem pull request. O CR-001 foi um commit direto na `main`, antes de o projeto usar branches.
- Quando o histórico não registra quem pediu a mudança, o campo **Solicitante** diz isso, em vez de supor.
- Nenhum desses CRs passou por reunião do CCB antes de ser implementado. Todos foram **ratificados por unanimidade** na reunião de 01/12/2026 (ver a tabela de reuniões em [ccb.md](ccb.md)).

## CR-011 a CR-015: implementação antecipada

O CR-011 ao CR-015 foram implementados e tiveram o pull request aberto antes da primeira reunião do CCB. Na reunião de 01/12/2026, o comitê aprovou os cinco, e os PRs #1 a #5 foram revisados e integrados na `main`. Só o CR-015 (corretivo, prioridade alta) se enquadra na regra 4 de [ccb.md](ccb.md#regra-de-decisão); nos outros quatro, a antecipação está registrada como exceção no próprio arquivo do CR.

## CR-016 a CR-018: preparação e auditoria da baseline

A CR-018 foi implementada e integrada à `main` em 02/12/2026, por meio do PR #8, no commit `035b3d7`.

A CR-017 teve sua documentação implementada em 02/12/2026 e integrada à `main` em 03/12/2026, por meio do PR #11, no commit `a2d4d57`.

Durante a auditoria da CR-016, foram identificadas inconsistências nos registros de situação e rastreabilidade das CR-017 e CR-018. Os documentos individuais e o presente registro geral foram atualizados na branch `cr-016-auditoria`.

A CR-017 passou a constar como implementada com o complemento de 04/12/2026, que registrou em `docs/ihc/teste-celular.md` o teste do modal de confirmação às cegas, previsto no escopo aprovado pelo CCB. O complemento trata a NC-05 da auditoria.

A CR-016 permanece em implementação, aguardando revisão, integração e validação definitiva.

## Rastreabilidade das integrações da v1.0.0

| CR | Pull Request | Commit de merge | Data de integração | CI |
|---|---|---|---|---|
| CR-013 | [#1](https://github.com/joelfelipe2006/obrix/pull/1) | `0e62bdf` | 01/12/2026 | Success |
| CR-011 | [#2](https://github.com/joelfelipe2006/obrix/pull/2) | `a4ab1fa` | 01/12/2026 | Success |
| CR-014 | [#3](https://github.com/joelfelipe2006/obrix/pull/3) | `196dbee` | 01/12/2026 | Success |
| CR-015 | [#4](https://github.com/joelfelipe2006/obrix/pull/4) | `5c32f13` | 01/12/2026 | Success |
| CR-012 | [#5](https://github.com/joelfelipe2006/obrix/pull/5) | `5d88234` | 01/12/2026 | Success |
| CR-018 | [#8](https://github.com/joelfelipe2006/obrix/pull/8) | `035b3d7` | 02/12/2026 | Success |
| CR-017 | [#11](https://github.com/joelfelipe2006/obrix/pull/11) | `a2d4d57` | 03/12/2026 | Success |
| CR-016 | Pendente | Pendente | Pendente | Pendente |

## Indicadores consolidados

### Classificação das solicitações

| Tipo | Quantidade |
|---|---:|
| Corretiva | 5 |
| Adaptativa | 3 |
| Evolutiva | 3 |
| Preventiva | 7 |
| **Total** | **18** |

### Prioridade das solicitações

| Prioridade | Quantidade |
|---|---:|
| Alta | 12 |
| Média | 6 |
| Baixa | 0 |
| **Total** | **18** |

### Situação das solicitações

| Situação | Quantidade |
|---|---:|
| Implementado | 17 |
| Em implementação | 1 |
| **Total** | **18** |

### Decisões do CCB

| Decisão | Quantidade |
|---|---:|
| Ratificadas | 10 |
| Aprovadas | 8 |
| Rejeitadas | 0 |
| Adiadas | 0 |
| **Total** | **18** |

## Situação da auditoria

A auditoria preliminar realizada em 03/12/2026 apresentou os seguintes resultados no commit de referência `a2d4d57`:

- 173 testes de back-end aprovados.
- 142 testes de front-end aprovados.
- 315 testes automatizados aprovados, sem falhas.
- 89,4% de cobertura de linhas do back-end.
- 24 itens de configuração registrados.
- Sete pull requests integrados para a baseline v1.0.0.
- 18 decisões favoráveis registradas pelo CCB.

A liberação definitiva da baseline depende do tratamento das ressalvas, da aprovação e integração da CR-016, da conferência dos itens de configuração e do sucesso do CI no commit definitivo.

Documentos relacionados:

- [Auditoria da baseline v1.0.0](auditoria-v1.0.0.md)
- [Registro do CCB](ccb.md)
- [Registro das baselines](baselines.md)
- [Matriz de avaliação](../matriz-avaliacao.md)
- [Teste do Obrix no celular](../ihc/teste-celular.md)

## Próximo número livre

**CR-019**
