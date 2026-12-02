# Obrix

Plataforma web de intermediação entre clientes e prestadores autônomos de serviços
residenciais — eletricista, encanador, pintor, diarista, jardineiro.

**O diferencial que define o sistema:** o profissional só paga comissão à plataforma
quando o cliente confirma que o serviço foi concluído, informando quanto pagou. Buscar, receber solicitações e
trocar contato não custam nada. Essa regra não é um slogan: ela é a razão da máquina de
estados, da multiplicidade `0..1` entre solicitação e cobrança, e do ponto único do
código que cria uma cobrança.

Projeto Integrador do curso de Análise e Desenvolvimento de Sistemas — Faculdade SENAI
FATESG, 2026.

## Entregas

| Entrega | Repositório |
|---|---|
| Front-end — Parte 1 | [obrix-frontend](https://github.com/joelfelipe2006/obrix-frontend): as telas rodando sozinhas no navegador |
| Front-end — Parte 2 + Back-end — Parte 1 | este repositório |

A [matriz de avaliação](docs/matriz-avaliacao.md) liga cada item da lista de avaliação do
Projeto Integrador (IHC e gerência de configuração) ao lugar exato da evidência neste
repositório. O sistema está publicado em <https://obrix-hu25.onrender.com>.

Na Parte 1, o front-end rodava sem servidor: a camada `js/api.js` resolvia tudo no
navegador, com as regras replicadas em `js/demo.js`. Nesta entrega entra o back-end em
Spring Boot, e **as mesmas telas passam a falar com a API REST de verdade** — login com
sessão, dados gravados no banco e a comissão calculada no servidor. Nenhuma tela precisou
ser reescrita para isso: a troca acontece dentro do `api.js`, que detecta que existe uma
API respondendo e passa a usá-la.

---

## Como rodar

Requisito: **JDK 21**. O banco de desenvolvimento é em memória, então não é preciso
instalar nada além disso.

```bash
mvn spring-boot:run
```

Abra <http://localhost:8080>.

A aplicação sobe com dados de demonstração já criados — um cliente, cinco profissionais
e cinco serviços, um em cada estado do ciclo:

| Perfil       | E-mail               | Senha      |
|--------------|----------------------|------------|
| Cliente      | `ana@exemplo.com`    | `obrix123` |
| Profissional | `carlos@exemplo.com` | `obrix123` |

### Ver o banco de dados

Com a aplicação rodando, o console do H2 fica em <http://localhost:8080/h2>.

| Campo | Valor |
|---|---|
| JDBC URL | `jdbc:h2:mem:obrix;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;CASE_INSENSITIVE_IDENTIFIERS=TRUE` |
| User Name | `sa` |
| Password | (vazio) |

Consultas úteis:

```sql
SELECT * FROM cobranca;
SELECT * FROM historico_status WHERE solicitacao_id = 1;
```

### Ver só o front-end, sem servidor

Abra `src/main/resources/static/index.html` direto no navegador. A camada de API detecta
a ausência do back-end e passa a resolver tudo no próprio navegador, com os mesmos dados
e as mesmas regras. Serve para ver as telas sem subir nada.

### Com PostgreSQL, como previsto para produção

```bash
docker compose up -d db
mvn spring-boot:run -Dspring-boot.run.profiles=prod
```

### Com o banco na nuvem (Neon)

Defina as três variáveis de ambiente com os dados da sua instância (nunca as grave no
repositório):

```bash
OBRIX_DB_URL=jdbc:postgresql://<host>/<banco>?sslmode=require
OBRIX_DB_USER=<usuario>
OBRIX_DB_PASSWORD=<senha>
```

E suba com os perfis `prod` e `demo`:

```bash
mvn spring-boot:run "-Dspring-boot.run.profiles=prod,demo"
```

O Flyway cria o esquema na primeira subida. O perfil `demo` insere os dados de
demonstração só se `ana@exemplo.com` ainda não existir, então subir de novo não duplica
nada. Com `prod` sozinho nenhum dado de exemplo é inserido. A primeira conexão pode levar
alguns segundos enquanto o Neon "acorda".

Para publicar na internet, veja [Deploy](#deploy).

### Testes

```bash
mvn clean test                      # back-end (JUnit 5) + relatório de cobertura
node --test src/test/js/*.test.js   # front-end (node:test, sem dependências)
```

A cobertura do back-end é medida com o JaCoCo, ligado ao `mvn test`. Depois de
`mvn clean test`, abra `target/site/jacoco/index.html` no navegador para ver o
relatório por pacote, classe e linha.

Resultados medidos em 02/12/2026, na versão `1.0.0`:

| Suíte | Casos | Aprovados | Cobertura de linhas |
|---|---|---|---|
| Back-end (JUnit 5, `mvn clean test`) | 173 | 173 | 89,4% (893/999) |
| Front-end (`node --test`) | 142 | 142 | não medida¹ |
| **Total** | **315** | **315** | — |

Cobertura do back-end por pacote (`br.com.obrix.*`):

| Pacote | Instruções | Linhas | Ramos |
|---|---|---|---|
| `solicitacao` | 96,2% | 98,7% | 88,7% |
| `cobranca` | 100,0% | 100,0% | — (sem desvios) |
| `seguranca` | 96,6% | 98,4% | 83,3% |
| `usuario` | 89,7% | 92,2% | 65,4% |
| `shared` | 91,0% | 95,0% | — |
| `catalogo` | 92,1% | 100,0% | 50,0% |
| `avaliacao` | 83,3% | 87,5% | 50,0% |
| `notificacao` | 100,0% | 100,0% | 100,0% |
| `config` | 17,4% | 16,1% | 0,0% |
| **Geral** | **86,5%** | **89,4%** | **79,3%** |

O pacote `config` fica baixo porque `DadosDeDemonstracao` só roda nos perfis `dev` e
`demo`, fora dos testes.

¹ Os testes do front-end carregam os scripts de `static/js` num contexto isolado do
Node (`vm`), e o coletor de cobertura do Node não acompanha código carregado dessa forma.

Repositório: <https://github.com/joelfelipe2006/obrix>

---

## Deploy

A aplicação é publicada no [Render](https://render.com), no plano gratuito, como imagem
Docker. O banco é o PostgreSQL do Neon. O front-end vai dentro do mesmo jar.

Endereço público: <https://obrix-hu25.onrender.com>, com os perfis `prod,demo` e as
contas de demonstração acima. Em 29/11/2026, o ciclo completo foi testado nesse endereço
(solicitação, aceite, início, conclusão de R$ 200,00, confirmação às cegas, avaliação e a
comissão de R$ 20,00 na aba Cobranças), como registrado no
[CR-012](docs/mcs/cr/CR-012.md).

| Arquivo | Papel |
|---|---|
| `Dockerfile` | Gera o jar com Maven e JDK 21. A imagem final tem só o JRE 21 e roda com usuário sem privilégios |
| `.dockerignore` | Deixa fora da imagem o que o build não usa, incluindo arquivos `.env` |
| `render.yaml` | Blueprint: descreve o serviço, a região (Virgínia), a checagem de saúde em `/api/v1/catalogo` e as variáveis |

O build da imagem não roda os testes. Rode as duas suítes antes de enviar o código: com
`autoDeployTrigger: commit`, cada push na branch ligada ao serviço publica uma versão nova.

### Variáveis de ambiente

| Variável | Para que serve | Onde é definida |
|---|---|---|
| `SPRING_PROFILES_ACTIVE` | Perfis ativos: `prod,demo` | `render.yaml` |
| `OBRIX_DB_URL` | Endereço JDBC do banco: começa com `jdbc:postgresql://`, termina com `?sslmode=require` e não traz usuário nem senha | painel do Render |
| `OBRIX_DB_USER` | Usuário do banco | painel do Render |
| `OBRIX_DB_PASSWORD` | Senha do banco | painel do Render |
| `PORT` | Porta em que a aplicação escuta | fornecida pelo Render; sem ela, vale 8080 |

Os dados do banco ficam só no painel (`sync: false`) e nunca vão para o repositório. O Neon
mostra a conexão como `postgresql://usuario:senha@host/banco`. Na `OBRIX_DB_URL` entram
apenas o host e o banco. Use a conexão direta (host sem `-pooler`): a aplicação já tem o
próprio pool, e o Flyway usa travas de sessão durante as migrations.

O fuso `America/Sao_Paulo` e os ajustes da JVM para 512 MB já estão na imagem.

### Passo a passo

1. No Neon, abra **Connect**, desative **Connection pooling** e anote host, banco, usuário
   e senha.
2. No Render, entre com a conta do GitHub e escolha **New > Blueprint**.
3. Conecte o repositório `joelfelipe2006/obrix`.
4. Dê um nome ao Blueprint e escolha a branch a publicar. Mantenha o caminho `render.yaml`.
5. Confira o serviço `obrix` e preencha `OBRIX_DB_URL`, `OBRIX_DB_USER` e
   `OBRIX_DB_PASSWORD`.
6. Clique em **Deploy Blueprint** e acompanhe os logs até aparecer
   `Started ObrixApplication`.
7. Abra o endereço `.onrender.com` mostrado no serviço e teste `/api/v1/catalogo` e o
   login.

Os valores com `sync: false` só são pedidos na criação. Para trocá-los depois, use a tela
**Environment** do serviço. Com o perfil `demo`, as contas de exemplo e a senha publicadas
neste README funcionam no site. Não cadastre dados pessoais reais nesse ambiente.

### Comportamento do plano gratuito

- **O serviço dorme após 15 minutos sem acesso.** O Render estima cerca de 1 minuto para
  acordar, mas a aplicação Java pode levar mais. Em teste local com os limites do plano
  (0,1 CPU e 512 MB) e um PostgreSQL local, a subida levou cerca de 3 minutos e meio. Abra
  o site alguns minutos antes de uma apresentação.
- **As tarefas agendadas não rodam enquanto o serviço dorme.** A confirmação automática
  fica para a próxima hora cheia em que ele estiver acordado. A anonimização só roda se
  ele estiver acordado às 03:30; senão, fica para outra madrugada.
- **As sessões ficam em memória.** Quando o serviço dorme, reinicia ou recebe uma nova
  versão, é preciso entrar de novo. Os dados ficam no Neon e não se perdem.
- **Há 750 horas gratuitas por mês** em cada workspace do Render. Se acabarem, os serviços
  gratuitos param até o mês seguinte.
- **A checagem de saúde consulta o banco.** Enquanto o serviço está acordado, o Neon tende
  a ficar ativo também e a consumir a cota dele.

### Testar a imagem localmente

```bash
docker build -t obrix .
docker run --rm --memory=512m -e SPRING_PROFILES_ACTIVE=dev -e PORT=9090 -p 9090:9090 obrix
```

Abra <http://localhost:9090>. No perfil `dev`, o banco é o H2 em memória.

---

## Arquitetura

Monolito Spring Boot em camadas, organizado por funcionalidade. O front-end é estático e
servido pela própria aplicação, de modo que o deploy seja um artefato único.

```
Controller (só HTTP)  →  Service (regra + transação)  →  Repository (JPA)  →  Banco
```

```
src/main/java/br/com/obrix/
├─ config/        Configuração de segurança, web e dados de demonstração
├─ shared/        Exceções de domínio e tratador de erros da API
├─ seguranca/     Autenticação por sessão, BCrypt, interceptor
├─ usuario/       Usuario (abstrata), Cliente, Prestador, Endereco
├─ catalogo/      CategoriaServico, RegiaoAtuacao
├─ solicitacao/   Solicitacao, HistoricoStatus, máquina de estados, tarefas agendadas
├─ avaliacao/     Avaliacao
├─ cobranca/      Cobranca e cálculo da comissão
└─ notificacao/   Notificacao e endpoints dos avisos

src/main/resources/
├─ db/migration/  Flyway: esquema e carga inicial do catálogo
└─ static/        Front-end em HTML, CSS e JavaScript puro
```

### Front-end

Sem framework, por exigência da disciplina. A organização é a seguinte:

| Arquivo | Papel |
|---|---|
| `css/obrix.css` | Folha única. Começa por tokens de design: trocar a identidade visual é trocar a primeira seção. |
| `js/api.js` | Camada de acesso a dados. Toda comunicação passa por aqui; as telas não sabem a origem da resposta. |
| `js/demo.js` | Implementação da mesma interface resolvendo no navegador, para rodar sem back-end. |
| `js/ui.js` | O que se repete: cabeçalho, selo de status, modal, aviso, formatação. |
| `js/pagina-*.js` | Um arquivo por tela, só com o que é daquela tela. `pagina-texto.js` atende as três páginas de texto: `ajuda.html`, `termos.html` e `privacidade.html`. |

Decisões de interface que vale conhecer antes de ler o código:

- **O status nunca é comunicado só pela cor.** O texto vem junto, sempre — quem não
  distingue cores continua entendendo a tela.
- **Nenhum telefone aparece antes do aceite.** O contato é liberado para os dois lados
  no momento em que o profissional aceita, e sem custo.
- **Profissionais sem avaliação aparecem em bloco separado e sinalizado**, para que um
  cadastro novo não seja lido como mal avaliado.
- **Na tela de confirmação, "Contestar" tem peso visual menor que "Confirmar", mas nunca
  fica escondido.** Esconder a proteção do cliente esvaziaria o requisito que ela atende.
- **A lista de ações permitidas vem do back-end**, e não é recalculada no JavaScript:
  a regra de quem pode fazer o quê em cada status mora num lugar só.
- **O modal de ação só fecha quando a API confirma.** Se ela recusar, o erro aparece
  dentro do modal e o que foi digitado continua lá.
- **As notificações ficam num sino no cabeçalho**, com o número de não lidas. O total é
  atualizado ao abrir a página, ao voltar para ela e depois de cada ação. Não há consulta
  periódica, que renovaria a sessão sozinha e impediria a expiração por inatividade.

---

## O ciclo da solicitação

Os oito estados são uma enumeração fechada. Com texto livre, `concluido`, `Concluída` e
`CONCLUIDO` seriam três valores diferentes para o sistema.

```
                        ┌──────────► RECUSADA
                        │
SOLICITADA ──► ACEITA ──┼──► EM_EXECUCAO ──► AGUARDANDO_CONFIRMACAO ──► CONCLUIDA
     │           │      │                            │     ▲                 │
     │           │      │                            ▼     │                 ▼
     └───────────┴──────┴──► CANCELADA          CONTESTADA ┘             Cobrança
```

As regras que o código garante:

1. **A cobrança nasce em um único ponto:** `SolicitacaoService.concluir`, chamado pela
   confirmação do cliente e pela confirmação automática. Nenhum outro evento cria uma
   `Cobranca`.
2. **Somente o cliente confirma.** O profissional registra que executou e informa o
   valor final; isso não fecha o ciclo financeiro.
3. **Ao confirmar, o cliente informa o valor que pagou.** Como é o profissional quem paga
   a comissão, o valor declarado só por ele abriria espaço para subdeclaração. Por isso
   `POST /solicitacoes/{id}/confirmar` recebe `{"valorPago": ...}`, obrigatório e maior
   que zero:
   - **valor igual** ao registrado pelo profissional (280 e 280,00 contam como iguais):
     o serviço é concluído, o valor do cliente fica gravado em `valorConfirmadoCliente` e
     a cobrança é gerada;
   - **valor diferente:** o serviço vai para `CONTESTADA`, com autor `CLIENTE` e o motivo
     automático *"Divergência de valor: o valor informado pelo cliente (R$ X) não confere
     com o registrado pelo profissional."* Nenhuma cobrança é gerada, o profissional é
     notificado e precisa registrar a conclusão de novo.

   **A confirmação é às cegas:** o cliente não vê o valor registrado pelo profissional
   antes de informar quanto pagou, senão bastaria copiar o número. Enquanto a
   solicitação não está `CONCLUIDA`, a API devolve `valorFinal` (e
   `valorConfirmadoCliente`) nulos para o cliente, em `GET /solicitacoes`,
   `GET /solicitacoes/{id}` e nas respostas das ações. O motivo da divergência mostra só
   o valor do cliente, para que errar de propósito não revele o do profissional. O
   profissional sempre vê o próprio valor. No painel do cliente, o cartão em
   `AGUARDANDO_CONFIRMACAO` e `CONTESTADA` mostra "Valor: você informa ao confirmar", e o
   modal de confirmação não traz o valor do profissional nem a comissão em reais. Depois
   de `CONCLUIDA`, o cliente vê os dois valores.
4. **Se o cliente não responde em 7 dias**, o sistema confirma sozinho com o valor final
   do profissional — e grava que a confirmação foi automática, com autor `SISTEMA` no
   histórico e `valorConfirmadoCliente` nulo.
5. **Contestar desliga esse prazo para sempre** naquele serviço. O atributo derivado
   `foiContestada` é calculado a partir do histórico, não guardado.
6. **A única saída de uma contestação** (manual ou por divergência de valor) é um novo
   registro de conclusão, que devolve o serviço para `AGUARDANDO_CONFIRMACAO`.
7. **Uma solicitação gera no máximo uma cobrança** — garantido por restrição de unicidade
   no banco, não apenas por verificação no código.
8. **Toda transição grava motivo e autor** no `HistoricoStatus`. Recusar, cancelar e
   contestar exigem motivo.
9. **Transição proibida falha explicitamente**, nunca deixa estado inconsistente.

---

## Riscos do modelo de negócio

Como a receita vem de uma comissão paga pelo profissional e calculada sobre o valor do
serviço, o modelo tem riscos próprios. Os três principais e como o sistema lida com cada
um:

| Risco | O que é | Situação |
|---|---|---|
| **Subdeclaração do valor** | O profissional registra um valor menor do que recebeu para pagar menos comissão. | **Mitigado.** O cliente informa o valor que pagou ao confirmar, às cegas: até a conclusão, ele não vê o valor registrado pelo profissional (nem na API, nem no motivo de uma divergência), então não tem como só copiar o número. Se diferir, o serviço volta contestado para o profissional e nenhuma comissão é cobrada até os dois valores baterem. Limite: cliente e profissional podem combinar o valor fora da plataforma; nesse caso a checagem não detecta o conluio. |
| **Reputação inflada** | Avaliações sobre serviços que não aconteceram, ou que ninguém confirmou. | **Mitigado (já existente).** A avaliação só é liberada em `CONCLUIDA`, só pelo cliente e uma por serviço. A nota do profissional conta apenas serviços confirmados. |
| **Desintermediação** | Depois do aceite, os contatos são liberados e cliente e profissional podem fechar os próximos serviços fora da plataforma, sem comissão. | **Não resolvido.** Mitigação futura: pagamento intermediado pela plataforma, em que o valor passa pelo Obrix e a comissão é retida no repasse. Hoje o pagamento real está fora do escopo. |

---

## API

Prefixo `/api/v1`. As ações de estado são sub-recursos explícitos, e não um `PUT`
genérico: o nome do endpoint diz qual transição está sendo pedida.

| Método | Rota | O que faz |
|---|---|---|
| `POST` | `/auth/login` · `/auth/sair` | Sessão por cookie `HttpOnly` |
| `POST` | `/cadastro/cliente` · `/cadastro/prestador` | Cadastro |
| `GET` | `/catalogo` | Categorias e regiões (público) |
| `GET` | `/prestadores/busca` | Busca por categoria e região (público) |
| `GET` | `/prestadores/{id}/publico` | Perfil público (público) |
| `POST` | `/solicitacoes` | Cria a solicitação |
| `GET` | `/solicitacoes` | Painel do perfil que está logado |
| `POST` | `/solicitacoes/{id}/aceitar` | Transições do ciclo |
| | `/recusar` `/iniciar` `/concluir` | |
| | `/confirmar` `/contestar` `/cancelar` | |
| `POST` | `/solicitacoes/{id}/avaliar` | Avaliação, só após a confirmação |
| `GET` | `/solicitacoes/extrato` | Extrato de comissões do profissional |
| `GET` `PUT` | `/conta` | Minha conta |
| `POST` | `/conta/senha` | Troca de senha |
| `GET` | `/notificacoes` | Avisos de quem está logado, paginados |
| `GET` | `/notificacoes/nao-lidas/total` | Quantos avisos não foram lidos |
| `POST` | `/notificacoes/{id}/lida` · `/notificacoes/todas-lidas` | Marca um ou todos como lidos |

Erros saem padronizados, sem stack trace:

```json
{ "codigo": "TRANSICAO_INVALIDA", "mensagem": "Este serviço está como \"Concluída\" e não pode passar para \"Aceita\". Atualize a página para ver as ações disponíveis.", "campos": [] }
```

---

## Segurança

- Senhas com **BCrypt** (força 10). Nunca em texto legível.
- **Sessão por cookie** `HttpOnly` + `SameSite=Lax`, expirando em 2 horas. `Secure`
  apenas no perfil de produção — em `http://localhost` ele quebraria o login.
- **Autorização por objeto**: autenticar não basta. Cada ação verifica se o usuário é o
  cliente dono ou o profissional destinatário daquele registro.
- **Resposta genérica no login**: e-mail inexistente e senha errada dizem a mesma coisa.
- Bloqueio de 15 minutos após 5 tentativas malsucedidas.
- `ddl-auto=validate` — o esquema vem do Flyway, nunca do Hibernate.
- Credenciais por variável de ambiente, nunca no código.

## LGPD

- **CPF apenas do prestador**, por ser quem recebe cobrança. Do cliente não é pedido.
- **Exclusão é anonimização**, não apagamento: os dados pessoais saem em até 30 dias e o
  histórico dos serviços permanece. Apagar de verdade quebraria o registro da outra parte.
- Aceite dos termos registrado com data e versão.
- Exportação dos **dados cadastrais** em JSON. O arquivo não inclui solicitações,
  avaliações, cobranças nem notificações, e a tela diz isso.
- As notificações não gravam o nome da outra parte, que continuaria aparecendo depois da
  anonimização. Avisos gravados antes dessa mudança, em bancos já existentes, mantêm o
  texto antigo.
- Os termos de uso e a política de privacidade são modelos simplificados, para fins
  acadêmicos. Falta definir o encarregado e um canal de atendimento.

---

## O que está fora do escopo

Declarado na abertura do projeto, e por isso ausente do código:

- Processamento real de pagamento. **A cobrança é simulada**: o sistema registra valor,
  percentual e data; não movimenta dinheiro.
- Aplicativo mobile nativo — a versão é web, responsiva de 320 a 1920 px.
- Chat em tempo real. O contato é liberado e a conversa acontece fora da plataforma.
- Verificação de antecedentes e garantia financeira.
- Perfil administrativo. O catálogo entra por carga inicial no banco.

## Pontos conhecidos para a próxima etapa

Anotados aqui porque são reais, e não para serem descobertos depois:

- **H-07 (avaliação heurística):** não há saída para um serviço parado. Em `EM_EXECUCAO`,
  ninguém pode cancelar. Em `CONTESTADA`, o cliente não tem nenhuma ação e depende do
  profissional. A correção muda a regra de negócio, por isso ficou fora do CR-015. O
  caminho seria permitir cancelamento com motivo em `EM_EXECUCAO` e definir um desfecho
  para as contestações paradas.
- Uma contestação sem acordo fica suspensa indefinidamente — não há árbitro, porque não
  há perfil administrativo no escopo. O lado seguro é o adotado: na dúvida, não cobra.
- **Usabilidade e acessibilidade pendentes:** H-15 (lembrar o valor pago, consequência
  intencional da confirmação às cegas), H-17 (ordenação dos resultados) e H-18 (modal de
  confirmação longo) ficaram fora do CR-015; o A-17 está só parcialmente corrigido, porque
  faltam o teste com leitor de tela, a varredura automatizada e o reflow em 320 px.
- A `Notificacao` ainda não referencia a solicitação de origem.
- Verificação de e-mail e recuperação de senha dependem de um provedor SMTP, ainda não
  configurado.

---

## Interação humano-computador

Os artefatos de IHC estão em [`docs/ihc/`](docs/ihc/), feitos a partir do sistema
implementado:

- [Análise contextual](docs/ihc/analise-contextual.md) e
  [proto-personas](docs/ihc/personas.md) do cliente e do prestador;
- [modelagem de tarefas (HTA)](docs/ihc/modelo-de-tarefas.md) e
  [projeto de diálogo](docs/ihc/projeto-de-dialogo.md), com o mapa de navegação;
- [prototipação](docs/ihc/prototipos.md) em baixa, média e alta fidelidade;
- [avaliação heurística de Nielsen](docs/ihc/heuristicas-nielsen.md) e
  [auditoria de acessibilidade (WCAG 2.2 AA)](docs/ihc/acessibilidade.md).

Os achados viraram mudança pelo processo de gerência de configuração: as correções de
acessibilidade (A-01 a A-17) entraram pelo [CR-011](docs/mcs/cr/CR-011.md), e as de
usabilidade, pelo [CR-015](docs/mcs/cr/CR-015.md). A situação de cada item depois das
correções está no fim dos dois documentos.

Ainda não houve pesquisa com usuários: as personas são hipóteses, e a validação com o
questionário SUS é a etapa seguinte. O teste num celular real entra pelo CR-017.

## Gerência de configuração

O processo de gerência de configuração do projeto está em [`docs/mcs/`](docs/mcs/):

- [Processo](docs/mcs/processo.md): fluxo de uma mudança, do Change Request à baseline,
  política de branches, commits, testes de regressão e auditoria.
- [CCB](docs/mcs/ccb.md): o comitê de controle de mudanças, papéis, regra de decisão e
  registro das reuniões.
- [Itens de configuração](docs/mcs/itens-de-configuracao.md): o que está sob controle,
  com responsável e forma de versionamento.
- [Change Requests](docs/mcs/change-requests.md): registro geral, com um arquivo por CR
  em [`docs/mcs/cr/`](docs/mcs/cr/).
- [Baselines](docs/mcs/baselines.md): versionamento semântico e as tags `v0.1.0`,
  `v0.2.0` e `v0.3.0`. A `v1.0.0` reúne o CR-011 ao CR-018, e a tag é criada depois da
  auditoria de configuração (CR-016).

A primeira reunião do CCB foi em 01/12/2026: ratificou o CR-001 ao CR-010, aprovou o
CR-011 ao CR-018, e os pull requests #1 a #5 foram revisados e integrados na `main`.

No GitHub, o repositório tem o modelo de issue **Change Request**, o modelo de pull
request e o workflow **CI de regressão** (`.github/workflows/ci.yml`), que roda
`mvn -B clean test` e `node --test` em todo pull request e em todo push na `main` e
publica o relatório do JaCoCo como artifact.

---

## Equipe

- **Joel Felipe dos Santos** — gerência do projeto e back-end
- **Gabriel Ribeiro** — front-end e UX/UI
- **Luiz Leite** — testes e documentação

## Stack

Java 21 · Spring Boot 3.3 · Spring Data JPA · Flyway · H2 (desenvolvimento) ·
PostgreSQL 18 (produção) · HTML5, CSS3 e JavaScript sem framework · Maven
