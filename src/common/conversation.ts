/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { ACP_BACKENDS_ALL, type AcpBackend } from './acpTypes';

const MAX_CONVERSATION_NAME_LENGTH = 64;

const sanitizeSeed = (seed?: string | null): string | null => {
  if (!seed) return null;

  const normalized = seed
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\u00a0/g, ' ')
    .trim();

  if (!normalized) {
    return null;
  }

  const stripped = normalized.replace(/^[\s#>*\-\d.)\u2022•]+/, '');
  if (!stripped) {
    return null;
  }

  if (stripped.length <= MAX_CONVERSATION_NAME_LENGTH) {
    return stripped;
  }

  return stripped.slice(0, MAX_CONVERSATION_NAME_LENGTH).trimEnd() + '…';
};

const prettifyModelId = (modelId?: string | null): string | undefined => {
  if (!modelId) return undefined;
  const lastSegment = modelId.split('/').pop() || modelId;
  if (!lastSegment) return undefined;
  return lastSegment.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
};

const getGeminiPrefix = (modelName?: string | null, modelId?: string | null): string => {
  if (modelName && modelName.trim()) {
    return modelName.trim();
  }
  const prettified = prettifyModelId(modelId);
  if (prettified) {
    return `Gemini ${prettified}`.trim();
  }
  return 'Gemini';
};

const getAcpPrefix = (backend?: AcpBackend): string => {
  if (backend && ACP_BACKENDS_ALL[backend]) {
    return ACP_BACKENDS_ALL[backend].name;
  }
  return 'ACP';
};

export interface FormatConversationNameOptions {
  type: 'gemini' | 'acp';
  rawName?: string | null;
  backend?: AcpBackend;
  modelName?: string | null;
  modelId?: string | null;
}

export const formatConversationName = ({ type, rawName, backend, modelName, modelId }: FormatConversationNameOptions): string => {
  const sanitizedSeed = sanitizeSeed(rawName);
  const prefix = type === 'acp' ? getAcpPrefix(backend) : getGeminiPrefix(modelName, modelId);
  const normalizedPrefix = prefix.trim();

  if (!sanitizedSeed) {
    return normalizedPrefix || 'Chat';
  }

  if (sanitizedSeed.toLowerCase().startsWith(normalizedPrefix.toLowerCase())) {
    return sanitizedSeed;
  }

  const normalizedExisting = rawName?.trim();
  if (normalizedExisting && normalizedExisting.toLowerCase().startsWith(normalizedPrefix.toLowerCase())) {
    return normalizedExisting;
  }

  return `${normalizedPrefix} • ${sanitizedSeed}`;
};

export const summarizeConversationSeed = (seed?: string | null): string | null => sanitizeSeed(seed);

export const conversationNameHelpers = {
  sanitizeSeed,
  prettifyModelId,
};
