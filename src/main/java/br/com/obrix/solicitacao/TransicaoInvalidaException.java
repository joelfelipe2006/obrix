package br.com.obrix.solicitacao;

import br.com.obrix.shared.RegraDeNegocioException;

/** Transicao proibida falha explicitamente, nunca deixa estado inconsistente. */
public class TransicaoInvalidaException extends RegraDeNegocioException {
    public TransicaoInvalidaException(StatusSolicitacao de, StatusSolicitacao para) {
        super("TRANSICAO_INVALIDA", mensagem(de, para));
    }

    /** Fala com o usuario: rotulos da tela, nunca os nomes internos, e o que fazer. */
    private static String mensagem(StatusSolicitacao de, StatusSolicitacao para) {
        String situacao = de == para
                ? "Este serviço já está como \"%s\".".formatted(de.getRotulo())
                : "Este serviço está como \"%s\" e não pode passar para \"%s\"."
                        .formatted(de.getRotulo(), para.getRotulo());
        return situacao + " Atualize a página para ver as ações disponíveis.";
    }
}
