/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { ipcBridge } from '@/common';
import type { IDirOrFile } from '@/common/ipcBridge';
import FlexFullContainer from '@/renderer/components/FlexFullContainer';
import { emitter, useAddEventListener } from '@/renderer/utils/emitter';
import { Button, Empty, Input, Tag, Tree } from '@arco-design/web-react';
import { Folder, Refresh, Search } from '@icon-park/react';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
const GeminiWorkspace: React.FC<{
  workspace: string;
  customWorkspace?: boolean;
  eventPrefix?: 'gemini' | 'acp';
}> = ({ workspace, customWorkspace, eventPrefix = 'gemini' }) => {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<string[]>([]);
  const [files, setFiles] = useState<IDirOrFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState<string>('');
  useAddEventListener(`${eventPrefix}.selected.file.clear`, () => {
    setSelected([]);
  });

  useAddEventListener(`${eventPrefix}.selected.file`, (files) => {
    setSelected(files);
  });

  const refreshWorkspace = (_eventPrefix: typeof eventPrefix = eventPrefix, _workspace: string = workspace) => {
    setLoading(true);
    const startTime = Date.now();

    // 根据 eventPrefix 选择对应的 getWorkspace 方法
    const getWorkspaceMethod =
      _eventPrefix === 'acp'
        ? ipcBridge.acpConversation.getWorkspace // 使用 ACP 专用的 getWorkspace
        : ipcBridge.geminiConversation.getWorkspace;

    getWorkspaceMethod
      .invoke({ workspace: _workspace })
      .then((res) => {
        setFiles(res);
      })
      .catch(() => {
        // Silently handle getWorkspace errors
      })
      .finally(() => {
        if (Date.now() - startTime > 1000) {
          setLoading(false);
        } else {
          setTimeout(() => {
            setLoading(false);
          }, 1000);
        }
      });
  };

  useEffect(() => {
    setFiles([]);
    refreshWorkspace(eventPrefix, workspace);
    emitter.emit(`${eventPrefix}.selected.file`, []);
  }, [workspace, eventPrefix]);

  useEffect(() => {
    const handleGeminiResponse = (data: any) => {
      if (data.type === 'tool_group' || data.type === 'tool_call') {
        refreshWorkspace(eventPrefix, workspace);
      }
    };

    const unsubscribeGemini = ipcBridge.geminiConversation.responseStream.on(handleGeminiResponse);

    return () => {
      unsubscribeGemini();
    };
  }, [workspace, eventPrefix]);

  useEffect(() => {
    const handleAcpResponse = (data: any) => {
      if (data.type === 'acp_tool_call' || data.type === 'tool_call') {
        refreshWorkspace(eventPrefix, workspace);
      }
    };

    const unsubscribeAcp = ipcBridge.acpConversation.responseStream.on(handleAcpResponse);

    return () => {
      unsubscribeAcp();
    };
  }, [workspace, eventPrefix]);

  useAddEventListener(`${eventPrefix}.workspace.refresh`, () => refreshWorkspace(eventPrefix, workspace), [workspace, eventPrefix]);

  // File search filter logic
  const filteredFiles = useMemo(() => {
    if (!searchText.trim()) return files;

    const filterNode = (node: IDirOrFile): IDirOrFile | null => {
      // Keep node if name matches search text
      if (node.name.toLowerCase().includes(searchText.toLowerCase())) {
        return node;
      }

      // Recursively filter children if they exist
      if (node.children?.length > 0) {
        const filteredChildren = node.children.map((child) => filterNode(child)).filter(Boolean) as IDirOrFile[];

        if (filteredChildren.length > 0) {
          return { ...node, children: filteredChildren };
        }
      }

      return null;
    };

    return files.map((file) => filterNode(file)).filter(Boolean) as IDirOrFile[];
  }, [files, searchText]);

  const hasFile = filteredFiles.length > 0 && filteredFiles[0]?.children?.length > 0;
  const hasOriginalFiles = files.length > 0 && files[0]?.children?.length > 0;

  return (
    <div className='appfin-workspace-panel size-full flex flex-col gap-12px'>
      <div className='appfin-workspace-header'>
        <div className='flex items-center gap-8px'>
          <span className='appfin-section-title text-13px flex items-center gap-6px'>
            <Folder theme='outline' size='16' fill='#1A3FA2' /> {t('common.file')}
          </span>
          {customWorkspace && <Tag color='orange'>Custom</Tag>}
        </div>
        <Button size='mini' type='text' icon={<Refresh className={loading ? 'loading lh-[1] flex' : 'flex'} theme='outline' size='14' fill='#1A3FA2' />} onClick={() => refreshWorkspace(eventPrefix, workspace)}>
          Atualizar
        </Button>
      </div>
      {hasOriginalFiles && (
        <div className='appfin-workspace-search'>
          <Input className='w-full' placeholder={t('conversation.workspace.searchPlaceholder')} value={searchText} onChange={setSearchText} allowClear prefix={<Search theme='outline' size='14' fill='#1A3FA2' />} />
        </div>
      )}
      <FlexFullContainer containerClassName='appfin-workspace-tree overflow-y-auto'>
        {!hasFile ? (
          <div className='flex-1 size-full flex items-center justify-center px-18px box-border'>
            <Empty
              description={
                <div className='flex flex-col gap-6px items-center text-center'>
                  <span className='color-#4B587C font-semibold text-13px'>{t('conversation.workspace.empty')}</span>
                  <div className='text-12px color-#6b7280'>{t('conversation.workspace.emptyDescription')}</div>
                </div>
              }
            />
          </div>
        ) : (
          <Tree
            className='!px-18px appfin-workspace-treeview'
            showLine
            selectedKeys={selected}
            treeData={filteredFiles}
            autoExpandParent
            fieldNames={{
              children: 'children',
              title: 'name',
              key: 'path',
            }}
            multiple
            renderTitle={(node) => {
              let timer: any;
              const path = node.dataRef.path;
              let time = Date.now();
              return (
                <span
                  className='flex items-center gap-4px group'
                  onClick={() => {
                    return;
                    clearTimeout(timer);
                    timer = setTimeout(() => {
                      setSelected((list) => {
                        let newList = [...list];
                        if (list.some((key) => key === path)) newList = list.filter((key) => key !== path);
                        else newList = [...list, path];
                        emitter.emit(`${eventPrefix}.selected.file`, newList);
                        return newList;
                      });
                    }, 100);
                    console.log('----click', timer, Date.now() - time);
                    time = Date.now();
                  }}
                  onDoubleClick={() => {
                    if (path === workspace) {
                      // first node is workspace
                      return ipcBridge.shell.openFile.invoke(path);
                    }
                    ipcBridge.shell.openFile.invoke(workspace + '/' + path);
                  }}
                >
                  {node.title}
                </span>
              );
            }}
            onSelect={(keys) => {
              const newKeys = keys.filter((key) => key !== workspace);
              setSelected(newKeys);
              emitter.emit(`${eventPrefix}.selected.file`, newKeys);
            }}
          ></Tree>
        )}
      </FlexFullContainer>
    </div>
  );
};

export default GeminiWorkspace;
