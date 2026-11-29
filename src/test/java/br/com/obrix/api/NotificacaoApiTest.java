package br.com.obrix.api;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpSession;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@DisplayName("API - notificacoes")
class NotificacaoApiTest extends ApiTestBase {

    private static final String ROTA = "/api/v1/notificacoes";

    private void conferirNaoLidas(MockHttpSession sessao, int esperado) throws Exception {
        mvc.perform(get(ROTA + "/nao-lidas/total").session(sessao))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(esperado));
    }

    private String lista(MockHttpSession sessao) throws Exception {
        return mvc.perform(get(ROTA).session(sessao)).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
    }

    private long primeiraDe(MockHttpSession sessao) throws Exception {
        Number id = JsonPath.read(lista(sessao), "$.itens[0].id");
        return id.longValue();
    }

    @Nested
    @DisplayName("Lista e total")
    class ListaETotal {

        @Test
        @DisplayName("cada parte recebe so os avisos que sao dela, do mais novo para o mais antigo")
        void cadaUmVeAsSuas() throws Exception {
            Partes p = new Partes();
            ateAguardandoConfirmacao(p, "280.00");

            mvc.perform(get(ROTA).session(p.prestador))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.total").value(1))
                    .andExpect(jsonPath("$.itens[0].mensagem").value("Elétrica: Você recebeu uma nova solicitação."))
                    .andExpect(jsonPath("$.itens[0].lida").value(false))
                    .andExpect(jsonPath("$.itens[0].dataHora", matchesPattern("\\d{2}/\\d{2}/\\d{4} \\d{2}:\\d{2}")));

            mvc.perform(get(ROTA).session(p.cliente))
                    .andExpect(jsonPath("$.itens[*].mensagem", contains(
                            startsWith("Elétrica: O profissional registrou a conclusão."),
                            is("Elétrica: O serviço foi iniciado."),
                            startsWith("Elétrica: O profissional aceitou"))));
            conferirNaoLidas(p.prestador, 1);
            conferirNaoLidas(p.cliente, 3);
        }

        @Test
        @DisplayName("conta nova: lista vazia e total zero")
        void contaNova() throws Exception {
            Partes p = new Partes();
            mvc.perform(get(ROTA).session(p.cliente))
                    .andExpect(jsonPath("$.itens", empty()))
                    .andExpect(jsonPath("$.temMais").value(false));
            conferirNaoLidas(p.cliente, 0);
        }

        @Test
        @DisplayName("a lista e paginada, sem repetir nem pular avisos")
        void paginada() throws Exception {
            Partes p = new Partes();
            for (int i = 0; i < 23; i++) criarSolicitacao(p);

            String primeira = lista(p.prestador);
            String segunda = mvc.perform(get(ROTA).param("pagina", "1").session(p.prestador))
                    .andExpect(jsonPath("$.temMais").value(false))
                    .andReturn().getResponse().getContentAsString();

            List<Integer> ids = JsonPath.read(primeira, "$.itens[*].id");
            List<Integer> resto = JsonPath.read(segunda, "$.itens[*].id");
            assertThat(ids).hasSize(20);
            assertThat(resto).hasSize(3).doesNotContainAnyElementsOf(ids);
            assertThat((Boolean) JsonPath.read(primeira, "$.temMais")).isTrue();
            // O total conta todas, nao so as da pagina.
            conferirNaoLidas(p.prestador, 23);
        }
    }

    @Nested
    @DisplayName("Marcar como lida")
    class MarcarComoLida {

        @Test
        @DisplayName("marcar uma baixa o total em um, e repetir nao muda nada")
        void marcaUma() throws Exception {
            Partes p = new Partes();
            ateAguardandoConfirmacao(p, "280.00");
            long id = primeiraDe(p.cliente);

            for (int i = 0; i < 2; i++) {
                mvc.perform(post(ROTA + "/" + id + "/lida").session(p.cliente)).andExpect(status().isNoContent());
                conferirNaoLidas(p.cliente, 2);
            }
            mvc.perform(get(ROTA).session(p.cliente))
                    .andExpect(jsonPath("$.itens[*].lida", contains(true, false, false)));
        }

        @Test
        @DisplayName("marcar todas zera so o total de quem pediu")
        void marcaTodas() throws Exception {
            Partes p = new Partes();
            ateAguardandoConfirmacao(p, "280.00");

            mvc.perform(post(ROTA + "/todas-lidas").session(p.cliente)).andExpect(status().isNoContent());

            conferirNaoLidas(p.cliente, 0);
            conferirNaoLidas(p.prestador, 1);
        }
    }

    @Nested
    @DisplayName("Autorizacao")
    class Autorizacao {

        @Test
        @DisplayName("sem login: 401 nas quatro rotas")
        void semLogin() throws Exception {
            for (var requisicao : List.of(get(ROTA), get(ROTA + "/nao-lidas/total"),
                    post(ROTA + "/1/lida"), post(ROTA + "/todas-lidas"))) {
                mvc.perform(requisicao).andExpect(status().isUnauthorized())
                        .andExpect(erroPadrao("NAO_AUTENTICADO"));
            }
        }

        @Test
        @DisplayName("marcar a notificacao de outra pessoa: 403, e ela continua nao lida")
        void deOutraPessoa() throws Exception {
            Partes p = new Partes();
            criarSolicitacao(p);
            long doPrestador = primeiraDe(p.prestador);

            mvc.perform(post(ROTA + "/" + doPrestador + "/lida").session(p.cliente))
                    .andExpect(status().isForbidden())
                    .andExpect(erroPadrao("NAO_AUTORIZADO"));

            conferirNaoLidas(p.prestador, 1);
        }

        @Test
        @DisplayName("notificacao inexistente: 404")
        void inexistente() throws Exception {
            Partes p = new Partes();
            mvc.perform(post(ROTA + "/999999/lida").session(p.cliente))
                    .andExpect(status().isNotFound())
                    .andExpect(erroPadrao("NAO_ENCONTRADO"));
        }
    }

    @Nested
    @DisplayName("Conteudo das mensagens")
    class Conteudo {

        @Test
        @DisplayName("motivo de 500 caracteres nao impede a acao: o aviso e encurtado")
        void motivoLongo() throws Exception {
            Partes p = new Partes();
            Long id = criarSolicitacao(p);

            acao(p.prestador, id, "recusar", motivo("x".repeat(500)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.motivo").value("x".repeat(500)));

            String mensagem = JsonPath.read(lista(p.cliente), "$.itens[0].mensagem");
            assertThat(mensagem).hasSize(300).endsWith("x…");
        }

        @Test
        @DisplayName("os avisos nao gravam o nome da outra parte, que sobreviveria a anonimizacao")
        void semNomes() throws Exception {
            Partes p = new Partes();
            Long id = ateAguardandoConfirmacao(p, "280.00");
            acao(p.cliente, id, "confirmar", Map.of("valorPago", new BigDecimal("280.00")));

            assertThat(lista(p.prestador)).doesNotContain("Cliente Teste").contains("Comissão de R$ 28,00 registrada.");
            assertThat(lista(p.cliente)).doesNotContain("Prestador Teste");
        }

        @Test
        @DisplayName("confirmacao as cegas: antes de concluir, nenhum aviso revela o valor ao cliente")
        void naoRevelaValor() throws Exception {
            Partes p = new Partes();
            Long id = ateAguardandoConfirmacao(p, "287.00");
            acao(p.cliente, id, "confirmar", Map.of("valorPago", new BigDecimal("300.00")));

            List<String> mensagens = JsonPath.read(lista(p.cliente), "$.itens[*].mensagem");
            assertThat(mensagens).isNotEmpty().noneMatch(m -> m.contains("287"));
        }
    }
}
