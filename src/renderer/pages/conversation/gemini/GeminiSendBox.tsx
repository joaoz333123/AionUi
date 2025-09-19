import { ipcBridge } from '@/common';
import { transformMessage } from '@/common/chatLib';
import type { TProviderWithModel } from '@/common/storage';
import { uuid } from '@/common/utils';
import SendBox from '@/renderer/components/sendbox';
import { getSendBoxDraftHook } from '@/renderer/hooks/useSendBoxDraft';
import { useAddOrUpdateMessage } from '@/renderer/messages/hooks';
import { emitter, useAddEventListener } from '@/renderer/utils/emitter';
import { allSupportedExts, getCleanFileName } from '@/renderer/services/FileService';
import { useSendBoxFiles, createSetUploadFile } from '@/renderer/hooks/useSendBoxFiles';
import { Button, Tag } from '@arco-design/web-react';
import { Plus } from '@icon-park/react';
import classNames from 'classnames';
import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuditTrail } from '@/renderer/hooks/useAuditTrail';

const useGeminiSendBoxDraft = getSendBoxDraftHook('gemini', {
  _type: 'gemini',
  atPath: [],
  content: '',
  uploadFile: [],
});

const useGeminiMessage = (conversation_id: string) => {
  const addMessage = useAddOrUpdateMessage();
  const [running, setRunning] = useState(false);
  const [thought, setThought] = useState({
    description: '',
    subject: '',
  });

  useEffect(() => {
    return ipcBridge.geminiConversation.responseStream.on(async (message) => {
      if (conversation_id !== message.conversation_id) {
        return;
      }
      console.log('responseStream.message', message);
      switch (message.type) {
        case 'thought':
          setThought(message.data);
          break;
        case 'start':
          setRunning(true);
          break;
        case 'finish':
          {
            setRunning(false);
            setThought({ subject: '', description: '' });
          }
          break;
        default:
          {
            addMessage(transformMessage(message));
          }
          break;
      }
    });
  }, [conversation_id]);

  useEffect(() => {
    setRunning(false);
    setThought({ subject: '', description: '' });
    ipcBridge.conversation.get.invoke({ id: conversation_id }).then((res) => {
      if (!res) return;
      if (res.status === 'running') {
        setRunning(true);
      }
    });
  }, [conversation_id]);

  return { thought, setThought, running };
};

const EMPTY_ARRAY: string[] = [];

const useSendBoxDraft = (conversation_id: string) => {
  const { data, mutate } = useGeminiSendBoxDraft(conversation_id);

  const atPath = data?.atPath ?? EMPTY_ARRAY;
  const uploadFile = data?.uploadFile ?? EMPTY_ARRAY;
  const content = data?.content ?? '';

  const setAtPath = useCallback(
    (atPath: string[]) => {
      mutate((prev) => ({ ...prev, atPath }));
    },
    [data, mutate]
  );

  const setUploadFile = createSetUploadFile(mutate, data);

  const setContent = useCallback(
    (content: string) => {
      mutate((prev) => ({ ...prev, content }));
    },
    [data, mutate]
  );

  return {
    atPath,
    uploadFile,
    setAtPath,
    setUploadFile,
    content,
    setContent,
  };
};

const GeminiSendBox: React.FC<{
  conversation_id: string;
  model: TProviderWithModel;
}> = ({ conversation_id, model }) => {
  const { t } = useTranslation();
  const { thought, running } = useGeminiMessage(conversation_id);
  const { log: logAudit } = useAuditTrail();

  const { atPath, uploadFile, setAtPath, setUploadFile, content, setContent } = useSendBoxDraft(conversation_id);

  const addMessage = useAddOrUpdateMessage();

  // 使用共享的文件处理逻辑
  const { handleFilesAdded, processMessageWithFiles, clearFiles } = useSendBoxFiles({
    atPath,
    uploadFile,
    setAtPath,
    setUploadFile,
  });

  const onSendHandler = async (message: string) => {
    if (!model?.useModel) return;
    const msg_id = uuid();
    const preview = message.replace(/\s+/g, ' ').trim().slice(0, 160);
    message = processMessageWithFiles(message);
    addMessage(
      {
        id: msg_id,
        type: 'text',
        position: 'right',
        conversation_id,
        content: {
          content: message,
        },
      },
      true
    );
    try {
      await ipcBridge.geminiConversation.sendMessage.invoke({
        input: message,
        msg_id,
        conversation_id,
        files: uploadFile,
      });
      logAudit({
        label: 'Prompt enviado ao Gemini',
        severity: 'info',
        backend: 'gemini',
        conversationId: conversation_id,
        metadata: {
          preview,
          attachments: uploadFile.length,
          workspaceRefs: atPath.length,
        },
      });
      emitter.emit('gemini.selected.file.clear');
      if (uploadFile.length) {
        emitter.emit('gemini.workspace.refresh');
      }
      clearFiles();
    } catch (error) {
      const detail = error instanceof Error ? error.message : JSON.stringify(error);
      logAudit({
        label: 'Falha ao enviar prompt ao Gemini',
        severity: 'error',
        backend: 'gemini',
        conversationId: conversation_id,
        detail,
        metadata: {
          preview,
          attachmentsTried: uploadFile.length,
        },
      });
      throw error;
    }
  };

  useAddEventListener('gemini.selected.file', setAtPath);

  return (
    <div className='appfin-sendbox-container max-w-840px w-full mx-auto flex flex-col gap-14px'>
      {thought.subject ? (
        <div className='appfin-thought-banner'>
          <Tag color='arcoblue' size='small' className='appfin-thought-tag'>
            {thought.subject}
          </Tag>
          <span className='appfin-thought-text'>{thought.description}</span>
        </div>
      ) : null}

      <SendBox
        value={content}
        onChange={setContent}
        loading={running}
        disabled={!model?.useModel}
        placeholder={model?.useModel ? '' : t('conversation.chat.noModelSelected')}
        onStop={async () => {
          logAudit({
            label: 'Interrupção manual do streaming',
            severity: 'warning',
            backend: 'gemini',
            conversationId: conversation_id,
          });
          try {
            await ipcBridge.conversation.stop.invoke({ conversation_id });
          } catch (error) {
            const detail = error instanceof Error ? error.message : JSON.stringify(error);
            logAudit({
              label: 'Falha ao interromper geração Gemini',
              severity: 'error',
              backend: 'gemini',
              conversationId: conversation_id,
              detail,
            });
            throw error;
          }
        }}
        className={classNames('z-10 appfin-sendbox', {
          'mt-0px': !!thought.subject,
        })}
        onFilesAdded={handleFilesAdded}
        supportedExts={allSupportedExts}
        componentId={`gemini-${conversation_id}`}
        tools={
          <>
            <Button
              type='outline'
              shape='circle'
              icon={<Plus theme='outline' size='14' strokeWidth={2} fill='#1A3FA2' />}
              onClick={() => {
                ipcBridge.dialog.showOpen
                  .invoke({
                    properties: ['openFile', 'multiSelections'],
                  })
                  .then((files) => {
                    if (files && files.length > 0) {
                      setUploadFile((prev) => [...prev, ...files]);
                    }
                  });
              }}
            ></Button>
            {model && (
              <Button className='ml-4px !px-14px !h-32px' type='text' shape='round'>
                {model.useModel}
              </Button>
            )}
          </>
        }
        prefix={
          <>
            {uploadFile.map((path) => {
              return (
                <Tag
                  color='blue'
                  key={path}
                  closable
                  className='mr-4px appfin-attachment-tag'
                  onClose={() => {
                    setUploadFile(uploadFile.filter((v) => v !== path));
                  }}
                >
                  {getCleanFileName(path)}
                </Tag>
              );
            })}
            {atPath.map((path) => (
              <Tag
                key={path}
                color='gray'
                closable
                className='mr-4px appfin-attachment-tag'
                onClose={() => {
                  const newAtPath = atPath.filter((v) => v !== path);
                  emitter.emit('gemini.selected.file', newAtPath);
                  setAtPath(newAtPath);
                }}
              >
                {path}
              </Tag>
            ))}
          </>
        }
        onSend={onSendHandler}
      ></SendBox>
    </div>
  );
};

export default GeminiSendBox;
