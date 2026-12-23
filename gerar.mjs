// Monta as páginas do site, em três idiomas, a partir dos arquivos da pasta "dados".
// Uso: node gerar.mjs                      cria as páginas nesta pasta
//      node gerar.mjs --unica <arquivo>    cria uma versão de arquivo único, para apresentação
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const pasta = dirname(fileURLToPath(import.meta.url));
const arquivoUnico = process.argv[2] === "--unica" ? process.argv[3] : null;
const lerJson = (caminho) => JSON.parse(readFileSync(join(pasta, caminho), "utf8"));
const lerPasta = (nome) => readdirSync(join(pasta, "dados", nome))
  .filter((arquivo) => arquivo.endsWith(".json"))
  .map((arquivo) => ({ id: arquivo.slice(0, -5), ...lerJson(`dados/${nome}/${arquivo}`) }));

const site = lerJson("dados/site.json");
const idiomas = lerJson("dados/idiomas.json");
const PADRAO = "pt";
const imoveis = lerPasta("imoveis").sort((a, b) => a.ordem - b.ordem);
const noticias = lerPasta("noticias").sort((a, b) => b.data.localeCompare(a.data));

const esc = (valor) => String(valor).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const lista = (itens, molde) => itens.map(molde).join("\n");

/* ---------- Conferência dos cadastros ---------- */
const conferirFoto = (caminho) => { if (!existsSync(join(pasta, caminho))) throw new Error(`Foto não encontrada: ${caminho}`); };
for (const imovel of imoveis) {
  if (!imovel.fotos?.length) throw new Error(`O imóvel "${imovel.id}" precisa de pelo menos uma foto.`);
  imovel.fotos.forEach((foto) => conferirFoto(`img/imoveis/${foto.arquivo}`));
}
noticias.forEach((noticia) => noticia.foto && conferirFoto(`img/noticias/${noticia.foto.arquivo}`));
for (const [codigo, textos] of Object.entries(idiomas)) {
  const faltam = Object.keys(idiomas[PADRAO]).filter((chave) => !textos[chave]);
  if (faltam.length) throw new Error(`Faltam textos em "${codigo}": ${faltam.join(", ")}`);
  if (codigo === PADRAO) continue;
  for (const item of [...imoveis, ...noticias]) {
    if (!item.traducoes?.[codigo]) console.warn(`Aviso: "${item.id}" ainda não tem tradução em "${codigo}" e vai aparecer em português.`);
  }
}

/* ---------- Tradução: o que não foi traduzido fica em português ---------- */
const traduzir = (item, codigo) => {
  const { textosDasFotos, textoDaFoto, credito, ...traducao } = item.traducoes?.[codigo] ?? {};
  return {
    ...item, ...traducao,
    ...(item.fotos && { fotos: item.fotos.map((foto, i) => ({ ...foto, texto: textosDasFotos?.[i] ?? foto.texto })) }),
    ...(item.foto && { foto: { ...item.foto, texto: textoDaFoto ?? item.foto.texto, credito: credito ?? item.foto.credito } }),
  };
};

/* ---------- Contexto de cada idioma: textos, cadastros traduzidos e endereços ---------- */
const prefixo = (codigo) => (codigo === PADRAO ? "" : `${codigo}/`);
const criarContexto = (codigo, raiz = "") => {
  const base = prefixo(codigo);
  const idSecao = (secao) => (arquivoUnico && base ? `${codigo}-${secao}` : secao);
  return {
    codigo, idSecao,
    t: idiomas[codigo],
    imoveis: imoveis.map((imovel) => traduzir(imovel, codigo)),
    noticias: noticias.map((noticia) => traduzir(noticia, codigo)),
    arquivo: (caminho) => raiz + caminho,
    secao: (secao) => (arquivoUnico ? `#${idSecao(secao)}` : `${raiz}${base}index.html#${secao}`),
    pagina: (caminho, idioma = codigo) => (arquivoUnico
      ? `#${prefixo(idioma)}${caminho}`
      : `${raiz}${prefixo(idioma)}${caminho}.html`),
  };
};

const local = (imovel) => [imovel.bairro, imovel.cidade].filter(Boolean).join(", ");
const conversar = ({ t }, texto, { imovel = "", classe = "botao" } = {}) => {
  const mensagem = imovel ? t.mensagemImovel.replace("{imovel}", () => imovel) : t.mensagem;
  return site.whatsapp
    ? `<a class="${classe}" href="https://wa.me/${encodeURIComponent(site.whatsapp)}?text=${encodeURIComponent(mensagem)}">${esc(texto)}</a>`
    : `<button class="${classe}" type="button" data-mensagem="${esc(mensagem)}">${esc(texto)}</button>`;
};

/* ---------- Partes ---------- */
const bandeiras = {
  pt: `<path fill="#009739" d="M0 0h24v24H0z"/><path fill="#FEDD00" d="m12 4 10 8-10 8L2 12z"/><circle cx="12" cy="12" r="4.2" fill="#012169"/>`,
  es: `<path fill="#AA151B" d="M0 0h24v24H0z"/><path fill="#F1BF00" d="M0 6h24v12H0z"/>`,
  en: `<path fill="#fff" d="M0 0h24v24H0z"/><path stroke="#B22234" stroke-width="1.85" d="M0 .9h24M0 4.6h24M0 8.3h24M0 12h24M0 15.7h24M0 19.4h24M0 23.1h24"/><path fill="#3C3B6E" d="M0 0h12v13H0z"/>`,
};
const seletorDeIdioma = (c, caminho) => `<div class="idiomas" role="group" aria-label="${esc(c.t.idiomas)}">
    ${lista(Object.entries(idiomas), ([codigo, { nome, locale }]) => `<a href="${c.pagina(caminho, codigo)}" lang="${locale}" hreflang="${locale}" title="${nome}" aria-label="${nome}"${codigo === c.codigo ? ' aria-current="true"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true">${bandeiras[codigo]}</svg></a>`)}
  </div>`;

const topo = (c, caminho) => {
  const ligacoes = `<a href="${c.secao("imoveis")}">${esc(c.t.imoveis)}</a>
    <a href="${c.secao("noticias")}">${esc(c.t.noticias)}</a>
    <a href="${c.secao("joao")}">${esc(c.t.quemE)}</a>`;
  return `<header class="topo">
  <a class="logo" href="${c.pagina("index")}" aria-label="João Vitor Medeiros, ${esc(c.t.inicio)}"></a>
  <nav aria-label="${esc(c.t.principal)}">
    ${ligacoes}
  </nav>
  ${seletorDeIdioma(c, caminho)}
  <details class="menu">
    <summary>${esc(c.t.menu)}</summary>
    <div>
    ${ligacoes}
    </div>
  </details>
</header>`;
};

const rodape = ({ t, codigo }) => `<footer>
  <span class="logo" role="img" aria-label="João Vitor Medeiros"></span>
  <p>${esc(t.tituloImoveis)}${site.creci ? `<br>CRECI ${esc(site.creci)}` : ""}</p>
  <p>${esc(t.aviso)}</p>
</footer>${site.whatsapp ? "" : `
<dialog class="conversa" aria-labelledby="conversa-${codigo}" data-copiada="${esc(t.copiada)}" data-nao-copiada="${esc(t.naoCopiada)}">
  <h2 id="conversa-${codigo}">${esc(t.mensagemPronta)}</h2>
  <p class="conversa-texto"></p>
  <button class="botao conversa-copiar" type="button">${esc(t.copiar)}</button>
  <button class="ligacao conversa-fechar" type="button">${esc(t.fechar)}</button>
  <p class="nota conversa-aviso" role="status">${esc(t.avisoConversa)}</p>
</dialog>`}`;

const dados = (imovel) => lista(Object.entries(imovel.dados), ([nome, valor]) => `<div><dt>${esc(nome)}</dt><dd>${esc(valor)}</dd></div>`);

const cartao = (imovel, c) => {
  const [capa] = imovel.fotos;
  return `<li data-lugar="${esc(imovel.cidade)}" data-finalidades="${esc(imovel.finalidades.join("|"))}">
  <a href="${c.pagina(`imoveis/${imovel.id}`)}">
    <span class="moldura"><img src="${c.arquivo(`img/imoveis/${capa.arquivo}`)}" width="${capa.largura}" height="${capa.altura}" alt="${esc(`${imovel.nome}: ${capa.texto}`)}" loading="lazy" style="view-transition-name:foto-${imovel.id}"></span>
    <h3>${esc(imovel.nome)}</h3>
    <p>${esc(local(imovel))}</p>
  </a>
  <dl>${dados(imovel)}</dl>
</li>`;
};

const filtro = ({ t, imoveis: itens, codigo }) => {
  if (itens.length < site.imoveisParaMostrarFiltro) return "";
  const lugares = [...new Set(itens.map((i) => i.cidade))].map((cidade) => [cidade, cidade]);
  const finalidades = [...new Set(itens.flatMap((i) => i.finalidades))].map((finalidade) => [finalidade, t[finalidade]]);
  const campo = (nome, rotulo, opcoes) => `<label for="${nome}-${codigo}">${esc(rotulo)}<select id="${nome}-${codigo}" name="${nome}"><option value="">${esc(t.todos)}</option>${lista(opcoes, ([valor, texto]) => `<option value="${esc(valor)}">${esc(texto)}</option>`)}</select></label>`;
  return `<form class="filtro" data-um="${esc(t.umImovel)}" data-varios="${esc(t.variosImoveis)}" data-nenhum="${esc(t.nenhumImovel)}">${campo("lugar", t.onde, lugares)}${campo("finalidade", t.para, finalidades)}<p class="filtro-total" role="status"></p></form>`;
};

const dataPorExtenso = (data, { t }) => new Date(`${data}T12:00:00Z`).toLocaleDateString(t.locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const rotulo = (noticia, c) => (noticia.tipo === "noticia" ? `${c.t.noticia}, ${dataPorExtenso(noticia.data, c)}. ${noticia.assunto}` : noticia.assunto);
const fotoNoticia = ({ id, foto }, c, extra = "") => `<img src="${c.arquivo(`img/noticias/${foto.arquivo}`)}" width="${foto.largura}" height="${foto.altura}" alt="${esc(foto.texto)}" style="view-transition-name:foto-${id}"${extra}>`;
const chamada = (noticia, c) => `<li${noticia.foto ? ' class="com-foto"' : ""}><a href="${c.pagina(`noticias/${noticia.id}`)}">
  ${noticia.foto ? fotoNoticia(noticia, c, ' loading="lazy"') : ""}
  <span class="assunto">${esc(rotulo(noticia, c))}</span>
  <h3>${esc(noticia.titulo)}</h3>
  <p class="curta">${esc(noticia.resposta)}</p>
</a></li>`;

/* ---------- Páginas ---------- */
const paginaInicial = (c) => {
  const { t } = c;
  return `<section class="capa">
  <img src="${c.arquivo("img/assuncao.webp")}" width="2200" height="1650" alt="${esc(t.fotoAbertura)}" fetchpriority="high">
  <div class="capa-texto">
    <h1>${esc(t.abertura)} <em>${esc(t.aberturaDestaque)}</em></h1>
    <p>${esc(t.descricao)}</p>
    ${c.imoveis.length ? `<a class="botao claro" href="${c.secao("imoveis")}">${esc(t.verImoveis)}</a>` : conversar(c, t.falar, { classe: "botao claro" })}
  </div>
</section>
<div class="folha">
  <section class="faixa" id="${c.idSecao("imoveis")}">
    <h2>${esc(t.tituloImoveis)}</h2>
    ${c.imoveis.length
    ? `${filtro(c)}
    <ul class="imoveis">${lista(c.imoveis, (imovel) => cartao(imovel, c))}</ul>`
    : `<p class="vazio">${esc(t.semImoveis)}</p>
    ${conversar(c, t.falar)}`}
  </section>
  <section class="joao" id="${c.idSecao("joao")}">
    <img src="${c.arquivo("img/joao.jpg")}" width="1080" height="1072" alt="${esc(t.fotoJoao)}" loading="lazy">
    <div>
      <h2>João Vitor Medeiros</h2>
      <p>${esc(t.apresentacao)}</p>
      ${conversar(c, t.falar, { classe: "botao claro" })}
    </div>
  </section>
  <section class="faixa" id="${c.idSecao("noticias")}">
    <h2>${esc(t.noticias)}</h2>
    <ul class="textos">${lista(c.noticias.slice(0, 3), (noticia) => chamada(noticia, c))}</ul>
    ${c.noticias.length > 3 ? `<a class="ligacao" href="${c.pagina("noticias")}">${esc(t.lerMais)}</a>` : ""}
  </section>
  <section class="fecho">
    <img src="${c.arquivo("img/ciudad-del-este.webp")}" width="1800" height="1200" alt="" loading="lazy">
    <div>
      <h2>${esc(t.falar)}</h2>
      ${conversar(c, t.whatsapp, { classe: "botao claro" })}
    </div>
  </section>
</div>`;
};

const paginaImovel = (imovel, c) => {
  const { t } = c;
  const [capa, ...outras] = imovel.fotos;
  const mapa = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(imovel.endereco)}`;
  return `<section class="capa">
  <img src="${c.arquivo(`img/imoveis/${capa.arquivo}`)}" width="${capa.largura}" height="${capa.altura}" alt="${esc(capa.texto)}" fetchpriority="high" style="view-transition-name:foto-${imovel.id}">
  <div class="capa-texto">
    <h1>${esc(imovel.nome)}</h1>
    <p>${esc(local(imovel))}. ${esc(imovel.resumo)}</p>
  </div>
</section>
<div class="folha">
  <dl class="dados">${dados(imovel)}</dl>
  <section class="faixa duas">
    <h2>${esc(t.sobre)}</h2>
    <div>
      ${lista(imovel.sobre, (paragrafo) => `<p class="saber">${esc(paragrafo)}</p>`)}
      ${imovel.observacao ? `<blockquote>${esc(imovel.observacao)}<cite>João Vitor</cite></blockquote>` : ""}
    </div>
  </section>
  ${outras.length ? `<section class="galeria" aria-label="${esc(`${t.fotosDe} ${imovel.nome}`)}">
    <div class="trilho" tabindex="0">${lista(outras, (foto) => `<figure><img src="${c.arquivo(`img/imoveis/${foto.arquivo}`)}" width="${foto.largura}" height="${foto.altura}" alt="${esc(foto.texto)}" loading="lazy"><figcaption>${esc(foto.texto)}</figcaption></figure>`)}</div>
    <div class="setas"><button type="button" data-passo="-1" aria-label="${esc(t.fotoAnterior)}">←</button><button type="button" data-passo="1" aria-label="${esc(t.proximaFoto)}">→</button></div>
  </section>` : ""}
  ${imovel.pagamento?.length ? `<section class="faixa">
    <h2>${esc(t.pagamento)}</h2>
    <ol class="etapas">${lista(imovel.pagamento, ({ nome, texto }) => `<li><h3>${esc(nome)}</h3><p>${esc(texto)}</p></li>`)}</ol>
  </section>` : ""}
  <section class="faixa duas areia">
    <h2>${esc(t.localizacao)}</h2>
    <div>
      <p class="saber">${esc(imovel.endereco)}</p>
      <a class="ligacao" href="${esc(mapa)}">${esc(t.mapa)}</a>
      ${imovel.construtora ? `<p class="nota">${esc(t.construtora)}: ${esc(imovel.construtora)}</p>` : ""}
    </div>
  </section>
  <div class="barra"><a href="${c.secao("imoveis")}">${esc(t.outrosImoveis)}</a>${conversar(c, t.falarImovel, { imovel: imovel.nome })}</div>
</div>`;
};

const paginaNoticia = (noticia, c) => {
  const { t } = c;
  return `<article class="leitura">
  <p class="assunto">${esc(rotulo(noticia, c))}</p>
  <h1>${esc(noticia.titulo)}</h1>
  <p class="curta">${esc(noticia.resposta)}</p>
  ${noticia.foto ? `<figure>${fotoNoticia(noticia, c)}<figcaption>${esc(noticia.foto.credito)}</figcaption></figure>` : ""}
  ${lista(noticia.texto, (linha) => (linha.startsWith("## ") ? `<h2>${esc(linha.slice(3))}</h2>` : `<p>${esc(linha)}</p>`))}
  <p class="nota">${esc(noticia.fonte ? `${t.fonte}: ${noticia.fonte}` : `${t.atualizado} ${dataPorExtenso(noticia.data, c)}`)}</p>
  ${conversar(c, t.duvida)}
  <a class="ligacao" href="${c.pagina("noticias")}">${esc(t.outrasNoticias)}</a>
</article>`;
};

const paginaNoticias = (c) => `<section class="leitura larga">
  <h1>${esc(c.t.noticias)}</h1>
  <ul class="textos">${lista(c.noticias, (noticia) => chamada(noticia, c))}</ul>
</section>`;

/* Todas as páginas de um idioma. O caminho é o mesmo nos três, só muda a pasta. */
const paginasDe = ({ t, ...c }) => [
  { caminho: "index", titulo: `João Vitor Medeiros | ${t.tituloImoveis}`, descricao: t.descricao, montar: paginaInicial },
  { caminho: "noticias", titulo: `${t.noticias} | João Vitor Medeiros`, descricao: t.descricao, classe: "clara", montar: paginaNoticias },
  ...c.imoveis.map((imovel) => ({
    caminho: `imoveis/${imovel.id}`, titulo: `${imovel.nome} | João Vitor Medeiros`, descricao: `${local(imovel)}. ${imovel.resumo}`,
    imagem: `img/imoveis/${imovel.fotos[0].arquivo}`, montar: (contexto) => paginaImovel(imovel, contexto),
  })),
  ...c.noticias.map((noticia) => ({
    caminho: `noticias/${noticia.id}`, titulo: `${noticia.titulo} | João Vitor Medeiros`, descricao: noticia.resposta, classe: "clara",
    ...(noticia.foto && { imagem: `img/noticias/${noticia.foto.arquivo}` }), montar: (contexto) => paginaNoticia(noticia, contexto),
  })),
];

/* ---------- Documento ---------- */
const enderecoCompleto = (codigo, caminho) => `${site.endereco}${prefixo(codigo)}${caminho === "index" ? "" : `${caminho}.html`}`;
const documento = ({ c, titulo, descricao, imagem = "img/assuncao.webp", caminho = "index", classe = "", corpo }) => `<!DOCTYPE html>
<html lang="${c.t.locale}">
<head>
<meta charset="utf-8">
<title>${esc(titulo)}</title>
${arquivoUnico
    ? `<meta name="claude:search" content="Protótipo de site pessoal para venda de imóveis de alto padrão no Paraguai, em português, espanhol e inglês. Tem abertura com foto de Assunção, área de imóveis, apresentação do João, notícias sobre investir no Paraguai e contato por WhatsApp. Azul-marinho e areia.">`
    : `<meta name="robots" content="noindex, nofollow">
<link rel="canonical" href="${esc(enderecoCompleto(c.codigo, caminho))}">
${lista(Object.entries(idiomas), ([codigo, { locale }]) => `<link rel="alternate" hreflang="${locale}" href="${esc(enderecoCompleto(codigo, caminho))}">`)}
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descricao)}">
<meta property="og:image" content="${esc(site.endereco + imagem)}">
<meta property="og:url" content="${esc(enderecoCompleto(c.codigo, caminho))}">`}
<meta name="description" content="${esc(descricao)}">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="preload" href="${c.arquivo("fontes/jost.woff2")}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${c.arquivo("estilo.css")}">
</head>
<body${classe ? ` class="${classe}"` : ""}>
${corpo}
<script src="${c.arquivo("site.js")}"></script>
</body>
</html>
`;

if (arquivoUnico) {
  // Cada idioma é um bloco e cada página é um <main>. O site.js mostra o que o endereço pede.
  const blocos = Object.keys(idiomas).map((codigo) => {
    const c = criarContexto(codigo);
    const paginas = paginasDe(c).map(({ caminho, classe = "", montar }) => `<main data-pagina="${prefixo(codigo)}${caminho}" data-classe="${classe}" hidden>\n${montar(c)}\n</main>`);
    return `<div data-idioma="${codigo}" lang="${c.t.locale}"${codigo === PADRAO ? "" : " hidden"}>\n${topo(c, "index")}\n${paginas.join("\n")}\n${rodape(c)}\n</div>`;
  });
  const c = criarContexto(PADRAO);
  writeFileSync(arquivoUnico, documento({ c, titulo: "João Vitor Medeiros", descricao: c.t.descricao, corpo: blocos.join("\n") }));
} else {
  for (const codigo of Object.keys(idiomas)) {
    for (const pagina of paginasDe(criarContexto(codigo))) {
      const arquivo = `${prefixo(codigo)}${pagina.caminho}.html`;
      const c = criarContexto(codigo, "../".repeat(arquivo.split("/").length - 1));
      mkdirSync(dirname(join(pasta, arquivo)), { recursive: true });
      writeFileSync(join(pasta, arquivo), documento({
        ...pagina, c,
        corpo: `<div data-idioma="${codigo}">
<a class="pular" href="#conteudo">${esc(c.t.pular)}</a>
${topo(c, pagina.caminho)}
<main id="conteudo">
${pagina.montar(c)}
</main>
${rodape(c)}
</div>`,
      }));
    }
  }
}
console.log(`${imoveis.length} imóveis e ${noticias.length} notícias, em ${Object.keys(idiomas).length} idiomas.`);
