package br.com.obrix.notificacao;

import br.com.obrix.notificacao.dto.NotificacaoDtos.*;
import br.com.obrix.seguranca.UsuarioLogado;
import br.com.obrix.shared.Pagina;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.format.DateTimeFormatter;

/**
 * Avisos do usuario logado. O destinatario vem sempre da sessao, nunca da
 * requisicao: nao ha como pedir as notificacoes de outra pessoa.
 */
@RestController
@RequestMapping("/api/v1/notificacoes")
public class NotificacaoController {

    private static final int TAMANHO_PAGINA = 20;
    private static final DateTimeFormatter DATA_HORA = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    private final NotificacaoService servico;
    private final UsuarioLogado logado;

    public NotificacaoController(NotificacaoService servico, UsuarioLogado logado) {
        this.servico = servico;
        this.logado = logado;
    }

    @GetMapping
    public Pagina<NotificacaoResponse> minhas(@RequestParam(defaultValue = "0") int pagina,
                                              HttpServletRequest http) {
        var pageable = PageRequest.of(Math.max(pagina, 0), TAMANHO_PAGINA);
        return Pagina.de(servico.doUsuario(logado.id(http), pageable),
                n -> new NotificacaoResponse(n.getId(), n.getMensagem(),
                        n.getDataHora().format(DATA_HORA), n.isLida()));
    }

    @GetMapping("/nao-lidas/total")
    public TotalNaoLidasResponse naoLidas(HttpServletRequest http) {
        return new TotalNaoLidasResponse(servico.naoLidas(logado.id(http)));
    }

    @PostMapping("/{id}/lida")
    public ResponseEntity<Void> marcarComoLida(@PathVariable Long id, HttpServletRequest http) {
        servico.marcarComoLida(id, logado.id(http));
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/todas-lidas")
    public ResponseEntity<Void> marcarTodasComoLidas(HttpServletRequest http) {
        servico.marcarTodasComoLidas(logado.id(http));
        return ResponseEntity.noContent().build();
    }
}
