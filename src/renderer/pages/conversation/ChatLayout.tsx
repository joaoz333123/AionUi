import MetricBadge from '@/renderer/components/appfin/MetricBadge';
import FlexFullContainer from '@/renderer/components/FlexFullContainer';
import { removeStack } from '@/renderer/utils/common';
import { Layout as ArcoLayout } from '@arco-design/web-react';
import { ExpandLeft, ExpandRight } from '@icon-park/react';
import React, { useState } from 'react';

import ClaudeLogo from '@/renderer/assets/logos/claude.svg';
import GeminiLogo from '@/renderer/assets/logos/gemini.svg';
import IflowLogo from '@/renderer/assets/logos/iflow.svg';
import QwenLogo from '@/renderer/assets/logos/qwen.svg';

const addEventListener = <K extends keyof DocumentEventMap>(key: K, handler: (e: DocumentEventMap[K]) => void): (() => void) => {
  document.addEventListener(key, handler);
  return () => {
    document.removeEventListener(key, handler);
  };
};

const useSiderWidthWithDray = (defaultWidth: number) => {
  const [siderWidth, setSiderWidth] = useState(defaultWidth);

  const handleDragStart = (e: React.MouseEvent) => {
    const startX = e.clientX;
    const target = e.target as HTMLElement;

    const initDragStyle = () => {
      const originalUserSelect = document.body.style.userSelect;
      target.classList.add('bg-#2251F5/20');
      document.body.style.userSelect = 'none';
      document.body.style.cursor = 'col-resize';
      return () => {
        target.classList.remove('bg-#2251F5/20');
        document.body.style.userSelect = originalUserSelect;
        document.body.style.cursor = '';
        target.style.transform = '';
      };
    };

    const remove = removeStack(
      initDragStyle(),
      addEventListener('mousemove', (e: MouseEvent) => {
        const deltaX = startX - e.clientX;
        const newWidth = Math.max(240, Math.min(500, siderWidth + deltaX));
        target.style.transform = `translateX(${siderWidth - newWidth}px)`;
      }),
      addEventListener('mouseup', (e) => {
        const deltaX = startX - e.clientX;
        const newWidth = Math.max(240, Math.min(500, siderWidth + deltaX));
        setSiderWidth(newWidth);
        remove();
      })
    );
  };

  const dragContext = (
    <div
      className='absolute left-0 top-0 bottom-0 w-6px cursor-col-resize z-10 hover:bg-#2251F5/25 transition-all duration-150'
      onMouseDown={handleDragStart}
      onDoubleClick={() => {
        setSiderWidth(defaultWidth);
      }}
    />
  );

  return { siderWidth, dragContext };
};

const backendLogo = (backend?: string) => {
  switch (backend) {
    case 'claude':
      return ClaudeLogo;
    case 'qwen':
      return QwenLogo;
    case 'iflow':
      return IflowLogo;
    case 'gemini':
    default:
      return GeminiLogo;
  }
};

const ChatLayout: React.FC<{
  children: React.ReactNode;
  title?: React.ReactNode;
  sider: React.ReactNode;
  siderTitle?: React.ReactNode;
  backend?: string;
}> = (props) => {
  const [rightSiderCollapsed, setRightSiderCollapsed] = useState(false);

  const { siderWidth, dragContext } = useSiderWidthWithDray(300);
  const { backend } = props;

  return (
    <ArcoLayout className='size-full bg-transparent'>
      <ArcoLayout>
        <ArcoLayout.Header className='px-28px py-20px bg-transparent border-b border-#E4E9F2/80'>
          <div className='flex flex-col gap-12px'>
            <div className='flex flex-wrap items-center justify-between gap-12px'>
              <FlexFullContainer className='h-full'>
                <div className='flex flex-col gap-6px'>
                  <span className='text-20px font-semibold text-#0F172A'>{props.title}</span>
                  <span className='text-12px color-#4B587C'>Acompanhe o diálogo e registre entregáveis diretamente no workspace.</span>
                </div>
              </FlexFullContainer>
              <div className='flex items-center gap-12px'>
                {backend && <MetricBadge label='Agente em uso' value={backend.toUpperCase()} icon={<img src={backendLogo(backend)} alt={`${backend} logo`} width={16} height={16} />} className='!shadow-none min-w-0' />}
                {rightSiderCollapsed && (
                  <div className='flex items-center gap-12px'>
                    <MetricBadge label='Workspace' value='Oculto' tone='warning' className='!shadow-none min-w-0' />
                    <ExpandRight onClick={() => setRightSiderCollapsed(false)} className='cursor-pointer flex' theme='outline' size='24' fill='#1A3FA2' strokeWidth={3} />
                  </div>
                )}
              </div>
            </div>
          </div>
        </ArcoLayout.Header>
        <ArcoLayout.Content className='bg-transparent'>
          <div className='h-[calc(100vh-220px)] min-h-520px bg-white/70 rd-24px m-24px shadow-[0_32px_60px_-40px_rgba(26,63,162,0.45)] border border-#E4E9F2/90 overflow-hidden'>{props.children}</div>
        </ArcoLayout.Content>
      </ArcoLayout>

      <ArcoLayout.Sider width={siderWidth} collapsedWidth={0} collapsed={rightSiderCollapsed} className='!bg-transparent relative'>
        {dragContext}
        <ArcoLayout.Header className='flex items-center justify-between px-22px py-18px bg-white/80 border-b border-#E4E9F2/60 rd-tr-20px rd-tl-20px'>
          <div className='flex items-center gap-8px'>{typeof props.siderTitle === 'string' ? <span className='text-14px font-semibold text-#0F172A'>{props.siderTitle}</span> : props.siderTitle}</div>
          <ExpandLeft theme='outline' size='24' fill='#1A3FA2' className='cursor-pointer' strokeWidth={3} onClick={() => setRightSiderCollapsed(true)} />
        </ArcoLayout.Header>
        <ArcoLayout.Content className='bg-white/70 border-l border-#E4E9F2/80 h-[calc(100%-72px)] rd-br-20px rd-bl-20px overflow-hidden'>{props.sider}</ArcoLayout.Content>
      </ArcoLayout.Sider>
    </ArcoLayout>
  );
};

export default ChatLayout;
