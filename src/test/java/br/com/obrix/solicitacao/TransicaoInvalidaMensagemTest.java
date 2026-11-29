package br.com.obrix.solicitacao;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

@DisplayName("Mensagem de transicao invalida")
class TransicaoInvalidaMensagemTest {

    @Test
    @DisplayName("usa os rotulos da tela e diz o que fazer")
    void usaRotulos() {
        var e = new TransicaoInvalidaException(StatusSolicitacao.CONCLUIDA, StatusSolicitacao.ACEITA);
        assertThat(e).hasMessage("Este serviço está como \"Concluída\" e não pode passar para \"Aceita\"."
                + " Atualize a página para ver as ações disponíveis.");
    }

    @Test
    @DisplayName("repetir a mesma acao diz que o servico ja esta naquela situacao")
    void mesmaSituacao() {
        var e = new TransicaoInvalidaException(StatusSolicitacao.ACEITA, StatusSolicitacao.ACEITA);
        assertThat(e).hasMessageStartingWith("Este serviço já está como \"Aceita\".");
    }

    @Test
    @DisplayName("nenhuma combinacao mostra o nome interno de um status")
    void semNomesInternos() {
        for (var de : StatusSolicitacao.values()) {
            for (var para : StatusSolicitacao.values()) {
                for (var interno : StatusSolicitacao.values()) {
                    assertThat(new TransicaoInvalidaException(de, para).getMessage())
                            .doesNotContain(interno.name());
                }
            }
        }
    }
}
