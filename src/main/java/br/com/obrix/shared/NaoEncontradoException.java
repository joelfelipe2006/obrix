package br.com.obrix.shared;

public class NaoEncontradoException extends RuntimeException {
    public NaoEncontradoException(String recurso, Object id) {
        super("Registro não encontrado: %s %s.".formatted(recurso, id));
    }
}
