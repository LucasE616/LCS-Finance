# Arquitetura — LCS Finance

Análise feita em 09/12/2026, com o protótipo estático (`main`, commit `a72b889`) no ar no GitHub Pages.
Objetivo: sair do protótipo para um sistema **multiusuário, seguro e com IA**, **sem custo inicial** (no máximo o
domínio no Registro.br), em **TypeScript com Node.js**, que um dia possa ficar **privado** e ser **liberado ou vendido**
para outras pessoas.

> Os limites dos planos gratuitos mudam com o tempo. Os números abaixo são os conhecidos em 12/2026:
> **confira na página de preços de cada serviço antes de depender deles.**

Status das decisões: ✅ decidido · 🟡 recomendado, falta o Lucas confirmar · 🔍 em análise

---

## Princípios

1. **Custo zero para começar.** Só planos gratuitos sem cobrança automática. O único gasto previsto é o domínio
   (opcional; até lá, o endereço `*.pages.dev` é grátis).
2. **Mesmas regras de segurança e de processo do lucasemanuel.com.br** (ver [Segurança](#segurança) e
   [CONTRIBUTING.md](../CONTRIBUTING.md)).
3. **Multiusuário e multiperfil desde o banco**, mesmo enquanto só o Lucas usa: cada registro pertence a um **perfil**
   (espaço financeiro), cada login acessa só os perfis de que é membro, e o banco recusa o resto (RLS). Liberar para
   outras pessoas, separar gastos ou cuidar da conta de alguém depois não exige refazer o modelo.
4. **Portável:** o código da API não fica preso a um provedor. Se um plano gratuito acabar ou apertar, a troca é de
   hospedagem, não de código.
5. **Um passo por vez:** cada item do [ROADMAP.md](../ROADMAP.md) vira um PR próprio.

---

## Visão geral (alvo)

```
                        ┌──────────────────────────── Cloudflare (grátis) ─────────────────────────────┐
 Navegador / PWA        │  Pages: arquivos estáticos + _headers (CSP, HSTS...)                         │
 (TypeScript, offline)  │  Pages Functions /api/* (TypeScript + Hono)                                  │
        │               │    ├─ /api/ia/*      → provedor de IA (Gemini primeiro; chave só aqui)       │
        │  HTTPS        │    ├─ /api/admin/*   → convites e acessos (usa a service key do Supabase)    │
        ├──────────────►│    ├─ /api/bancos/*  → Open Finance via agregador (Pluggy; chave só aqui)    │
        │               │    └─ (futuro) webhooks de pagamento                                         │
        │               │  Cron Trigger: mantém o Supabase acordado e sincroniza os bancos 1x/dia      │
        │               └───────────────────────────────────────────────────────────────────────────────┘
        │  supabase-js (chave pública + sessão do usuário)
        ▼
 Supabase (grátis): Auth + PostgreSQL com RLS (cada linha só para os membros do perfil)
        ▲
        │  pg_dump agendado, criptografado
 GitHub Actions (cron) ──► Cloudflare R2 ou Oracle Object Storage (backups)
```

- **Leituras e escritas comuns** (lançamentos, cartões, contas...) vão direto do navegador ao Supabase, com a sessão do
  usuário. Quem garante que ninguém lê dado alheio é o **RLS do Postgres**, não o front-end.
- **A API própria (Functions)** fica só para o que precisa de segredo ou de regra no servidor: IA, administração de
  usuários e, no futuro, cobrança. Isso economiza a cota de requisições e reduz o código de servidor.
- **O app continua funcionando offline** (PWA, como hoje) e sincroniza quando a conexão volta.

---

## Camada por camada

### Linguagem e ambiente — ✅ TypeScript + Node.js

- **TypeScript** em tudo (front, API, regras de negócio e testes), com `strict`. JavaScript só em arquivos de
  configuração que exigirem.
- **Node.js LTS** é o ambiente de desenvolvimento, build, testes e scripts (Vite, Vitest, wrangler, migrações).
- Em produção a API roda no runtime do Cloudflare (V8, com `nodejs_compat` para as APIs do Node mais usadas). A API usa o
  **Hono**, que roda igual no Cloudflare e no Node (`@hono/node-server`): mover para uma VM com Node (Oracle, plano B)
  é trocar o ponto de entrada, não reescrever.
- O MVP em Python (FastAPI) + React, que existe só na pasta local do Lucas, **não continua**. Ele serve de referência das
  regras já testadas (centavos, faturas, parcelas, recorrências), que serão portadas para `packages/core`.

### Front-end — ✅ Preact + Vite (decidido em 10/12/2026)

O roadmap traz muita interface (perfis, sincronização offline, conciliação bancária, convites, painel de administração).
Sem framework, o protótipo já tinha virado um mini-framework caseiro (template `html`, `store`, redesenho), que só
cresceria. O **Preact** (~4 KB) resolve isso com a API do React, sem o peso dele.

| Opção | Por que ficou de fora |
|---|---|
| TS sem framework | Estado, formulários e sincronização todos à mão |
| React | ~45 KB; pesado para um PWA que precisa abrir rápido no celular (o Preact usa a mesma API) |
| Svelte 5, SolidJS | Boas opções, mas sintaxe própria ou comunidade menor |
| Next.js, Remix, Angular, Astro | Renderização no servidor não ajuda um app atrás de login; Next.js descartado; Angular pesado; Astro é para conteúdo |

**Bibliotecas de apoio:**

| Para quê | Escolha |
|---|---|
| Estado | `@preact/signals` |
| Rotas | `preact-iso` (ou `wouter`) |
| Dados do servidor (cache, recarregar) | TanStack Query |
| Offline (IndexedDB) | Dexie, com sincronização própria |
| PWA | `vite-plugin-pwa` (Workbox) |
| Validação (front e API, esquemas compartilhados) | Zod |
| Banco | `supabase-js` com tipos gerados pela Supabase CLI |
| Testes | Vitest e `@testing-library/preact` (unidade), Playwright (ponta a ponta) |
| Gráficos | os SVG do protótipo, como componentes |

- **Sem ORM no front.** Drizzle ou Prisma se conectam ao banco como administrador e **passam por cima do RLS**: se
  entrarem, só na API e com cuidado.
- A migração (item 6) mantém o CSS, a identidade visual, os atalhos e a paleta `Ctrl K`, e reescreve as telas como
  componentes. JSX segue o CSP: nada de `style=""` no HTML gerado (usar classes; `.style.x` pelo JS continua permitido).

### Hospedagem do front e da API — ✅ Cloudflare Pages + Pages Functions

- **Por quê:** é o que o lucasemanuel.com.br já usa (mesmo fluxo, mesmos `_headers`, preview por PR), funciona com
  **repositório privado** no plano grátis e põe a API no **mesmo domínio** (sem CORS, CSP simples).
- **GitHub Pages não serve:** em conta gratuita ele **não publica repositório privado**. A troca para o Cloudflare é
  pré-requisito para fechar o repositório.
- Limites grátis conhecidos: builds mensais limitados (centenas), banda sem limite, Functions dentro da cota do Workers
  (100 mil requisições/dia, CPU curta por requisição). Sobra para uso pessoal e os primeiros usuários.

### Banco de dados — ✅ PostgreSQL no Supabase (decidido em 10/12/2026)

O PostgreSQL é viável e é a escolha recomendada: relacional (combina com lançamentos, faturas e parcelas), com
transações, `numeric`/inteiros para dinheiro e **Row Level Security** para separar usuários.

| Opção | Grátis | Prós | Contras |
|---|---|---|---|
| **Supabase** (escolhido) | 2 projetos, ~500 MB de banco, Auth com ~50 mil usuários/mês | Postgres + **Auth** + RLS + API prontos; migrações em SQL no repositório | **Pausa o projeto após ~7 dias sem uso** (resolvido com o Cron do Cloudflare); sem backup baixável no grátis (resolvido com o `pg_dump` agendado) |
| Neon | ~0,5 GB, suspende e acorda sozinho | Postgres puro, branches de banco | Sem Auth no mesmo pacote; mais peças para montar o login |
| Postgres numa VM da Oracle | Tudo que couber na VM | Controle total | Atualizações, segurança e backups por conta do Lucas; risco de a Oracle recuperar VM ociosa |
| Cloudflare D1 | 5 GB | Na mesma conta do Pages | SQLite, sem RLS nem Auth; serve para cache, não para o banco principal |
| Oracle Autonomous DB | 2 bancos de 20 GB | Bem generoso | É Oracle Database, não PostgreSQL |

### Login e acesso de outras pessoas — ✅ Supabase Auth

- E-mail e senha ou link mágico; **cadastro público desligado**: só entra quem for convidado.
- **Proteção contra robôs: Cloudflare Turnstile** (decidido em 10/12/2026) no login, no "esqueci a senha" e no link de
  acesso. Evita teste de senhas vazadas em massa e disparo de e-mails que esgotaria o limite baixo do Supabase grátis.
  - **Por que não o reCAPTCHA:** o Supabase Auth só aceita hCaptcha e Turnstile; o reCAPTCHA exigiria passar o login por
    uma API própria, é grátis só até 10 mil verificações por mês e envia dados do visitante ao Google (LGPD).
  - O Turnstile é grátis, quase sempre invisível, sem cookies de rastreamento e fica na mesma conta do Cloudflare.
  - Com a proteção ligada, **todo** pedido de login exige token válido: previews e ambiente local usam as chaves de teste
    do Turnstile. Chamadas com a chave de serviço (painel de administração) não passam pelo captcha.
  - Entra na política de privacidade (item 17).
  - Não substitui o RLS, os limites da IA nem o limite de pedidos do Cloudflare.
- Tabela `app_users` com `role` (`admin` ou `user`) e `status` (`ativo`, `suspenso`, e no futuro o plano). O "perfil"
  que aparece na interface é outra coisa: o espaço financeiro (ver Perfis, abaixo).
- O **painel administrativo** (evolução da tela Ajustes) usa a rota `/api/admin/*`, a única com a chave de serviço do
  Supabase, para convidar, liberar e suspender contas.
- Venda (futuro): webhook do Mercado Pago ou Stripe chega numa Function, que atualiza o plano do login (`app_users`). Só quando
  houver venda; nenhum dos dois cobra para ficar parado.

### Perfis (espaços financeiros) — ✅ decidido em 10/12/2026

Pedido em 09/12/2026: separar gastos de alguma maneira e permitir que o mesmo login controle a conta de outra pessoa.
A resposta é separar **login** (quem entra) de **perfil** (o conjunto de dados financeiros).

- **Perfil** (`spaces`): nome, tipo (`pf` pessoal, `pj` empresa, `compartilhado`), documento opcional (CPF/CNPJ, só para
  identificar e casar com o banco), moeda, preferências. Categorias, contas, cartões, contas fixas, lançamentos,
  Guardado, Metas, Devedores e conexões bancárias pertencem a um perfil.
- **Membros** (`space_members`): ligam logins a perfis com um papel:
  | Papel | Pode |
  |---|---|
  | `dono` | tudo, inclusive convidar, remover membros, transferir ou excluir o perfil |
  | `editor` | lançar, editar e cadastrar |
  | `leitor` | só ver (por exemplo, o contador ou o cônjuge) |
- **Casos de uso cobertos:**
  - *Separar gastos:* um login com vários perfis (Pessoal, Casa, Empresa/MEI) e troca rápida no cabeçalho (e na paleta
    `Ctrl K`). Para uma separação leve dentro do mesmo perfil, **etiquetas** (`tags`) nos lançamentos.
  - *Controlar a conta de outra pessoa sem login dela* (pais, filhos): **perfil gerenciado**, criado pelo próprio login.
    Se a pessoa ganhar login depois, ela é convidada e o perfil pode ser transferido para ela.
  - *Conta de outra pessoa com login dela:* ela convida o Lucas como `editor` ou `leitor` do perfil.
  - *Casal ou família:* perfil `compartilhado` com dois ou mais `editor`.
- **Visão consolidada:** um resumo somando os perfis escolhidos (ex.: Pessoal + Casa), só leitura.
- **Transferências entre perfis** (pró-labore, distribuição de lucros, reembolso): dois lançamentos ligados, saída num
  perfil e entrada no outro, que não contam como gasto ou receita no consolidado.
- **RLS:** em todas as tabelas de dados, `space_id in (perfis de que auth.uid() é membro)`, e escrita só para `dono` e
  `editor`. Uma função `is_member(space_id, papel_minimo)` concentra a regra, com testes de acesso cruzado.
- **Venda (futuro):** o plano é do login (`app_users`) e limita quantos perfis ele pode ter e se pode ter perfil `pj`.
- **No protótipo de hoje** (`localStorage`), perfis poderiam virar chaves separadas por perfil; fica opcional, porque o
  modelo de verdade nasce com o banco.

### IA — ✅ provedor plugável, começando pelo Gemini grátis

- Interface única (`IaProvider`) na API, com o **Gemini** (plano gratuito do Google AI Studio) como primeiro provedor e
  espaço para outros por API (OpenAI, Anthropic, modelos locais) e para o usuário **trazer a própria chave**.
- Mesmo padrão do `functions/api/perguntar.js` do site: chave como segredo do Cloudflare (`GEMINI_API_KEY`), modelo
  configurável (`GEMINI_MODEL`), limite de tamanho, limite de pedidos por IP, recusa de outras origens, resposta em
  texto puro mostrada com `textContent`.
- **Cuidado com o plano grátis do Gemini:** pelos termos dos serviços gratuitos, o Google **pode usar o que é enviado
  para melhorar os produtos dele, com revisão humana**. Para dados financeiros isso exige:
  1. **Só os dados do próprio Lucas** no plano grátis, com consentimento explícito na tela (aviso na primeira vez,
     como o `ask` do terminal do site).
  2. **Mínimo de dados:** totais e categorias agregados; nunca nomes de pessoas (Devedores), OBS ou descrições livres
     sem filtro.
  3. **Para outros usuários:** IA só com plano pago do provedor ou com a chave do próprio usuário, e citada na política
     de privacidade (LGPD).
- Os limites do plano grátis (pedidos por minuto e por dia) variam por modelo: o app mostra uma mensagem clara quando
  o limite acaba, sem travar o resto.

### Open Finance — ⏸ adiado em 10/12/2026 (plano guardado para quando voltar)

O Lucas decidiu deixar a integração com a Pluggy e com os bancos para depois. O que segue é o plano para quando o
assunto voltar; a importação de OFX/CSV (item 26) não depende dele.

Pesquisa de 09/12/2026. **Confirme os termos e limites no site da Pluggy antes de implementar.**

- **Acesso direto não é viável:** para receber dados do Open Finance Brasil é preciso ser instituição autorizada pelo
  Banco Central (receptora de dados), com capital mínimo e exigências regulatórias. Um projeto pessoal usa um
  **agregador** (Pluggy, Belvo e outros), que já é participante ou parceiro autorizado.
- **Custo zero só para os dados do próprio Lucas:** o **Meu Pluggy** (meu.pluggy.ai) é gratuito para uso pessoal, com API,
  até **5 conexões** do **mesmo titular**. Atualiza os bancos **uma vez por dia** (sem forçar), e o consentimento do Open
  Finance vale **12 meses** (depois, renovar no próprio Meu Pluggy). Uso comercial e contas de terceiros exigem plano pago.
- **Para outros usuários ou venda:** plano pago de agregador. Os preços não são públicos na maioria dos casos; fontes
  secundárias falam em algumas centenas a alguns milhares de reais por mês. Por isso fica fora do custo zero e só entra
  junto com a venda (Fase 7), pago pela receita.
- **Alternativa grátis para todos:** importar o extrato em **OFX ou CSV** que o próprio banco gera (item 24 do roadmap).
  Mesmo fluxo de revisão e categorização, sem agregador.

**Como entra no sistema:**

- Interface `BankSyncProvider` na API (como a da IA): `PluggyProvider` primeiro, `OfxImportProvider` como plano grátis
  universal, espaço para outro agregador.
- A conexão com o banco é autorizada **no site ou app do próprio banco** (fluxo do Open Finance). O LCS Finance **nunca
  pede nem guarda senha de banco**; guarda só o identificador da conexão (`item id`) do agregador.
- Credenciais do agregador (`PLUGGY_CLIENT_ID`, `PLUGGY_CLIENT_SECRET`) só como segredos do Cloudflare.
- O Cron Trigger busca as novidades uma vez por dia e grava em `bank_transactions` (dados brutos, com o id externo para
  não duplicar). O usuário **revisa** antes de virar lançamento: casa com o que já foi lançado à mão, sugere categoria
  (regras próprias primeiro; IA só com consentimento) e identifica faturas de cartão e contas fixas pagas.
- Saldos das contas podem alimentar o Guardado automaticamente.
- Cada conexão bancária pertence a um **perfil**: a conta PJ vai para o perfil `pj`, a pessoal para o `pf`.

**Bancos PJ (contas de empresa):**

- O Open Finance também cobre contas PJ, e a Pluggy tem conectores PJ (Inter Empresas, Banco do Brasil Empresas, Sicoob,
  Santander e outros). A autorização pede o usuário **master ou administrador** da empresa no banco, e alguns bancos
  exigem passos extras (QR code, computador já autorizado).
- **Não está confirmado se o Meu Pluggy grátis aceita conta com CNPJ** (ele exige contas do mesmo titular e proíbe uso
  comercial). Perguntar ao suporte da Pluggy antes do item 27. Se não aceitar, as opções sem custo para PJ são:
  1. **API própria do banco.** Exemplo: o **Inter Empresas** oferece API para contas PJ (extrato e saldo), criada no
     internet banking, com certificado **mTLS** e OAuth; o certificado vence em 1 ano. Confirmar no portal do Inter se
     há tarifa. Na arquitetura, vira mais um `BankSyncProvider` (`InterPjProvider`). O certificado fica como segredo;
     conferir se as Pages Functions aceitam certificado mTLS de cliente (senão, um Worker separado ou a VM da Oracle).
  2. **OFX/CSV** exportado pelo internet banking PJ (item 26).
- Para vender a outros usuários PJ, vale o mesmo do PF: agregador pago (item 29).
- **Dados bancários brutos nunca vão para a IA no plano grátis do Gemini:** só descrição curta e valor, quando o usuário
  pedir sugestão de categoria, ou nada (regras locais).

### Backups — 🟡 GitHub Actions + armazenamento grátis

- Um workflow agendado (diário ou semanal) roda `pg_dump`, **criptografa** o arquivo (chave fora do repositório) e envia
  para o **Cloudflare R2** (10 GB grátis) ou para o **Oracle Object Storage** (20 GB no Always Free).
- Teste de restauração periódico, num projeto Supabase separado.

### Oracle Cloud (Always Free) — 🔍 plano B, fora do caminho principal

- Generoso (VMs ARM, 200 GB de disco, Object Storage), mas pede cartão na verificação da conta, exige manutenção do
  servidor e pode recuperar VMs ociosas.
- Papel previsto: destino de backups e **plano B** para rodar a API em Node (Hono) e/ou o Postgres se os limites do
  Cloudflare ou do Supabase apertarem.

### Domínio — ✅ subdomínio do lucasemanuel.com.br (decidido em 10/12/2026)

- Endereço previsto: **`finance.lucasemanuel.com.br`** (o nome do subdomínio ainda pode mudar). Custo zero.
- **Como liga:** no item 4, o projeto `lcs-finance` do Cloudflare Pages recebe o domínio personalizado; como o DNS do
  lucasemanuel.com.br já está na mesma conta do Cloudflare, ele cria sozinho o CNAME `finance` →
  `lcs-finance.pages.dev` e emite o certificado. Até lá, `lcs-finance.pages.dev`.
- **Nada muda no site:** nenhum código no repositório do lucasemanuel.com.br (só, se quiser, uma linha na lista de
  registros DNS do CLAUDE.md de lá, por PR), nem no projeto `lucasemanuel` do Pages (`_headers`, CSP, build e deploys
  são de cada projeto). O HSTS do site não tem `includeSubDomains`; se ganhar, o app já é HTTPS. O site não usa cookies,
  e a sessão do Supabase fica no `localStorage`, separado por origem.
- **E-mail:** o SPF `-all` e o DMARC `p=reject` do domínio valem também para o subdomínio. Os convites do Supabase grátis
  saem do e-mail do próprio Supabase (limite baixo, suficiente para convites). Se um dia os e-mails saírem de
  `@finance.lucasemanuel.com.br`, criar os registros do provedor (SPF/DKIM) para o subdomínio.
- **Supabase Auth:** `https://finance.lucasemanuel.com.br` como Site URL e URL de retorno (item 10).
- **Venda (futuro):** um domínio próprio no Registro.br (cerca de R$ 40 por ano) pode ser somado ao projeto do Pages.
  Na troca, quem instalou o PWA reinstala e entra de novo; os dados ficam no Supabase.

---

## Custos

| Item | Custo |
|---|---|
| Cloudflare Pages, Functions, Cron, R2 (até 10 GB) | R$ 0 |
| Supabase (plano Free) | R$ 0 |
| Cloudflare Turnstile | R$ 0 |
| Gemini API (plano gratuito) | R$ 0 |
| Open Finance pelo Meu Pluggy (só contas do próprio Lucas, até 5 conexões) | R$ 0 |
| Open Finance para outros usuários (agregador pago) | Só na fase de venda; preço sob consulta |
| GitHub (repositório privado, Actions dentro da cota) | R$ 0 |
| Oracle Always Free (se usar) | R$ 0 (pede cartão só para verificar) |
| Subdomínio `finance.lucasemanuel.com.br` | R$ 0 |
| Domínio `.com.br` próprio (só se houver venda) | ~R$ 40/ano |

**Pontos de atenção com custo zero:**

- **Regras de proteção de branch (rulesets) em repositório privado exigem plano pago do GitHub.** Decisão: sem GitHub
  Pro. Enquanto o repositório for público, o fluxo `develop`/`main` fica protegido como no site; ao fechar (item 18),
  as regras passam a valer por disciplina, CI e hook local.
- O GitHub Actions em repositório privado tem cota mensal de minutos: CI enxuto e backups com pouca duração.
- Nenhum serviço deve ficar com cartão cadastrado para cobrança automática.

---

## Estrutura do repositório (alvo)

```
apps/web/            PWA em Preact + TypeScript (o protótipo atual migrado), build com Vite
functions/api/       Pages Functions (Hono): ia, admin
packages/core/       regras de negócio puras e testadas: dinheiro em centavos, faturas, parcelas, recorrências
supabase/            migrações SQL, políticas RLS e seed das categorias
docs/                ARQUITETURA.md e decisões
.github/             CI, template de PR, CODEOWNERS
```

Workspaces do npm (sem ferramenta extra). Até a migração (item 6 do roadmap), o protótipo continua na raiz.

---

## Modelo de dados (rascunho)

Dinheiro sempre em **centavos (inteiro)**; datas em `date`; todo registro de dados com `space_id` (perfil) e RLS
pela participação do login no perfil (`is_member`).

| Tabela | Vem de |
|---|---|
| `app_users` (papel no sistema, status, plano) | Login e painel administrativo |
| `spaces` (perfil: nome, tipo PF/PJ/compartilhado, documento opcional, preferências) | Troca de perfil e Ajustes → Preferências |
| `space_members` (login, perfil, papel: dono, editor, leitor) | Compartilhar perfil |
| `tags` e `transaction_tags` | Separação leve dentro do perfil |
| `transfers` (liga a saída de um perfil à entrada em outro) | Transferências entre perfis |
| `categories` | Ajustes → Categorias |
| `accounts` (bancos e contas, tipo) | Ajustes → Bancos e contas / Guardado |
| `cards` (fechamento, vencimento, limite) | Ajustes → Cartões |
| `bills` (contas fixas: categoria, vencimento, valor padrão) | Ajustes → Contas fixas |
| `bill_values` (mês, valor, previsto, pago) | Fixos |
| `invoices` (mês, cartão, valor, pago) | Cartões |
| `transactions` (data, tipo, valor, categoria, descrição, OBS) | Lançamentos |
| `snapshots` + `snapshot_values` | Guardado |
| `goals`, `goal_deposits` (valor, prazo, conta ligada opcional; aportes e retiradas) | Metas |
| `people`, `debts`, `debt_payments` | Devedores |
| `ai_usage` (contagem por usuário e dia) | Limite de uso da IA |
| `bank_connections` (agregador, id da conexão, conta ligada, validade do consentimento) | Open Finance |
| `bank_transactions` (dados brutos com id externo, status: novo, conciliado, ignorado) | Open Finance e importação OFX/CSV |

O JSON exportado pelo protótipo (rodapé → Exportar) será importável na primeira versão com banco.

---

## Segurança

Herdado do lucasemanuel.com.br (CLAUDE.md, CONTRIBUTING.md e `_headers` de lá):

- **CSP estrito** no `_headers`: só recursos do próprio domínio (mais o domínio do Supabase em `connect-src`). Única
  exceção prevista: `https://challenges.cloudflare.com` (Turnstile) em `script-src` e `frame-src`, só na tela de login.
  Proibido `<script>`/`<style>` inline, atributo `style=""` e `on*=""`. Recurso externo novo = CSP no mesmo PR, testado
  no preview (console sem `Refused to`).
- HSTS (começando curto), `X-Frame-Options: DENY`/`frame-ancestors 'none'`, `nosniff`, `Referrer-Policy`,
  `Permissions-Policy`, `noindex` fora da produção.
- **Segredos só no Cloudflare** (e `.dev.vars` local, no `.gitignore`); nunca no Git nem no front-end.
- Conteúdo vindo da IA ou do usuário sempre com `textContent` ou escapado.
- Fluxo por PR, `main` e `develop` protegidas, CODEOWNERS, SECURITY.md com relato privado, 2FA e e-mail noreply nos commits.

Específico do LCS Finance:

- **RLS ligado em todas as tabelas**, com testes automatizados de acesso cruzado: login sem participação não lê,
  `leitor` não grava, `editor` não convida nem exclui o perfil.
- A **chave de serviço do Supabase** só existe nas Functions; o front-end usa apenas a chave pública (anon), que sozinha
  não lê nada sem sessão.
- Validação de entrada nas Functions (tamanho, tipos, esquema) e limite de pedidos (memória da instância + regra de
  rate limiting do Cloudflare).
- Dependabot e varredura de segredos do GitHub ligados.
- **Open Finance:** nenhuma senha de banco no sistema; credenciais do agregador só no servidor; consentimento visível e
  revogável pelo usuário (desligar a conexão apaga o `item id` no agregador); dados brutos com RLS como o resto.
- **Dados reais nunca no repositório:** a planilha pessoal, exportações JSON e dumps ficam fora (`.gitignore`). Dados de
  exemplo, quando existirem, são fictícios.
- LGPD antes do primeiro usuário externo: política de privacidade, termos, exportar e excluir a conta.

---

## Decisões pendentes (para o Lucas)

1. ✅ Front-end: **Preact + Vite** (decidido em 10/12/2026).
2. ✅ Banco e login: **Supabase** (decidido em 10/12/2026).
3. ✅ Domínio: **subdomínio do lucasemanuel.com.br**, previsto `finance.lucasemanuel.com.br` (decidido em 10/12/2026).
4. ✅ Repositório: **público durante a construção**, fechado antes do primeiro usuário de fora (item 18), **sem GitHub
   Pro**, com gitleaks, Semgrep e hook local no lugar das proteções pagas. **Licença proprietária** desde 10/12/2026
   (o código até o commit `f7200f3` continua MIT).
5. ⏸ Open Finance e integrações com bancos: **adiados** (10/12/2026). Quando voltar: confirmar o Meu Pluggy, escolher os
   bancos (até 5) e perguntar à Pluggy se o plano grátis aceita conta PJ.
6. ✅ Perfis: modelo login × perfil × papel (dono, editor, leitor) confirmado em 10/12/2026. Um login pode ter as
   próprias finanças e as de um familiar (perfil gerenciado), e o modelo cobre separar gastos, perfil compartilhado e
   perfil de empresa. Define o esquema do item 9.
