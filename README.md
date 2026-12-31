# LCS-Finance

Protótipo de controle financeiro pessoal em HTML, CSS e JavaScript puros, instalável como app (PWA).

**Acesse:** https://lucase616.github.io/LCS-Finance/

Segue a identidade visual do [lucasemanuel.com.br](https://lucasemanuel.com.br): temas escuro e claro (Claro / Escuro / Sistema),
Verdana, Times New Roman e JetBrains Mono, marcadores ◆ e busca `Ctrl K`.

## Telas

As seções seguem as abas da planilha de controle:

| Tela | O que faz |
| --- | --- |
| Resumo | Entradas, saídas e saldo do mês, gráfico dos últimos 12 meses, gastos por categoria |
| Lançamentos | Entradas e Saídas: data, valor, categoria, descrição e OBS, com filtros e busca |
| Fixos | Fixos-Previstos: contas do mês (vencimento dia 26), valores previstos, TOTAL e OBS |
| Cartões | Fatura de cada cartão por mês, total, OBS e gráfico |
| Guardado | Dinheiro Guardado: saldo de cada conta por data, comparação com o anterior e referência (maior valor) |
| Metas | Objetivo com valor e prazo: quanto falta e quanto guardar por mês, por aportes ou pelo saldo de uma conta do Guardado |
| Devedores | Quem deve, quanto, pagamentos parciais, pago ou em aberto |
| Ajustes | Painel administrativo: categorias, contas fixas (vencimento, categoria, valor padrão), cartões (fechamento, vencimento, limite), bancos e contas, pessoas, preferências e dados |

## Dados

- Os dados ficam **só no navegador** (localStorage). Nada é enviado a servidor.
- O app começa **zerado**, só com as categorias e as colunas da planilha (contas fixas, cartões e contas). Tudo é editável em Ajustes; arquivar esconde um item sem apagar o histórico. No rodapé dá para exportar, importar (JSON) ou apagar tudo.
- A planilha original não faz parte do repositório (`.gitignore` bloqueia `*.xlsx` e as exportações).

## Atalhos

`Ctrl K` paleta de comandos · `N` novo lançamento · `R` `L` `F` `C` `G` `M` `D` `A` trocam de seção.

## Rodar localmente

Qualquer servidor estático serve, por exemplo:

```sh
python -m http.server 8000
```

e abra http://localhost:8000. Ao mudar arquivos, suba `VERSION` em `sw.js` para o app instalado atualizar.

## Próximos passos

O protótipo vai virar um sistema em TypeScript e Node.js, com banco PostgreSQL (Supabase), login, IA (Google Gemini) e Open Finance,
sem custo de infraestrutura. Veja [ROADMAP.md](ROADMAP.md), [docs/ARQUITETURA.md](docs/ARQUITETURA.md) e
[CONTRIBUTING.md](CONTRIBUTING.md). Para reportar uma falha de segurança: [SECURITY.md](SECURITY.md).

## Licenças

Código **proprietário, todos os direitos reservados** (ver `LICENSE`): estar público não dá licença de uso. As versões
até o commit `f7200f3` foram publicadas sob MIT e continuam sob ela. Fonte JetBrains Mono sob SIL OFL 1.1 (`fonts/jetbrains-mono-OFL.txt`).
