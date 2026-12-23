"use strict";
{
  const $ = (s, raiz = document) => raiz.querySelector(s);
  const $$ = (s, raiz = document) => [...raiz.querySelectorAll(s)];

  /* ---------- Topo: fica claro quando a foto da capa sai de trás dele ---------- */
  const pintarTopo = () => {
    const topo = $("[data-idioma]:not([hidden]) .topo");
    const folha = $("[data-idioma]:not([hidden]) main:not([hidden]) .folha");
    topo.classList.toggle("solido", !folha || folha.getBoundingClientRect().top < topo.offsetHeight);
  };
  addEventListener("scroll", pintarTopo, { passive: true });
  addEventListener("resize", pintarTopo);

  const menus = $$(".menu");
  document.addEventListener("click", (e) => menus.forEach((menu) => { if (!menu.contains(e.target) || e.target.closest("a")) menu.open = false; }));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") menus.forEach((menu) => { menu.open = false; }); });

  /* ---------- Conversa: enquanto não há número cadastrado, mostra a mensagem pronta ---------- */
  $$("[data-idioma]").forEach((bloco) => {
    const conversa = $(".conversa", bloco);
    if (!conversa) return;
    const texto = $(".conversa-texto", conversa), aviso = $(".conversa-aviso", conversa), avisoInicial = aviso.textContent;
    $$("[data-mensagem]", bloco).forEach((botao) => botao.addEventListener("click", () => {
      texto.textContent = botao.dataset.mensagem;
      aviso.textContent = avisoInicial;
      conversa.showModal();
    }));
    $(".conversa-fechar", conversa).addEventListener("click", () => conversa.close());
    conversa.addEventListener("click", (e) => { if (e.target === conversa) conversa.close(); });
    $(".conversa-copiar", conversa).addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(texto.textContent);
        aviso.textContent = conversa.dataset.copiada;
      } catch {
        getSelection().selectAllChildren(texto);
        aviso.textContent = conversa.dataset.naoCopiada;
      }
    });
  });

  /* ---------- Galeria ---------- */
  $$(".galeria").forEach((galeria) => {
    const trilho = $(".trilho", galeria), setas = $$("[data-passo]", galeria);
    const passar = (sentido) => trilho.scrollBy({ left: sentido * ($("figure", trilho).offsetWidth + 16), behavior: "smooth" });
    const atualizar = () => {
      setas[0].disabled = trilho.scrollLeft < 8;
      setas[1].disabled = trilho.scrollLeft + trilho.clientWidth > trilho.scrollWidth - 8;
    };
    setas.forEach((seta) => seta.addEventListener("click", () => passar(Number(seta.dataset.passo))));
    trilho.addEventListener("keydown", (e) => {
      const sentido = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (sentido) { e.preventDefault(); passar(sentido); }
    });
    trilho.addEventListener("scroll", atualizar, { passive: true });
    new ResizeObserver(atualizar).observe(trilho);
  });

  /* ---------- Filtro: só existe quando há muitos imóveis ---------- */
  $$(".filtro").forEach((filtro) => {
    const itens = $$(".imoveis > li", filtro.parentElement);
    const filtrar = () => {
      const lugar = filtro.elements.lugar.value, finalidade = filtro.elements.finalidade.value;
      let total = 0;
      itens.forEach((item) => {
        const serve = (!lugar || item.dataset.lugar === lugar) && (!finalidade || item.dataset.finalidades.split("|").includes(finalidade));
        item.hidden = !serve;
        total += serve;
      });
      const { um, varios, nenhum } = filtro.dataset;
      $(".filtro-total", filtro).textContent = total === 1 ? um : total ? varios.replace("{total}", total) : nenhum;
    };
    filtro.addEventListener("input", filtrar);
    filtro.addEventListener("submit", (e) => e.preventDefault());
    filtrar();
  });

  /* ---------- Versão de arquivo único: o endereço diz qual idioma e qual página aparecem ---------- */
  const paginas = $$("main[data-pagina]");
  if (paginas.length) {
    const mostrar = () => {
      const nome = location.hash.slice(1);
      const secao = document.getElementById(nome);
      const pagina = paginas.find((p) => p.dataset.pagina === nome) ?? secao?.closest("main") ?? paginas[0];
      const bloco = pagina.closest("[data-idioma]");
      const mudou = pagina.hidden || bloco.hidden;
      paginas.forEach((p) => { p.hidden = p !== pagina; });
      $$("[data-idioma]").forEach((b) => { b.hidden = b !== bloco; });
      document.body.className = pagina.dataset.classe;
      document.documentElement.lang = bloco.lang;
      // Os ícones de idioma levam à mesma página nos outros idiomas.
      const caminho = pagina.dataset.pagina.replace(/^(es|en)\//, "");
      $$(".idiomas a", bloco).forEach((a) => { a.hash = a.hash.replace(/^#((?:es|en)\/)?.*$/, `#$1${caminho}`); });
      const behavior = mudou ? "instant" : "smooth";
      if (secao) secao.scrollIntoView({ behavior });
      else scrollTo({ top: 0, behavior });
      pintarTopo();
    };
    const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
    addEventListener("hashchange", () => (document.startViewTransition && !calmo ? document.startViewTransition(mostrar) : mostrar()));
    mostrar();
  }
  pintarTopo();
}
