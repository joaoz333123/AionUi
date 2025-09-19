/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { useAuditTrail } from '@/renderer/hooks/useAuditTrail';
import { Avatar, Button, Empty, Tooltip } from '@arco-design/web-react';
import { Alarm, CheckOne, ClockTower, CloseOne } from '@icon-park/react';
import classNames from 'classnames';
import React, { useMemo } from 'react';

interface AuditLogPanelProps {
  limit?: number;
}

const severityColor: Record<string, string> = {
  info: 'text-#1A3FA2 bg-#EEF3FF border-#CED9FF',
  warning: 'text-#B45C00 bg-#FFF4E3 border-#FFDCB2',
  error: 'text-#B42318 bg-#FEE8E7 border-#F5C2BF',
};

const severityIcon: Record<string, React.ReactNode> = {
  info: <CheckOne theme='outline' size='16' fill='#1A3FA2' />,
  warning: <Alarm theme='outline' size='16' fill='#B45C00' />,
  error: <CloseOne theme='outline' size='16' fill='#B42318' />,
};

const formatTimestamp = (timestamp: number) => {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(timestamp);
  } catch {
    return '';
  }
};

const AuditLogPanel: React.FC<AuditLogPanelProps> = ({ limit = 6 }) => {
  const { entries, clear } = useAuditTrail();
  const sliced = useMemo(() => entries.slice(0, limit), [entries, limit]);

  return (
    <div className='flex flex-col gap-14px'>
      <div className='flex items-center justify-between gap-12px'>
        <div className='flex items-center gap-8px'>
          <Avatar size={28} className='shadow-appfin-soft bg-#1A3FA2 text-white font-semibold'>
            <ClockTower theme='outline' size='16' fill='white' />
          </Avatar>
          <div className='flex flex-col leading-tight'>
            <span className='text-13px font-semibold text-#0F172A'>Atividade recente</span>
            <span className='text-11px color-#4B587C'>Eventos de safety, prompts e execuções monitoradas</span>
          </div>
        </div>
        <Button type='text' size='mini' onClick={clear} className='text-12px color-#1A3FA2'>
          Limpar
        </Button>
      </div>
      <div className='flex flex-col gap-10px'>
        {sliced.length === 0 ? (
          <div className='appfin-audit-empty'>
            <Empty description='Nenhum evento registrado nos últimos minutos.' />
          </div>
        ) : (
          sliced.map((entry) => {
            const tone = severityColor[entry.severity] || severityColor.info;
            const icon = severityIcon[entry.severity] || severityIcon.info;
            const timestamp = formatTimestamp(entry.timestamp);

            return (
              <div key={entry.id} className={classNames('appfin-audit-item px-16px py-12px rd-14px border flex flex-col gap-4px shadow-[0_12px_32px_-28px_rgba(26,63,162,0.45)] backdrop-blur-sm', tone)}>
                <div className='flex items-center justify-between gap-8px'>
                  <div className='flex items-center gap-8px'>
                    {icon}
                    <span className='text-12px font-semibold'>{entry.label}</span>
                  </div>
                  {timestamp && <span className='text-11px opacity-70'>{timestamp}</span>}
                </div>
                <div className='text-12px color-#0F172A/88 leading-snug'>{entry.detail || 'Sem detalhes adicionais informados pelo agente.'}</div>
                <div className='flex flex-wrap items-center gap-10px text-11px opacity-75 uppercase tracking-wide'>
                  {entry.backend && <span>Backend: {entry.backend.toUpperCase()}</span>}
                  {entry.conversationId && (
                    <Tooltip content={`ID da conversa: ${entry.conversationId}`}>
                      <span>Conversa</span>
                    </Tooltip>
                  )}
                  {entry.metadata?.preview && typeof entry.metadata.preview === 'string' && (
                    <Tooltip content={entry.metadata.preview as string}>
                      <span>Prompt · {Math.min((entry.metadata.preview as string).length, 40)} caracteres</span>
                    </Tooltip>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default AuditLogPanel;
