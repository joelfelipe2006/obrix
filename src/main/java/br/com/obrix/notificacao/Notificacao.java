package br.com.obrix.notificacao;

import br.com.obrix.usuario.Usuario;
import jakarta.persistence.*;
import java.time.LocalDateTime;

/** Aviso interno de mudanca de status (RF27). */
@Entity
@Table(name = "notificacao")
public class Notificacao {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    private static final int TAMANHO_MAXIMO = 300;

    @Column(nullable = false, length = TAMANHO_MAXIMO)
    private String mensagem;

    @Column(name = "data_hora", nullable = false)
    private LocalDateTime dataHora = LocalDateTime.now();

    @Column(nullable = false)
    private boolean lida = false;

    protected Notificacao() { }

    public Notificacao(Usuario usuario, String mensagem) {
        this.usuario = usuario;
        this.mensagem = encurtar(mensagem);
    }

    /**
     * O motivo digitado pode ter 500 caracteres e a coluna aceita 300. Sem o
     * corte, gravar o aviso falharia e desfaria a acao que o gerou. O motivo
     * completo continua na solicitacao.
     */
    private static String encurtar(String texto) {
        return texto.length() <= TAMANHO_MAXIMO ? texto : texto.substring(0, TAMANHO_MAXIMO - 1) + "…";
    }

    public boolean pertenceA(Long usuarioId) { return usuario.getId().equals(usuarioId); }

    public void marcarComoLida() { this.lida = true; }

    public Long getId() { return id; }
    public String getMensagem() { return mensagem; }
    public LocalDateTime getDataHora() { return dataHora; }
    public boolean isLida() { return lida; }
}
