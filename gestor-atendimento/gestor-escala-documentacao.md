# Gestor de Escala de Folgas — documentação de contexto

> **Snapshot de 04/12/2026.** Documento gerado a partir de toda a conversa de desenvolvimento com o Claude e de uma leitura do repositório nessa data. **O repositório é a fonte da verdade**: confira nele antes de assumir qualquer detalhe, principalmente nos itens marcados como *(verificar)*.

- Repositório: https://github.com/brunoneto1/escala-folga3
- Produção: https://brunoneto1-escala-folga3.brunoqueirozneto.workers.dev
- Pasta local usada no PC de casa: `escala-teste1` (no PC do trabalho: `escala-folga3.0\escala-folga3`). O nome da pasta **não** importa; vale o repositório.

---

## 1. Resumo

Sistema web para montar **escalas de folga mensais de uma loja**: cadastro de cargos, funcionários e tipos de folga, e um calendário (mês e tabela) para marcar quem folga em cada dia, com avisos de regras de negócio. Nasceu no Lovable, foi para o VS Code (agentes de IA: Codex e Copilot) e hoje roda em produção no Cloudflare Workers com banco no Supabase (projeto próprio do desenvolvedor).

- **Usuário final:** o demandante monta a escala **mensalmente**, sujeita a alterações a qualquer momento, e costuma montar a escala dos **domingos** à parte.
- **Estado:** em produção, **sem login** (acesso aberto a quem tiver o link). O login com Google é o próximo grande passo.
- **Norte do produto** (arquivo do Lovable em `.lovable/north-star`): "a equipe tem folgas justas e todo cargo continua coberto a cada dia".

## 2. Como trabalhar com o desenvolvedor

- **Idioma:** português do Brasil, linguagem simples. Tem pouco conhecimento de Supabase e Git e aprende no processo; explique o porquê dos passos.
- **Fluxo preferido:** o Claude **gera prompts prontos** para colar no agente de IA do VS Code (Codex/Copilot) e **não** código solto, a menos que peça. Quando pede "só sugestões", responda só com ideias.
- **Prompts pequenos e com escopo fechado.** Um prompt grande já fez o Codex "alucinar" e bagunçar o projeto (houve reversão de commit). Padrão que funciona:
  - listar os arquivos permitidos e proibir o resto ("se algo fora do escopo parecer precisar mudar, pare e pergunte");
  - terminar com `npm run lint`, `npx tsc --noEmit`, `npm test` e **`git diff --stat`** para conferir o que mudou;
  - **um commit a cada etapa que funcionar**, para poder voltar atrás.
- **Verificar em prints:** o desenvolvedor envia capturas de tela do localhost; peça print do resultado depois de cada etapa.
- **Windows/PowerShell:** use `npm.cmd` e `npx.cmd`.
- **Dois PCs** (trabalho e casa) → conflitos de Git já aconteceram (ver seção 11).
- Os limites de uso das ferramentas de IA já foram um problema (os tokens gratuitos do Codex acabaram em algum momento).

## 3. Stack e arquitetura

| Camada | Tecnologia |
|---|---|
| Framework | **TanStack Start** (React 19, SSR) + TanStack Router (rotas por arquivo) |
| Build | **Vite 8** + Nitro (preset `cloudflare-module`), via `@lovable.dev/vite-tanstack-config` |
| Linguagem | TypeScript |
| Estilo | **Tailwind v4** + **shadcn/ui** (Radix) + lucide-react + sonner (toasts) |
| Dados no cliente | **React Query** + `@supabase/supabase-js` (cliente do navegador) |
| Banco | **Supabase** (PostgreSQL) — projeto próprio, fora do Lovable Cloud |
| Hospedagem | **Cloudflare Workers** (plano gratuito), deploy pela CLI `wrangler` |
| Testes | Vitest |

**Arquitetura em camadas** (padrão a repetir em novos módulos):

1. **`src/services/`** — acesso ao Supabase (uma função por operação, mensagens de erro amigáveis em português, tratamento do erro `23505` de duplicidade).
2. **`src/rules/`** e **`src/lib/`** — lógica pura, sem React, **com testes** (regras de folga, jornada, domingos, nomes).
3. **`src/routes/`** e **`src/components/`** — telas. As rotas são finas; a página grande do calendário foi extraída para um componente reutilizável.

As leituras de dados acontecem no **navegador** (React Query + cliente Supabase). Por isso a segurança real tem que estar nas **políticas RLS do banco**, e não em guardas de rota.

O projeto contém arquivos de autenticação do scaffolding do Lovable (`src/integrations/supabase/auth-middleware.ts`, `auth-attacher.ts`, `client.server.ts`, `previewAuthStorage.ts`) que **o app ainda não usa**.

## 4. Estrutura do repositório (essencial)

```
src/
  routes/            __root.tsx, index.tsx, calendario.tsx, domingos.tsx,
                     funcionarios.tsx, cargos.tsx, tipos-folga.tsx
  components/
    AppLayout.tsx    sidebar recolhível + menu
    calendario/CalendarioPagina.tsx   (~1.270 linhas: calendário, tabela, diálogo, /domingos)
    ConfirmDialog.tsx, PageHeader.tsx
    ui/              componentes shadcn (inclui um time-picker próprio)
  services/          cargos.ts, funcionarios.ts, folgas.ts, tiposFolga.ts
  rules/             index.ts (regras), types.ts, rules.test.ts, README.md
  lib/               nomes.ts, cores.ts, jornada.ts, domingos.ts (+ testes), utils.ts
  integrations/supabase/   client.ts, types.ts (gerado) e arquivos de auth não usados
  styles.css         tema (tokens oklch) — ver cuidado na seção 11
drizzle/             schema.ts e migrations (DESATUALIZADOS, ver seção 5)
supabase/config.toml
.agents/, .archify/  skills de agente (archify) instaladas no repo
```

Menu lateral: Calendário, Domingos, Funcionários, Cargos, Tipos de folga.

## 5. Banco de dados (Supabase)

> **Atenção:** `drizzle/schema.ts` e as migrations do repositório só cobrem o começo (tabelas iniciais e `cargos.cor`). **As demais alterações foram feitas à mão no SQL Editor do Supabase e não estão registradas no repo.** O estado real do banco está no painel do Supabase e em `src/integrations/supabase/types.ts`.

| Tabela | Colunas principais |
|---|---|
| `cargos` | `id` (uuid), `nome` (único, sem diferenciar maiúsculas/espaços), **`cor`** (hex, padrão `#64748b`), `created_at` |
| `funcionarios` | `id`, `nome` (único), `cargo_id` → `cargos` (**ON DELETE RESTRICT**), `created_at`, **jornada:** `entrada`, `saida`, `intervalo_inicio`, `intervalo_fim` (tipo `time`, todos opcionais) + regra `funcionarios_jornada_valida`. A coluna antiga `cor` ainda existe, mas **não é mais usada** (a cor passou para o cargo). |
| `folgas` | `id`, `funcionario_id` → `funcionarios` (**ON DELETE CASCADE**), `data` (date), **`tipo_id`** → `tipos_folga` (opcional: vazio = folga comum; **RESTRICT**), `created_at`; **UNIQUE (funcionario_id, data)** |
| `tipos_folga` | `id`, `nome` (único), `sigla`, `created_at` |

Tipos já cadastrados pelo demandante (podem mudar): atestado (ATD), folga compensatória (COMP), folga de feriado (FF), folga extra (FE), folga semanal (F).

**RLS:** ativada em todas as tabelas, mas com políticas **abertas** (`USING (true)` para `anon` e `authenticated`). Qualquer pessoa com a URL do projeto e a chave publishable consegue ler e alterar tudo. **É o principal risco atual.**

*(verificar)* se o índice único da sigla em `tipos_folga` (`upper(btrim(sigla))`) foi criado; o código já valida a sigla duplicada, mas o banco pode não ter a trava.

## 6. Funcionalidades por tela

### Calendário (`/calendario`)
- Barra superior: navegação de mês, **Hoje**, campos **Máx. por cargo/dia** e **Máx. folgas/mês**, seletor **Calendário/Tabela**, botões **Mostrar cobertura** e **Mostrar jornada**.
- **Visão Calendário:** grade mensal com etiquetas de cada pessoa em folga (cor do cargo, prefixo com a sigla do tipo, quando há), contagem por dia e **legenda** de cargos e de tipos.
- **Visão Tabela:** funcionários nas linhas (agrupados por cargo) × dias nas colunas; cabeçalho e coluna de nomes **fixos (sticky)**; folga = **célula inteira pintada** na cor do cargo, com a sigla; **domingos destacados em `#dea12f`** (cabeçalho sólido, corpo suave); destaque do dia de hoje; **filtro por cargo** com chips; linhas compactas (~25 px) para caber na tela; bloco opcional de **cobertura por cargo**; coluna opcional de **jornada** *(verificar)*.
- **Diálogo do dia** (clicar em um dia ou célula): duas seções, **"De folga"** e **"Trabalhando"**, agrupadas por cargo e com contagem; busca por nome; seletor **"Tipo ao marcar"**; botão por pessoa para marcar/remover; selo de tipo **clicável** para trocar o tipo de uma folga existente (também em folgas comuns, "+ tipo").
- **Avisos de regras ao marcar** (alerta com **"Continuar mesmo assim"**; não bloqueia).

### Domingos (`/domingos`)
Mesma página do calendário em `modo="domingos"`: tabela **só com os domingos do mês** escolhido. Cada célula mostra **"Folga"** (ou o nome do tipo), **"Plantão"** ou **"Folga obrigatória"** (regra dos domingos); faixa de cada cargo com **"X de Y trabalhando"**; colunas de resumo ("folgas no mês" e "seguidos"). Clicar abre o mesmo diálogo. Planejamento mensal, sem horizonte longo.

### Funcionários (`/funcionarios`)
CRUD com nome, cargo e **jornada opcional** (entrada, início/fim do intervalo, saída, com um **time-picker próprio** no tema do sistema). Mostra a **carga diária** calculada e bloqueia jornada inválida. A lista tem coluna **Jornada** (formato compacto, ex.: `08:00–16:20 · Int. 13–14h`). Existe um prompt de restilização desta página (cabeçalho com ícone, linhas com barra lateral na cor do cargo, etiqueta de cargo em pílula) *(verificar se já foi aplicado)*.

### Cargos (`/cargos`)
CRUD; **cor do cargo escolhida em uma paleta de amostras**; lista dos funcionários de cada cargo; bloqueio de exclusão de cargo com funcionários.

### Tipos de folga (`/tipos-folga`)
CRUD com nome e sigla (sigla em maiúsculas, única); bloqueio de exclusão de tipo em uso.

## 7. Regras de negócio

Implementadas em `src/rules/index.ts` (funções puras + testes). **Decisão do desenvolvedor:** manter as regras como **avisos**, sem bloquear, para dar liberdade ao usuário. Todas contam qualquer tipo de folga.

**Avisadas ao marcar uma folga:**

| Regra | O que faz |
|---|---|
| Limite por cargo/dia | Máximo de pessoas do mesmo cargo de folga no mesmo dia (padrão **1**) |
| Máximo de folgas/mês | Por funcionário (padrão **4**) |
| Sem dias seguidos | Sem folga no dia anterior nem no seguinte |
| Uma folga por semana | Semana de domingo a sábado (`INICIO_SEMANA = 0`) |

**Regra dos domingos (só exibida em `/domingos`):** depois de **2 domingos seguidos trabalhados, o 3º é folga** (`domingosObrigatorios`). Dia sem folga cadastrada conta como "trabalhado". Existe `verificarEscala` (varre pendências), **não usada em nenhuma tela ainda**. *Ponto aberto:* o demandante precisa confirmar se a regra real é essa ou "no máximo 1 domingo seguido".

**Limitações e armadilhas conhecidas:**
- Os dois limites (cargo/dia e folgas/mês) ficam no **`localStorage` do navegador** (por PC/usuário, não compartilhados) e são **um número único para todos os cargos**.
- `DOMINGOS_A_PARTIR_DE` está **vazio**: sem histórico, quase todos os domingos aparecem como "Folga obrigatória". Definir como o primeiro mês de uso real (ex.: `"2026-12-01"`).
- Conflito matemático: com limite de **1 folga por cargo por dia**, a regra dos domingos é inviável em cargos grandes (ex.: 8 balconistas precisam de ~3 por domingo).
- Não existem: mínimo de pessoas por cargo, regras de férias, regras de carga semanal/intervalo (a jornada está cadastrada, mas nenhuma regra a usa), reavaliação das regras ao **remover** folga.
- Utilitários testados: `src/lib/jornada.ts` (validação, carga diária, formatação), `src/lib/domingos.ts`, `src/lib/nomes.ts`.

## 8. Design e tema

- **Tema escuro** em uso (`color-scheme: dark` em `:root`), definido por tokens `oklch` em `src/styles.css`. Fonte **Manrope**.
- **Paleta da marca (Pedpharma):** vinho `#8B1835` (primary), vinho escuro `#711326` (sidebar), laranja `#ea6109`, vermelho. **Dourado `#dea12f`** para domingos.
- **Regras de ouro do código visual:** usar **só tokens semânticos** (`bg-card`, `bg-muted`, `text-foreground`, `border-border`…), sem cores fixas de interface e sem `dark:`; sem gradientes; texto sobre a cor do cargo sempre com `textoSobreCor()` (`src/lib/cores.ts`); o vinho escuro **não** serve como cor de texto sobre fundo escuro.
- Padrões repetidos: etiqueta de cargo (pílula `rounded-md px-2 py-1 text-xs font-semibold` na cor do cargo), selos de tipo com borda tracejada, linhas suaves na tabela, hover com barra lateral na cor do cargo.

## 9. Ambientes, variáveis e deploy

**`.env` (não versionado)** — 6 variáveis, **todas públicas por natureza** (aparecem no JavaScript do site):

```
SUPABASE_PROJECT_ID=
SUPABASE_URL=
SUPABASE_PUBLISHABLE_KEY=
VITE_SUPABASE_PROJECT_ID=
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```

- O **build grava as `VITE_*` dentro do site**, então o build precisa acontecer onde existe o `.env`.
- **Nunca** colocar a **secret key** (`sb_secret_...`), a senha do banco ou `DATABASE_URL` no `.env` nem no Git. Se algum dia vazar, o remédio é **trocar a chave** no Supabase.
- O Client Secret do Google (login futuro) fica **só no painel do Supabase**.

**Desenvolvimento:** `npm.cmd run dev` (a porta aparece no terminal). Localhost e produção usam o **mesmo banco** (cuidado com dados de teste).

**Deploy (Cloudflare Workers):**

```
npm.cmd run build
npx.cmd wrangler deploy
```

- Conferir no build: o arquivo `styles-*.css` deve ter **dezenas de kB (~75+)**; se vier com ~10 kB, o CSS quebrou (ver seção 11).
- O nome do Worker (`brunoneto1-escala-folga3`) é gerado a partir do endereço do repositório (`git remote`), **não** do nome da pasta.
- Reversão: painel do Cloudflare → Worker → **Deployments** → voltar à versão anterior.
- Possível atalho: `"deploy": "npm run build && npx wrangler deploy"` em `package.json`.

**Supabase (plano gratuito):** o projeto **pausa após ~7 dias sem uso** e **não tem backup automático**; com dados reais, exportar periodicamente ou assinar o Pro.

## 10. Testes e qualidade

- `npm test` (Vitest): regras, jornada, domingos, nomes e um teste de roteamento.
- `npx tsc --noEmit`: havia **2 erros antigos** em `calendario.tsx` (linhas ~226–227, antes da extração para `CalendarioPagina.tsx`) *(verificar se ainda existem)*.
- `npm run lint` com ESLint + Prettier: reportava **~700 erros de formatação** em código legado do Lovable (linhas longas). Correção sugerida, **em um commit isolado**: `npx prettier --write src`. Se o lint ficar muito lento (já levou mais de 12 min), é porque varre `.agents/` (skills de agente): adicionar `.agents`, `.archify`, `.wrangler` e `referencias` à lista `ignores` de `eslint.config.js`.

## 11. Lições aprendidas (armadilhas reais deste projeto)

1. **`src/styles.css` — a linha do Tailwind precisa ser exatamente `@import "tailwindcss" source(none);` (sem espaço).** Um formatador a transformou em `source (none)` e o CSS do build caiu de ~75 kB para ~10 kB (site sem estilo). Evitar que o Prettier reformate esse arquivo (`.prettierignore`).
2. **Git entre dois PCs:** o `.gitignore` foi esvaziado por engano e acabaram versionados `.output/` (build), `.wrangler/`, `referencias/`, o `.env` e uma **cópia do projeto dentro do projeto** (`escala-folga3/`). Já foram removidos do Git (`git rm --cached`), e o `.gitignore` atual tem: `node_modules`, `.output`, `.wrangler/`, `.env`, `escala-folga3/`, `referencias/`.
   - Ainda versionados por engano: **2 arquivos em `.tanstack/tmp/`** *(verificar)*. Sugerido incluir `.tanstack` e `.env.*` (com exceção de `!.env.example`) no `.gitignore`.
   - Rotina segura: `git pull` ao começar, commit + push ao terminar; antes de um pull que remova arquivos, **copiar o `.env` para fora da pasta**.
3. O `.env` já foi commitado uma vez (histórico de 20/11, só com as 6 variáveis públicas acima — sem segredos). Decidiu-se não reescrever o histórico.
4. **`drizzle/schema.ts` está defasado** em relação ao banco real (ver seção 5).
5. **Agentes de IA:** sempre escopo fechado e `git diff --stat`; prompts longos geram bagunça.
6. O seletor de hora nativo (`<input type="time">`) não aceita o tema escuro; foi substituído por um **time-picker próprio** em `src/components/ui/time-picker.tsx`.

## 12. Pendências e ideias (roadmap)

**Prioridade alta**
- **Login com Google (Supabase Auth)** — plano acordado, ainda **não implementado**:
  - o login **não protege nada sozinho** (qualquer conta Google entra); a proteção é uma **lista de e-mails autorizados** (`usuarios_autorizados`, com papel admin/leitor) aplicada nas **políticas RLS** (`TO authenticated` + checagem do e-mail), no lugar do `USING (true)`; opcional: gancho `before-user-created` para recusar cadastros fora da lista;
  - Google Cloud: tela de consentimento + OAuth client (Web); **redirect URI = callback do Supabase** (`https://<id>.supabase.co/auth/v1/callback`); origens e URLs do app (Cloudflare e localhost) na lista de redirecionamentos do Supabase; erro clássico: `redirect_uri_mismatch`;
  - app: página `/login`, rota `/auth/callback`, guarda de rotas, botão **Sair**, mensagem para quem não está na lista;
  - **ordem para não se trancar fora:** configurar Google e Supabase → criar a tabela e inserir os e-mails (incluindo o do próprio desenvolvedor) → implementar o login **com as políticas ainda abertas** → testar com e sem e-mail autorizado → **só então** trocar as políticas (ter um SQL de reversão pronto);
  - decisões em aberto: quem entra, papéis (admin/leitor), URL final do app, quem administra a lista.

**Regras e dados**
- Limite de folgas **por cargo** e **salvo no banco** (hoje é global e fica no navegador); mínimo de pessoas por cargo.
- Definir `DOMINGOS_A_PARTIR_DE` e confirmar a regra dos domingos com o demandante.
- Painel de **pendências** usando `verificarEscala`; reavaliar regras ao remover folga.
- Regras de **férias** (não contam como domingo folgado), carga semanal/intervalo e **cobertura por horário** (a jornada já está cadastrada).
- Atualizar `drizzle/schema.ts`/migrations; remover a coluna `funcionarios.cor`.

**Interface**
- Marcar folga com **um clique na célula**, com "Desfazer"; modo **Semana**; **tela cheia**; impressão/exportação (PDF/imagem) da escala; layout em **cartões no celular** para Funcionários.
- Dados de teste ainda no banco: limpar antes de uso real.

## 13. Reaproveitamento para o gestor de atendimentos (novo projeto)

O novo sistema (registro dos atendimentos de **WhatsApp do e-commerce**: nome do cliente, telefone, data, motivo, valor da venda, número do pedido, observações e quem atendeu) tem a mesma forma de um CRUD com tabela, filtros e cadastros auxiliares. O que reaproveitar:

| Aqui | Lá |
|---|---|
| Padrão `services/` + rotas finas + `lib/` testado | Mesma organização (atendimentos, motivos) |
| `tipos_folga` (nome + sigla, bloqueio de exclusão em uso) | Tabela **`motivos`** (venda, dúvida, cancelamento, reclamação…), editável pelo usuário |
| Tabela estilizada, etiquetas coloridas, linhas suaves | Lista de atendimentos com motivo em pílula |
| Filtro por chips (cargo) | Filtro por motivo, atendente e período |
| Diálogo de cadastro/edição, `ConfirmDialog`, toasts | Idem |
| `lib/nomes.ts` (`limparNome`, `nomeDuplicado`), `textoSobreCor` | Idem |
| Login Google + lista de autorizados | **Obrigatório desde o início** (ver abaixo) |
| Tema escuro Pedpharma, shadcn, Cloudflare Workers + Supabase | Mesma base técnica |

**Pontos de atenção ao começar:**
- O sistema guarda **dados pessoais de clientes** (nome e telefone): ter **login e RLS restritiva antes de usar com dados reais**, e não repetir o erro de deixar as políticas abertas.
- Decidir se será um **repositório e um projeto Supabase novos** (recomendado, para não misturar dados e permissões) ou módulos no mesmo projeto.
- "Quem atendeu" pode vir do **usuário logado** (Google) ou de uma tabela de atendentes.
- Valor da venda: usar tipo numérico (`numeric(12,2)`) e formatar em R$; número do pedido como texto.
- Copiar o **modo de trabalho** da seção 2 (prompts pequenos, escopo fechado, commit por etapa) e as armadilhas da seção 11 (`.gitignore`, `.env`, `source(none)`).

## 14. Para retomar rapidamente

1. Clonar o repositório; criar o `.env` com as 6 variáveis (pegar no painel do Supabase: botão **Connect**, aba Framework); `npm.cmd install`; `npm.cmd run dev`.
2. Ler, nesta ordem: `src/rules/index.ts`, `src/services/funcionarios.ts`, `src/routes/cargos.tsx`, `src/components/calendario/CalendarioPagina.tsx`, `src/styles.css`.
3. Conferir o banco real no Supabase (Table Editor) antes de confiar em `drizzle/schema.ts`.
4. Antes de qualquer mudança grande: `git pull`, `git status` limpo e um commit de ponto de restauração.
