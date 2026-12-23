# Site João Vitor Medeiros

Site estático, em HTML, CSS e JavaScript puros. As páginas são montadas a partir dos cadastros da pasta `dados`.

- `dados/imoveis/`: um arquivo por imóvel. O nome do arquivo vira o endereço da página.
- `dados/mercado/`: um arquivo por texto da área Mercado. Para notícia, use `"tipo": "noticia"`, `fonte` e, se houver, `foto` (arquivo em `img/mercado/`).
- `dados/site.json`: WhatsApp (só números, com 55 e DDD), CRECI e quantidade de imóveis que liga os filtros.
- `img/imoveis/`: fotos citadas nos cadastros.
- `gerar.mjs`: monta as páginas. `estilo.css` e `site.js`: visual e comportamento.

## Incluir ou retirar um imóvel

1. Copie um arquivo de `dados/imoveis/`, troque os dados e coloque as fotos em `img/imoveis/`. Para retirar, tire o arquivo da pasta e a página gerada em `imoveis/`.
2. Rode `node gerar.mjs` (Node 18 ou mais novo).
3. Envie as mudanças para o GitHub.

Não edite os arquivos `.html`: eles são refeitos a cada geração.

Para ver no computador: `python3 -m http.server` e abra `http://localhost:8000`.

## Fotos

- Porto Belo (`porto-belo.webp` e `porto-belo-tarde.webp`): Flavio Luiz Koch, Pexels, licença gratuita.
- Empreendimentos: perspectivas da construtora, usadas aqui apenas para avaliação.
