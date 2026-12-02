/* Paginas de texto: ajuda, termos de uso e politica de privacidade.
   O percentual e o prazo vem do servidor, como nas outras telas. */
(function () {
  'use strict';

  UI.iniciarPagina()
    .then(function () { return Api.regras(); })
    .then(UI.preencherRegras)
    .catch(UI.erro);
})();
