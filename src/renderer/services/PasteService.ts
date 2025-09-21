/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { ipcBridge } from '@/common';
import type { FileMetadata } from './FileService';
import { getFileExtension } from './FileService';

type PasteHandler = (event: ClipboardEvent) => Promise<boolean>;

// MIME 类型到文件扩展名的映射
function getExtensionFromMimeType(mimeType: string): string {
  const mimeMap: Record<string, string> = {
    'image/png': '.png',
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/gif': '.gif',
    'image/webp': '.webp',
    'image/bmp': '.bmp',
    'image/svg+xml': '.svg',
  };
  return mimeMap[mimeType] || '.png'; // 默认为 .png
}

class PasteServiceClass {
  private handlers: Map<string, PasteHandler> = new Map();
  private lastFocusedComponent: string | null = null;
  private isInitialized = false;

  // 初始化全局粘贴监听
  init() {
    if (this.isInitialized) return;

    document.addEventListener('paste', this.handleGlobalPaste);
    this.isInitialized = true;
  }

  // 注册组件的粘贴处理器
  registerHandler(componentId: string, handler: PasteHandler) {
    this.handlers.set(componentId, handler);
  }

  // 注销组件的粘贴处理器
  unregisterHandler(componentId: string) {
    this.handlers.delete(componentId);
  }

  // 设置当前焦点组件
  setLastFocusedComponent(componentId: string) {
    this.lastFocusedComponent = componentId;
  }

  // 全局粘贴事件处理
  private handleGlobalPaste = async (event: ClipboardEvent) => {
    if (!this.lastFocusedComponent) return;

    const handler = this.handlers.get(this.lastFocusedComponent);
    if (handler) {
      const handled = await handler(event);
      if (handled) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
  };

  // 通用粘贴处理逻辑
  async handlePaste(event: ClipboardEvent, supportedExts: string[], onFilesAdded: (files: FileMetadata[]) => void, onTextAdded?: (text: string) => void, currentText?: string): Promise<boolean> {
    const clipboardText = event.clipboardData?.getData('text') ?? '';
    const files = event.clipboardData?.files;

    if (clipboardText && (!files || files.length === 0)) {
      if (onTextAdded) {
        onTextAdded(currentText ? currentText + clipboardText : clipboardText);
      }
      return false;
    }

    if (!files || files.length === 0) {
      return false;
    }

    const fileList: FileMetadata[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const filePath = (file as File & { path?: string }).path;

      if (!filePath && file.type.startsWith('image/')) {
        const extension = getFileExtension(file.name) || getExtensionFromMimeType(file.type);

        if (!supportedExts.includes(extension)) {
          console.warn(`Unsupported image type: ${file.type}, extension: ${extension}`);
          continue;
        }

        try {
          const arrayBuffer = await file.arrayBuffer();
          const uint8Array = new Uint8Array(arrayBuffer);
          const now = new Date();
          const timeStr = `${now.getHours().toString().padStart(2, '0')}${now.getMinutes().toString().padStart(2, '0')}${now.getSeconds().toString().padStart(2, '0')}`;
          const isSystemGenerated = file.name && /^[a-zA-Z]?_?\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}/.test(file.name);
          const fileName = file.name && !isSystemGenerated ? file.name : `pasted_image_${timeStr}${extension}`;
          const tempPath = await ipcBridge.fs.createTempFile.invoke({ fileName });

          if (tempPath) {
            await ipcBridge.fs.writeFile.invoke({ path: tempPath, data: uint8Array });
            fileList.push({
              name: fileName,
              path: tempPath,
              size: file.size,
              type: file.type,
              lastModified: Date.now(),
            });
          }
        } catch (error) {
          console.error('创建临时文件失败:', error);
        }
        continue;
      }

      if (filePath) {
        const extension = getFileExtension(file.name);

        if (!supportedExts.includes(extension)) {
          console.warn(`Unsupported file type: ${file.name}, extension: ${extension}`);
          continue;
        }

        fileList.push({
          name: file.name,
          path: filePath,
          size: file.size,
          type: file.type,
          lastModified: file.lastModified,
        });
        continue;
      }

      const extension = getFileExtension(file.name) || getExtensionFromMimeType(file.type);

      if (!supportedExts.includes(extension)) {
        console.warn(`Unsupported file type: ${file.name}, extension: ${extension}`);
        continue;
      }

      try {
        const arrayBuffer = await file.arrayBuffer();
        const uint8Array = new Uint8Array(arrayBuffer);
        const tempPath = await ipcBridge.fs.createTempFile.invoke({ fileName: file.name });

        if (tempPath) {
          await ipcBridge.fs.writeFile.invoke({ path: tempPath, data: uint8Array });
          fileList.push({
            name: file.name,
            path: tempPath,
            size: file.size,
            type: file.type,
            lastModified: Date.now(),
          });
        }
      } catch (error) {
        console.error('创建临时文件失败:', error);
      }
    }

    if (!fileList.length) {
      return false;
    }

    onFilesAdded(fileList);
    return true;
  }

  // 清理资源
  destroy() {
    if (this.isInitialized) {
      document.removeEventListener('paste', this.handleGlobalPaste);
      this.handlers.clear();
      this.lastFocusedComponent = null;
      this.isInitialized = false;
    }
  }
}

// 导出单例实例
export const PasteService = new PasteServiceClass();
