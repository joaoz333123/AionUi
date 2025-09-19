/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import classNames from 'classnames';
import React from 'react';
import { Button } from '@arco-design/web-react';

export interface InsightCardProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  highlight?: React.ReactNode;
  onAction?: () => void;
  actionLabel?: string;
  footer?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}

const InsightCard: React.FC<InsightCardProps> = ({ title, description, icon, highlight, onAction, actionLabel = 'Abrir', footer, className, children }) => {
  return (
    <div className={classNames('appfin-card relative overflow-hidden flex flex-col gap-16px px-22px py-20px transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_28px_52px_-32px_rgba(26,63,162,0.55)]', className)}>
      <div className='flex items-start gap-16px'>
        <div className='shrink-0 size-42px rd-14px flex-center bg-#2251F5/10 text-#1A3FA2 text-18px font-semibold'>{icon}</div>
        <div className='flex flex-col gap-6px'>
          <span className='text-17px font-semibold text-#0F172A'>{title}</span>
          <span className='text-13px color-#4B587C leading-relaxed'>{description}</span>
        </div>
      </div>
      {highlight && <div className='text-13px font-semibold text-#1DBF73'>{highlight}</div>}
      {children}
      <div className='flex items-center justify-between mt-auto'>
        {footer ? <div className='text-12px color-#4B587C'>{footer}</div> : <span />}
        {onAction && (
          <Button type='primary' size='small' onClick={onAction} className='px-18px py-6px rd-999px'>
            {actionLabel}
          </Button>
        )}
      </div>
    </div>
  );
};

export default InsightCard;
