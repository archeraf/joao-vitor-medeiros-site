// Monta as páginas do site a partir dos arquivos da pasta "dados".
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
const imoveis = lerPasta("imoveis").sort((a, b) => a.ordem - b.ordem);
const textos = lerPasta("mercado").sort((a, b) => b.data.localeCompare(a.data) || (b.tipo === "noticia") - (a.tipo === "noticia"));

const esc = (valor) => String(valor).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const lista = (itens, molde) => itens.map(molde).join("\n");

for (const imovel of imoveis) {
  if (!imovel.fotos?.length) throw new Error(`O imóvel "${imovel.id}" precisa de pelo menos uma foto.`);
  for (const foto of imovel.fotos) {
    if (!existsSync(join(pasta, "img/imoveis", foto.arquivo))) throw new Error(`Foto não encontrada: img/imoveis/${foto.arquivo}`);
  }
}

for (const texto of textos) {
  if (texto.foto && !existsSync(join(pasta, "img/mercado", texto.foto.arquivo))) throw new Error(`Foto não encontrada: img/mercado/${texto.foto.arquivo}`);
}

/* ---------- Endereços: mudam conforme a profundidade da página ---------- */
const enderecos = (raiz) => arquivoUnico
  ? { arquivo: (a) => a, inicio: "#inicio", secao: (s) => `#${s}`, imovel: (id) => `#${id}`, texto: (id) => `#${id}`, mercado: "#mercado-todos" }
  : { arquivo: (a) => raiz + a, inicio: `${raiz}index.html`, secao: (s) => `${raiz}index.html#${s}`, imovel: (id) => `${raiz}imoveis/${id}.html`, texto: (id) => `${raiz}mercado/${id}.html`, mercado: `${raiz}mercado.html` };

const local = (imovel) => [imovel.bairro, imovel.cidade, imovel.pais === "Brasil" ? "" : imovel.pais].filter(Boolean).join(", ");
const conversar = (texto, assunto = "", classe = "botao") => {
  const mensagem = assunto ? `Oi, João! Vi o ${assunto} no site e quero saber mais.` : "Oi, João! Vi o seu site e quero conversar sobre um imóvel.";
  return site.whatsapp
    ? `<a class="${classe}" href="https://wa.me/${encodeURIComponent(site.whatsapp)}?text=${encodeURIComponent(mensagem)}">${esc(texto)}</a>`
    : `<button class="${classe}" type="button" data-mensagem="${esc(mensagem)}">${esc(texto)}</button>`;
};

/* ---------- Partes ---------- */
const topo = (e) => `<header class="topo">
  <a class="logo" href="${e.inicio}" aria-label="João Vitor Medeiros, página inicial"></a>
  <nav aria-label="Principal">
    <a href="${e.secao("imoveis")}">Imóveis</a>
    <a href="${e.secao("mercado")}">Mercado</a>
    <a href="${e.secao("joao")}">Quem é o João</a>
  </nav>
  <details class="menu">
    <summary>Menu</summary>
    <div>
      <a href="${e.secao("imoveis")}">Imóveis</a>
      <a href="${e.secao("mercado")}">Mercado</a>
      <a href="${e.secao("joao")}">Quem é o João</a>
    </div>
  </details>
</header>`;

const rodape = (e) => `<footer>
  <span class="logo" role="img" aria-label="João Vitor Medeiros"></span>
  <p>Imóveis em Porto Belo e Itapema, SC<br>Elo${site.creci ? `<br>CRECI ${esc(site.creci)}` : ""}</p>
  <p>As imagens dos empreendimentos são perspectivas da construtora. Dados, prazos e disponibilidade podem mudar; confirme antes de decidir.</p>
</footer>
<dialog id="conversa" aria-labelledby="conversa-titulo">
  <h2 id="conversa-titulo">Sua mensagem está pronta</h2>
  <p id="conversa-texto"></p>
  <button class="botao" type="button" id="conversa-copiar">Copiar mensagem</button>
  <button class="ligacao" type="button" id="conversa-fechar">Fechar</button>
  <p class="nota" id="conversa-aviso" role="status">No site final, este botão abre o WhatsApp do João.</p>
</dialog>`;

const cartao = (imovel, e) => `<li data-lugar="${esc(imovel.pais === "Brasil" ? imovel.cidade : imovel.pais)}" data-finalidades="${esc(imovel.finalidades.join("|"))}">
  <a href="${e.imovel(imovel.id)}">
    <span class="moldura"><img src="${e.arquivo(`img/imoveis/${imovel.fotos[0].arquivo}`)}" width="${imovel.fotos[0].largura}" height="${imovel.fotos[0].altura}" alt="${esc(`${imovel.nome}: ${imovel.fotos[0].texto}`)}" loading="lazy" style="view-transition-name:foto-${imovel.id}"></span>
    <h3>${esc(imovel.nome)}</h3>
    <p>${esc(local(imovel))}</p>
  </a>
  <dl>${lista(Object.entries(imovel.dados), ([nome, valor]) => `<div><dt>${esc(nome)}</dt><dd>${esc(valor)}</dd></div>`)}</dl>
</li>`;

const filtro = () => {
  if (imoveis.length < site.imoveisParaMostrarFiltro) return "";
  const lugares = [...new Set(imoveis.map((i) => (i.pais === "Brasil" ? i.cidade : i.pais)))];
  const finalidades = [...new Set(imoveis.flatMap((i) => i.finalidades))];
  const campo = (id, rotulo, opcoes) => `<label for="${id}">${rotulo}<select id="${id}"><option value="">Todos</option>${lista(opcoes, (o) => `<option>${esc(o)}</option>`)}</select></label>`;
  return `<form class="filtro" id="filtro">${campo("filtro-lugar", "Onde", lugares)}${campo("filtro-finalidade", "Para", finalidades)}<p id="filtro-total" role="status"></p></form>`;
};

const dataPorExtenso = (data) => new Date(`${data}T12:00:00Z`).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

const rotulo = (texto) => (texto.tipo === "noticia" ? `Notícia, ${dataPorExtenso(texto.data)}. ${texto.assunto}` : texto.assunto);
const fotoTexto = (texto, e, extra = "") => `<img src="${e.arquivo(`img/mercado/${texto.foto.arquivo}`)}" width="${texto.foto.largura}" height="${texto.foto.altura}" alt="${esc(texto.foto.texto)}" style="view-transition-name:foto-${texto.id}"${extra}>`;
const chamadaTexto = (texto, e) => `<li${texto.foto ? ' class="com-foto"' : ""}><a href="${e.texto(texto.id)}">
  ${texto.foto ? fotoTexto(texto, e, ' loading="lazy"') : ""}
  <span class="assunto">${esc(rotulo(texto))}</span>
  <h3>${esc(texto.titulo)}</h3>
  <p class="curta">${esc(texto.resposta)}</p>
</a></li>`;

/* ---------- Páginas ---------- */
const paginaInicial = (e) => `<section class="capa" id="inicio">
  <img src="${e.arquivo("img/porto-belo.webp")}" width="2200" height="1238" alt="Praia de Porto Belo vista de cima, com mar verde e mata" fetchpriority="high">
  <div class="capa-texto">
    <h1>Comprar bem começa por <em>entender.</em></h1>
    <p>Imóveis de alto padrão em Porto Belo e Itapema, para morar ou investir.</p>
    <a class="botao claro" href="${e.secao("imoveis")}">Ver imóveis</a>
  </div>
</section>
<div class="folha">
  <section class="faixa" id="imoveis">
    <h2>Imóveis que o João conhece <em>por dentro</em></h2>
    ${filtro()}
    <ul class="imoveis">${lista(imoveis, (imovel) => cartao(imovel, e))}</ul>
  </section>
  <section class="joao" id="joao">
    <img src="${e.arquivo("img/joao-sorrindo.jpg")}" width="787" height="1400" alt="João Vitor sorrindo, com a mata ao fundo" loading="lazy">
    <div>
      <h2>Prazer, <em>João.</em></h2>
      <p>Trabalho na Elo, com imóveis em Porto Belo e Itapema. Mostro cada empreendimento por dentro, explico as etapas da compra e digo também o que precisa de atenção.</p>
      ${conversar("Conversar com o João", "", "botao claro")}
    </div>
  </section>
  <section class="faixa" id="mercado">
    <h2>Mercado, <em>sem complicar</em></h2>
    <ul class="textos">${lista(textos.slice(0, 3), (texto) => chamadaTexto(texto, e))}</ul>
    ${textos.length > 3 ? `<a class="ligacao" href="${e.mercado}">Ver todos os textos</a>` : ""}
  </section>
  <section class="fecho">
    <img src="${e.arquivo("img/porto-belo-tarde.webp")}" width="1800" height="1013" alt="" loading="lazy">
    <div>
      <h2>Me conta o que você <em>procura.</em></h2>
      ${conversar("Falar no WhatsApp", "", "botao claro")}
    </div>
  </section>
</div>`;

const paginaImovel = (imovel, e) => {
  const [capa] = imovel.fotos;
  const mapa = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(imovel.endereco)}`;
  return `<section class="capa" id="topo-${imovel.id}">
  <img src="${e.arquivo(`img/imoveis/${capa.arquivo}`)}" width="${capa.largura}" height="${capa.altura}" alt="${esc(capa.texto)}" fetchpriority="high" style="view-transition-name:foto-${imovel.id}">
  <div class="capa-texto">
    <h1>${esc(imovel.nome)}</h1>
    <p>${esc(local(imovel))}. ${esc(imovel.resumo)}</p>
  </div>
</section>
<div class="folha">
  <dl class="dados">${lista(Object.entries(imovel.dados), ([nome, valor]) => `<div><dt>${esc(nome)}</dt><dd>${esc(valor)}</dd></div>`)}</dl>
  <section class="faixa duas">
    <h2>O que vale <em>saber</em></h2>
    <div>
      ${lista(imovel.valeSaber, (item) => `<p class="saber">${esc(item)}</p>`)}
      ${imovel.observacao ? `<blockquote>${esc(imovel.observacao)}<cite>João Vitor</cite></blockquote>` : `<p class="pendente">Espaço para a opinião do João: o que ele gosta e o que merece atenção neste imóvel.</p>`}
    </div>
  </section>
  <section class="galeria" aria-label="Fotos do ${esc(imovel.nome)}">
    <div class="trilho" tabindex="0">${lista(imovel.fotos.slice(1), (foto) => `<figure><img src="${e.arquivo(`img/imoveis/${foto.arquivo}`)}" width="${foto.largura}" height="${foto.altura}" alt="${esc(foto.texto)}" loading="lazy"><figcaption>${esc(foto.texto)}</figcaption></figure>`)}</div>
    <div class="setas"><button type="button" data-passo="-1" aria-label="Foto anterior">←</button><button type="button" data-passo="1" aria-label="Próxima foto">→</button></div>
  </section>
  <section class="faixa usos">
    <div><h2>Para <em>morar</em></h2><p>${esc(imovel.morar)}</p></div>
    <div><h2>Para <em>investir</em></h2><p>${esc(imovel.investir)}</p></div>
  </section>
  <section class="faixa areia">
    <h2>Como você <em>paga</em></h2>
    <ol class="etapas">
      <li><h3>Entrada</h3><p>Garante a sua unidade.</p></li>
      <li><h3>Parcelas da obra</h3><p>Mensais e corrigidas por um índice do setor.</p></li>
      <li><h3>Reforços</h3><p>Valores maiores, em datas combinadas.</p></li>
      <li><h3>Chaves</h3><p>O saldo, financiado ou à vista.</p></li>
    </ol>
    <p>Obra prevista: ${esc(imovel.obra)}. Plantas, valores e condições o João envia na conversa.</p>
  </section>
  <section class="faixa duas">
    <h2>Onde <em>fica</em></h2>
    <div>
      <p class="saber">${esc(imovel.endereco)}</p>
      <a class="ligacao" href="${esc(mapa)}">Abrir no mapa</a>
      <p class="nota">Construtora: ${esc(imovel.construtora)}, ligada à Elo, onde o João trabalha. Registro de incorporação: ${imovel.registro ? esc(imovel.registro) : "a informar"}.</p>
    </div>
  </section>
  <div class="barra"><a href="${e.secao("imoveis")}">Outros imóveis</a>${conversar("Falar sobre este imóvel", imovel.nome)}</div>
</div>`;
};

const paginaTexto = (texto, e) => `<article class="leitura">
  <p class="assunto">${esc(rotulo(texto))}</p>
  <h1>${esc(texto.titulo)}</h1>
  <p class="curta">${esc(texto.resposta)}</p>
  ${texto.foto ? `<figure>${fotoTexto(texto, e)}<figcaption>${esc(texto.foto.credito)}</figcaption></figure>` : ""}
  ${lista(texto.texto, (linha) => (linha.startsWith("## ") ? `<h2>${esc(linha.slice(3))}</h2>` : `<p>${esc(linha)}</p>`))}
  <p class="nota">${texto.fonte ? `Fonte: ${esc(texto.fonte)}` : `Atualizado em ${dataPorExtenso(texto.data)}`}</p>
  ${conversar("Tirar uma dúvida com o João")}
  <a class="ligacao" href="${e.mercado}">Ver outros textos</a>
</article>`;

const paginaMercado = (e) => `<section class="leitura larga">
  <h1>Mercado, <em>sem complicar</em></h1>
  <ul class="textos">${lista(textos, (texto) => chamadaTexto(texto, e))}</ul>
</section>`;

/* ---------- Documento ---------- */
const documento = ({ titulo, descricao, imagem, caminho, raiz, corpo, classe = "" }) => {
  const e = enderecos(raiz);
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>${esc(titulo)}</title>
${arquivoUnico
    ? `<meta name="claude:search" content="Protótipo de site pessoal para venda de imóveis de alto padrão no litoral, em Porto Belo e Itapema. A página inicial mostra os imóveis em grade, cada um abre uma página com dados, fotos, pagamento e localização, e há textos sobre o mercado. Fotos em tela cheia, azul-marinho e areia.">`
    : `<meta name="robots" content="noindex, nofollow">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descricao)}">
<meta property="og:image" content="${esc(site.endereco + imagem)}">
<meta property="og:url" content="${esc(site.endereco + caminho)}">`}
<meta name="description" content="${esc(descricao)}">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="preload" href="${e.arquivo("fontes/jost.woff2")}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${e.arquivo("estilo.css")}">
</head>
<body${classe ? ` class="${classe}"` : ""}>
<a class="pular" href="#conteudo">Ir para o conteúdo</a>
${topo(e)}
${corpo}
${rodape(e)}
<script src="${e.arquivo("site.js")}"></script>
</body>
</html>
`;
};

const descricaoGeral = "Imóveis de alto padrão em Porto Belo e Itapema, para morar ou investir, com cada passo da compra explicado.";

if (arquivoUnico) {
  const e = enderecos("");
  const pagina = (id, classe, corpo) => `<main data-pagina="${id}" data-classe="${classe}"${id ? " hidden" : ' id="conteudo"'}>\n${corpo}\n</main>`;
  writeFileSync(arquivoUnico, documento({
    titulo: "João Vitor Medeiros", descricao: descricaoGeral, raiz: "",
    corpo: [
      pagina("", "", paginaInicial(e)),
      ...imoveis.map((imovel) => pagina(imovel.id, "", paginaImovel(imovel, e))),
      pagina("mercado-todos", "clara", paginaMercado(e)),
      ...textos.map((texto) => pagina(texto.id, "clara", paginaTexto(texto, e))),
    ].join("\n"),
  }));
} else {
  const gravar = (caminho, dados) => {
    const raiz = "../".repeat(caminho.split("/").length - 1);
    mkdirSync(dirname(join(pasta, caminho)), { recursive: true });
    writeFileSync(join(pasta, caminho), documento({
      imagem: "img/porto-belo.webp", descricao: descricaoGeral, ...dados, caminho, raiz,
      corpo: `<main id="conteudo">\n${dados.montar(enderecos(raiz))}\n</main>`,
    }));
  };
  gravar("index.html", { titulo: "João Vitor Medeiros", montar: paginaInicial });
  gravar("mercado.html", { titulo: "Mercado | João Vitor Medeiros", classe: "clara", montar: paginaMercado });
  for (const imovel of imoveis) {
    gravar(`imoveis/${imovel.id}.html`, {
      titulo: `${imovel.nome} | João Vitor Medeiros`, descricao: `${local(imovel)}. ${imovel.resumo}`,
      imagem: `img/imoveis/${imovel.fotos[0].arquivo}`, montar: (e) => paginaImovel(imovel, e),
    });
  }
  for (const texto of textos) {
    gravar(`mercado/${texto.id}.html`, {
      titulo: `${texto.titulo} | João Vitor Medeiros`, descricao: texto.resposta, classe: "clara",
      ...(texto.foto && { imagem: `img/mercado/${texto.foto.arquivo}` }), montar: (e) => paginaTexto(texto, e),
    });
  }
}
console.log(`${imoveis.length} imóveis e ${textos.length} textos.`);
