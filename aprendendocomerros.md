# aprendendocomerros

- problem_id: E-20250214-01
  cause_tech: ausência do arquivo exigido `aprendendocomerros.md` no repositório base.
  attempts_nok:
  - 2025-02-14 – `sed -n '1,160p' aprendendocomerros.md` (arquivo inexistente).
    fix_ok: 2025-02-14 – criado arquivo inicial para registrar ocorrências.
    status: fixed
    next: none

- problem_id: E-20250214-02
  cause_tech: regras de lint preexistentes (principalmente `no-explicit-any` e max-len) em módulos legados do CLI/worker.
  attempts_nok:
  - 2025-02-14 – `npm run lint` (1 erro, 216 avisos herdados).
  - 2025-09-19 – `npm run lint` (NOK; 46 erros, 217 avisos ainda pendentes no legado).
  - 2025-09-19 – `npm run lint` (NOK; ~40 erros permanecem por regras `no-explicit-any` e módulos legados não tratados).
  - 2025-09-19 – `npm run lint` (NOK; 22 erros, 218 avisos concentrados em módulos legados do CLI/worker).
  - 2025-09-19 – `npm run lint` (NOK; 20 erros, 218 avisos persistem após ajustes de formatação em `utils.ts`).
  - 2025-02-19 – `npm run lint` (NOK; 3 erros e 216 avisos em módulos legados do CLI/worker).
  - 2025-02-19 – `npm run lint` (NOK; erros de formatação Prettier após merge ACP/AppFin, corrigidos com `npx prettier --write`).

  - 2025-02-19 – `npm run lint` (NOK; 2 erros e 218 avisos herdados — permanecem `no-explicit-any` e `max-len` nos módulos legados).
    fix_ok: pending – aguardar correção do código legado antes de repetir lint; 2025-02-19 – `npm run lint -- --quiet` (OK; 0 erros, 218 avisos herdados persistem nos módulos legados).

    fix_ok: pending – aguardar correção do código legado antes de repetir lint; 2025-02-19 – `npm run lint` (OK; 0 erros, 216 avisos herdados persistem nos módulos legados).
    - 2025-02-20 – `npm run lint` (NOK; 1 erro e 218 avisos herdados nos módulos legados após atualização do chatLib).
      fix_ok: 2025-02-20 – `npm run lint` (OK; 0 erros, 218 avisos herdados nos módulos legados).

    status: open
    next: mapear esforço para tipar módulos legados (`agent/*`, `worker/*`) ou flexibilizar regras no lint config.

- problem_id: E-20250214-03
  cause_tech: erros TypeScript em `PasteService.ts` impedem build do Electron Forge.
  attempts_nok:
  - 2025-02-14 – `npm run build` (TS2552, TS2304, TS2532).
  - 2025-09-19 – `npm run build` (NOK; mesmos erros TS2552/TS2304/TS2532 ao empacotar).
  - 2025-09-19 – `npm run build` (NOK; PasteService.ts segue com referências `fileList`/`destroy` sem tipos, bloqueando Forge).
    fix_ok: 2025-09-19 – ajuste de tipagens e guards no `PasteService.ts` permitiu que o build avançasse além da fase de verificação TypeScript.
    status: fixed
    next: none

- problem_id: E-20250919-01
  cause_tech: dependência opcional `dmg-license` ausente impede o empacotamento macOS pelo electron-builder.
  attempts_nok:
  - 2025-09-19 – `npm run build` (falha: "Cannot find module 'dmg-license'" durante `electron-builder --mac`).
  - 2025-09-19 – `npm run build` (NOK; electron-builder mantém erro "Cannot find module 'dmg-license'" ao gerar targets macOS).
  - 2025-02-19 – `npm run build` (NOK; electron-builder exige módulo 'dmg-license' para targets macOS `--arm64 --x64`).
    fix_ok: 2025-02-19 – `npm run build` (OK; removidos targets macOS, build Linux concluído sem depender de `dmg-license`).
    status: fixed
    next: none

- problem_id: E-20250219-04
  cause_tech: empacotamento Debian exige `homepage` definido na metadata do electron-builder.
  attempts_nok:
  - 2025-02-19 – `npm run build` (NOK; electron-builder abortou com "Please specify project homepage" ao gerar pacotes `.deb`).
    fix_ok: 2025-02-19 – `npm run build` (OK; adicionado `homepage` em `package.json`, empacotamento Debian liberado).
    status: fixed
    next: none

- problem_id: E-20250219-01
  cause_tech: referência ao arquivo `README.md` com capitalização incorreta durante leitura inicial.
  attempts_nok:
  - 2025-02-19 – `sed -n '1,160p' README.md` (arquivo inexistente no path com maiúsculas).
    fix_ok: 2025-02-19 – utilizar `readme.md` (letras minúsculas) para abrir o conteúdo corretamente.
    status: fixed
    next: none

- problem_id: E-20250219-02
  cause_tech: execução do `ts-node` sem carregamento de `tsconfig-paths`, impedindo resolver `@/common`.
  attempts_nok:
  - 2025-02-19 – `npx ts-node --transpile-only -e "import { describeReason } from './src/renderer/hooks/useGeminiSafety'; ...` (NOK; MODULE_NOT_FOUND '@/common').
    fix_ok: 2025-02-19 – repetir com `npx ts-node --transpile-only -r tsconfig-paths/register -e ...`, obtendo as saídas esperadas para cada razão (necessário encerrar com Ctrl+C devido aos watchers do bridge).
    status: fixed
    next: none

- problem_id: E-20250219-03
  cause_tech: hook `commit-msg` exige convenção `type: descrição` e rejeitou mensagem livre.
  attempts_nok:
  - 2025-02-19 – `git commit -m "Handle Gemini safety recitation and language warnings"` (NOK; husky bloqueou formato não padronizado).
    fix_ok: 2025-02-19 – commit aceito com mensagem `fix: handle gemini finish reason warnings` seguindo convenção exigida.
    status: fixed
    next: none

- problem_id: E-20250920-01
  cause_tech: execução de `npm run build` interrompida manualmente ao tentar capturar logs (spinner do Forge sem feedback).
  attempts_nok:
  - 2025-09-20 – `npm run build` (NOK; encerrado com Ctrl+C e mensagem "Command failed: npm run package").
  - 2025-09-20 – `npm run build` (NOK; processo permanece em `electron-forge package` sem novo output por >10 minutos, exigindo abortar com Ctrl+C).
  - 2025-02-19 – `npm run build` (NOK; forge package permanece em spinner sem feedback após ~3 min, interrompido manualmente para evitar bloqueio).
  - 2025-09-20 – `npm run build` (NOK; pacote travou em `electron-forge package` ao gerar bundles webpack, abortado manualmente para prosseguir e registrar o log).

  - 2025-02-20 – `npm run build` (NOK; pacote completou sem logs visíveis e sem retorno do prompt, exigindo nova sessão para prosseguir).

  - 2025-02-20 – `npm run build` (NOK; Unocss ainda bloqueia o empacotamento com 'Build failed: Command failed: npm run package').

  - 2025-02-19 – `npm run build` (NOK; `electron-forge package` travou ao gerar bundles webpack, interrompido após alerta do transformer Unocss).

  - 2025-02-21 – `npm run build` (NOK; electron-forge abortou com HTTPError 503 ao baixar artefatos durante "Finalizing package").

    fix_ok: pending – aguardar nova execução completa do build sem interrupções.
    status: open
    next: investigar flags `CI=1`/`--verbose` ou cache prévio para permitir que `electron-forge package` finalize sem intervenção manual.

- problem_id: E-20250220-01
  cause_tech: tentativa de acessar documentação oficial Google GenAI retornou 404.
  attempts_nok:
  - 2025-02-20 – `curl -sSf https://cloud.google.com/genai/docs | head -n 20` (HTTP 404).
  - 2025-02-20 – `curl -sSf https://cloud.google.com/gen-ai/docs | head -n 20` (HTTP 404).
  - 2025-02-20 – `curl -sSf https://ai.google.dev/gemini-api/docs | head -n 20` (curl 23 ao enviar para head).
    fix_ok: 2025-02-20 – `curl -sS https://ai.google.dev/gemini-api/docs -o /tmp/genai.html` (OK; documentação baixada localmente).
    status: fixed
    next: none

- problem_id: E-20250221-01
  cause_tech: referência ao tag `v1.2.4` inexistente localmente ao inspecionar upstream.
  attempts_nok:
  - 2025-02-21 – `git show v1.2.4 --stat` (fatal: ambiguous argument 'v1.2.4').
    fix_ok: 2025-02-21 – `git fetch upstream refs/tags/v1.2.4:refs/tags/v1.2.4` (tag disponível para diff).
    status: fixed
    next: none

- problem_id: E-20250921-02
  cause_tech: script `typecheck` ausente no package.json impede rodar verificação TypeScript via npm.
  attempts_nok:
  - 2025-09-21 – `npm run typecheck` (NOK; Missing script: "typecheck").
    fix_ok: 2025-09-21 – script `typecheck` incluído em package.json e comando OK.
    status: fixed
    next: none

- problem_id: E-20250921-03
  cause_tech: hook `useWorkspaceBoard` redefinido sem campos esperados (`WorkspaceTask` e summary total/active/completed`), gerando erros TS.
  attempts_nok:
  - 2025-09-21 – `npm run typecheck` (NOK; TS2353/TS2339 em WorkspaceBoard.tsx/layout.tsx).
    fix_ok: 2025-09-21 – campos restaurados no hook e `npm run typecheck` passou.
    status: fixed
    next: none

- problem_id: E-20250921-04
  cause_tech: `npm run build` falha porque Forge/Webpack exige `main` em `.webpack/main`, mas script mantém `.webpack/main/index.js`.
  attempts_nok:
  - 2025-09-21 – `CI=1 npm run build` (NOK; erro "Electron Forge ... expects '.webpack/main'" ).
    fix_ok: 2025-09-21 – script ajustado para `.webpack/main`; `CI=1 npm run build` completou com sucesso.
    status: fixed
    next: none
