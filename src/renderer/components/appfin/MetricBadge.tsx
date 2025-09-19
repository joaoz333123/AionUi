import classNames from 'classnames';
import React from 'react';

export type MetricBadgeTone = 'brand' | 'accent' | 'neutral' | 'warning';

export interface MetricBadgeProps {
  label: string;
  value: React.ReactNode;
  tone?: MetricBadgeTone;
  icon?: React.ReactNode;
  className?: string;
}

const toneClassMap: Record<MetricBadgeTone, string> = {
  brand: 'text-#1A3FA2 border-#2251F5/30 bg-#2251F5/10',
  accent: 'text-#087748 border-#1DBF73/30 bg-#1DBF73/10',
  neutral: 'text-#475467 border-#D0D5DD bg-white/70',
  warning: 'text-#B45C00 border-#FFB547/30 bg-#FFB547/12',
};

const MetricBadge: React.FC<MetricBadgeProps> = ({ label, value, tone = 'brand', icon, className }) => {
  return (
    <div className={classNames('inline-flex flex-col gap-2px px-14px py-10px rd-16px min-w-150px shadow-[0_12px_24px_-18px_rgba(34,81,245,0.45)] backdrop-blur-sm border', toneClassMap[tone], className)}>
      <span className='text-11px uppercase tracking-wider font-semibold opacity-80 flex items-center gap-6px'>
        {icon}
        {label}
      </span>
      <span className='text-18px font-semibold leading-tight'>{value}</span>
    </div>
  );
};

export default MetricBadge;
