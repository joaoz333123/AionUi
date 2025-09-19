/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { ipcBridge } from '@/common';
import type { PropsWithChildren } from 'react';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type GeminiSafetyStatus = 'idle' | 'streaming' | 'ok' | 'blocked' | 'warning' | 'error';

export interface GeminiSafetySnapshot {
  status: GeminiSafetyStatus;
  detail: string;
  finishReason?: string | null;
  updatedAt: number;
  eventType?: string;
}

const defaultSnapshot: GeminiSafetySnapshot = {
  status: 'idle',
  detail: 'Monitor de segurança aguardando interação.',
  finishReason: null,
  updatedAt: Date.now(),
};

const GeminiSafetyContext = createContext<GeminiSafetySnapshot>(defaultSnapshot);

export interface GeminiSafetyProviderProps {
  conversation_id: string;
  [key: string]: unknown;
}

const normalizeFinishReason = (reason: unknown): string | undefined => {
  if (typeof reason === 'string') return reason;
  if (reason && typeof reason === 'object' && 'finishReason' in reason) {
    const nested = (reason as { finishReason?: string }).finishReason;
    if (typeof nested === 'string') return nested;
  }
  return undefined;
};

export const describeReason = (reason: string | undefined): { status: GeminiSafetyStatus; detail: string } => {
  switch (reason) {
    case 'SAFETY':
      return {
        status: 'blocked',
        detail: 'Resposta bloqueada pelos filtros de segurança do Gemini.',
      };
    case 'MAX_TOKENS':
      return {
        status: 'warning',
        detail: 'Limite de tokens atingido. Considere resumir ou dividir o prompt.',
      };
    case 'STOP':
      return {
        status: 'ok',
        detail: 'Resposta finalizada sem alertas de segurança.',
      };
    case 'RECITATION':
      return {
        status: 'warning',
        detail: 'Possível recitação literal detectada. Reescreva o prompt pedindo paráfrase ou resumo antes de continuar a conversa.',
      };
    case 'LANGUAGE':
      return {
        status: 'warning',
        detail: 'O idioma solicitado não é suportado pelos filtros atuais. Reformule o prompt em um idioma permitido (ex.: português ou inglês).',
      };
    case 'FINISH_REASON_UNSPECIFIED':
      return {
        status: 'warning',
        detail: 'O Gemini encerrou sem informar o motivo. Revise o retorno e ajuste o prompt para obter confirmação explícita da geração.',
      };
    case 'OTHER':
      return {
        status: 'ok',
        detail: 'Interação concluída. Revise o conteúdo antes de compartilhar.',
      };
    default:
      return {
        status: 'ok',
        detail: 'Monitoramento ativo. Nenhum alerta adicional do Gemini.',
      };
  }
};

export const GeminiSafetyProvider: React.FC<PropsWithChildren<GeminiSafetyProviderProps>> = ({ conversation_id, children }) => {
  const [snapshot, setSnapshot] = useState<GeminiSafetySnapshot>({
    ...defaultSnapshot,
    updatedAt: Date.now(),
  });

  useEffect(() => {
    if (!conversation_id) {
      setSnapshot({ ...defaultSnapshot, updatedAt: Date.now() });
      return undefined;
    }

    setSnapshot({ ...defaultSnapshot, updatedAt: Date.now() });

    return ipcBridge.geminiConversation.responseStream.on((message) => {
      if (message.conversation_id !== conversation_id) return;

      setSnapshot((prev) => {
        switch (message.type) {
          case 'start':
            return {
              status: 'streaming',
              detail: 'Gerando resposta e verificando filtros de segurança.',
              finishReason: null,
              updatedAt: Date.now(),
              eventType: message.type,
            };
          case 'finished': {
            const reason = normalizeFinishReason(message.data);
            const { status, detail } = describeReason(reason);
            return {
              status,
              detail,
              finishReason: reason ?? null,
              updatedAt: Date.now(),
              eventType: message.type,
            };
          }
          case 'finish': {
            if (prev.status === 'streaming' || prev.status === 'idle') {
              return {
                status: 'ok',
                detail: 'Monitoramento ativo. Nenhum alerta adicional do Gemini.',
                finishReason: prev.finishReason ?? null,
                updatedAt: Date.now(),
                eventType: message.type,
              };
            }
            return {
              ...prev,
              updatedAt: Date.now(),
              eventType: message.type,
            };
          }
          case 'chat_compressed':
          case 'max_session_turns':
          case 'loop_detected':
          case 'user_cancelled': {
            return {
              status: 'warning',
              detail: 'O Gemini sinalizou uma interrupção automática. Revise o histórico para continuar com segurança.',
              finishReason: normalizeFinishReason(message.data) ?? prev.finishReason ?? null,
              updatedAt: Date.now(),
              eventType: message.type,
            };
          }
          case 'error': {
            const detail = typeof message.data === 'string' ? message.data : message.data?.message || JSON.stringify(message.data);
            return {
              status: 'error',
              detail: detail || 'Erro desconhecido informado pelo Gemini.',
              finishReason: prev.finishReason ?? null,
              updatedAt: Date.now(),
              eventType: message.type,
            };
          }
          default:
            return prev;
        }
      });
    });
  }, [conversation_id]);

  const value = useMemo(() => snapshot, [snapshot]);

  return <GeminiSafetyContext.Provider value={value}>{children}</GeminiSafetyContext.Provider>;
};

export const useGeminiSafety = () => {
  return useContext(GeminiSafetyContext);
};
