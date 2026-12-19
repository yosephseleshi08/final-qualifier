export type VaultPageType = 'excel' | 'json' | 'md' | 'text';

export type PresetCategoryColor =
  | 'emerald'
  | 'sky'
  | 'violet'
  | 'amber'
  | 'rose'
  | 'teal'
  | 'indigo'
  | 'slate';

export type VaultCategoryColor = PresetCategoryColor | string;

export interface CategoryColorTheme {
  id: VaultCategoryColor;
  label: string;
  swatchClass: string;
  iconBoxClass: string;
  cardBorderClass: string;
  headerBgClass: string;
  dragOverClass: string;
  addButtonClass: string;
  downloadButtonClass: string;
  textClass: string;
  hoverTextClass: string;
  focusBorderClass: string;
  browseHoverClass: string;
}

export const CATEGORY_COLOR_ORDER: PresetCategoryColor[] = [
  'emerald',
  'sky',
  'violet',
  'amber',
  'rose',
  'teal',
  'indigo',
  'slate',
];

export const CATEGORY_COLORS: Record<PresetCategoryColor, CategoryColorTheme> = {
  emerald: {
    id: 'emerald',
    label: 'Emerald',
    swatchClass: 'bg-emerald-500',
    iconBoxClass:
      'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/35 text-emerald-600 dark:text-emerald-400',
    cardBorderClass: 'border-emerald-200/80 dark:border-emerald-500/25',
    headerBgClass: 'bg-emerald-50/35 dark:bg-emerald-500/[0.04]',
    dragOverClass: 'border-emerald-500 dark:border-emerald-400 ring-2 ring-emerald-500/25',
    addButtonClass:
      'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 hover:bg-emerald-100 dark:hover:bg-emerald-500/20',
    downloadButtonClass:
      'text-white dark:text-slate-950 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400',
    textClass: 'text-emerald-600 dark:text-emerald-400',
    hoverTextClass: 'hover:text-emerald-700 dark:hover:text-emerald-400',
    focusBorderClass: 'border-emerald-500/70 focus:border-emerald-500',
    browseHoverClass: 'hover:border-emerald-500/60',
  },
  sky: {
    id: 'sky',
    label: 'Sky Blue',
    swatchClass: 'bg-sky-500',
    iconBoxClass:
      'bg-sky-50 dark:bg-sky-500/15 border-sky-200 dark:border-sky-500/35 text-sky-600 dark:text-sky-400',
    cardBorderClass: 'border-sky-200/90 dark:border-sky-500/30',
    headerBgClass: 'bg-sky-50/40 dark:bg-sky-500/[0.05]',
    dragOverClass: 'border-sky-500 dark:border-sky-400 ring-2 ring-sky-500/25',
    addButtonClass:
      'text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-500/10 border-sky-200 dark:border-sky-500/30 hover:bg-sky-100 dark:hover:bg-sky-500/20',
    downloadButtonClass:
      'text-white dark:text-slate-950 bg-sky-600 hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-400',
    textClass: 'text-sky-600 dark:text-sky-400',
    hoverTextClass: 'hover:text-sky-700 dark:hover:text-sky-400',
    focusBorderClass: 'border-sky-500/70 focus:border-sky-500',
    browseHoverClass: 'hover:border-sky-500/60',
  },
  violet: {
    id: 'violet',
    label: 'Violet',
    swatchClass: 'bg-violet-500',
    iconBoxClass:
      'bg-violet-50 dark:bg-violet-500/15 border-violet-200 dark:border-violet-500/35 text-violet-600 dark:text-violet-400',
    cardBorderClass: 'border-violet-200/90 dark:border-violet-500/30',
    headerBgClass: 'bg-violet-50/40 dark:bg-violet-500/[0.05]',
    dragOverClass: 'border-violet-500 dark:border-violet-400 ring-2 ring-violet-500/25',
    addButtonClass:
      'text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-500/10 border-violet-200 dark:border-violet-500/30 hover:bg-violet-100 dark:hover:bg-violet-500/20',
    downloadButtonClass:
      'text-white bg-violet-600 hover:bg-violet-700 dark:bg-violet-500 dark:hover:bg-violet-400',
    textClass: 'text-violet-600 dark:text-violet-400',
    hoverTextClass: 'hover:text-violet-700 dark:hover:text-violet-400',
    focusBorderClass: 'border-violet-500/70 focus:border-violet-500',
    browseHoverClass: 'hover:border-violet-500/60',
  },
  amber: {
    id: 'amber',
    label: 'Yellow',
    swatchClass: 'bg-amber-400',
    iconBoxClass:
      'bg-amber-50 dark:bg-amber-400/15 border-amber-300 dark:border-amber-400/35 text-amber-600 dark:text-amber-300',
    cardBorderClass: 'border-amber-300/90 dark:border-amber-400/35',
    headerBgClass: 'bg-amber-50/45 dark:bg-amber-400/[0.05]',
    dragOverClass: 'border-amber-500 dark:border-amber-400 ring-2 ring-amber-400/25',
    addButtonClass:
      'text-amber-800 dark:text-amber-200 bg-amber-100/70 dark:bg-amber-400/15 border-amber-300 dark:border-amber-400/35 hover:bg-amber-100 dark:hover:bg-amber-400/25',
    downloadButtonClass:
      'text-slate-950 bg-amber-400 hover:bg-amber-500 dark:bg-amber-400 dark:hover:bg-amber-300',
    textClass: 'text-amber-600 dark:text-amber-300',
    hoverTextClass: 'hover:text-amber-700 dark:hover:text-amber-300',
    focusBorderClass: 'border-amber-500/70 focus:border-amber-500',
    browseHoverClass: 'hover:border-amber-500/60',
  },
  rose: {
    id: 'rose',
    label: 'Rose',
    swatchClass: 'bg-rose-500',
    iconBoxClass:
      'bg-rose-50 dark:bg-rose-500/15 border-rose-200 dark:border-rose-500/35 text-rose-600 dark:text-rose-400',
    cardBorderClass: 'border-rose-200/90 dark:border-rose-500/30',
    headerBgClass: 'bg-rose-50/40 dark:bg-rose-500/[0.05]',
    dragOverClass: 'border-rose-500 dark:border-rose-400 ring-2 ring-rose-500/25',
    addButtonClass:
      'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30 hover:bg-rose-100 dark:hover:bg-rose-500/20',
    downloadButtonClass:
      'text-white bg-rose-600 hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-400',
    textClass: 'text-rose-600 dark:text-rose-400',
    hoverTextClass: 'hover:text-rose-700 dark:hover:text-rose-400',
    focusBorderClass: 'border-rose-500/70 focus:border-rose-500',
    browseHoverClass: 'hover:border-rose-500/60',
  },
  teal: {
    id: 'teal',
    label: 'Teal',
    swatchClass: 'bg-teal-500',
    iconBoxClass:
      'bg-teal-50 dark:bg-teal-500/15 border-teal-200 dark:border-teal-500/35 text-teal-600 dark:text-teal-400',
    cardBorderClass: 'border-teal-200/90 dark:border-teal-500/30',
    headerBgClass: 'bg-teal-50/40 dark:bg-teal-500/[0.05]',
    dragOverClass: 'border-teal-500 dark:border-teal-400 ring-2 ring-teal-500/25',
    addButtonClass:
      'text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-500/10 border-teal-200 dark:border-teal-500/30 hover:bg-teal-100 dark:hover:bg-teal-500/20',
    downloadButtonClass:
      'text-white dark:text-slate-950 bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400',
    textClass: 'text-teal-600 dark:text-teal-400',
    hoverTextClass: 'hover:text-teal-700 dark:hover:text-teal-400',
    focusBorderClass: 'border-teal-500/70 focus:border-teal-500',
    browseHoverClass: 'hover:border-teal-500/60',
  },
  indigo: {
    id: 'indigo',
    label: 'Indigo',
    swatchClass: 'bg-indigo-500',
    iconBoxClass:
      'bg-indigo-50 dark:bg-indigo-500/15 border-indigo-200 dark:border-indigo-500/35 text-indigo-600 dark:text-indigo-400',
    cardBorderClass: 'border-indigo-200/90 dark:border-indigo-500/30',
    headerBgClass: 'bg-indigo-50/40 dark:bg-indigo-500/[0.05]',
    dragOverClass: 'border-indigo-500 dark:border-indigo-400 ring-2 ring-indigo-500/25',
    addButtonClass:
      'text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/10 border-indigo-200 dark:border-indigo-500/30 hover:bg-indigo-100 dark:hover:bg-indigo-500/20',
    downloadButtonClass:
      'text-white bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400',
    textClass: 'text-indigo-600 dark:text-indigo-400',
    hoverTextClass: 'hover:text-indigo-700 dark:hover:text-indigo-400',
    focusBorderClass: 'border-indigo-500/70 focus:border-indigo-500',
    browseHoverClass: 'hover:border-indigo-500/60',
  },
  slate: {
    id: 'slate',
    label: 'Slate',
    swatchClass: 'bg-slate-500',
    iconBoxClass:
      'bg-slate-100 dark:bg-slate-800/80 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300',
    cardBorderClass: 'border-slate-300 dark:border-slate-700',
    headerBgClass: 'bg-slate-100/50 dark:bg-slate-800/30',
    dragOverClass: 'border-slate-500 dark:border-slate-400 ring-2 ring-slate-500/25',
    addButtonClass:
      'text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800/80 border-slate-300 dark:border-slate-700 hover:bg-slate-200/70 dark:hover:bg-slate-700/80',
    downloadButtonClass:
      'text-white dark:text-slate-950 bg-slate-700 hover:bg-slate-800 dark:bg-slate-300 dark:hover:bg-slate-200',
    textClass: 'text-slate-600 dark:text-slate-300',
    hoverTextClass: 'hover:text-slate-900 dark:hover:text-white',
    focusBorderClass: 'border-slate-500/70 focus:border-slate-500',
    browseHoverClass: 'hover:border-slate-400',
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
  sortOrder?: number;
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
  sortOrder?: number;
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
