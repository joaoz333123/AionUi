/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { ipcBridge } from '@/common';
import { Button, Tag, Tooltip, Layout as ArcoLayout } from '@arco-design/web-react';
import { AddFour, Lightning, MenuFold, MenuUnfold, Protect, Refresh, Signal } from '@icon-park/react';
import classNames from 'classnames';
import React, { useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import AppFinLogo from './components/appfin/AppFinLogo';
import MetricBadge from './components/appfin/MetricBadge';
import { useWorkspaceBoard } from './hooks/useWorkspaceBoard';
import { useMultiAgentDetection } from './hooks/useMultiAgentDetection';

const useDebug = () => {
  const [count, setCount] = useState(0);
  const timer = useRef<any>(null);
  const onClick = () => {
    const open = () => {
      ipcBridge.application.openDevTools.invoke();
      setCount(0);
    };
    if (count >= 3) {
      return open();
    }
    setCount((prev) => {
      if (prev >= 2) {
        open();
        return 0;
      }
      return prev + 1;
    });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      clearTimeout(timer.current);
      setCount(0);
    }, 1000);
  };

  return { onClick };
};

const Layout: React.FC<{
  sider: React.ReactNode;
}> = ({ sider }) => {
  const [collapsed, setCollapsed] = useState(false);
  const { onClick } = useDebug();
  const navigate = useNavigate();
  const location = useLocation();
  const { contextHolder: multiAgentContextHolder } = useMultiAgentDetection();
  const { summary, refresh } = useWorkspaceBoard();

  return (
    <ArcoLayout className={'size-full layout'}>
      <ArcoLayout.Sider
        collapsedWidth={64}
        collapsed={collapsed}
        width={268}
        className={classNames('layout-sider', {
          collapsed: collapsed,
        })}
      >
        <ArcoLayout.Header
          className={classNames('flex items-center justify-between p-18px gap-12px layout-sider-header', {
            'cursor-pointer group ': collapsed,
          })}
        >
          <div className='flex items-center gap-10px' onClick={onClick}>
            <AppFinLogo collapsed={collapsed} subtitle='Obras & Finanças' />
          </div>
          <MenuFold className='cursor-pointer !collapsed-hidden flex' theme='outline' size='24' fill='#4B587C' strokeWidth={3} onClick={() => setCollapsed(true)} />
          {collapsed && (
            <div onClick={() => setCollapsed(false)} className='group-hover:opacity-100 absolute bg-#F4F7FF left-8px top-7px transition-all duration-150 p-10px opacity-0 rd-12px border border-#E4E9F2 shadow-[0_12px_24px_-18px_rgba(26,63,162,0.45)]'>
              <MenuUnfold className='cursor-pointer flex' size='24' fill='#4B587C' strokeWidth={3} />
            </div>
          )}
        </ArcoLayout.Header>
        <ArcoLayout.Content className='h-[calc(100%-84px)] p-12px overflow-y-auto'>{sider}</ArcoLayout.Content>
      </ArcoLayout.Sider>
      <ArcoLayout>
        <ArcoLayout.Header className='px-28px py-22px bg-transparent border-b border-#E4E9F2/80'>
          <div className='flex flex-col gap-16px'>
            <div className='flex flex-wrap items-center gap-18px justify-between'>
              <div className='flex flex-col gap-6px'>
                <span className='text-22px font-semibold text-#0F172A'>Workspace AppFin</span>
                <span className='text-13px color-#4B587C'>Gestão inteligente para obras e finanças corporativas</span>
              </div>
              <div className='flex items-center gap-12px'>
                <Tooltip content='Sincronizar estruturas de workspace'>
                  <Button
                    type='outline'
                    size='large'
                    icon={<Refresh theme='outline' size='18' fill='#1A3FA2' />}
                    onClick={() => {
                      void refresh();
                    }}
                  >
                    Sincronizar Workspaces
                  </Button>
                </Tooltip>
                <Button type='primary' size='large' icon={<AddFour theme='outline' size='18' fill='#fff' />} onClick={() => navigate('/guid', { state: { focus: location.pathname.startsWith('/conversation') ? 'automations' : undefined } })}>
                  Nova Tela
                </Button>
              </div>
            </div>
            <div className='flex flex-wrap items-center gap-12px'>
              <MetricBadge label='Agentes ativos' value='Multi-agente sincronizado' icon={<Lightning theme='outline' size='16' fill='#1A3FA2' />} />
              <MetricBadge label='Workspaces monitorados' value={`${summary.total || 0} projetos`} tone='accent' icon={<Signal theme='outline' size='16' fill='#087748' />} />
              <MetricBadge label='Compliance' value='Políticas Gemini alinhadas' tone='neutral' icon={<Protect theme='outline' size='16' fill='#475467' />} />
              <Tag color='arcoblue' bordered className='px-18px py-8px rd-999px text-12px font-medium'>
                {summary.completed} concluídos · {summary.active} em andamento
              </Tag>
            </div>
          </div>
        </ArcoLayout.Header>
        <ArcoLayout.Content className={'layout-content p-24px overflow-auto'}>
          <div className='h-full flex flex-col'>
            <Outlet></Outlet>
            {multiAgentContextHolder}
          </div>
        </ArcoLayout.Content>
        <ArcoLayout.Footer className='px-28px py-16px bg-transparent border-t border-#E4E9F2/70 text-12px color-#4B587C'>
          <div className='flex flex-wrap gap-12px items-center justify-between'>
            <span>© {new Date().getFullYear()} AppFin Intelligence — Segurança financeira ativa.</span>
            <span className='flex items-center gap-6px'>
              <Lightning theme='outline' size='16' fill='#1DBF73' /> Ambiente seguro e monitorado
            </span>
          </div>
        </ArcoLayout.Footer>
      </ArcoLayout>
    </ArcoLayout>
  );
};

export default Layout;
