package br.com.obrix.notificacao.dto;

public final class NotificacaoDtos {

    private NotificacaoDtos() { }

    public record NotificacaoResponse(Long id, String mensagem, String dataHora, boolean lida) { }

    public record TotalNaoLidasResponse(long total) { }
}
