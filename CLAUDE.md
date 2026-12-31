# Contexto do projeto: LCS Finance

Controle financeiro pessoal de **Lucas Emanuel** (GitHub `LucasE616`), hoje um protótipo estático e, no futuro, um sistema
multiusuário com IA que pode ser liberado ou vendido a outras pessoas. Este arquivo guarda decisões, padrões e preferências
das sessões com IA, para a próxima não recomeçar do zero. Converse com o Lucas em **português (pt-BR)**.

- Planos e ideias: [ROADMAP.md](ROADMAP.md). Consulte antes de sugerir melhorias e atualize o status no mesmo commit/PR que
  concluir o item. **Um item por vez**, cada um no seu PR.
- Arquitetura alvo, custos e decisões: [docs/ARQUITETURA.md](docs/ARQUITETURA.md).
- Regras de segurança e de processo: as mesmas do [lucasemanuel.com.br](https://github.com/LucasE616/lucasemanuel.com.br)
  (CLAUDE.md, CONTRIBUTING.md e `_headers` de lá), adaptadas aqui.

## Regras que não mudam

- **Custo zero:** só planos gratuitos, sem cartão para cobrança automática. Único gasto aceito: o domínio no Registro.br.
  Antes de propor qualquer serviço, confira o plano gratuito atual e diga o que acontece quando o limite acaba.
- **Dados reais nunca no repositório.** A planilha `D:\Control Spreadsheets\Controle Financeiro.xlsx` serve só de
  referência de estrutura (abas, colunas, categorias). Nomes, valores e anotações (OBS) dela não entram em código, testes,
  commits, issues nem prompts de IA enviados a terceiros. Dados de exemplo são fictícios e marcados como tal.
- **Nunca inventar conteúdo pessoal** (textos sobre o Lucas, valores, nomes). Quando faltar informação, pergunte.
- **Segredos** (chaves de API, service key do Supabase) só como segredo do Cloudflare ou `.dev.vars` local, nunca no Git
  nem no front-end.
- **Não usar Next.js nem Vercel** (decisão herdada do site).
- **Licença proprietária** (todos os direitos reservados, `LICENSE`) desde 10/12/2026; o código até o commit `f7200f3`
  continua MIT. Não adicionar dependências com licença que obrigue a abrir o código (GPL, AGPL); MIT, BSD, Apache e ISC
  servem.
- **Repositório público até o item 18** do roadmap, sem GitHub Pro (ver o item para o que muda ao fechar).

## Stack

### Hoje (protótipo, `main`)

- HTML, CSS e JavaScript puros (ES modules), sem dependências e sem build. PWA com `manifest.webmanifest` e `sw.js`.
- Dados só no navegador (`localStorage`). Publicado no **GitHub Pages**: https://lucase616.github.io/LCS-Finance/
  (cada push na `main` publica em cerca de 1 minuto).

### Alvo (ver `docs/ARQUITETURA.md`)

- **TypeScript** (`strict`) em tudo; JavaScript só onde for obrigatório. **Node.js LTS** para desenvolvimento, build,
  testes e scripts.
- Front-end PWA em **Preact** com Vite (decidido em 10/12/2026), Signals, TanStack Query, Dexie (offline) e Zod; API em **Cloudflare Pages Functions** com **Hono** (portável para Node numa VM da Oracle).
- **Supabase**: PostgreSQL com RLS em todas as tabelas + Auth (só por convite), com **Cloudflare Turnstile** no login
  (item 10; o reCAPTCHA foi descartado porque o Supabase Auth não o aceita).
- **Perfis:** login ≠ perfil. Todo dado pertence a um perfil (`spaces`: PF, PJ ou compartilhado); logins entram nos
  perfis por `space_members` com papel `dono`, `editor` ou `leitor`. Serve para separar gastos, perfil PJ e cuidar da
  conta de outra pessoa.
- **IA** por uma interface de provedor; o primeiro é o **Google Gemini** no plano gratuito (Google AI Studio).
- **Open Finance e integrações com bancos: adiados** em 10/12/2026 (itens 27, 28, 29 e 34). O plano (Meu Pluggy, bancos
  PJ) fica na arquitetura; não propor até o Lucas retomar. Importação OFX/CSV (item 26) segue. Nunca pedir nem guardar
  senha de banco.
- Backups com `pg_dump` agendado no GitHub Actions para o R2 (Cloudflare) ou o Object Storage (Oracle).
- O MVP em FastAPI + React da pasta local `D:\00-LCS\Code-12345\finance` **não continua**: é só referência das regras.

## Estrutura (protótipo)

| Arquivo | Conteúdo |
|---|---|
| `index.html` | Casca do app: cabeçalho (logo ⌘ "LCS ◆ Finance", menu, busca, tema), `<main id="view">`, rodapé com exportar/importar/apagar, paleta, `<dialog id="modal">`, toast e barra inferior do celular |
| `css/style.css` | Tokens dos dois temas, componentes e responsivo (barra inferior abaixo de 1000px, busca compacta abaixo de 1180px) |
| `js/theme.js` | Aplica o tema salvo antes da primeira pintura (fora do módulo, sem `defer`) |
| `js/app.js` | Rotas por hash, títulos, paleta `Ctrl K`, atalhos, exportar/importar/apagar e registro do service worker |
| `js/store.js` | Estado em `localStorage` (`lcs-finance:data`, versão 1), `commit()`, `normalize()`, `visibleCols()` e consultas |
| `js/seed.js` | Estado inicial **vazio**: categorias, contas fixas, cartões e contas com os nomes de coluna da planilha, sem valores |
| `js/ui.js` | `html`/`raw`/`esc` (HTML seguro), ícones, campos, `openForm`, `confirmDialog`, `toast` |
| `js/charts.js` | Gráficos em SVG (barras agrupadas, linha), tooltips e `niceStep` |
| `js/views/*.js` | Uma tela por arquivo, cada uma exporta `{ render(), mount(root) }`: resumo, lancamentos, fixos, cartoes, guardado, metas, devedores, ajustes, e `sheet.js` (tabela mensal compartilhada por Fixos e Cartões) |
| `sw.js` | Service worker: navegação com rede primeiro, arquivos com cache primeiro e atualização por trás. **Suba `VERSION` a cada mudança de arquivo** |
| `icons/`, `fonts/` | Ícones do PWA (⌘ + "LF") e JetBrains Mono com licença OFL |
| `docs/ARQUITETURA.md` | Arquitetura alvo |

## Visual

- Identidade do lucasemanuel.com.br: temas **Claro / Escuro / Sistema** (`lcs-finance:theme`), escuro `--bg #08070b` com
  amarelo `--accent #ffbb00`, claro creme `#faf7f0` com ferrugem `#a63a1e`. Layout `.paper-page` (design do `/setup`),
  listas com marcador ◆, busca "Buscar… Ctrl K".
- Fontes: Verdana (texto e títulos de página), Times New Roman (títulos de seção e modais), JetBrains Mono (rótulos,
  valores e código, servida de `fonts/`). Nada carregado de outro domínio.
- Gráficos: entradas `--in` (azul) e saídas `--out` (âmbar no escuro, ferrugem no claro), paleta validada nos dois temas.
- **Nunca cor fixa em componente:** use as variáveis, senão quebra num dos temas.
- Logo: quadrado arredondado com ⌘ no destaque + "LCS ◆ Finance". Ícone do app: ⌘ sobre "LF" (o Lucas vai rever depois).

## Padrões de código

- **Dinheiro em centavos (inteiro)**, sempre. Formatação só na exibição (`pt-BR`, `BRL`).
- HTML só pelo `html` tagged template (escapa tudo); `raw()` apenas para HTML gerado pelo próprio código. Nada de
  `innerHTML` com texto do usuário ou da IA.
- `store.commit(fn)` → grava → avisa os ouvintes → a tela redesenha mantendo a rolagem. Ouvintes ficam em elementos de cada
  renderização, nunca no `#view` (senão duplicam).
- Cadastros (Ajustes): arquivar esconde o item das telas, mas a coluna continua aparecendo nos anos em que tem valor
  (`visibleCols`). Excluir avisa quantos registros vão junto; categoria em uso pede para onde mover os lançamentos.
- Metas: aporte e retirada não viram lançamento (o dinheiro continua sendo do usuário). Meta ligada a uma conta usa o
  último saldo do Guardado, e cada conta serve a uma meta só, para não contar o mesmo dinheiro duas vezes.
- Atalhos: `R` `L` `F` `C` `G` `M` `D` `A` (seções), `N` (novo lançamento), `/` e `Ctrl K` (paleta); ignorados enquanto se
  digita, com `preventDefault`.
- **CSP no `index.html`** (meta): nada de `<script>` ou `<style>` inline, `style=""` nem `on*=""`. Alterar `.style.x` pelo
  JavaScript é permitido. Ao migrar para o Cloudflare, o CSP vai para o `_headers` (ver ARQUITETURA.md, Segurança).
- Toda leitura e escrita no `localStorage` em `try/catch`.

## Preferências do Lucas

- Respostas e documentação em pt-BR, frases curtas, sem jargão desnecessário.
- Um passo por vez: organizar, decidir, depois executar.
- **Corrigir nomes de produtos e serviços** e avisar o que foi corrigido.
- Não publicar funcionalidade vazia ("Em breve").
- Repositório público por enquanto; a ideia é fechá-lo e ter um painel para liberar acesso (ou vender).

## Fluxo de trabalho

- **Desde 10/12/2026 (item 2):** fluxo do site, descrito em [CONTRIBUTING.md](CONTRIBUTING.md). `develop` é a branch
  padrão; `main` é a produção (o GitHub Pages publica a `main`). As duas são protegidas por um ruleset (sem push direto,
  sem force push, sem exclusão; só PR, com merge ou squash). Trabalho: branch a partir da `develop` → PR para a `develop`
  com **squash**. Release: PR `develop` → `main` com **merge commit** (nunca squash). **Nunca faça push direto nem
  merge:** envie a branch e deixe o Lucas abrir, revisar e mergear o PR. Sem o `gh`, passe o link de criação do PR
  (`https://github.com/LucasE616/LCS-Finance/compare/develop...<branch>?expand=1`).
- Até o item 4 (Cloudflare Pages) não há preview por branch: teste localmente antes do PR.
- Conventional Commits em pt-BR (`feat(cartoes): limite por cartão`). Mensagens com aspas: escreva num arquivo e use
  `git commit -F arquivo`.
- Windows, PowerShell 5.1 e Git Bash. O `gh` CLI não está instalado; o Git usa o Git Credential Manager.
- **Servidor local:** `python -m http.server 4180 -d LCS-Finance` (config `prototipo` em `../.claude/launch.json`, fora do
  repositório). Para testar sem cache velho: `fetch(arquivo, {cache: 'reload'})` nos módulos, desregistrar o service
  worker e apagar os caches antes de recarregar.
- **Conferir o deploy:** `curl -s "https://lucase616.github.io/LCS-Finance/?t=aleatorio"` até o conteúdo novo aparecer.
- Testes de interface no painel de navegador do app (Claude Browser), em 1366×768 e 375×812, nos dois temas, sem erros
  no console. Limpar o `localStorage` de teste no fim.

## Pendências abertas

- Decisões de arquitetura: todas tomadas em 10/12/2026 (front-end em Preact, banco no Supabase, subdomínio
  `finance.lucasemanuel.com.br`, repositório público até o item 18, licença proprietária, modelo de perfis). Integrações
  com bancos adiadas.
- Ícone do app: o Lucas vai trocar depois.
- IA: o Lucas cria a chave no Google AI Studio quando chegar o item de IA.

## Histórico resumido

1. MVP local em FastAPI + React + PostgreSQL (fora do GitHub), descontinuado como base.
2. Protótipo estático no GitHub Pages com as abas da planilha (Resumo, Lançamentos, Fixos, Cartões, Guardado, Devedores),
   PWA e identidade do lucasemanuel.com.br (`64ca50f`).
3. Nome "LCS Finance", dados zerados, logo ⌘ e ícone "LF" (`5488717`, `8258525`).
4. Tela Ajustes: painel de cadastros (categorias, contas fixas, cartões, bancos, pessoas), preferências e dados (`a72b889`).
5. 09/12/2026: arquitetura alvo, roadmap e documentação do projeto (este arquivo); no mesmo dia, Open Finance pelo
   Meu Pluggy (Fase 5b do roadmap), perfis PF/PJ com compartilhamento (Fase 4b) e bancos PJ (item 34).
6. 10/12/2026: decisões de arquitetura fechadas (item 1): Preact + Vite, Supabase, subdomínio, repositório público até o
   item 18, licença proprietária, modelo de perfis confirmado; integrações com bancos adiadas.
7. 31/12/2026: tela Metas no protótipo (item 25).
