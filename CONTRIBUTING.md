# Como contribuir

O LCS Finance é um projeto pessoal do Lucas Emanuel, mas segue o fluxo de um time, igual ao do
[lucasemanuel.com.br](https://github.com/LucasE616/lucasemanuel.com.br). Planos em [ROADMAP.md](ROADMAP.md) e arquitetura
em [docs/ARQUITETURA.md](docs/ARQUITETURA.md).

> **Desde 10/12/2026:** `develop` é a branch padrão, e a `main` e a `develop` são protegidas por um ruleset. Até o item 4
> do roadmap (Cloudflare Pages) não há preview por PR: a produção é o GitHub Pages, que publica a `main`.

> **Licença:** o código é proprietário (ver [LICENSE](LICENSE)). Contribuições externas só com acordo prévio com o
> titular.

## Branches e ambientes

| Branch | Ambiente | Recebe |
|---|---|---|
| `main` | Produção | Só PRs de **release** (vindos da `develop`) e de **hotfix** |
| `develop` (padrão) | Homologação | PRs de trabalho do dia a dia |
| `feature/*`, `fix/*`, `docs/*`, `refactor/*`, `chore/*` | Preview do PR (Cloudflare Pages, a partir do item 4) | Commits de trabalho |
| `hotfix/*` | Preview do PR | Correção urgente feita a partir da `main` |

```
feature/*, fix/* ──PR (squash)──► develop ──PR de release (merge commit)──► main
hotfix/*  ──PR (squash)──► main ──PR de volta (merge commit)──► develop
```

## Fluxo do dia a dia

1. Um item do roadmap por branch: `git switch develop`, `git pull`, `git switch -c feature/nome-curto`.
2. Commits pequenos no padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/), em pt-BR:
   ```
   feat(cartoes): uso do limite por cartão
   fix(fixos): previsão não sobrescreve valor pago
   docs: atualiza a arquitetura
   ```
   Tipos: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `perf`.
3. `git push -u origin feature/nome-curto` e PR para a `develop`, com o template preenchido.
4. Teste o preview, revise a aba **Files changed** e faça **Squash and merge**.

## Release e hotfix

- **Release:** PR com base `main` e compare `develop`, título `release: <resumo>`, **Create a merge commit** (nunca squash).
- **Hotfix:** branch a partir da `main` → PR para a `main` (squash) → PR `main` → `develop` com merge commit.

## Rodar localmente

```bash
python -m http.server 4180 -d .   # protótipo atual
```

Abra http://localhost:4180. Ao mudar arquivos do app, suba `VERSION` em `sw.js`. Depois da Fase 3, os comandos passam a
ser `npm install`, `npm run dev` e `npm test`.

## Regras que valem para todo PR

- **Dados reais nunca entram:** nada da planilha pessoal, de extratos, exportações ou dumps. Exemplos são fictícios.
- **Segredos nunca entram:** chaves ficam no Cloudflare ou no `.dev.vars` local (no `.gitignore`).
- **CSP:** nada de script ou estilo inline (`<script>`, `<style>`, `style=""`, `onclick=""`). Recurso de outro domínio exige
  atualizar o CSP no mesmo PR; o console não pode mostrar `Refused to`.
- **HTML seguro:** texto do usuário ou da IA só com escape (`html` template) ou `textContent`.
- **Dinheiro em centavos** e testes para qualquer regra de cálculo.
- **Banco (a partir da Fase 4):** toda tabela de dados com `space_id` (perfil) e RLS por participação, e os testes de acesso cruzado passando.
- **Acessibilidade e temas:** teclado, `aria-*` e `prefers-reduced-motion` funcionando; testar no claro e no escuro, no
  computador e no celular.
- **Roadmap:** o PR que conclui um item atualiza o status no `ROADMAP.md` (e no `CLAUDE.md`, se mudar uma regra).
