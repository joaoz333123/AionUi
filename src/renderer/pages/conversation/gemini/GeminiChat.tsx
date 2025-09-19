/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { TProviderWithModel } from '@/common/storage';
import FlexFullContainer from '@renderer/components/FlexFullContainer';
import MessageList from '@renderer/messages/MessageList';
import { MessageListProvider, useMessageLstCache } from '@renderer/messages/hooks';
import HOC from '@renderer/utils/HOC';
import React, { useEffect } from 'react';
import LocalImageView from '../../../components/LocalImageView';
import GeminiSendBox from './GeminiSendBox';
import SafetyIndicator from '@/renderer/components/appfin/SafetyIndicator';
import { GeminiSafetyProvider } from '@/renderer/hooks/useGeminiSafety';

const GeminiChat: React.FC<{
  conversation_id: string;
  model: TProviderWithModel;
  workspace: string;
}> = ({ conversation_id, model, workspace }) => {
  useMessageLstCache(conversation_id);
  const updateLocalImage = LocalImageView.useUpdateLocalImage();
  useEffect(() => {
    updateLocalImage({ root: workspace });
  }, [workspace]);

  return (
    <div className='h-full flex flex-col gap-18px px-28px py-26px appfin-conversation-shell'>
      <SafetyIndicator />
      <FlexFullContainer containerClassName='appfin-conversation-stream min-h-0'>
        <MessageList className='flex-1'></MessageList>
      </FlexFullContainer>
      <div className='appfin-ai-disclaimer'>Respostas geradas pelos modelos configurados no AppFin. Valide informações estratégicas antes de avançar.</div>
      <GeminiSendBox conversation_id={conversation_id} model={model}></GeminiSendBox>
    </div>
  );
};

export default HOC.Wrapper(GeminiSafetyProvider, MessageListProvider, LocalImageView.Provider)(GeminiChat);
