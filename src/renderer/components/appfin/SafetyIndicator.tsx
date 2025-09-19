/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { GeminiSafetySnapshot } from '@/renderer/hooks/useGeminiSafety';
import { useGeminiSafety } from '@/renderer/hooks/useGeminiSafety';
import { Tooltip } from '@arco-design/web-react';
import { Attention, CheckOne, CloseOne, LoadingOne, Shield } from '@icon-park/react';
import classNames from 'classnames';
import React, { useMemo } from 'react';

interface SafetyIndicatorProps {
  snapshot?: GeminiSafetySnapshot;
  className?: string;
  compact?: boolean;
}

const statusTone = {
  idle: 'bg-#EEF3FF border-#CED9FF text-#1A3FA2',
  streaming: 'bg-#E8EEFF border-#BED0FF text-#1A3FA2',
  ok: 'bg-#E8F5EF border-#C2E8D8 text-#087748',
  warning: 'bg-#FFF5E5 border-#FFE1B6 text-#B45C00',
  blocked: 'bg-#FEECEB border-#F5C2BF text-#B42318',
  error: 'bg-#FDEBEC border-#F5C2BF text-#B42318',
};

type StatusKey = keyof typeof statusTone;

type IconMapKey = StatusKey | 'streaming';

const iconMap: Record<IconMapKey, React.ReactNode> = {
  idle: <Shield theme='outline' size='16' fill='#1A3FA2' />,
  streaming: <LoadingOne theme='outline' size='16' fill='#1A3FA2' className='animate-spin' />,
  ok: <CheckOne theme='outline' size='16' fill='#087748' />,
  warning: <Attention theme='outline' size='16' fill='#B45C00' />,
  blocked: <CloseOne theme='outline' size='16' fill='#B42318' />,
  error: <CloseOne theme='outline' size='16' fill='#B42318' />,
};

const defaultSnapshot: GeminiSafetySnapshot = {
  status: 'idle',
  detail: 'Monitoramento aguardando atividade.',
  finishReason: null,
  updatedAt: Date.now(),
};

const formatTime = (timestamp: number | undefined) => {
  if (!timestamp) return '';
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

const SafetyIndicatorBase: React.FC<SafetyIndicatorProps> = ({ snapshot = defaultSnapshot, className, compact }) => {
  const status = snapshot.status as StatusKey;
  const tone = statusTone[status] || statusTone.idle;
  const iconKey: IconMapKey = snapshot.status === 'streaming' ? 'streaming' : status;
  const updatedLabel = formatTime(snapshot.updatedAt);

  return (
    <div className={classNames('appfin-safety-indicator flex items-start gap-10px px-16px py-14px rd-16px border shadow-[0_18px_40px_-30px_rgba(26,63,162,0.35)] backdrop-blur-sm', tone, { 'flex-col items-start gap-6px': !compact, 'items-center': compact }, className)}>
      <div className='flex items-center gap-8px'>
        {iconMap[iconKey]}
        <span className='text-12px font-semibold tracking-wide uppercase'>Safety Gemini</span>
        {updatedLabel && !compact && <span className='text-11px opacity-70'>Atualizado às {updatedLabel}</span>}
      </div>
      <div className={classNames('text-13px leading-snug max-w-3xl', { 'text-12px': compact })}>{snapshot.detail}</div>
      {snapshot.finishReason && !compact && <div className='text-11px uppercase tracking-wider font-semibold opacity-70'>Motivo: {snapshot.finishReason}</div>}
    </div>
  );
};

const SafetyIndicator: React.FC<SafetyIndicatorProps> = ({ snapshot, className, compact }) => {
  const contextSnapshot = useGeminiSafety();
  const data = useMemo(() => snapshot || contextSnapshot || defaultSnapshot, [snapshot, contextSnapshot]);

  if (compact) {
    return (
      <Tooltip content={<SafetyIndicatorBase snapshot={data} />}>
        <div className={classNames('inline-flex', className)}>
          <SafetyIndicatorBase snapshot={data} compact />
        </div>
      </Tooltip>
    );
  }

  return <SafetyIndicatorBase snapshot={data} className={className} />;
};

export default SafetyIndicator;
