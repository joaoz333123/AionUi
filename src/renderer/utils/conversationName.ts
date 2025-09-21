/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { formatConversationName } from '@/common/conversation';
import type { TChatConversation } from '@/common/storage';

const getModelName = (conversation: TChatConversation): string | undefined => {
  if (conversation.type === 'gemini') {
    return conversation.model?.name;
  }
  return undefined;
};

const getModelId = (conversation: TChatConversation): string | undefined => {
  if (conversation.type === 'gemini') {
    return conversation.model?.useModel;
  }
  return undefined;
};

const getBackend = (conversation: TChatConversation) => {
  if (conversation.type === 'acp') {
    return conversation.extra?.backend;
  }
  return undefined;
};

export const getConversationDisplayName = (conversation: TChatConversation): string => {
  return formatConversationName({
    type: conversation.type,
    rawName: conversation.name,
    backend: getBackend(conversation),
    modelName: getModelName(conversation),
    modelId: getModelId(conversation),
  });
};

export const normalizeConversationName = <T extends TChatConversation>(conversation: T): { updated: T; changed: boolean } => {
  const formatted = getConversationDisplayName(conversation);
  if (formatted === conversation.name) {
    return { updated: conversation, changed: false };
  }
  return { updated: { ...conversation, name: formatted }, changed: true };
};
