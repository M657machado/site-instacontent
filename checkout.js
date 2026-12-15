// Liga os botões de compra (a.btn-buy) ao backend do InstaContent.
// Cada botão precisa de data-plano="mensal|vitalicio" e data-nicho="beleza|imobiliaria|restaurante".
// O backend cria a preferência do Mercado Pago com o preço certo de cada
// plano/nicho e devolve o init_point para onde o cliente é redirecionado.
(function () {
  var backendUrl = (window.INSTACONTENT_BACKEND_URL || '').replace(/\/+$/, '');

  // Acorda o backend (plano gratuito dorme quando fica parado) já na
  // abertura da página, para o clique de compra não esperar ~1 minuto.
  if (backendUrl) {
    fetch(backendUrl + '/', { mode: 'no-cors' }).catch(function () {});
  }

  document.querySelectorAll('a.btn-buy[data-plano][data-nicho]').forEach(function (botao) {
    botao.addEventListener('click', function (evento) {
      if (!backendUrl) {
        // Backend ainda não publicado: mantém o href atual como fallback.
        console.warn('[InstaContent] INSTACONTENT_BACKEND_URL vazio em config.js: usando o link antigo do botão, que cobra valor único. Não divulgue o site assim.');
        return;
      }

      evento.preventDefault();
      if (botao.dataset.carregando) return;
      botao.dataset.carregando = '1';
      var textoOriginal = botao.textContent;
      botao.textContent = 'Gerando pagamento seguro…';
      botao.style.pointerEvents = 'none';
      botao.style.opacity = '0.7';
      var avisoDemora = setTimeout(function () {
        botao.textContent = 'Quase lá, acordando o servidor seguro…';
      }, 6000);

      fetch(backendUrl + '/criar-pagamento', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plano: botao.dataset.plano, nicho: botao.dataset.nicho })
      })
        .then(function (resposta) {
          if (!resposta.ok) throw new Error('Backend respondeu ' + resposta.status);
          return resposta.json();
        })
        .then(function (dados) {
          clearTimeout(avisoDemora);
          if (!dados.init_point) throw new Error('Resposta sem init_point');
          window.location.href = dados.init_point;
        })
        .catch(function (erro) {
          clearTimeout(avisoDemora);
          console.error('[InstaContent] Erro ao criar pagamento:', erro);
          delete botao.dataset.carregando;
          botao.textContent = textoOriginal;
          botao.style.pointerEvents = '';
          botao.style.opacity = '';
          alert('Não foi possível iniciar o pagamento agora. Tente novamente em instantes.');
        });
    });
  });
})();
