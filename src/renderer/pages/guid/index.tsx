/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { ipcBridge } from '@/common';
import type { AcpBackend } from '@/common/acpTypes';
import type { IProvider, TProviderWithModel } from '@/common/storage';
import { ConfigStorage } from '@/common/storage';
import { uuid } from '@/common/utils';
import AppFinLogo from '@/renderer/components/appfin/AppFinLogo';
import AuditLogPanel from '@/renderer/components/appfin/AuditLogPanel';
import InsightCard from '@/renderer/components/appfin/InsightCard';
import MetricBadge from '@/renderer/components/appfin/MetricBadge';
import WorkspaceBoard from '@/renderer/components/appfin/WorkspaceBoard';
import { useAuditTrail } from '@/renderer/hooks/useAuditTrail';
import { useWorkspaceBoard } from '@/renderer/hooks/useWorkspaceBoard';
import ClaudeLogo from '@/renderer/assets/logos/claude.svg';
import GeminiLogo from '@/renderer/assets/logos/gemini.svg';
import QwenLogo from '@/renderer/assets/logos/qwen.svg';
import IflowLogo from '@/renderer/assets/logos/iflow.svg';
import { geminiModeList } from '@/renderer/hooks/useModeModeList';
import { hasSpecificModelCapability } from '@/renderer/utils/modelCapabilities';
import { allSupportedExts, type FileMetadata, getCleanFileNames } from '@/renderer/services/FileService';
import { formatFilesForMessage } from '@/renderer/hooks/useSendBoxFiles';
import { usePasteService } from '@/renderer/hooks/usePasteService';
import { useDragUpload } from '@/renderer/hooks/useDragUpload';
import { useCompositionInput } from '@/renderer/hooks/useCompositionInput';
import { Button, ConfigProvider, Dropdown, Input, Menu, Radio, Space, Tooltip } from '@arco-design/web-react';
import { Analysis, ArrowUp, DataSheet, Lightning, Plus, Workbench } from '@icon-park/react';
import classNames from 'classnames';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import useSWR from 'swr';
import styles from './index.module.css';

/**
 * 缓存Provider的可用模型列表，避免重复计算
 */
const availableModelsCache = new Map<string, string[]>();

/**
 * 获取提供商下所有可用的主力模型（带缓存）
 * @param provider - 提供商配置
 * @returns 可用的主力模型名称数组
 */
const getAvailableModels = (provider: IProvider): string[] => {
  // 生成缓存键，包含模型列表以检测变化
  const cacheKey = `${provider.id}-${(provider.model || []).join(',')}`;

  // 检查缓存
  if (availableModelsCache.has(cacheKey)) {
    return availableModelsCache.get(cacheKey)!;
  }

  // 计算可用模型
  const result: string[] = [];
  for (const modelName of provider.model || []) {
    const functionCalling = hasSpecificModelCapability(provider, modelName, 'function_calling');
    const excluded = hasSpecificModelCapability(provider, modelName, 'excludeFromPrimary');

    if ((functionCalling === true || functionCalling === undefined) && excluded !== true) {
      result.push(modelName);
    }
  }

  // 缓存结果
  availableModelsCache.set(cacheKey, result);
  return result;
};

/**
 * 检查提供商是否有可用的主力对话模型（高效版本）
 * @param provider - 提供商配置
 * @returns true 表示提供商有可用模型，false 表示无可用模型
 */
const hasAvailableModels = (provider: IProvider): boolean => {
  // 直接使用缓存的结果，避免重复计算
  const availableModels = getAvailableModels(provider);
  return availableModels.length > 0;
};

const useModelList = () => {
  const geminiConfig = useSWR('gemini.config', () => {
    return ConfigStorage.get('gemini.config');
  });
  const { data: isGoogleAuth } = useSWR('google.auth.status' + geminiConfig.data?.proxy, () => {
    return ipcBridge.googleAuth.status.invoke({ proxy: geminiConfig.data?.proxy }).then((data) => {
      return data.success;
    });
  });
  const { data: modelConfig } = useSWR('model.config.welcome', () => {
    return ipcBridge.mode.getModelConfig.invoke().then((data) => {
      return (data || []).filter((platform) => !!platform.model.length);
    });
  });

  const modelList = useMemo(() => {
    let allProviders: IProvider[] = [];

    if (isGoogleAuth) {
      const geminiProvider: IProvider = {
        id: uuid(),
        name: 'Gemini Google Auth',
        platform: 'gemini-with-google-auth',
        baseUrl: '',
        apiKey: '',
        model: geminiModeList.map((v) => v.value),
        capabilities: [{ type: 'text' }, { type: 'vision' }, { type: 'function_calling' }],
      };
      allProviders = [geminiProvider, ...(modelConfig || [])];
    } else {
      allProviders = modelConfig || [];
    }

    // 过滤出有可用主力模型的提供商
    return allProviders.filter(hasAvailableModels);
  }, [isGoogleAuth, modelConfig]);

  return { modelList, isGoogleAuth };
};

const HIGHLIGHT_STORAGE_KEY = 'appfin.guid.highlight';

const Guid: React.FC = () => {
  const { t } = useTranslation();
  const { log: logAudit } = useAuditTrail();
  const guidContainerRef = useRef<HTMLDivElement>(null);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [files, setFiles] = useState<string[]>([]);
  const [dir, setDir] = useState<string>('');
  const [currentModel, _setCurrentModel] = useState<TProviderWithModel>();
  const [selectedAgent, setSelectedAgent] = useState<AcpBackend | null>('gemini');
  const [availableAgents, setAvailableAgents] = useState<Array<{ backend: AcpBackend; name: string; cliPath?: string }>>();
  const navigate = useNavigate();
  const location = useLocation();
  const focusFromState = (location.state as { focus?: string } | undefined)?.focus;
  const [highlightedCard, setHighlightedCard] = useState<string>('dashboards');
  const { tasks: workspaceTasks, loading: workspaceLoading, summary: workspaceSummary, refresh: refreshWorkspaceBoard, lastUpdatedAt: workspaceLastUpdated } = useWorkspaceBoard();

  const setCurrentModel = async (modelInfo: TProviderWithModel) => {
    await ConfigStorage.set('gemini.defaultModel', modelInfo.useModel);
    _setCurrentModel(modelInfo);
  };

  // 粘贴功能集成
  const componentId = 'guid-textarea';

  // 处理粘贴的文件
  const handleFilesAdded = useCallback((pastedFiles: FileMetadata[]) => {
    const filePaths = pastedFiles.map((file) => file.path);
    setFiles((prevFiles) => [...prevFiles, ...filePaths]);
    setDir('');
  }, []);

  const { isFileDragging, dragHandlers } = useDragUpload({
    supportedExts: allSupportedExts,
    onFilesAdded: handleFilesAdded,
  });

  const { handleFocus } = usePasteService({
    componentId,
    supportedExts: allSupportedExts,
    onFilesAdded: handleFilesAdded,
  });

  const { data: availableAgentsData } = useSWR('acp.agents.available', async () => {
    const result = await ipcBridge.acpConversation.getAvailableAgents.invoke();
    if (result.success) {
      return result.data.filter((agent) => !(agent.backend === 'gemini' && agent.cliPath));
    }
    return [];
  });

  useEffect(() => {
    if (availableAgentsData) {
      setAvailableAgents(availableAgentsData);
    }
  }, [availableAgentsData]);

  useEffect(() => {
    if (focusFromState) {
      setHighlightedCard(focusFromState);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(HIGHLIGHT_STORAGE_KEY, focusFromState);
      }
      return;
    }

    if (typeof window !== 'undefined') {
      const stored = window.localStorage.getItem(HIGHLIGHT_STORAGE_KEY);
      setHighlightedCard(stored || 'dashboards');
    }
  }, [focusFromState]);

  useEffect(() => {
    if (focusFromState === 'automations') {
      const automationAgent = availableAgents?.find((agent) => agent.backend !== 'gemini') || availableAgents?.[0];
      if (automationAgent && selectedAgent !== automationAgent.backend) {
        setSelectedAgent(automationAgent.backend);
      }
    } else if (selectedAgent !== 'gemini') {
      setSelectedAgent('gemini');
    }
  }, [focusFromState, availableAgents, selectedAgent]);

  const handleSend = async () => {
    if (!input.trim()) return;
    if (!selectedAgent) {
      alert('Selecione um agente para continuar.');
      return;
    }

    if (selectedAgent === 'gemini') {
      if (!currentModel) return;
      const initialMessage = files.length > 0 ? `${formatFilesForMessage(files)} ${input}` : input;
      try {
        const conversation = await ipcBridge.conversation.create.invoke({
          type: 'gemini',
          name: input,
          model: currentModel,
          extra: {
            defaultFiles: files,
            workspace: dir,
            webSearchEngine: isGoogleAuth ? 'google' : 'default',
          },
        });

        logAudit({
          label: 'Nova conversa Gemini criada',
          severity: 'info',
          backend: 'gemini',
          conversationId: conversation.id,
          metadata: {
            workspace: dir || undefined,
            files: files.length,
            model: currentModel.useModel,
          },
        });

        try {
          await ipcBridge.geminiConversation.sendMessage.invoke({
            input: initialMessage,
            conversation_id: conversation.id,
            msg_id: uuid(),
          });
          logAudit({
            label: 'Briefing inicial enviado',
            severity: 'info',
            backend: 'gemini',
            conversationId: conversation.id,
            metadata: {
              preview: initialMessage.replace(/\s+/g, ' ').trim().slice(0, 160),
              attachments: files.length,
              workspace: dir || undefined,
            },
          });
        } catch (error: any) {
          const detail = error?.message || String(error);
          (error as any).__appfinLogged = true;
          logAudit({
            label: 'Falha ao enviar mensagem inicial Gemini',
            severity: 'error',
            backend: 'gemini',
            conversationId: conversation.id,
            detail,
          });
          throw error;
        }

        navigate(`/conversation/${conversation.id}`);
      } catch (error: any) {
        if (!error?.__appfinLogged) {
          logAudit({
            label: 'Falha ao preparar conversa Gemini',
            severity: 'error',
            backend: 'gemini',
            detail: error?.message || String(error),
            metadata: { workspace: dir || undefined },
          });
        }
        console.error('Failed to create or send Gemini message:', error);
        alert(`Failed to create Gemini conversation: ${error.message || error}`);
        throw error;
      }
      return;
    }

    const agentInfo = availableAgents?.find((a) => a.backend === selectedAgent);
    if (!agentInfo) {
      alert(`${selectedAgent} CLI not found or not configured. Please ensure it's installed and accessible.`);
      return;
    }

    const workingDir = dir;
    const sanitizedInput = input.replace(/\s+/g, ' ').trim().slice(0, 160);

    try {
      const conversation = await ipcBridge.conversation.create.invoke({
        type: 'acp',
        name: input,
        model: currentModel!,
        extra: {
          defaultFiles: files,
          workspace: workingDir,
          backend: selectedAgent,
          cliPath: agentInfo.cliPath,
        },
      });

      if (!conversation || !conversation.id) {
        alert('Failed to create ACP conversation. Please check your ACP configuration and ensure the CLI is installed.');
        return;
      }

      logAudit({
        label: 'Nova conversa ACP criada',
        severity: 'info',
        backend: selectedAgent,
        conversationId: conversation.id,
        metadata: {
          workspace: workingDir || undefined,
          files: files.length,
        },
      });

      try {
        await ipcBridge.acpConversation.sendMessage.invoke({
          input,
          files: files.length > 0 ? files : undefined,
          conversation_id: conversation.id,
          msg_id: uuid(),
        });

        logAudit({
          label: 'Briefing inicial enviado ao ACP',
          severity: 'info',
          backend: selectedAgent,
          conversationId: conversation.id,
          metadata: {
            preview: sanitizedInput,
            attachments: files.length,
            workspace: workingDir || undefined,
          },
        });
      } catch (error: any) {
        const detail = error?.message || String(error);
        (error as any).__appfinLogged = true;
        logAudit({
          label: 'Falha ao enviar mensagem inicial ACP',
          severity: 'error',
          backend: selectedAgent,
          conversationId: conversation.id,
          detail,
        });
        throw error;
      }

      const initialMessage = {
        input,
        files: files.length > 0 ? files : undefined,
      };

      sessionStorage.setItem(`acp_initial_message_${conversation.id}`, JSON.stringify(initialMessage));

      navigate(`/conversation/${conversation.id}`);
    } catch (error: any) {
      if (!error?.__appfinLogged) {
        logAudit({
          label: 'Falha ao preparar conversa ACP',
          severity: 'error',
          backend: selectedAgent,
          detail: error?.message || String(error),
        });
      }

      console.error('Failed to create ACP conversation:', error);

      if (error?.message?.includes('[ACP-AUTH-')) {
        console.error('ACP认证错误详情:', error.message);
        const confirmed = window.confirm(`ACP ${selectedAgent} 认证失败：\n\n${error.message}\n\n是否现在前往设置页面配置？`);
        if (confirmed) {
          navigate('/settings/model');
        }
      } else {
        alert(`Failed to create ${selectedAgent} ACP conversation. Please check your ACP configuration and ensure the CLI is instalado.`);
      }
      throw error;
    }
  };

  const sendMessageHandler = () => {
    setLoading(true);
    handleSend()
      .then(() => {
        setInput('');
      })
      .catch((error) => {
        console.error('Failed to send message:', error);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const { compositionHandlers, createKeyDownHandler } = useCompositionInput();
  const { modelList, isGoogleAuth } = useModelList();

  const setDefaultModel = async () => {
    const useModel = await ConfigStorage.get('gemini.defaultModel');
    const defaultModel = modelList.find((m) => m.model.includes(useModel)) || modelList[0];
    if (!defaultModel) return;
    _setCurrentModel({
      ...defaultModel,
      useModel: defaultModel.model.find((m) => m == useModel) || defaultModel.model[0],
    });
  };

  useEffect(() => {
    setDefaultModel();
  }, [modelList]);

  const applyTemplate = (template: string, focusKey: string, options?: { prefillWorkspace?: boolean; agent?: AcpBackend | null; scrollIntoView?: boolean }) => {
    setHighlightedCard(focusKey);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(HIGHLIGHT_STORAGE_KEY, focusKey);
    }

    setInput(template);

    if (options?.prefillWorkspace && workspaceTasks.length > 0) {
      setFiles([]);
      setDir(workspaceTasks[0].workspacePath);
    }

    if (options?.agent) {
      setSelectedAgent(options.agent);
    } else if (focusKey !== 'automations') {
      setSelectedAgent('gemini');
    }

    if (options?.scrollIntoView !== false) {
      window.setTimeout(() => {
        const textarea = document.getElementById(componentId);
        textarea?.focus();
        textarea?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 24);
    }
  };

  return (
    <ConfigProvider getPopupContainer={() => guidContainerRef.current || document.body}>
      <div ref={guidContainerRef} className='h-full w-full overflow-y-auto'>
        <div className='max-w-6xl mx-auto px-28px py-28px flex flex-col gap-28px'>
          <div className='appfin-surface-card px-28px py-28px flex flex-col lg:flex-row gap-24px items-start'>
            <div className='flex-1 flex flex-col gap-18px'>
              <div className='flex items-center gap-10px'>
                <AppFinLogo subtitle='Painel financeiro inteligente' />
                <span className='appfin-badge'>Dashboard inicial</span>
              </div>
              <div className='flex flex-col gap-8px'>
                <h1 className='text-28px font-semibold text-#0F172A'>Transforme dados de obra em decisões financeiras</h1>
                <p className='text-14px color-#4B587C max-w-xl'>Combine modelos Gemini com automações de CLI para gerar telas, relatórios e insights operacionais sem sair do AppFin.</p>
              </div>
              <div className='flex flex-wrap gap-12px'>
                <MetricBadge label='Projetos ativos' value={`${workspaceSummary.active} em execução`} tone='accent' icon={<Workbench theme='outline' size='16' fill='#087748' />} />
                <MetricBadge label='Modelos disponíveis' value={`${modelList.length} provedores`} icon={<Analysis theme='outline' size='16' fill='#1A3FA2' />} />
                <MetricBadge label='Arquivos anexados' value={`${files.length} arquivos`} tone='neutral' icon={<DataSheet theme='outline' size='16' fill='#475467' />} />
              </div>
            </div>
            <div className='w-full max-w-320px'>
              <div className='appfin-mosaic'>
                <div className='appfin-mosaic-tile'></div>
                <div className='appfin-mosaic-tile'></div>
                <div className='appfin-mosaic-tile'></div>
                <div className='appfin-mosaic-tile'></div>
              </div>
            </div>
          </div>

          <div className='grid gap-16px grid-cols-1 lg:grid-cols-3'>
            <InsightCard title='Análise de Caixa Instantânea' description='Monte projeções de fluxo e acompanhe variações com base nas últimas planilhas enviadas.' icon={<Analysis theme='outline' size='22' fill='#1A3FA2' />} highlight='Sugestão: combine Gemini Flash com dados contábeis.' actionLabel='Gerar painel' onAction={() => applyTemplate('Monte uma análise de fluxo de caixa consolidando entradas, saídas e previsão dos próximos 90 dias.', 'dashboards', { prefillWorkspace: true })} className={classNames({ 'border-#2251F5/60 shadow-[0_24px_48px_-30px_rgba(34,81,245,0.55)]': highlightedCard === 'dashboards' })} />
            <InsightCard
              title='Fluxo de Obras Automatizado'
              description='Dispare agentes para conferir medições, cronogramas e pendências direto do workspace.'
              icon={<Workbench theme='outline' size='22' fill='#1DBF73' />}
              highlight='Use automations para sincronizar dados do canteiro.'
              actionLabel='Iniciar automação'
              onAction={() => {
                const automationAgent = availableAgents?.find((agent) => agent.backend !== 'gemini') || availableAgents?.[0];
                if (automationAgent) {
                  setSelectedAgent(automationAgent.backend);
                }
                applyTemplate('Execute a automação de conferência de obra e gere um resumo do progresso por frente.', 'automations', { prefillWorkspace: true, agent: automationAgent?.backend || selectedAgent });
              }}
              className={classNames({ 'border-#2251F5/60 shadow-[0_24px_48px_-30px_rgba(34,81,245,0.55)]': highlightedCard === 'automations' })}
            />
            <InsightCard title='KPIs Financeiros Comparativos' description='Gere dashboards com KPIs de margem, payback e custo real versus orçado.' icon={<DataSheet theme='outline' size='22' fill='#4B587C' />} highlight='Ideal para reuniões de diretoria e investidores.' actionLabel='Criar relatório' onAction={() => applyTemplate('Elabore um relatório executivo com KPIs de margem, payback e custo real vs orçado.', 'reports', { prefillWorkspace: true })} className={classNames({ 'border-#2251F5/60 shadow-[0_24px_48px_-30px_rgba(34,81,245,0.55)]': highlightedCard === 'reports' })} />
          </div>

          <div className='grid gap-24px lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]'>
            <div className='flex flex-col gap-24px'>
              <div
                className={classNames('appfin-card p-26px flex flex-col gap-18px transition-all duration-200', {
                  'border-dashed border-#2251F5/45 bg-#2251F5/6': isFileDragging,
                })}
                style={{ minHeight: 320 }}
                {...dragHandlers}
              >
                <div className='flex flex-col gap-6px'>
                  <span className='text-16px font-semibold text-#0F172A'>Descreva a tela ou análise desejada</span>
                  <span className='text-12px color-#4B587C'>Cole dados, arraste arquivos ou indique um diretório do workspace AppFin.</span>
                </div>
                <div className='border border-#E4E9F2 rd-18px bg-white/90 p-18px'>
                  <Input.TextArea id={componentId} rows={5} placeholder={t('conversation.welcome.placeholder')} className='text-15px !bg-transparent !b-none !resize-none !p-0' value={input} onChange={(v) => setInput(v)} onFocus={handleFocus} {...compositionHandlers} onKeyDown={createKeyDownHandler(sendMessageHandler)}></Input.TextArea>
                </div>
                <div className='flex flex-wrap items-center justify-between gap-12px'>
                  <div className='flex flex-wrap items-center gap-12px text-12px color-#4B587C'>
                    <Dropdown
                      trigger='click'
                      droplist={
                        <Menu
                          onClickMenuItem={(key) => {
                            const isFile = key === 'file';
                            ipcBridge.dialog.showOpen
                              .invoke({
                                properties: isFile ? ['openFile', 'multiSelections'] : ['openDirectory'],
                              })
                              .then((paths) => {
                                if (isFile) {
                                  if (paths && paths.length > 0) {
                                    setFiles((prev) => [...prev, ...paths]);
                                  }
                                  setDir('');
                                } else {
                                  setFiles([]);
                                  setDir(paths?.[0] || '');
                                }
                              });
                          }}
                        >
                          <Menu.Item key='file'>{t('conversation.welcome.uploadFile')}</Menu.Item>
                          <Menu.Item key='dir'>{t('conversation.welcome.linkFolder')}</Menu.Item>
                        </Menu>
                      }
                    >
                      <Button type='outline' icon={<Plus theme='outline' size='16' fill='#1A3FA2' />}>
                        Anexar recursos
                      </Button>
                    </Dropdown>
                    {files.length > 0 && (
                      <Tooltip className='!max-w-max' content={<span className='whitespace-break-spaces'>{getCleanFileNames(files).join('\n')}</span>}>
                        <span>{files.length} arquivos selecionados</span>
                      </Tooltip>
                    )}
                    {!!dir && (
                      <Tooltip className='!max-w-max' content={<span className='whitespace-break-spaces'>{dir}</span>}>
                        <span>Workspace: {dir}</span>
                      </Tooltip>
                    )}
                    {currentModel && <MetricBadge label='Modelo ativo' value={currentModel.useModel} tone='neutral' className='!shadow-none' icon={<Lightning theme='outline' size='16' fill='#475467' />} />}
                  </div>
                  <div className='flex items-center gap-10px'>
                    {selectedAgent === 'gemini' && (
                      <Dropdown
                        trigger='click'
                        droplist={
                          <Menu selectedKeys={currentModel ? [currentModel.id + currentModel.useModel] : []}>
                            {(modelList || []).map((provider) => {
                              const availableModels = getAvailableModels(provider);
                              return (
                                <Menu.ItemGroup title={provider.name} key={provider.id}>
                                  {availableModels.map((modelName) => (
                                    <Menu.Item
                                      key={provider.id + modelName}
                                      className={classNames({ '!bg-#f2f3f5': currentModel?.id + currentModel?.useModel === provider.id + modelName })}
                                      onClick={() => {
                                        setCurrentModel({ ...provider, useModel: modelName });
                                      }}
                                    >
                                      {modelName}
                                    </Menu.Item>
                                  ))}
                                </Menu.ItemGroup>
                              );
                            })}
                          </Menu>
                        }
                      >
                        <Button type='outline'>{currentModel ? currentModel.useModel : 'Selecionar modelo'}</Button>
                      </Dropdown>
                    )}
                    <Button shape='circle' type='primary' loading={loading} disabled={(!selectedAgent || selectedAgent === 'gemini') && !currentModel} icon={<ArrowUp theme='outline' size='16' fill='white' strokeWidth={2} />} onClick={handleSend} />
                  </div>
                </div>
              </div>

              {availableAgents && availableAgents.length > 0 && (
                <div className='appfin-card p-22px flex flex-col gap-16px'>
                  <div className='flex flex-wrap items-center justify-between gap-8px'>
                    <span className='text-14px font-semibold text-#0F172A'>Automations detectadas</span>
                    <span className='text-12px color-#4B587C'>Selecione o agente para execução assistida</span>
                  </div>
                  <Space direction='horizontal' className={styles.roundedSpace} style={{ width: '100%' }}>
                    <Radio.Group
                      type='button'
                      className={styles.roundedRadioGroup}
                      value={selectedAgent}
                      onChange={(value) => {
                        setSelectedAgent(value as AcpBackend);
                      }}
                      options={availableAgents.map((agent) => ({
                        label: (
                          <div className='flex items-center gap-8px px-8px py-4px'>
                            <img src={agent.backend === 'claude' ? ClaudeLogo : agent.backend === 'gemini' ? GeminiLogo : agent.backend === 'qwen' ? QwenLogo : agent.backend === 'iflow' ? IflowLogo : ''} alt={`${agent.backend} logo`} width={16} height={16} style={{ objectFit: 'contain' }} />
                            <span className='font-medium text-13px'>{agent.name}</span>
                          </div>
                        ),
                        value: agent.backend,
                      }))}
                    />
                  </Space>
                </div>
              )}
            </div>

            <div className='flex flex-col gap-24px'>
              <div className='appfin-card p-22px flex flex-col gap-12px'>
                <span className='text-13px font-semibold text-#0F172A'>To-Do do Projeto</span>
                <span className='text-12px color-#4B587C'>Acompanhe rapidamente os workspaces monitorados e o status financeiro.</span>
                <WorkspaceBoard tasks={workspaceTasks} loading={workspaceLoading} lastUpdated={workspaceLastUpdated} onRefresh={refreshWorkspaceBoard} />
              </div>
              <div className='appfin-card p-22px flex flex-col gap-16px'>
                <AuditLogPanel limit={6} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </ConfigProvider>
  );
};

export default Guid;
