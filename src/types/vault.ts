export type VaultPageType = 'excel' | 'json' | 'md' | 'text';

export type VaultCategoryColor =
  | 'emerald'
  | 'sky'
  | 'violet'
  | 'amber'
  | 'rose'
  | 'teal'
  | 'indigo'
  | 'slate';

export interface CategoryColorTheme {
  id: VaultCategoryColor;
  label: string;
  swatchClass: string;
  iconBoxClass: string;
  cardBorderClass: string;
  addButtonClass: string;
}

export const CATEGORY_COLOR_ORDER: VaultCategoryColor[] = [
  'emerald',
  'sky',
  'violet',
  'amber',
  'rose',
  'teal',
  'indigo',
  'slate',
];

export const CATEGORY_COLORS: Record<VaultCategoryColor, CategoryColorTheme> = {
  emerald: {
    id: 'emerald',
    label: 'Emerald',
    swatchClass: 'bg-emerald-500',
    iconBoxClass:
      'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400',
    cardBorderClass: 'border-slate-200 dark:border-slate-800',
    addButtonClass:
      'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 hover:bg-emerald-100 dark:hover:bg-emerald-500/20',
  },
  sky: {
    id: 'sky',
    label: 'Sky Blue',
    swatchClass: 'bg-sky-500',
    iconBoxClass:
      'bg-sky-50 dark:bg-sky-500/10 border-sky-200 dark:border-sky-500/30 text-sky-600 dark:text-sky-400',
    cardBorderClass: 'border-sky-200/90 dark:border-sky-500/30',
    addButtonClass:
      'text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-500/10 border-sky-200 dark:border-sky-500/30 hover:bg-sky-100 dark:hover:bg-sky-500/20',
  },
  violet: {
    id: 'violet',
    label: 'Violet',
    swatchClass: 'bg-violet-500',
    iconBoxClass:
      'bg-violet-50 dark:bg-violet-500/10 border-violet-200 dark:border-violet-500/30 text-violet-600 dark:text-violet-400',
    cardBorderClass: 'border-violet-200/90 dark:border-violet-500/30',
    addButtonClass:
      'text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-500/10 border-violet-200 dark:border-violet-500/30 hover:bg-violet-100 dark:hover:bg-violet-500/20',
  },
  amber: {
    id: 'amber',
    label: 'Amber',
    swatchClass: 'bg-amber-500',
    iconBoxClass:
      'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30 text-amber-600 dark:text-amber-400',
    cardBorderClass: 'border-amber-200/90 dark:border-amber-500/30',
    addButtonClass:
      'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30 hover:bg-amber-100 dark:hover:bg-amber-500/20',
  },
  rose: {
    id: 'rose',
    label: 'Rose',
    swatchClass: 'bg-rose-500',
    iconBoxClass:
      'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400',
    cardBorderClass: 'border-rose-200/90 dark:border-rose-500/30',
    addButtonClass:
      'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30 hover:bg-rose-100 dark:hover:bg-rose-500/20',
  },
  teal: {
    id: 'teal',
    label: 'Teal',
    swatchClass: 'bg-teal-500',
    iconBoxClass:
      'bg-teal-50 dark:bg-teal-500/10 border-teal-200 dark:border-teal-500/30 text-teal-600 dark:text-teal-400',
    cardBorderClass: 'border-teal-200/90 dark:border-teal-500/30',
    addButtonClass:
      'text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-500/10 border-teal-200 dark:border-teal-500/30 hover:bg-teal-100 dark:hover:bg-teal-500/20',
  },
  indigo: {
    id: 'indigo',
    label: 'Indigo',
    swatchClass: 'bg-indigo-500',
    iconBoxClass:
      'bg-indigo-50 dark:bg-indigo-500/10 border-indigo-200 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-400',
    cardBorderClass: 'border-indigo-200/90 dark:border-indigo-500/30',
    addButtonClass:
      'text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/10 border-indigo-200 dark:border-indigo-500/30 hover:bg-indigo-100 dark:hover:bg-indigo-500/20',
  },
  slate: {
    id: 'slate',
    label: 'Slate',
    swatchClass: 'bg-slate-500',
    iconBoxClass:
      'bg-slate-100 dark:bg-slate-800/80 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300',
    cardBorderClass: 'border-slate-300 dark:border-slate-700',
    addButtonClass:
      'text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800/80 border-slate-300 dark:border-slate-700 hover:bg-slate-200/70 dark:hover:bg-slate-700/80',
  },
};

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
  color?: VaultCategoryColor;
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
