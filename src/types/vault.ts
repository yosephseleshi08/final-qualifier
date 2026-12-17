export type VaultPageType = 'excel' | 'json' | 'md' | 'text';

export interface VaultPageConfig {
  id: VaultPageType;
  label: string;
  shortLabel: string;
  description: string;
  extensions: string[];
  acceptAttr: string;
  mimeTypes: string[];
}

export interface VaultCategory {
  id: string;
  pageType: VaultPageType;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface VaultFileRecord {
  id: string;
  categoryId: string;
  pageType: VaultPageType;
  name: string;
  extension: string;
  fileTypeLabel: string;
  mimeType: string;
  size: number;
  createdAt: string;
  updatedAt: string;
  data: ArrayBuffer;
  validationWarning?: string;
}

export interface ToastMessage {
  id: string;
  variant: 'success' | 'error' | 'warning' | 'info';
  title: string;
  detail?: string;
  actionLabel?: string;
  actionPage?: VaultPageType;
}

export const VAULT_PAGES: Record<VaultPageType, VaultPageConfig> = {
  excel: {
    id: 'excel',
    label: 'Excel & CSV',
    shortLabel: 'Excel',
    description: 'Store spreadsheets and tabular datasets (.xlsx, .xls, .csv) organized by vault category.',
    extensions: ['.xlsx', '.xls', '.csv'],
    acceptAttr: '.xlsx,.xls,.csv',
    mimeTypes: [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'text/csv',
    ],
  },
  json: {
    id: 'json',
    label: 'JSON Documents',
    shortLabel: 'JSON',
    description: 'Store structured JSON payloads, configs, and schemas (.json) with automatic syntax checks.',
    extensions: ['.json'],
    acceptAttr: '.json,application/json',
    mimeTypes: ['application/json', 'text/json'],
  },
  md: {
    id: 'md',
    label: 'Markdown Notes',
    shortLabel: 'MD',
    description: 'Store documentation, briefs, and formatted notes (.md, .markdown) with live rendering.',
    extensions: ['.md', '.markdown'],
    acceptAttr: '.md,.markdown,text/markdown',
    mimeTypes: ['text/markdown', 'text/x-markdown'],
  },
  text: {
    id: 'text',
    label: 'Plain Text',
    shortLabel: 'Text',
    description: 'Store logs, prompts, scripts, and plain text records (.txt) cleanly organized.',
    extensions: ['.txt'],
    acceptAttr: '.txt,text/plain',
    mimeTypes: ['text/plain'],
  },
};

export const VAULT_PAGE_ORDER: VaultPageType[] = ['excel', 'json', 'md', 'text'];
