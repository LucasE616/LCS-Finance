# Roadmap

Do protótipo ao sistema multiusuário, com perfis (PF e PJ), IA e Open Finance, **um item por vez**, cada um no seu PR. Esforço: **baixo**, **médio** ou
**alto**. Arquitetura e motivos de cada escolha: [docs/ARQUITETURA.md](docs/ARQUITETURA.md).

Status: ⬜ a fazer · 🟡 em andamento · ✅ feito · ↪ incorporado a outro item · ⏸ arquivado · 🔍 possibilidade a analisar

## Fase 0 — Protótipo e organização

1. ✅ **Organização do projeto** (baixo). Feito em 09–10/12/2026: `CLAUDE.md`, este roadmap, `docs/ARQUITETURA.md`,
   `CONTRIBUTING.md`, `SECURITY.md`, template de PR e `CODEOWNERS`. Decisões: front-end em Preact + Vite, banco no
   Supabase, subdomínio `finance.lucasemanuel.com.br`, repositório público até o item 18 (sem GitHub Pro), **licença
   proprietária** (o código até o commit `f7200f3` continua MIT), modelo de perfis login × perfil × papel e integrações
   com bancos adiadas.

## Fase 1 — Higiene da conta e do repositório

2. ✅ **Fluxo com `develop` e proteção das branches** (baixo). Feito em 10/12/2026: `develop` criada a partir da `main` e
   definida como padrão; ruleset na `main` e na `develop` (sem exclusão, sem force push, só PR, com merge ou squash, sem
   aprovação obrigatória porque o Lucas é o único revisor); exclusão automática das branches depois do merge. Enquanto o
   repositório for público, o ruleset é grátis.
3. ⬜ **Segurança da conta e do repositório** (baixo). 2FA no GitHub, e-mail noreply nos commits, Dependabot, varredura
   de segredos (secret scanning + push protection) e relato privado de vulnerabilidades.

## Fase 2 — Hospedagem no Cloudflare

4. ⬜ **Cloudflare Pages** (baixo). Projeto `lcs-finance` ligado ao GitHub, produção na `main`, `develop` e previews por PR
   em `*.lcs-finance.pages.dev`. Despublicar o GitHub Pages depois (ele não serve repositório privado no plano grátis).
5. ⬜ **Cabeçalhos de segurança** (baixo). `_headers` com CSP (o mesmo do meta de hoje), HSTS curto, `X-Frame-Options`,
   `nosniff`, `Referrer-Policy`, `Permissions-Policy` e `noindex` fora da produção. Documentos internos (`*.md`, `docs/`)
   fora da pasta publicada.

## Fase 3 — TypeScript e Node.js

6. ⬜ **Base em TypeScript com Preact** (médio). `package.json` com workspaces, Node LTS, TypeScript `strict`, ESLint e
   Prettier, Vite com Preact, `@preact/signals`, `preact-iso` e `vite-plugin-pwa`. Protótipo migrado para `apps/web/` como
   componentes, sem mudar o visual nem o comportamento.
7. ⬜ **Regras de negócio em `packages/core`** (médio). Dinheiro em centavos, mês de referência, fatura por dia de
   fechamento, parcelas e recorrências, totais por categoria, com testes no Vitest (portando o que o MVP local já tinha).
8. ⬜ **CI no GitHub Actions** (baixo). Lint, tipos, testes e build em todo PR; o PR só entra com tudo verde.

## Fase 4 — Banco de dados e login

9. ⬜ **Projeto no Supabase e esquema** (médio). Migrações SQL versionadas em `supabase/`, tabelas do modelo da arquitetura
   já com **perfis** (`spaces`, `space_members` e `space_id` em todos os dados), **RLS em todas** e testes de acesso
   cruzado entre logins e papéis.
10. ⬜ **Login por convite** (médio). Supabase Auth com cadastro público desligado, tabela `app_users` (papel e status),
    tela de entrar e sair, sessão no PWA.
    - **Cloudflare Turnstile** (decidido em 10/12/2026, no lugar do reCAPTCHA, que o Supabase Auth não aceita) no login,
      no "esqueci a senha" e no link de acesso: proteção do Supabase ligada no painel e `captchaToken` nas chamadas.
      Chaves de teste do Turnstile nos previews e no ambiente local, senão os logins de teste falham.
    - Domínio do Turnstile (`challenges.cloudflare.com`) liberado no CSP (`script-src` e `frame-src`) só para a tela de
      login, no mesmo PR, testado sem `Refused to` no console.
    - Regra grátis de limite de pedidos (rate limiting) no Cloudflare para `/api/*`.
11. ⬜ **Dados no banco** (alto). As telas passam a ler e gravar no Supabase; cache local para abrir offline e sincronizar
    na volta; importação do JSON exportado pelo protótipo.
12. ⬜ **Manter o banco acordado e backups** (baixo). Cron Trigger do Cloudflare fazendo uma consulta leve a cada poucos
    dias (o Supabase grátis pausa após uma semana parado); `pg_dump` criptografado no GitHub Actions para o R2 ou a Oracle,
    com teste de restauração.

## Fase 5 — IA

13. ⬜ **API de IA com o Gemini grátis** (médio). Function `/api/ia/*` em Hono, interface `IaProvider`, Gemini como primeiro
    provedor, chave como segredo `GEMINI_API_KEY`, modelo em `GEMINI_MODEL`, limites de tamanho e de pedidos, recusa de
    outras origens, resposta em texto puro, contagem de uso por dia (`ai_usage`).
14. ⬜ **Primeiros usos da IA** (médio). Sugerir categoria de um lançamento, resumo do mês em linguagem natural e perguntas
    sobre os próprios gastos, sempre com dados agregados e mínimos. Aviso de privacidade e consentimento na primeira vez.
15. ⬜ **Outros provedores e chave própria** (médio). Configuração do provedor por usuário (OpenAI, Anthropic, outros por
    API), com a chave do usuário guardada criptografada no servidor.

## Fase 4b — Perfis

30. ⬜ **Vários perfis por login** (médio). Criar, renomear, arquivar e trocar de perfil no cabeçalho e na paleta; cada
    perfil com os próprios cadastros e dados. Perfil gerenciado para controlar a conta de alguém sem login. Ver
    "Perfis" na arquitetura.
31. ⬜ **Compartilhar perfil** (médio). Convidar outro login como `editor` ou `leitor`, remover membro, transferir o
    perfil para outro dono.
32. ⬜ **Perfil PJ** (médio). Tipo `pj` com CNPJ opcional, categorias iniciais de empresa (impostos, fornecedores,
    pró-labore, serviços) e transferências entre perfis (pró-labore, distribuição de lucros, reembolso).
33. ⬜ **Visão consolidada e etiquetas** (baixo a médio). Resumo somando os perfis escolhidos, sem contar transferências
    entre eles; etiquetas nos lançamentos para separar gastos dentro do mesmo perfil.

## Fase 5b — Open Finance

> **Integrações com bancos adiadas em 10/12/2026** (itens 27, 28, 29 e 34), a pedido do Lucas. O plano continua na
> arquitetura para quando voltar. A importação de OFX/CSV (item 26) não depende de agregador e segue na ordem.

26. ⬜ **Importar extrato OFX/CSV e conciliação** (médio). Base comum para o Open Finance: tabela `bank_transactions`
    com id externo (sem duplicar), tela de revisão que casa com os lançamentos, sugere categoria e identifica faturas e
    contas fixas pagas. Grátis para todos os usuários. ↪ incorpora o item 24.
27. ⏸ **Open Finance pelo Meu Pluggy** (adiado) (médio). `BankSyncProvider` com o `PluggyProvider`, conexão autorizada no app
    do banco, credenciais como segredos do Cloudflare, sincronização diária pelo Cron Trigger, aviso de consentimento
    vencendo (12 meses). Só as contas do próprio Lucas (até 5 conexões, plano gratuito para uso pessoal).
34. ⏸ **Bancos PJ** (adiado) (médio). Contas de empresa ligadas ao perfil `pj`: pela Pluggy, se o Meu Pluggy aceitar CNPJ
    (confirmar com o suporte); senão, pela API própria do banco (ex.: Inter Empresas, com certificado mTLS) como mais
    um `BankSyncProvider`, ou por OFX/CSV (item 26).
28. ⏸ **Saldos automáticos no Guardado** (adiado, depende do item 27) (baixo). Os saldos das contas conectadas viram uma posição no Guardado.
29. ⏸ **Open Finance para outros usuários** (adiado) (alto). Plano pago de agregador (Pluggy, Belvo ou outro), só com a venda
    (Fase 7) e com o custo coberto pelo plano do usuário.

## Fase 6 — Painel administrativo e outros usuários

16. ⬜ **Painel de administração** (médio). Área só para `admin`: convidar, liberar, suspender e remover contas, ver uso
    (inclusive da IA). A tela Ajustes continua sendo a configuração de cada usuário.
17. ⬜ **LGPD** (médio). Política de privacidade e termos, exportar os próprios dados e excluir a conta. Obrigatório antes
    do primeiro usuário de fora.
18. ⬜ **Repositório privado** (baixo). Decidido em 10/12/2026: o repositório **fica público durante a construção**
    (proteção das branches, bloqueio de chaves vazadas, CodeQL e relato privado de falhas só são grátis em repositório
    público) e **fecha antes do primeiro usuário de fora**, sem GitHub Pro. Nunca antes do item 4 (o GitHub Pages grátis
    não publica repositório privado). Ao fechar:
    - varrer o histórico com o **gitleaks** e colocá-lo no CI e num hook local (no lugar do push protection);
    - **Semgrep** no CI (no lugar do CodeQL);
    - hook local que recusa push direto na `main` (os rulesets deixam de valer; o fluxo por PR segue por disciplina);
    - `SECURITY.md` com outro meio de contato (o relato privado do GitHub é só de repositório público);
    - CI enxuto (2.000 minutos por mês no privado).
19. ⬜ **Subdomínio `finance.lucasemanuel.com.br`** (baixo). Decidido em 10/12/2026: domínio personalizado no projeto
    `lcs-finance` do Pages, logo depois do item 4 (o Cloudflare cria o CNAME e o certificado). Nada muda no repositório
    nem no projeto do site. Domínio próprio no Registro.br só se houver venda.

## Fase 7 — Venda (futuro)

20. 🔍 **Planos e pagamento** (alto). Planos no perfil, webhook do Mercado Pago ou do Stripe numa Function, período de
    teste. Só quando houver interessados; nenhum dos dois cobra para ficar parado.
21. 🔍 **Plano B de infraestrutura** (médio). API em Node (Hono) e/ou Postgres numa VM Always Free da Oracle, se os limites
    do Cloudflare ou do Supabase apertarem.

## Funcionalidades do app (a qualquer momento, depois da Fase 3)

22. ⬜ **Parcelamentos no cartão** (médio). Compra parcelada gera as parcelas nas faturas seguintes.
23. ⬜ **Orçamento por categoria** (médio). Meta mensal por categoria com alerta ao passar.
24. ↪ **Importar extrato**. Incorporado ao item 26.
25. ✅ **Metas de economia** (baixo). Feito em 31/12/2026, ainda no protótipo: tela Metas (atalho M) com valor, prazo
    opcional, quanto falta e quanto guardar por mês. O progresso vem de aportes ou do último saldo de uma conta do
    Guardado (uma conta por meta). As três metas abertas mais próximas aparecem no Resumo.

## Ordem sugerida

1 → 2 → 3 → 4 → 19 → 5 → 6 → 7 → 8 → 9 → 10 → 11 → 30 → 12 → 13 → 14 → 26 → 32 → 31 → 33 → 16 → 17 → 18.
Os itens 15 e 20 a 23 entram quando fizer sentido. Os itens 27, 28, 29 e 34 (integrações com bancos) estão adiados.
