package br.com.obrix.solicitacao;

/**
 * Os oito estados do ciclo de vida da solicitacao (RF16).
 *
 * <p>Lista fechada de proposito: com texto livre, "concluido", "Concluida" e
 * "CONCLUIDO" seriam tres valores diferentes para o sistema.</p>
 */
public enum StatusSolicitacao {
    SOLICITADA("Solicitada"),
    ACEITA("Aceita"),
    RECUSADA("Recusada"),
    EM_EXECUCAO("Em execução"),
    AGUARDANDO_CONFIRMACAO("Aguardando confirmação"),
    CONTESTADA("Contestada"),
    CONCLUIDA("Concluída"),
    CANCELADA("Cancelada");

    private final String rotulo;

    StatusSolicitacao(String rotulo) { this.rotulo = rotulo; }

    /** O nome que o usuario le, nas telas e nas mensagens. */
    public String getRotulo() { return rotulo; }

    /** Estados a partir dos quais a solicitacao nao se move mais. */
    public boolean ehFinal() {
        return this == RECUSADA || this == CANCELADA || this == CONCLUIDA;
    }
}
