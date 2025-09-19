import React from 'react';
import { Button, Progress, Skeleton, Tag, Tooltip } from '@arco-design/web-react';
import { Attention, Calendar, FileCabinet, Refresh, UserBusiness } from '@icon-park/react';
import type { WorkspaceTask } from '@/renderer/hooks/useWorkspaceBoard';

export interface WorkspaceBoardProps {
  tasks: WorkspaceTask[];
  loading?: boolean;
  lastUpdated?: number | null;
  onRefresh?: () => void | Promise<unknown>;
}

const statusTagColor: Record<WorkspaceTask['status'], string> = {
  pending: 'gold',
  'in-progress': 'arcoblue',
  done: 'green',
};

const statusLabel: Record<WorkspaceTask['status'], string> = {
  pending: 'Planejado',
  'in-progress': 'Em andamento',
  done: 'Concluído',
};

const WorkspaceBoard: React.FC<WorkspaceBoardProps> = ({ tasks, loading, lastUpdated, onRefresh }) => {
  const lastUpdatedLabel = lastUpdated ? new Date(lastUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null;

  if (loading) {
    return (
      <div className='flex flex-col gap-12px'>
        <Skeleton animation loading text={{ rows: 3 }}></Skeleton>
        <Skeleton animation loading text={{ rows: 3 }}></Skeleton>
      </div>
    );
  }

  if (!tasks.length) {
    return (
      <div className='flex flex-col items-start gap-10px p-18px rd-18px border border-dashed border-#2251F5/30 bg-white/70'>
        <div className='flex items-center justify-between w-full gap-10px'>
          <span className='text-13px font-semibold text-#1A3FA2'>Nenhum workspace ativo ainda</span>
          {onRefresh && (
            <Button size='mini' type='outline' className='!h-28px !px-10px !text-12px' icon={<Refresh theme='outline' size='14' fill='#1A3FA2' />} onClick={() => onRefresh()}>
              Atualizar
            </Button>
          )}
        </div>
        <span className='text-12px color-#4B587C'>Inicie uma nova conversa para registrar os entregáveis da obra.</span>
        {lastUpdatedLabel && <span className='text-11px color-#6b7280'>Última verificação às {lastUpdatedLabel}</span>}
      </div>
    );
  }

  return (
    <div className='flex flex-col gap-12px'>
      <div className='flex items-center justify-between gap-10px text-11px color-#4B587C'>
        {lastUpdatedLabel ? <span>Sincronizado às {lastUpdatedLabel}</span> : <span>Sincronizando workspaces…</span>}
        {onRefresh && (
          <Button size='mini' type='text' className='!px-6px !text-12px !color-#1A3FA2 hover:!color-#18379e' icon={<Refresh theme='outline' size='14' fill='#1A3FA2' />} onClick={() => onRefresh()}>
            Recarregar
          </Button>
        )}
      </div>
      {tasks.slice(0, 4).map((task) => (
        <div key={task.id} className='p-16px rd-18px bg-white/90 backdrop-blur-sm border border-#E4E9F2 hover:border-#2251F5/40 shadow-[0_16px_36px_-32px_rgba(26,63,162,0.45)] transition-colors duration-150'>
          <div className='flex items-start justify-between gap-12px'>
            <div className='flex flex-col gap-4px'>
              <span className='text-14px font-semibold text-#0F172A'>{task.title}</span>
              <span className='text-12px color-#4B587C flex items-center gap-6px'>
                <UserBusiness theme='outline' size='14' fill='#1A3FA2' />
                {task.agentLabel}
              </span>
            </div>
            <Tag color={statusTagColor[task.status]} bordered>
              {statusLabel[task.status]}
            </Tag>
          </div>
          <div className='flex items-center gap-12px mt-12px'>
            <Progress percent={task.progress} showText={false} size='small' color='#2251F5' />
            <span className='text-12px font-semibold color-#1A3FA2'>{task.progress}%</span>
            <span className='text-12px color-#4B587C flex items-center gap-6px'>
              <FileCabinet theme='outline' size='14' fill='#1DBF73' /> {task.files} arquivos
            </span>
            <span className='text-12px color-#4B587C flex items-center gap-6px'>
              <Calendar theme='outline' size='14' fill='#1A3FA2' />
              {new Date(task.updatedAt).toLocaleDateString()}
            </span>
          </div>
          {task.error && (
            <Tooltip content={task.error} position='top'>
              <div className='mt-10px text-12px text-#B45C00 flex items-center gap-6px'>
                <Attention theme='outline' size='14' fill='#B45C00' />
                Falha ao sincronizar workspace
              </div>
            </Tooltip>
          )}
          <div className='text-11px mt-12px font-medium color-#4B587C break-all'>{task.workspacePath}</div>
        </div>
      ))}
    </div>
  );
};

export default WorkspaceBoard;
