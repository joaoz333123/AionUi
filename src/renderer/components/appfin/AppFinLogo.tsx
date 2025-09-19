/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import AppFinMark from '@/renderer/assets/branding/appfin-logo.svg';

interface AppFinLogoProps {
  collapsed?: boolean;
  subtitle?: string;
}

const AppFinLogo: React.FC<AppFinLogoProps> = ({ collapsed, subtitle }) => {
  return (
    <div className='flex items-center gap-12px min-h-48px'>
      <div className='size-44px rd-14px overflow-hidden shadow-appfin-soft flex-center bg-white'>
        <img src={AppFinMark} alt='AppFin logo' className='size-32px object-contain' />
      </div>
      {!collapsed && (
        <div className='flex flex-col gap-2px'>
          <span className='text-18px font-semibold tracking-wide text-#1A3FA2'>AppFin</span>
          {subtitle && <span className='text-12px font-medium color-#4B587C'>{subtitle}</span>}
        </div>
      )}
    </div>
  );
};

export default AppFinLogo;
