# Site do TOCO

As páginas de [apptoco.com](https://apptoco.com): a página inicial, a conta com as estatísticas, os perfis e os clipes. O TOCO é um programa para jogar HaxBall no Windows, e não é um produto oficial do HaxBall.

HTML, CSS e JavaScript simples, sem montagem e sem biblioteca. O que está nesta pasta é o que vai ao ar.

**Este repositório é público.** Nunca coloque aqui chave, senha, token, endereço de servidor nem dado de jogador.

## O que é cada arquivo

| Arquivo | O que faz |
| --- | --- |
| `index.html`, `script.js` | Página inicial, download e novidades |
| `conta.html`, `conta.js` | Minha conta: estatísticas, partidas, clipes, editar perfil |
| `perfil.js` | O perfil que outras pessoas veem, em `/u/...` |
| `clipe.js` | A página de um clipe, em `/c/...` |
| `base.js` | O que as páginas acima dividem: textos, ícones, gráficos, cartões |
| `privacidade.html`, `404.html` | Páginas de texto |
| `style.css` | Todo o visual |
| `imgs/icones.svg` | Todos os ícones, um por `symbol` |
| `_headers` | Regras de segurança que o Cloudflare aplica |

O HTML de `/u/...` e `/c/...` é montado pelo servidor, que fica em outro projeto e entrega também os dados em `/api/...`.

## Ver no seu computador

A página inicial abre direto em qualquer servidor de arquivos:

```powershell
python -m http.server 8000
```

As páginas de conta precisam do servidor. O guia do projeto `toco-platform` explica como ligar a demonstração, com pessoas e partidas inventadas.

## Publicar

Quem cuida do projeto roda, na pasta `toco-platform`:

```powershell
python scripts\site.py
```

Só vão ao ar `.html`, `.css`, `.js`, `_headers`, fontes, imagens e vídeos. Os documentos desta pasta ficam de fora.

O endereço antigo, `guivtl.github.io/toco`, só leva para `apptoco.com`. A página dele fica na branch `gh-pages`. Não junte essa branch com a `main`.

## Para mexer

As regras de código, ícones e segurança estão em [AGENTS.md](AGENTS.md).
