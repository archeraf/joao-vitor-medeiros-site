# Site João Vitor Medeiros

Site estático, em HTML, CSS e JavaScript puros. As páginas são montadas a partir dos cadastros da pasta `dados`.

- `dados/imoveis/`: um arquivo por imóvel. O nome do arquivo vira o endereço da página.
- `dados/noticias/`: um arquivo por notícia. A foto, se houver, fica em `img/noticias/`.
- `dados/idiomas.json`: textos fixos do site em português, espanhol e inglês.
- `dados/site.json`: WhatsApp (só números, com código do país), CRECI e quantidade de imóveis que liga os filtros.
- `gerar.mjs`: monta as páginas. `estilo.css` e `site.js`: visual e comportamento.

O português fica na raiz, o espanhol em `es/` e o inglês em `en/`.

## Incluir ou retirar um imóvel

1. Copie `dados/modelo-de-imovel.json` para `dados/imoveis/`, com um nome sem espaços nem acentos, troque os dados e coloque as fotos em `img/imoveis/`. As traduções ficam em `traducoes`, no mesmo arquivo. O que não for traduzido aparece em português. Para retirar, tire o arquivo da pasta e as páginas geradas em `imoveis/`, `es/imoveis/` e `en/imoveis/`.
2. Rode `node gerar.mjs` (Node 18 ou mais novo).
3. Envie as mudanças para o GitHub.

Não edite os arquivos `.html`: eles são refeitos a cada geração.

Para ver no computador: `python3 -m http.server` e abra `http://localhost:8000`.

## Fotos

- `assuncao.webp`: Assunção, por Kevin Early, Pexels, licença gratuita.
- `ciudad-del-este.webp`: Ciudad del Este, por Maurício Guardiano, Pexels, licença gratuita.
