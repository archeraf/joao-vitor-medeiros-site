"use strict";
{
  const $ = (s, raiz = document) => raiz.querySelector(s);
  const $$ = (s, raiz = document) => [...raiz.querySelectorAll(s)];

  /* ---------- Formulário ---------- */
  const opcoes = (grupo, itens) => {
    $(`#op-${grupo}`).innerHTML = itens.map(([id, texto, frase], i) =>
      `<label for="${grupo}-${id}"><input type="radio" id="${grupo}-${id}" name="${grupo}" value="${frase}"${i ? "" : " checked"}>${texto}</label>`).join("");
  };
  opcoes("objetivo", [["morar", "Morar", "para morar"], ["investir", "Investir", "para investir"], ["temporada", "Temporada", "para alugar na temporada"]]);
  opcoes("cidade", [["indeciso", "Ainda não sei", "em Porto Belo ou Itapema"], ["porto-belo", "Porto Belo", "em Porto Belo"], ["itapema", "Itapema", "em Itapema"]]);

  const formulario = $("#formulario");
  const montarMensagem = () => {
    const dados = new FormData(formulario);
    const nome = dados.get("nome").trim(), duvida = dados.get("duvida").trim();
    const texto = `Oi, João! ${nome ? `Meu nome é ${nome}. ` : ""}Procuro um imóvel ${dados.get("cidade")}, ${dados.get("objetivo")}.${duvida ? ` ${duvida}` : ""}`;
    $("#mensagem").textContent = texto;
    return texto;
  };
  formulario.addEventListener("input", montarMensagem);
  formulario.addEventListener("submit", async (e) => {
    e.preventDefault();
    const texto = montarMensagem();
    try {
      await navigator.clipboard.writeText(texto);
      $("#aviso").textContent = "Mensagem copiada. No site final, este botão abre o WhatsApp do João.";
    } catch {
      getSelection().selectAllChildren($("#mensagem"));
      $("#aviso").textContent = "Não foi possível copiar. A mensagem ficou selecionada para você copiar.";
    }
  });
  $$("[data-interesse]").forEach((link) => link.addEventListener("click", () => {
    const pedido = `Quero saber mais sobre o ${link.dataset.interesse}.`, campo = $("#duvida");
    // Mantém o que a pessoa já escreveu.
    if (!campo.value.includes(pedido)) campo.value = `${campo.value.trim()} ${pedido}`.trim();
    $("#cidade-porto-belo").checked = true;
    montarMensagem();
  }));
  montarMensagem();

  /* ---------- Menu ---------- */
  const menu = $("#menu");
  document.addEventListener("click", (e) => { if (!menu.contains(e.target) || e.target.closest("a")) menu.open = false; });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") menu.open = false; });

  /* ---------- Caderno: a foto acompanha o empreendimento em foco ---------- */
  const fotos = $$(".fotos img");
  const mostrarFoto = (n) => fotos.forEach((foto, i) => foto.classList.toggle("ativa", i === n));
  $$("article[data-foto]").forEach((artigo) => {
    const n = Number(artigo.dataset.foto);
    ["pointerenter", "focusin", "click"].forEach((evento) => artigo.addEventListener(evento, () => mostrarFoto(n)));
  });

  /* ---------- Movimento ----------
     Um só gesto na página: a foto se aproxima devagar e a próxima surge por cima. */
  const topo = $("#topo"), filme = $("#filme");
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const podeAnimar = window.gsap && window.ScrollTrigger && !calmo;

  const pintarTopo = () => topo.classList.toggle("solido", filme.getBoundingClientRect().bottom < 80);
  addEventListener("scroll", pintarTopo, { passive: true });
  pintarTopo();

  if (podeAnimar) {
    const cenas = $$(".cena", filme);
    const TROCA = 0.6, PAUSA = 0.9, PASSO = TROCA + PAUSA; // em alturas de tela
    const total = PAUSA + (cenas.length - 1) * PASSO;
    filme.style.setProperty("--duracao", `${(total + 1) * 100}svh`);
    document.documentElement.classList.add("anima");
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });

    const linha = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: filme, start: "top top", end: "bottom bottom", scrub: true } });
    cenas.forEach((cena, i) => {
      const entra = i ? PAUSA + (i - 1) * PASSO : 0, sai = PAUSA + i * PASSO;
      const texto = $(".texto", cena), foto = $("img", cena);
      linha.fromTo(foto, { scale: 1 }, { scale: 1.1, duration: Math.min(sai + TROCA, total) - entra }, entra);
      if (i) {
        linha.fromTo(cena, { autoAlpha: 0 }, { autoAlpha: 1, duration: TROCA }, entra);
        linha.fromTo(texto, { autoAlpha: 0 }, { autoAlpha: 1, duration: TROCA * 0.5 }, entra + TROCA * 0.5);
      }
      if (i < cenas.length - 1) linha.to(texto, { autoAlpha: 0, duration: TROCA * 0.5 }, sai);
    });

    let lenis = null;
    if (window.Lenis && matchMedia("(pointer: fine)").matches) {
      lenis = new Lenis({ lerp: 0.09 });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }

    // Uma cena fica sempre no mesmo lugar da tela: o link leva ao momento dela no filme.
    const destino = (alvo) => {
      const i = cenas.indexOf(alvo);
      if (i < 0) return alvo.getBoundingClientRect().top + scrollY;
      const momento = i ? PAUSA + (i - 1) * PASSO + TROCA + 0.15 : 0;
      return filme.offsetTop + (momento / total) * (filme.offsetHeight - $(".palco").offsetHeight);
    };
    const irPara = (alvo, suave) => {
      const y = destino(alvo);
      if (lenis) lenis.scrollTo(y, suave ? { duration: 1.6 } : { immediate: true });
      else scrollTo({ top: y, behavior: suave ? "smooth" : "instant" });
    };
    $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
      const alvo = $(a.getAttribute("href"));
      if (!alvo) return;
      e.preventDefault();
      history.replaceState(null, "", a.getAttribute("href"));
      irPara(alvo, true);
      alvo.setAttribute("tabindex", "-1");
      alvo.focus({ preventScroll: true });
    }));
    addEventListener("load", () => {
      ScrollTrigger.refresh();
      const alvo = /^#[\w-]+$/.test(location.hash) && $(location.hash);
      // Espera o navegador terminar o próprio salto até a âncora.
      if (alvo) setTimeout(() => irPara(alvo, false), 120);
    });
  }
}
