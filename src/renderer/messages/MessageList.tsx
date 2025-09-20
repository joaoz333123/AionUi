/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { TMessage } from '@/common/chatLib';
import classNames from 'classnames';
import React, { useEffect, useRef } from 'react';
import HOC from '../utils/HOC';
import { useMessageList } from './hooks';
import MessageAcpPermission from './MessageAcpPermission';
import MessageAcpStatus from './MessageAcpStatus';
import MessageAcpToolCall from './MessageAcpToolCall';
import MessageTips from './MessageTips';
import MessageToolCall from './MessageToolCall';
import MessageToolGroup from './MessageToolGroup';
import MessageText from './MessagetText';

const MessageItem: React.FC<{ message: TMessage }> = HOC((props) => {
  const { message } = props as { message: TMessage };
  const isAssistant = message.position === 'left';
  const isUser = message.position === 'right';
  const alignment = isAssistant ? 'justify-start' : isUser ? 'justify-end' : 'justify-center';
  const columnAlignment = isAssistant ? 'items-start' : isUser ? 'items-end' : 'items-center';

  return (
    <div className={classNames('appfin-message-row w-full px-12px', alignment)}>
      <div
        className={classNames('flex flex-col gap-8px max-w-820px w-full', columnAlignment, {
          'appfin-message-row--assistant': isAssistant,
          'appfin-message-row--user': isUser,
        })}
      >
        {isAssistant && (
          <div className='appfin-message-meta'>
            <span className='appfin-message-author'>AppFin Assistente</span>
            <span className='appfin-message-disclaimer'>Conteúdo gerado com Gemini</span>
          </div>
        )}
        {isUser && <div className='appfin-message-meta appfin-message-meta--user'>Você</div>}
        <div
          className={classNames('appfin-message-card', {
            'appfin-message-card--assistant': isAssistant,
            'appfin-message-card--user': isUser,
            'appfin-message-card--system': !isAssistant && !isUser,
          })}
        >
          {props.children}
        </div>
        {isAssistant && <div className='appfin-message-footnote'>Revise dados sensíveis antes de compartilhar.</div>}
      </div>
    </div>
  );
})(({ message }) => {
  switch (message.type) {
    case 'text':
      return <MessageText message={message}></MessageText>;
    case 'tips':
      return <MessageTips message={message}></MessageTips>;
    case 'tool_call':
      return <MessageToolCall message={message}></MessageToolCall>;
    case 'tool_group':
      return <MessageToolGroup message={message}></MessageToolGroup>;
    case 'acp_status':
      return <MessageAcpStatus message={message}></MessageAcpStatus>;
    case 'acp_permission':
      return <MessageAcpPermission message={message}></MessageAcpPermission>;
    case 'acp_tool_call':
      return <MessageAcpToolCall message={message}></MessageAcpToolCall>;
    default:
      return <div>Unknown message type: {(message as any).type}</div>;
  }
});

const MessageList: React.FC<{ className?: string }> = ({ className }) => {
  const list = useMessageList();

  const ref = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    if (ref.current) {
      ref.current.scrollTop = ref.current.scrollHeight;
    }
  };
  useEffect(() => {
    setTimeout(() => {
      scrollToBottom();
    }, 100);
  }, [list]);

  return (
    <div className={classNames('flex-1 overflow-auto h-full pb-24px box-border appfin-message-scroll', className)} ref={ref}>
      {list.map((message) => {
        return <MessageItem message={message} key={message.id}></MessageItem>;
      })}
    </div>
  );
};

export default MessageList;
