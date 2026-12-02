package br.com.obrix.notificacao;

import br.com.obrix.shared.NaoAutorizadoException;
import br.com.obrix.shared.NaoEncontradoException;
import br.com.obrix.usuario.Usuario;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificacaoService {

    private final NotificacaoRepository repositorio;

    public NotificacaoService(NotificacaoRepository repositorio) {
        this.repositorio = repositorio;
    }

    @Transactional
    public void criar(Usuario destinatario, String mensagem) {
        repositorio.save(new Notificacao(destinatario, mensagem));
    }

    @Transactional(readOnly = true)
    public Page<Notificacao> doUsuario(Long usuarioId, Pageable pageable) {
        return repositorio.findByUsuarioIdOrderByDataHoraDescIdDesc(usuarioId, pageable);
    }

    @Transactional(readOnly = true)
    public long naoLidas(Long usuarioId) {
        return repositorio.countByUsuarioIdAndLidaFalse(usuarioId);
    }

    /** Autorizacao por objeto: so o destinatario marca a propria notificacao. */
    @Transactional
    public void marcarComoLida(Long id, Long usuarioId) {
        Notificacao notificacao = repositorio.findById(id)
                .orElseThrow(() -> new NaoEncontradoException("Notificação", id));
        if (!notificacao.pertenceA(usuarioId)) {
            throw new NaoAutorizadoException("Esta notificação é de outra pessoa.");
        }
        notificacao.marcarComoLida();
    }

    @Transactional
    public void marcarTodasComoLidas(Long usuarioId) {
        repositorio.marcarTodasComoLidas(usuarioId);
    }
}
