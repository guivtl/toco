# toco: páginas do site

Páginas de `apptoco.com`, sem biblioteca. Repositório **público**: nada de segredo, endereço de servidor ou dado de jogador, nem em comentário.

Responda ao dono em português simples, sem jargão. Ele não é programador.

O mapa dos arquivos está no [README.md](README.md). O servidor (`/api/...`, `/u/...`, `/c/...`) fica no projeto `toco-platform`, e as tarefas em `toco-haxball/docs/proximas-melhorias.md`. Os projetos ficam lado a lado na pasta `TOCO-Projetos`.

## Regras de segurança

A política em `_headers` bloqueia o que não segue isto, e a página para de funcionar:

- Nada de `innerHTML`, `outerHTML`, `insertAdjacentHTML` ou `eval`. Monte tudo com `h(tag, atributos, ...filhos)` de `base.js`. Texto vira texto, nunca HTML.
- Nada de `style="..."`, `<style>` ou `onclick="..."` no HTML. Use classe no `style.css` e `onclick` dentro de `h()`.
- Desenho em SVG criado no JavaScript passa por `svg(() => h("svg", ...))`.
- Nada de script, fonte ou imagem de outro site. Só o que já está listado em `_headers`.
- O que vem do servidor ou do endereço da página é texto de estranho. Cor e posição só valem se estiverem em `COLORS` e `POSITIONS`.

## Ícones

Ficam todos em `imgs/icones.svg`. Use sempre com um texto ao lado.

```js
icon("link")                       // só o desenho
label("link", "Copiar link")       // desenho e texto, para botão
title("trofeu", "Resultados")      // título de cartão
```

```html
<svg class="icon" aria-hidden="true"><use href="/imgs/icones.svg#link"/></svg><span>Copiar link</span>
```

Ícone novo: `viewBox="0 0 24 24"`, traço de 2, sem cor própria, com nome em português.

## Visual

- Cores, bordas e raios são variáveis no começo do `style.css`. Não invente tom novo.
- Título em itálico, vermelho só para o que importa, fundo escuro.
- O dono repara em desalinhamento. Confira em 1440, 1000 e 375 pixels de largura, em todas as abas.
- No celular, nada passa da largura da tela.

## Menu e login

O menu do topo é montado por `base.js` em todas as páginas, também nas do servidor. O HTML só traz o logo e o canto vazio. Item novo de "O programa" entra em `SCREENS`, e de "Comunidades" em `SERVERS`. O azul do Discord é só do login, para ele não se confundir com o botão vermelho de baixar.

## Movimento

- `<html>` tem a classe `moves` ou `calm`. Vale a escolha da pessoa no site, no rodapé, e sem escolha vale o que o sistema dela pede. No JavaScript, use `calm`. Não leia `prefers-reduced-motion` de novo.
- Sem animação, a página tem que mostrar tudo.
- Anime só `transform` e `opacity`. Sombra borrada dentro da cena 3D, filtro em SVG e fundo que se move com a rolagem já derrubaram o FPS da página. Meça antes de entregar.
- O que passa da borda é cortado em `#conteudo`.

## Inglês

- Quem está no Brasil ou usa o navegador em português vê em português. O resto vê em inglês. O botão com o globo troca.
- Cada página que o Google mostra tem um endereço em inglês, como `/en` e `/en/haxball-for-pc`. Essas páginas não ficam aqui: o `site.py` monta a partir da portuguesa. Quem dá o endereço é a linha `hreflang="en"` no topo da página.
- Link para um pedaço da página inicial, no JavaScript, usa `HOME`: `` `${HOME}#trailer` ``.
- Escreva sempre em português. No HTML, `base.js` traduz sozinho. No JavaScript, todo texto que a pessoa lê passa por `tr`: ``tr`Salas` `` ou ``tr`Últimas ${n}` ``.
- A tradução entra em `ingles.js`. Se o texto aparece em `base.js`, `perfil.js`, `clipe.js` ou nas páginas do servidor, entra em `COMMON`, dentro de `base.js`.
- Nome de pessoa, de sala, de clipe e as novidades de cada versão não são traduzidos.
- Data e número usam `LOCALE`, nunca `"pt-BR"` direto.
- `python scripts\ingles.py`, na `toco-platform`, mostra o que falta. Sem tradução, o site não é publicado.

## Buscas

- Página nova que deve aparecer no Google precisa de `title` de até 60 letras, `description` de até 155, `canonical`, as três linhas `hreflang` e as `og:`. Copie de um guia. O `sitemap.xml` se atualiza sozinho.
- `<script type="application/ld+json">` é só informação para o buscador, e não código. Ele precisa dizer o mesmo que a página. Nada de nota ou avaliação inventada.
- As perguntas da página inicial levam a marcação no próprio HTML (`itemprop`).
- Conta, perfis e clipes ficam fora das buscas, com `noindex`.
- Cada guia responde a uma pergunta de verdade. Página repetida só para trocar a palavra prejudica o site.

## Frases que dependem da versão

`data-ate="2.51.0"` aparece até essa versão sair, e `data-desde="2.51.0"` depois. `script.js` olha a lista de versões do GitHub e troca sozinho. A 2.51.0 já saiu, então use o número da próxima. O botão de baixar dá o `TOCO-Instalar.exe`, do release `instalador`, que `script.js` pede pelo nome porque o GitHub o deixa no fim da lista.

## Textos

Curtos, diretos, em português simples. Sem frase de propaganda, sem termo técnico, sem inglês desnecessário. A tradução segue a mesma regra e usa os nomes que o programa já usa em inglês.

## Conferir antes de entregar

```bash
for f in *.js; do node --check "$f"; done
```

Depois abra na demonstração do `toco-platform` e olhe o console: nenhum aviso de `TrustedHTML` ou de política.

Publicar é `python scripts\site.py` na `toco-platform`, só com o OK do dono. Se a página usa um campo novo do servidor, o servidor vai primeiro.
