"use strict";
{
  const $ = (s, raiz = document) => raiz.querySelector(s);
  const $$ = (s, raiz = document) => [...raiz.querySelectorAll(s)];

  /* ---------- Topo: fica claro quando a foto da capa sai de trás dele ---------- */
  const topo = $(".topo");
  const pintarTopo = () => {
    const folha = $("main:not([hidden]) .folha");
    topo.classList.toggle("solido", !folha || folha.getBoundingClientRect().top < topo.offsetHeight);
  };
  addEventListener("scroll", pintarTopo, { passive: true });
  addEventListener("resize", pintarTopo);

  const menu = $(".menu");
  document.addEventListener("click", (e) => { if (!menu.contains(e.target) || e.target.closest("a")) menu.open = false; });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") menu.open = false; });

  /* ---------- Conversa: enquanto não há número cadastrado, mostra a mensagem pronta ---------- */
  const conversa = $("#conversa"), aviso = $("#conversa-aviso"), avisoInicial = aviso.textContent;
  $$("[data-mensagem]").forEach((botao) => botao.addEventListener("click", () => {
    $("#conversa-texto").textContent = botao.dataset.mensagem;
    aviso.textContent = avisoInicial;
    conversa.showModal();
  }));
  $("#conversa-fechar").addEventListener("click", () => conversa.close());
  conversa.addEventListener("click", (e) => { if (e.target === conversa) conversa.close(); });
  $("#conversa-copiar").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText($("#conversa-texto").textContent);
      aviso.textContent = "Mensagem copiada.";
    } catch {
      getSelection().selectAllChildren($("#conversa-texto"));
      aviso.textContent = "Não foi possível copiar. A mensagem ficou selecionada para você copiar.";
    }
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
  const filtro = $("#filtro");
  if (filtro) {
    const filtrar = () => {
      const lugar = $("#filtro-lugar").value, finalidade = $("#filtro-finalidade").value;
      let total = 0;
      $$(".imoveis > li").forEach((item) => {
        const serve = (!lugar || item.dataset.lugar === lugar) && (!finalidade || item.dataset.finalidades.split("|").includes(finalidade));
        item.hidden = !serve;
        total += serve;
      });
      $("#filtro-total").textContent = total === 1 ? "1 imóvel" : total ? `${total} imóveis` : "Nenhum imóvel com essa combinação.";
    };
    filtro.addEventListener("input", filtrar);
    filtro.addEventListener("submit", (e) => e.preventDefault());
    filtrar();
  }

  /* ---------- Versão de arquivo único: cada página é um <main> e o endereço diz qual aparece ---------- */
  const paginas = $$("main[data-pagina]");
  if (paginas.length) {
    const mostrar = () => {
      const nome = location.hash.slice(1);
      const pagina = paginas.find((p) => p.dataset.pagina === nome) ?? paginas[0];
      const mudou = pagina.hidden;
      paginas.forEach((p) => { p.hidden = p !== pagina; });
      document.body.className = pagina.dataset.classe;
      const secao = pagina === paginas[0] && nome ? document.getElementById(nome) : null;
      if (secao && nome !== "inicio") secao.scrollIntoView({ behavior: mudou ? "instant" : "smooth" });
      else scrollTo({ top: 0, behavior: mudou ? "instant" : "smooth" });
      pintarTopo();
    };
    const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
    addEventListener("hashchange", () => (document.startViewTransition && !calmo ? document.startViewTransition(mostrar) : mostrar()));
    mostrar();
  }
  pintarTopo();
}
