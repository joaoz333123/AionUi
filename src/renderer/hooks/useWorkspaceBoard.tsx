import { ipcBridge } from '@/common';
import { conversationNameHelpers } from '@/common/conversation';
import { ChatStorage, type TChatConversation } from '@/common/storage';
import { getConversationDisplayName } from '@/renderer/utils/conversationName';
import type { IDirOrFile } from '@/common/ipcBridge';
import type { PropsWithChildren } from 'react';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

export type WorkspaceTaskStatus = 'pending' | 'in-progress' | 'done';

export interface WorkspaceTask {
  id: string;
  title: string;
  workspacePath: string;
  agentLabel: string;
  progress: number;
  status: WorkspaceTaskStatus;
  files: number;
  updatedAt: number;
  error?: string;
}

const countFiles = (nodes: IDirOrFile[]): number => {
  return nodes.reduce((acc, node) => {
    if (node.isFile) return acc + 1;
    if (node.children && node.children.length) {
      return acc + countFiles(node.children);
    }
    return acc;
  }, 0);
};

const mapStatus = (conversation?: TChatConversation): WorkspaceTaskStatus => {
  if (!conversation?.status) return 'pending';
  if (conversation.status === 'finished') return 'done';
  if (conversation.status === 'running') return 'in-progress';
  return 'pending';
};

const mapProgress = (status: WorkspaceTaskStatus): number => {
  switch (status) {
    case 'done':
      return 100;
    case 'in-progress':
      return 65;
    default:
      return 35;
  }
};

const describeAgent = (conversation: TChatConversation): string => {
  if (conversation.type === 'acp') {
    return `Automation • ${(conversation.extra?.backend || 'acp').toString().toUpperCase()}`;
  }
  const prettyModel = conversationNameHelpers.prettifyModelId(conversation.model?.useModel) || conversation.model?.useModel;
  return `Gemini • ${prettyModel ?? 'unknown model'}`;
};

interface WorkspaceBoardSummary {
  total: number;
  completed: number;
  active: number;
}

interface WorkspaceBoardContextValue {
  tasks: WorkspaceTask[];
  loading: boolean;
  summary: WorkspaceBoardSummary;
  lastUpdatedAt: number | null;
  refresh: () => Promise<WorkspaceTask[]>;
}

const WorkspaceBoardContext = createContext<WorkspaceBoardContextValue | null>(null);

const computeSummary = (tasks: WorkspaceTask[]): WorkspaceBoardSummary => {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.status === 'done').length;
  const active = tasks.filter((task) => task.status === 'in-progress').length;
  return { total, completed, active };
};

const fetchWorkspaceTasks = async (): Promise<WorkspaceTask[]> => {
  const history = (await ChatStorage.get('chat.history')) || [];
  const conversations = history.filter((item) => !!item.extra?.workspace);

  const results = await Promise.all(
    conversations.map(async (conversation) => {
      const workspacePath = conversation.extra?.workspace;
      if (!workspacePath) return null;

      let files = 0;
      let error: string | undefined;
      try {
        const workspaceFetcher = conversation.type === 'acp' ? ipcBridge.acpConversation.getWorkspace : ipcBridge.geminiConversation.getWorkspace;
        const tree = await workspaceFetcher.invoke({ workspace: workspacePath });
        files = countFiles(tree || []);
      } catch (err) {
        error = err instanceof Error ? err.message : 'Não foi possível ler o workspace';
      }

      const status = mapStatus(conversation);

      return {
        id: conversation.id,
        title: getConversationDisplayName(conversation),
        workspacePath,
        agentLabel: describeAgent(conversation),
        status,
        progress: mapProgress(status),
        files,
        updatedAt: conversation.modifyTime || conversation.createTime,
        error,
      } as WorkspaceTask;
    })
  );

  const sanitized = results.filter(Boolean) as WorkspaceTask[];
  sanitized.sort((a, b) => b.updatedAt - a.updatedAt);
  return sanitized;
};

type WorkspaceBoardProviderProps = PropsWithChildren<{ autoRefresh?: boolean; interval?: number }>;

export const WorkspaceBoardProvider: React.FC<WorkspaceBoardProviderProps> = ({ children, autoRefresh = true, interval = 30000 }) => {
  const [tasks, setTasks] = useState<WorkspaceTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number | null>(null);
  const pendingRequest = useRef<Promise<WorkspaceTask[]> | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    if (!pendingRequest.current) {
      setLoading(true);
      pendingRequest.current = fetchWorkspaceTasks()
        .catch((): WorkspaceTask[] => [])
        .finally(() => {
          pendingRequest.current = null;
        });
    }

    const result = await pendingRequest.current;

    if (mountedRef.current) {
      setTasks(result);
      setLastUpdatedAt(Date.now());
      setLoading(false);
    }

    return result;
  }, []);

  useEffect(() => {
    let timer: number | undefined;
    refresh();

    if (autoRefresh) {
      timer = window.setInterval(
        () => {
          refresh();
        },
        Math.max(interval, 15000)
      );
    }

    return () => {
      if (timer) {
        window.clearInterval(timer);
      }
    };
  }, [autoRefresh, interval, refresh]);

  const summary = useMemo(() => computeSummary(tasks), [tasks]);

  const value = useMemo<WorkspaceBoardContextValue>(() => ({ tasks, loading, summary, refresh, lastUpdatedAt }), [tasks, loading, summary, refresh, lastUpdatedAt]);

  return <WorkspaceBoardContext.Provider value={value}>{children}</WorkspaceBoardContext.Provider>;
};

export const useWorkspaceBoard = () => {
  const context = useContext(WorkspaceBoardContext);
  if (!context) {
    throw new Error('useWorkspaceBoard must be used within a WorkspaceBoardProvider');
  }

  return context;
};
