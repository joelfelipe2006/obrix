
# Auditoria de configuração da baseline v1.0.0

## 1. Identificação

| Campo | Valor |
|---|---|
| Projeto | Obrix |
| Responsável | Luiz Leite |
| Change Request | CR-016 |
| Issue | #6 |
| Data da auditoria | 03/12/2026 |
| Baseline anterior | v0.3.0 |
| Baseline pretendida | v1.0.0 |
| Branch | cr-016-auditoria |
| Commit de referência | a2d4d578ede94095d5218f76b1b96fc1b7130b2d |
| Situação | Auditoria preliminar concluída, aguardando regularização e validação final |

## 2. Objetivo

Realizar a auditoria de configuração da baseline v1.0.0 do Obrix, verificando a integridade dos itens de configuração, o funcionamento do sistema, os resultados dos testes de regressão e a rastreabilidade das solicitações de mudança aprovadas pelo Comitê de Controle de Mudanças (CCB).

A auditoria segue os critérios definidos em [processo.md](processo.md) e na [CR-016](cr/CR-016.md), abrangendo três dimensões: funcional, física e de rastreabilidade.

## 3. Metodologia

Foram analisadas as seguintes evidências:

- Registro dos itens de configuração.
- Registro geral e documentos individuais das Change Requests.
- Ata da reunião do CCB de 01/12/2026.
- Histórico de commits entre v0.3.0 e main.
- Pull requests, revisões e resultados do CI.
- Logs dos testes automatizados de back-end e front-end.
- Relatório de cobertura JaCoCo.
- Documentação de IHC e matriz de avaliação.
- Registro do teste manual em dispositivo móvel real.
- Política de versionamento e registro das baselines.

A análise foi realizada com base nas evidências disponibilizadas no GitHub. As verificações referem-se ao commit de referência informado, não ao futuro commit de merge da CR-016.

## 4. Auditoria funcional

### 4.1 Testes automatizados de regressão

Os testes foram executados pelo GitHub Actions no commit a2d4d57 da branch main, em 03/12/2026.

| Suíte | Comando | Testes | Aprovados | Falhas |
|---|---|---:|---:|---:|
| Back-end | `mvn -B clean test` | 173 | 173 | 0 |
| Front-end | `node --test src/test/js/*.test.js` | 142 | 142 | 0 |
| Total | | 315 | 315 | 0 |

Não foram registrados testes ignorados ou cancelados.

O back-end apresentou BUILD SUCCESS. As quatro migrations do Flyway foram validadas e aplicadas no ambiente de testes.

Evidências:

- [Execução do GitHub Actions](https://github.com/joelfelipe2006/obrix/actions/runs/47097867834)
- [Logs dos testes de regressão](https://github.com/joelfelipe2006/obrix/actions/runs/47097867834/job/144223536463)

### 4.2 Cobertura de testes

O relatório JaCoCo produzido pela execução analisada apresentou os seguintes resultados:

| Indicador | Total | Cobertos | Cobertura |
|---|---:|---:|---:|
| Linhas | 999 | 893 | 89,4% |
| Instruções | 5344 | 4623 | 86,5% |
| Ramificações | 251 | 199 | 79,3% |
| Métodos | 370 | 325 | 87,8% |
| Classes | 70 | 69 | 98,6% |

Cobertura de linhas dos principais módulos:

| Módulo | Cobertura |
|---|---:|
| Solicitação | 98,7% |
| Cobrança | 100% |
| Notificação | 100% |
| Catálogo | 100% |
| Segurança | 98,4% |
| Usuário | 92,2% |
| Avaliação | 87,5% |
| Configuração | 16,1% |

Os módulos de solicitação e cobrança apresentam cobertura de linhas superior a 98%, resultado relevante por concentrarem regras de negócio essenciais do sistema.

A cobertura reduzida do pacote de configuração representa uma oportunidade de manutenção preventiva.

Evidência: [Relatório JaCoCo](https://github.com/joelfelipe2006/obrix/actions/runs/47097867834/artifacts/15715145187).

### 4.3 Integração contínua

Foram identificadas 18 execuções bem-sucedidas do workflow de regressão, incluindo sete execuções na branch main após as integrações dos pull requests.

A execução mais recente analisada apresentou:

- Commit: a2d4d57.
- Data: 03/12/2026.
- Resultado: Success.
- Duração: 1 minuto e 3 segundos.
- Artefato: relatorio-jacoco.

Foram observados avisos relacionados à atualização das GitHub Actions e ao uso de versões depreciadas. Esses avisos não impediram a execução dos testes, mas devem ser considerados em futuras manutenções preventivas.

Os testes automatizados de integração utilizaram H2, não substituindo integralmente a validação em PostgreSQL no ambiente de produção.

### 4.4 Teste em dispositivo móvel

A CR-017 registrou um teste manual realizado por Gabriel Ribeiro em 01/12/2026, utilizando um Poco X7 Pro com Google Chrome e o sistema publicado no Render.

| Tela | Resultado documentado |
|---|---|
| Início | Funcionou |
| Busca de profissionais | Funcionou |
| Perfil do profissional | Funcionou |
| Solicitar serviço | Funcionou |
| Minhas solicitações | Funcionou |

O documento informa que não foram encontrados problemas de layout, textos cortados ou rolagem horizontal nas telas testadas.

Foram registradas cinco capturas de tela.

Ressalva: o modal de confirmação às cegas, previsto no escopo da CR-017, não possui resultado explícito no documento apresentado. Sua validação complementar permanece pendente.

Atualização de 04/12/2026: a NC-05 foi tratada com o complemento do teste do modal em docs/ihc/teste-celular.md.

Evidência: [Teste do Obrix no celular](../ihc/teste-celular.md).

### 4.5 Resultado da auditoria funcional

Os testes automatizados apresentaram resultado satisfatório no commit de referência, com 315 testes aprovados e nenhuma falha.

A aprovação funcional definitiva depende da resolução ou aceitação formal das ressalvas identificadas e da execução do CI no commit final da baseline.

## 5. Auditoria física

A conferência física anterior identificou os 24 itens de configuração registrados no projeto.

Foram considerados os seguintes grupos:

- Build e dependências.
- Configuração da aplicação.
- Código-fonte do back-end.
- Código-fonte do front-end.
- Migrations do banco de dados.
- Testes automatizados.
- Documentação técnica.
- Documentação de gerência de configuração.
- Configuração da integração contínua.
- Artefatos de IHC.
- Configuração de deploy.
- Matriz de avaliação.

A versão 1.0.0 do pom.xml foi confirmada também pelos logs do Maven.

A presença dos itens e a validade dos caminhos deverão ser reconfirmadas no commit definitivo, incluindo o presente relatório de auditoria.

Evidências:

- [Itens de configuração](itens-de-configuracao.md)
- [pom.xml](../../pom.xml)
- [Matriz de avaliação](../matriz-avaliacao.md)

Resultado preliminar: satisfatório, condicionado à conferência final dos arquivos.

## 6. Auditoria de rastreabilidade

### 6.1 Decisões do CCB

A reunião do CCB ocorreu em 01/12/2026, das 20h30 às 21h15, com a presença dos três integrantes:

- Joel Felipe dos Santos.
- Gabriel Ribeiro.
- Luiz Leite.

Foram avaliadas 18 solicitações de mudança.

| Grupo | Quantidade | Decisão |
|---|---:|---|
| CR-001 a CR-010 | 10 | Ratificadas por unanimidade |
| CR-011 a CR-018 | 8 | Aprovadas por unanimidade |
| Total | 18 | Decisões favoráveis |

A CR-016 foi aprovada por unanimidade, com três votos favoráveis.

Evidência: [Registro do CCB](ccb.md).

### 6.2 Rastreabilidade das integrações

| CR | Branch | PR | Commit de merge | CI |
|---|---|---|---|---|
| CR-013 | mcs-processo | #1 | 0e62bdf | Aprovado |
| CR-011 | cr-011-acessibilidade | #2 | a4ab1fa | Aprovado |
| CR-014 | ihc-documentacao | #3 | 196dbee | Aprovado |
| CR-015 | cr-015-usabilidade | #4 | 5c32f13 | Aprovado |
| CR-012 | cr-012-deploy | #5 | 5d88234 | Aprovado |
| CR-018 | registro-v1 | #8 | 035b3d7 | Aprovado |
| CR-017 | cr-017-teste-celular-2 | #11 | a2d4d57 | Aprovado |
| CR-016 | cr-016-auditoria | Pendente | Pendente | Pendente |

Foram identificados sete pull requests integrados na main, todos associados a solicitações de mudança aprovadas pelo CCB.

Os sete pull requests apresentaram evidências de revisão por outro colaborador e aprovação do CI. A ordem cronológica exata de algumas revisões em relação aos merges não foi confirmada individualmente.

O PR #10 foi encerrado sem integração e não foi contabilizado como merge da baseline.

Evidências:

- [Pull Request #1](https://github.com/joelfelipe2006/obrix/pull/1)
- [Pull Request #2](https://github.com/joelfelipe2006/obrix/pull/2)
- [Pull Request #3](https://github.com/joelfelipe2006/obrix/pull/3)
- [Pull Request #4](https://github.com/joelfelipe2006/obrix/pull/4)
- [Pull Request #5](https://github.com/joelfelipe2006/obrix/pull/5)
- [Pull Request #8](https://github.com/joelfelipe2006/obrix/pull/8)
- [Pull Request #11](https://github.com/joelfelipe2006/obrix/pull/11)

### 6.3 Histórico entre baselines

Foi analisado o histórico de commits entre a baseline v0.3.0 e o commit de referência da main.

Os sete merges de integração identificados correspondem às CRs apresentadas na tabela anterior.

Não foram identificados merges de integração sem associação a uma CR no histórico apresentado.

Evidência: [Comparação entre v0.3.0 e o commit auditado](https://github.com/joelfelipe2006/obrix/compare/v0.3.0...a2d4d578ede94095d5218f76b1b96fc1b7130b2d).

### 6.4 Exceções históricas

O processo formal de gerência de configuração foi instituído em 25/11/2026 pela CR-013.

As CR-001 a CR-010 foram documentadas retrospectivamente e ratificadas pelo CCB em 01/12/2026.

As CR-011 a CR-015 foram implementadas antes da primeira reunião do CCB. Apenas a CR-015 se enquadra na regra de antecipação para mudanças corretivas de prioridade alta. As demais antecipações foram registradas como exceções.

As baselines v0.2.0 e v0.3.0 apresentam divergência histórica entre a tag e a versão declarada no pom.xml.

Essas ocorrências foram registradas na documentação do projeto. As tags anteriores devem ser preservadas.

### 6.5 Resultado da auditoria de rastreabilidade

A rastreabilidade dos merges apresentados foi considerada satisfatória, com pendências de atualização dos registros individuais e do registro geral das Change Requests.

## 7. Não conformidades e pendências

| ID | Descrição | Tratamento previsto |
|---|---|---|
| NC-01 | Status desatualizado da CR-017 | Atualizar o registro geral |
| NC-02 | Status desatualizado da CR-018 | Atualizar o registro geral |
| NC-03 | Rastreabilidade incompleta da CR-017 | Registrar issue, branch, PR e commits |
| NC-04 | Rastreabilidade incompleta da CR-018 | Registrar PR e informações de implementação |
| NC-05 | Ausência de evidência explícita do modal de confirmação às cegas no teste móvel | Complementar o teste ou obter decisão formal do CCB |
| NC-06 | Ausência do relatório de auditoria no commit de referência | Criar e integrar este documento pela CR-016 |

As correções documentais serão realizadas no contexto da CR-016, respeitando a revisão por outro integrante do projeto.

| ID | Descrição | Situação |
|---|---|---|
| NC-01 | Status desatualizado da CR-017 | Corrigido na branch |
| NC-02 | Status desatualizado da CR-018 | Corrigido na branch |
| NC-03 | Rastreabilidade incompleta da CR-017 | Corrigido na branch |
| NC-04 | Rastreabilidade incompleta da CR-018 | Corrigido na branch |
| NC-05 | Evidências incompletas do teste móvel | Tratada em 04/12/2026: evidência do modal complementada em docs/ihc/teste-celular.md |
| NC-06 | Ausência do relatório de auditoria | Relatório criado na branch |

As correções documentais foram realizadas na branch `cr-016-auditoria` e aguardam revisão e integração à main.

A NC-05 permanece pendente devido à ausência de evidência explícita do modal de confirmação às cegas e de documentação separada da tela de resultados.

Atualização de 04/12/2026: a NC-05 foi tratada com o complemento do teste do modal em docs/ihc/teste-celular.md.

A pendência deverá ser tratada mediante complementação do teste móvel ou decisão formal do CCB.

### 7.1 Rastreabilidade das correções

| Commit | Alteração |
|---|---|
| `f232da5` | Criação do relatório de auditoria |
| `a500471` | Atualização da CR-017 |
| `b4c68fe` | Atualização da CR-018 |
| `4739128` | Atualização do registro geral das CRs |
| `e19bfff` | Atualização da CR-016 |

Todos os commits acima foram realizados em 03/12/2026 pelo usuário `yoluizeduardo`.

## 8. Indicadores consolidados

| Indicador | Resultado |
|---|---|
| CRs registradas | 18 |
| Decisões favoráveis do CCB | 18 |
| CRs anteriores à auditoria integradas ou implementadas | 17 |
| Itens de configuração registrados | 24 |
| Pull requests integrados para v1.0.0 | 7 de 8 |
| Testes de back-end aprovados | 173 de 173 |
| Testes de front-end aprovados | 142 de 142 |
| Total de testes aprovados | 315 de 315 |
| Falhas nos testes | 0 |
| Cobertura de linhas | 89,4% |
| Execuções de CI bem-sucedidas analisadas | 18 |
| Telas aprovadas no teste móvel | 5 |
| Versão do pom.xml | 1.0.0 |

## 9. Critérios para liberação da baseline

- [x] Decisões das CRs registradas pelo CCB.
- [x] Versão 1.0.0 declarada no pom.xml.
- [x] Sete PRs anteriores à CR-016 integrados.
- [x] Testes de regressão aprovados no commit de referência.
- [x] Relatório JaCoCo analisado.
- [x] Auditoria preliminar documentada.
- [x] Correções documentais concluídas (04/12/2026).
- [x] Ressalva do teste móvel tratada formalmente (04/12/2026).
- [ ] Pull request da CR-016 revisado e aprovado.
- [ ] CR-016 integrada na main.
- [ ] Auditoria física e rastreabilidade reconfirmadas.
- [ ] CI aprovado no commit definitivo.
- [ ] Tag anotada v1.0.0 publicada pelo gerente do projeto.
- [ ] Registro definitivo da baseline atualizado.

## 10. Conclusão

A auditoria preliminar de configuração do Obrix apresentou resultados satisfatórios quanto aos testes automatizados, à cobertura de código e à rastreabilidade das integrações analisadas.

Foram aprovados 315 testes automatizados, sem falhas, com cobertura de 89,4% das linhas do back-end. As sete integrações anteriores à CR-016 possuem associação com solicitações de mudança aprovadas pelo CCB.

As pendências identificadas concentram-se na atualização documental, na complementação da evidência do teste móvel e na validação do commit definitivo.

A baseline v1.0.0 permanece condicionada ao tratamento dessas pendências, à aprovação e integração da CR-016 e ao sucesso do CI no commit que receberá a tag.

## 11. Responsabilidade e aprovação

| Responsabilidade | Integrante | Situação |
|---|---|---|
| Auditoria e documentação | Luiz Leite | Relatório preliminar elaborado |
| Revisão | Outro integrante do projeto | Pendente |
| Liberação da baseline | Joel Felipe dos Santos | Pendente |

A aprovação definitiva será registrada após a conclusão das verificações previstas neste relatório.
