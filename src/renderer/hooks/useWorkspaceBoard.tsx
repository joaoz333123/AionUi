/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { ipcBridge } from '@/common';
import type { IDirOrFile } from '@/common/ipcBridge';
import React, { useCallback, useEffect, useMemo, useState } from 'react';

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

export interface WorkspaceBoardSummary {
  directories: IDirOrFile[];
  workspaceCount: number;
  lastSyncedAt: number;
  total: number;
  completed: number;
  active: number;
}

interface WorkspaceBoardContextValue {
  summary: WorkspaceBoardSummary;
  refresh: () => Promise<void>;
  loading: boolean;
  error: Error | null;

  // Campos exigidos por sider.tsx e WorkspaceBoard.tsx
  tasks: WorkspaceTask[];
  lastUpdatedAt: number;
}

const defaultSummary: WorkspaceBoardSummary = {
  directories: [],
  workspaceCount: 0,
  lastSyncedAt: 0,
  total: 0,
  completed: 0,
  active: 0,
};

const defaultContext: WorkspaceBoardContextValue = {
  summary: defaultSummary,
  refresh: async () => {},
  loading: true,
  error: null,
  tasks: [],
  lastUpdatedAt: 0,
};

const WorkspaceBoardContext = React.createContext<WorkspaceBoardContextValue>(defaultContext);

const loadWorkspaceDirectories = async (): Promise<IDirOrFile[]> => {
  const systemInfo = await ipcBridge.application.systemInfo.invoke();
  const workspaceRoot = systemInfo?.workDir;

  if (!workspaceRoot) return [];

  try {
    const entries = await ipcBridge.fs.getFilesByDir.invoke({ dir: workspaceRoot });
    if (!Array.isArray(entries)) return [];
    return entries.filter((entry) => entry.isDir);
  } catch (error) {
    console.warn('[WorkspaceBoard] Failed to load workspace directories', error);
    return [];
  }
};

const computeTaskMetrics = (taskList: WorkspaceTask[]) => {
  const total = taskList.length;
  const completed = taskList.filter((task) => task.status === 'done').length;
  const active = taskList.filter((task) => task.status === 'in-progress').length;
  return { total, completed, active };
};

export const WorkspaceBoardProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [summary, setSummary] = useState<WorkspaceBoardSummary>({ ...defaultSummary });
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  // Estados de compatibilidade
  const [tasks, setTasks] = useState<WorkspaceTask[]>([]);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number>(0);

  const fetchSummary = useCallback(async () => {
    setLoading(true);
    try {
      const directories = await loadWorkspaceDirectories();
      const syncedAt = Date.now();

      setSummary((prev) => ({
        ...prev,
        directories,
        workspaceCount: directories.length,
        lastSyncedAt: syncedAt,
      }));

      // Compat: alinhar lastUpdatedAt ao novo timestamp de sync
      setLastUpdatedAt(syncedAt);

      // Compat: manter tasks como [] por ora (ou preservar)
      setTasks((prev) => prev ?? []);

      setError(null);
    } catch (err) {
      const nextError = err instanceof Error ? err : new Error(String(err));
      console.error('[WorkspaceBoard] Failed to refresh summary', nextError);
      const now = Date.now();
      setError(nextError);
      setSummary((prev) => ({
        ...defaultSummary,
        total: prev.total,
        completed: prev.completed,
        active: prev.active,
        lastSyncedAt: now,
      }));
      setTasks([]);
      setLastUpdatedAt(now);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchSummary();
  }, [fetchSummary]);

  useEffect(() => {
    setSummary((prev) => {
      const metrics = computeTaskMetrics(tasks);
      if (prev.total === metrics.total && prev.completed === metrics.completed && prev.active === metrics.active) {
        return prev;
      }
      return {
        ...prev,
        ...metrics,
      };
    });
  }, [tasks]);

  const refresh = useCallback(async () => {
    await fetchSummary();
  }, [fetchSummary]);

  const value = useMemo(
    () => ({
      summary,
      refresh,
      loading,
      error,
      tasks,
      lastUpdatedAt,
    }),
    [summary, refresh, loading, error, tasks, lastUpdatedAt]
  );

  return <WorkspaceBoardContext.Provider value={value}>{children}</WorkspaceBoardContext.Provider>;
};

export const useWorkspaceBoard = () => {
  return React.useContext(WorkspaceBoardContext);
};
