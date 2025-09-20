/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { IMessageAcpToolCall } from '@/common/chatLib';
import { Tag } from '@arco-design/web-react';
import { diffStringsUnified } from 'jest-diff';
import React from 'react';
import Diff2Html from '../components/Diff2Html';
import MarkdownView from '../components/Markdown';

const STATUS_COLOR: Record<string, { color: string; label: string }> = {
  pending: { color: 'blue', label: 'Pendente' },
  in_progress: { color: 'orange', label: 'Em execução' },
  completed: { color: 'green', label: 'Concluído' },
  failed: { color: 'red', label: 'Falhou' },
};

const StatusTag: React.FC<{ status: string | undefined }> = ({ status }) => {
  if (!status) {
    return null;
  }
  const statusKey = status.toLowerCase();
  const tagInfo = STATUS_COLOR[statusKey] || { color: 'gray', label: status };
  return (
    <Tag size='small' color={tagInfo.color} className='uppercase tracking-wide text-10px'>
      {tagInfo.label}
    </Tag>
  );
};

const ContentView: React.FC<{ content: IMessageAcpToolCall['content']['update']['content'][number] }> = ({ content }) => {
  if (!content) return null;

  if (content.type === 'diff') {
    const oldText = content.oldText || '';
    const newText = content.newText || '';
    const diff = diffStringsUnified(oldText, newText);
    const filePath = content.path?.split(/[/\\]/).pop() || content.path || 'arquivo';
    const formattedDiff = `diff --git a/${filePath} b/${filePath}\n--- a/${filePath}\n+++ b/${filePath}\n${diff}`;
    return <Diff2Html diff={formattedDiff} title={`Arquivo: ${filePath}`} className='appfin-diff-card' />;
  }

  const contentAny = content as any;
  if (content.type === 'content' && contentAny?.content?.type === 'text' && contentAny.content.text) {
    return (
      <div className='bg-#EEF2FF border border-#C7D2FE rounded-10px px-12px py-10px text-13px text-#1F2937 break-words'>
        <MarkdownView>{contentAny.content.text}</MarkdownView>
      </div>
    );
  }

  return null;
};

const RawInputView: React.FC<{ rawInput: IMessageAcpToolCall['content']['update']['rawInput'] }> = ({ rawInput }) => {
  if (!rawInput) {
    return null;
  }

  if (typeof rawInput === 'string') {
    return (
      <div className='bg-#0F172A text-#E2E8F0 rounded-8px px-12px py-10px font-mono text-12px overflow-x-auto'>
        <MarkdownView>{`\`\`\`\n${rawInput}\n\`\`\``}</MarkdownView>
      </div>
    );
  }

  return <pre className='bg-#0F172A text-#E2E8F0 rounded-8px px-12px py-10px text-12px overflow-x-auto'>{JSON.stringify(rawInput, null, 2)}</pre>;
};

const formatKind = (kind?: string) => {
  switch (kind) {
    case 'edit':
      return 'Edição de arquivo';
    case 'read':
      return 'Leitura de arquivo';
    case 'execute':
      return 'Execução de comando';
    default:
      return kind || 'Ação ACP';
  }
};

const MessageAcpToolCall: React.FC<{ message: IMessageAcpToolCall }> = ({ message }) => {
  const update = message.content?.update;
  if (!update) {
    return null;
  }

  const { toolCallId, kind, title, status, rawInput, content, locations } = update;
  const header = title || formatKind(kind);

  return (
    <div className='appfin-acp-toolcall flex flex-col gap-12px border border-#CBD5F5 bg-#F8FAFF rounded-12px px-14px py-12px'>
      <div className='flex flex-wrap items-center gap-8px text-13px font-semibold text-#1F2937'>
        <span>{header}</span>
        <StatusTag status={status} />
      </div>

      <div className='text-12px text-#4B587C italic'>{formatKind(kind)}</div>

      <RawInputView rawInput={rawInput} />

      {Array.isArray(content) && content.length > 0 && (
        <div className='flex flex-col gap-10px'>
          {content.map((item, index) => (
            <ContentView key={index} content={item} />
          ))}
        </div>
      )}

      {Array.isArray(locations) && locations.length > 0 && (
        <div className='flex flex-col gap-4px text-11px text-#475569'>
          <span className='font-semibold uppercase tracking-wide text-#1E293B'>Arquivos afetados</span>
          <ul className='list-disc pl-18px flex flex-col gap-2px'>
            {locations.map((location, index) => (
              <li key={index} className='break-all'>
                {(location as any)?.path || JSON.stringify(location)}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className='text-10px uppercase tracking-wide text-#64748B'>Tool Call ID: {toolCallId}</div>
    </div>
  );
};

export default MessageAcpToolCall;
