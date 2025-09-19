# PLAN

## Objetivos imediatos concluídos

- Consolidar contexto AppFin com provedores compartilhados (`WorkspaceBoardProvider`) para eliminar pooling duplicado e habilitar refresh único.
- Reestilizar internals do chat (bubbles, disclaimers, sendbox, workspace) usando os tokens AppFin e notas de consentimento conforme diretrizes Gemini.
- Persistir destaques dos insight cards da home (`guid`) e acoplar ações a templates com preenchimento automático de workspace/modelo.
- Instrumentar monitoramento de safety do Gemini com indicador visual na conversa e normalização de eventos de streaming.
- Implantar trilha de auditoria unificada (provider + painel) registrando prompts, interrupções e ações do GUID.
- Modernizar `PasteService.ts` eliminando erros TypeScript que bloqueavam o build.

## Próximos passos sugeridos

1. Tratar a ausência do módulo `dmg-license` para permitir `electron-builder --mac` (instalar dependência opcional ou ajustar targets de build).
2. Completar revisão de contraste/dark mode nas novas classes AppFin, garantindo aderência às diretrizes de acessibilidade.
3. Revisitar logs/auditoria para exportação e rotação (limite atual de 80 itens) e definir estratégia de persistência.
4. Planejar testes automatizados (unitários/integração) cobrindo SafetyIndicator, AuditTrail e fluxos do GUID.

## Histórico de atualizações

- 2025-09-19: Reemissão do plano após refino visual do chat e centralização do WorkspaceBoard.
- 2025-09-19 (tarde): Plano atualizado após instrumentação de safety/auditoria e correção do PasteService; novo bloqueio registrado (`dmg-license`).
