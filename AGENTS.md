# toco: páginas do site

Páginas de `apptoco.com`, sem montagem e sem biblioteca. Repositório **público**: nada de segredo, endereço de servidor ou dado de jogador, nem em comentário.

Responda ao dono em português simples, sem jargão. Ele não é programador.

O mapa dos arquivos está no [README.md](README.md). O servidor (`/api/...`, `/u/...`, `/c/...`) fica no projeto `toco-platform`, e as tarefas em `toco-haxball/docs/proximas-melhorias.md`. Os três projetos ficam lado a lado na mesma pasta.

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

## Textos

Curtos, diretos, em português simples. Sem frase de propaganda, sem termo técnico, sem inglês desnecessário.

## Conferir antes de entregar

```bash
for f in *.js; do node --check "$f"; done
```

Depois abra na demonstração do `toco-platform` e olhe o console: nenhum aviso de `TrustedHTML` ou de política.

Publicar é `python scripts\site.py` na `toco-platform`, só com o OK do dono. Se a página usa um campo novo do servidor, o servidor vai primeiro.
