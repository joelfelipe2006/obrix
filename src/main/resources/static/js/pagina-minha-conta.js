/* Minha conta (W12/M12).
   O bloco de privacidade reune os tres direitos da LGPD numa tela so:
   exportar, desativar e excluir — e explica que excluir e anonimizar. */
(function () {
  'use strict';

  var form, conta, catalogo = { categorias: [], regioes: [] };

  UI.iniciarPagina({ exigeSessao: true }).then(function (inicio) {
    if (!inicio.sessao) return;
    form = document.getElementById('form-conta');
    return Promise.all([Api.conta(), Api.catalogo()]);
  }).then(function (r) {
    if (!r) return;
    conta = r[0];
    catalogo = r[1];
    preencher();
    form.addEventListener('submit', salvar);
    document.getElementById('form-senha').addEventListener('submit', alterarSenha);
    ligarPrivacidade();
  }).catch(UI.erro);

  function preencher() {
    document.getElementById('nome').value = conta.nome || '';
    document.getElementById('email').value = conta.email || '';
    document.getElementById('telefone').value = conta.telefone || '';
    document.getElementById('versao-termos').textContent = conta.termosVersao || '1.0';
    document.getElementById('estado-email').textContent =
      conta.emailVerificado ? 'E-mail verificado.' : 'E-mail ainda não verificado.';

    if (conta.perfil !== 'PRESTADOR') return;

    document.querySelectorAll('[data-bloco="prestador"]').forEach(function (b) { b.hidden = false; });
    document.getElementById('cpf').value = conta.cpfMascarado || '';
    document.getElementById('descricaoProfissional').value = conta.descricaoProfissional || '';

    document.getElementById('categorias').innerHTML = catalogo.categorias.map(function (c) {
      var marcada = (conta.categoriaIds || []).indexOf(c.id) !== -1;
      return '<label><input type="checkbox" name="categoriaIds" value="' + c.id + '"' +
             (marcada ? ' checked' : '') + '> ' + UI.escapar(c.nome) + '</label>';
    }).join('');

    document.getElementById('regioes').innerHTML = catalogo.regioes.map(function (r) {
      var marcada = (conta.regiaoIds || []).indexOf(r.id) !== -1;
      return '<label><input type="checkbox" name="regiaoIds" value="' + r.id + '"' +
             (marcada ? ' checked' : '') + '> ' + UI.escapar(r.descricao) + '</label>';
    }).join('');
  }

  function salvar(evento) {
    evento.preventDefault();
    var d = UI.lerFormulario(form);
    var botao = form.querySelector('button[type="submit"]');

    var dados = { nome: d.nome, telefone: d.telefone };
    var erros = UI.obrigatoriosVazios(form);

    if (conta.perfil === 'PRESTADOR') {
      var categoriaIds = [].concat(d.categoriaIds || []).filter(Boolean).map(Number);
      var regiaoIds = [].concat(d.regiaoIds || []).filter(Boolean).map(Number);
      if (!categoriaIds.length) erros.push({ campo: 'categoriaIds', mensagem: 'Mantenha ao menos uma categoria ativa.' });
      if (!regiaoIds.length) erros.push({ campo: 'regiaoIds', mensagem: 'Mantenha ao menos uma região ativa.' });
      dados.descricaoProfissional = d.descricaoProfissional;
      dados.categoriaIds = categoriaIds;
      dados.regiaoIds = regiaoIds;
    } else {
      dados.endereco = conta.endereco;
    }
    if (UI.mostrarErros(form, erros)) return;

    UI.ocupado(botao, true, 'Salvando...');
    Api.atualizarConta(dados)
      .then(function (atualizada) {
        conta = atualizada;
        UI.ocupado(botao, false);
        UI.toast('Dados atualizados.', 'ok');
      })
      .catch(function (e) { UI.ocupado(botao, false); UI.erro(e); });
  }

  function alterarSenha(evento) {
    evento.preventDefault();
    var formSenha = document.getElementById('form-senha');
    var botao = formSenha.querySelector('button[type="submit"]');
    var atual = document.getElementById('senhaAtual').value;
    var nova = document.getElementById('novaSenha').value;
    var repetida = document.getElementById('repetirSenha').value;

    var erros = UI.obrigatoriosVazios(formSenha);
    if (nova && UI.senhaFraca(nova)) {
      erros.push({ campo: 'novaSenha', mensagem: 'Use ao menos 8 caracteres, com letras e números.' });
    }
    if (repetida && repetida !== nova) {
      erros.push({ campo: 'repetirSenha', mensagem: 'As duas senhas novas precisam ser iguais.' });
    }
    if (UI.mostrarErros(formSenha, erros)) return;

    UI.ocupado(botao, true, 'Alterando...');
    Api.alterarSenha(atual, nova)
      .then(function () {
        UI.ocupado(botao, false);
        formSenha.reset();
        UI.toast('Senha alterada.', 'ok');
      })
      .catch(function (e) {
        UI.ocupado(botao, false);
        if (e.codigo === 'SENHA_INCORRETA') {
          UI.mostrarErros(formSenha, [{ campo: 'senhaAtual', mensagem: e.mensagem }]);
        } else {
          UI.erro(e);
        }
      });
  }

  function ligarPrivacidade() {
    // Diz exatamente o que ha no arquivo, que muda com o perfil.
    document.getElementById('explica-exportar').textContent =
      'Arquivo JSON com nome, e-mail, telefone, ' +
      (conta.perfil === 'PRESTADOR'
        ? 'CPF parcialmente oculto, descrição profissional e os códigos das categorias e regiões'
        : 'endereço') +
      ', além do perfil, do número e da situação da conta, da indicação de e-mail verificado ' +
      'e da versão dos termos aceitos. ' +
      'Não inclui solicitações, avaliações, cobranças nem notificações.';

    document.getElementById('exportar').addEventListener('click', function () {
      var arquivo = new Blob([JSON.stringify(conta, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(arquivo);
      var link = document.createElement('a');
      link.href = url;
      link.download = 'obrix-meus-dados.json';
      link.click();
      URL.revokeObjectURL(url);
      UI.toast('Arquivo gerado com os seus dados cadastrais.', 'ok');
    });

    document.getElementById('desativar').addEventListener('click', function () {
      UI.abrirModal({
        titulo: 'Desativar conta',
        rotuloConfirmar: 'Desativar',
        classeConfirmar: 'btn-perigo',
        corpo: '<p>Você sai da conta agora. Seu perfil sai dos resultados de busca e você ' +
               'para de receber solicitações.</p>' +
               '<p style="margin-top:10px">Para reativar, basta entrar de novo com seu e-mail e senha: ' +
               'a conta volta a ficar ativa na hora e seu perfil reaparece na busca.</p>',
        aoConfirmar: function () {
          // O servidor encerra a sessao ao desativar: a pessoa sai e volta ao inicio.
          return Api.desativarConta();
        },
        aoConcluir: function () {
          UI.toast('Conta desativada. Você saiu; para reativar, basta entrar de novo.', 'ok');
          setTimeout(function () { window.location.href = 'index.html'; }, 1500);
        }
      });
    });

    document.getElementById('excluir').addEventListener('click', function () {
      UI.abrirModal({
        titulo: 'Excluir minha conta',
        rotuloConfirmar: 'Excluir definitivamente',
        classeConfirmar: 'btn-perigo',
        corpo:
          '<p>A exclusão é <strong>anonimização</strong>, não apagamento.</p>' +
          '<ul class="lista-efeitos" style="margin-top:10px;padding-left:18px;color:var(--texto-2)">' +
            '<li>Nome, e-mail, telefone, CPF e endereço são apagados 30 dias depois do pedido.</li>' +
            '<li>O histórico dos serviços e as cobranças permanecem, com "Usuário removido" no lugar do seu nome.</li>' +
            '<li>A conta deixa de autenticar imediatamente.</li>' +
          '</ul>' +
          '<p style="margin-top:10px;font-size:13.5px;color:var(--texto-3)">' +
            'Apagar de verdade quebraria o histórico da outra parte da transação.</p>',
        // O servidor tambem encerra a sessao ao registrar a exclusao.
        aoConfirmar: function () { return Api.excluirConta(); },
        aoConcluir: function () {
          UI.toast('Solicitação de exclusão registrada. Você saiu da sua conta.', 'ok');
          setTimeout(function () { window.location.href = 'index.html'; }, 1200);
        }
      });
    });
  }
})();
