/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { ipcBridge } from '@/common';
import { uuid } from '@/common/utils';
import type { PropsWithChildren } from 'react';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type AuditTrailSeverity = 'info' | 'warning' | 'error';

export interface AuditTrailEntry {
  id: string;
  timestamp: number;
  label: string;
  severity: AuditTrailSeverity;
  backend?: string;
  conversationId?: string;
  detail?: string;
  metadata?: Record<string, unknown>;
}

interface AuditTrailContextValue {
  entries: AuditTrailEntry[];
  log: (entry: AuditTrailEntryInput) => AuditTrailEntry;
  clear: () => void;
}

export interface AuditTrailEntryInput {
  label: string;
  severity?: AuditTrailSeverity;
  backend?: string;
  conversationId?: string;
  detail?: string;
  metadata?: Record<string, unknown>;
  timestamp?: number;
}

const STORAGE_KEY = 'appfin.auditTrail';
const MAX_ENTRIES = 80;

const AuditTrailContext = createContext<AuditTrailContextValue | null>(null);

const sanitizeDetail = (detail?: string): string | undefined => {
  if (!detail) return undefined;
  if (detail.length <= 240) return detail;
  return `${detail.slice(0, 236)}…`;
};

const loadPersistedEntries = (): AuditTrailEntry[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as AuditTrailEntry[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry) => entry && typeof entry.id === 'string')
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, MAX_ENTRIES);
  } catch {
    return [];
  }
};

export const AuditTrailProvider: React.FC<PropsWithChildren> = ({ children }) => {
  const [entries, setEntries] = useState<AuditTrailEntry[]>(() => loadPersistedEntries());

  const persist = useCallback((next: AuditTrailEntry[]) => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next.slice(0, MAX_ENTRIES)));
    } catch {
      // ignore persistence errors silently
    }
  }, []);

  const log = useCallback(
    (entry: AuditTrailEntryInput): AuditTrailEntry => {
      const payload: AuditTrailEntry = {
        id: uuid(),
        timestamp: entry.timestamp ?? Date.now(),
        label: entry.label,
        severity: entry.severity ?? 'info',
        backend: entry.backend,
        conversationId: entry.conversationId,
        detail: sanitizeDetail(entry.detail),
        metadata: entry.metadata,
      };

      setEntries((prev) => {
        const next = [payload, ...prev].slice(0, MAX_ENTRIES);
        persist(next);
        return next;
      });

      return payload;
    },
    [persist]
  );

  const clear = useCallback(() => {
    setEntries(() => {
      persist([]);
      return [];
    });
  }, [persist]);

  useEffect(() => {
    return ipcBridge.geminiConversation.responseStream.on((message) => {
      const conversationId = message.conversation_id;
      switch (message.type) {
        case 'start':
          log({
            label: 'Gemini iniciou geração',
            severity: 'info',
            backend: 'gemini',
            conversationId,
          });
          break;
        case 'finish_reason': {
          const reason = typeof message.data === 'string' ? message.data : message.data?.finishReason;
          if (reason === 'SAFETY') {
            log({
              label: 'Conteúdo bloqueado pelos filtros de segurança',
              severity: 'error',
              backend: 'gemini',
              conversationId,
              detail: 'A resposta foi interrompida pelo safety do Gemini.',
            });
          } else if (reason === 'MAX_TOKENS') {
            log({
              label: 'Limite de tokens atingido',
              severity: 'warning',
              backend: 'gemini',
              conversationId,
            });
          } else {
            log({
              label: `Geração finalizada (${reason || 'STOP'})`,
              severity: 'info',
              backend: 'gemini',
              conversationId,
            });
          }
          break;
        }
        case 'user_cancelled':
          log({
            label: 'Geração interrompida pelo usuário',
            severity: 'warning',
            backend: 'gemini',
            conversationId,
          });
          break;
        case 'chat_compressed':
        case 'max_session_turns':
        case 'loop_detected':
          log({
            label: `Evento automático: ${message.type.replace(/_/g, ' ')}`,
            severity: 'warning',
            backend: 'gemini',
            conversationId,
          });
          break;
        case 'error': {
          const detail = typeof message.data === 'string' ? message.data : message.data?.message || JSON.stringify(message.data);
          log({
            label: 'Erro retornado pelo Gemini',
            severity: 'error',
            backend: 'gemini',
            conversationId,
            detail,
          });
          break;
        }
        default:
          break;
      }
    });
  }, [log]);

  useEffect(() => {
    return ipcBridge.acpConversation.responseStream.on((message) => {
      if (!message?.type) return;
      const conversationId = message.conversation_id;
      if (message.type === 'error') {
        const detail = typeof message.data === 'string' ? message.data : message.data?.message || JSON.stringify(message.data);
        log({
          label: 'Erro retornado pelo agente ACP',
          severity: 'error',
          backend: message.data?.backend || 'acp',
          conversationId,
          detail,
        });
      }
    });
  }, [log]);

  const value = useMemo<AuditTrailContextValue>(() => ({ entries, log, clear }), [entries, log, clear]);

  return <AuditTrailContext.Provider value={value}>{children}</AuditTrailContext.Provider>;
};

export const useAuditTrail = () => {
  const context = useContext(AuditTrailContext);
  if (!context) {
    throw new Error('useAuditTrail must be used within an AuditTrailProvider');
  }
  return context;
};
