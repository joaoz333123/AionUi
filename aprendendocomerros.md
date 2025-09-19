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
    fix_ok: pending – aguardar correção do código legado antes de repetir lint.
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
    fix_ok: pending – avaliar necessidade de incluir a dependência ou ajustar targets de build para o ambiente atual.
    status: open
    next: investigar alternativa para empacotar sem `dmg-license` ou instalar módulo no ambiente CI.
