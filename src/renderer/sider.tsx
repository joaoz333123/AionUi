import { ArrowCircleLeft, ChartHistogram, DataDisplay, Lightning, Plus, SettingConfig } from '@icon-park/react';
import classNames from 'classnames';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import WorkspaceBoard from './components/appfin/WorkspaceBoard';
import { useWorkspaceBoard } from './hooks/useWorkspaceBoard';
import ChatHistory from './pages/conversation/ChatHistory';
import SettingsSider from './pages/settings/SettingsSider';

interface NavItem {
  key: string;
  label: string;
  description: string;
  icon: React.ReactNode;
  onClick: () => void;
  active: boolean;
}

const Sider: React.FC = () => {
  const { pathname, state } = useLocation();
  const locationState = state as { focus?: string } | undefined;
  const { t } = useTranslation();
  const navigate = useNavigate();
  const isSettings = pathname.startsWith('/settings');
  const { tasks, loading, lastUpdatedAt, refresh } = useWorkspaceBoard();

  const baseNav: NavItem[] = [
    {
      key: 'dashboards',
      label: 'Painéis',
      description: 'Resumo executivo e KPIs de caixa',
      icon: <ChartHistogram theme='outline' size='20' fill='#1A3FA2' />,
      onClick: () => navigate('/guid', { state: { focus: 'dashboards' } }),
      active: pathname === '/guid' && (!locationState?.focus || locationState?.focus === 'dashboards'),
    },
    {
      key: 'automations',
      label: 'Automations',
      description: 'Fluxos com agentes especializados',
      icon: <Lightning theme='outline' size='20' fill='#1DBF73' />,
      onClick: () => navigate('/guid', { state: { focus: 'automations' } }),
      active: pathname === '/guid' && locationState?.focus === 'automations',
    },
    {
      key: 'reports',
      label: 'Relatórios',
      description: 'Indicadores e comparativos financeiros',
      icon: <DataDisplay theme='outline' size='20' fill='#4B587C' />,
      onClick: () => navigate('/guid', { state: { focus: 'reports' } }),
      active: pathname === '/guid' && locationState?.focus === 'reports',
    },
  ];

  if (isSettings) {
    return (
      <div className='size-full flex flex-col gap-16px'>
        <div className='appfin-card px-18px py-16px flex items-center justify-between cursor-pointer' onClick={() => navigate('/guid')}>
          <div className='flex items-center gap-12px'>
            <ArrowCircleLeft theme='outline' size='20' fill='#1A3FA2' />
            <span className='collapsed-hidden font-semibold text-14px text-#0F172A'>Voltar ao workspace</span>
          </div>
        </div>
        <div className='appfin-card flex-1 overflow-hidden'>
          <SettingsSider></SettingsSider>
        </div>
      </div>
    );
  }

  const renderNavItem = (item: NavItem) => (
    <div
      key={item.key}
      className={classNames('px-18px py-16px rd-18px border border-#E4E9F2 bg-white/85 backdrop-blur-sm transition-all duration-150 cursor-pointer flex gap-12px', {
        'border-#2251F5/60 shadow-[0_20px_38px_-28px_rgba(34,81,245,0.55)]': item.active,
      })}
      onClick={item.onClick}
    >
      <div className='shrink-0'>{item.icon}</div>
      <div className='collapsed-hidden flex flex-col gap-6px'>
        <span className='text-14px font-semibold text-#0F172A'>{item.label}</span>
        <span className='text-12px color-#4B587C leading-relaxed'>{item.description}</span>
      </div>
    </div>
  );

  return (
    <div className='size-full flex flex-col gap-18px'>
      <div className='flex flex-col gap-12px'>
        <div className='px-18px py-14px rd-18px border border-dashed border-#2251F5/35 bg-#2251F5/6 cursor-pointer flex items-center gap-12px' onClick={() => navigate('/guid')}>
          <Plus theme='outline' size='20' fill='#1A3FA2' />
          <div className='collapsed-hidden flex flex-col gap-4px'>
            <span className='text-14px font-semibold text-#0F172A'>{t('conversation.welcome.newConversation')}</span>
            <span className='text-12px color-#4B587C'>Escolha um modelo Gemini ou agente ACP</span>
          </div>
        </div>
        {baseNav.map(renderNavItem)}
        <div className='px-18px py-16px rd-18px border border-#E4E9F2 bg-white/85 backdrop-blur-sm transition-all duration-150 cursor-pointer flex gap-12px' onClick={() => navigate('/settings')}>
          <SettingConfig theme='outline' size='20' fill='#4B587C' />
          <div className='collapsed-hidden flex flex-col gap-6px'>
            <span className='text-14px font-semibold text-#0F172A'>{t('common.settings')}</span>
            <span className='text-12px color-#4B587C'>APIs, agentes e integrações</span>
          </div>
        </div>
      </div>

      <div className='flex flex-col gap-10px'>
        <span className='appfin-section-title collapsed-hidden'>To-Do do Projeto</span>
        <WorkspaceBoard tasks={tasks} loading={loading} lastUpdated={lastUpdatedAt} onRefresh={refresh} />
      </div>

      <div className='flex flex-col gap-10px flex-1 min-h-0'>
        <div className='flex items-center justify-between collapsed-hidden'>
          <span className='appfin-section-title'>Histórico de Conversas</span>
        </div>
        <div className='appfin-card flex-1 min-h-0 overflow-hidden'>
          <ChatHistory></ChatHistory>
        </div>
      </div>
    </div>
  );
};

export default Sider;
