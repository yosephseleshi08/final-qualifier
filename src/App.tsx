import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  Eye,
  FileCode,
  FileSpreadsheet,
  FileText,
  FolderPlus,
  Moon,
  Plus,
  Search,
  ShieldCheck,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import { CategoryVaultCard } from './components/CategoryVaultCard';
import { ConfirmDialog } from './components/ConfirmDialog';
import { FilePreviewModal } from './components/FilePreviewModal';
import {
  CATEGORY_COLORS,
  CATEGORY_COLOR_ORDER,
  VAULT_PAGES,
  VAULT_PAGE_ORDER,
  type ToastMessage,
  type VaultCategory,
  type VaultCategoryColor,
  type VaultFileRecord,
  type VaultPageType,
} from './types/vault';
import {
  buildVaultFileRecord,
  downloadVaultFile,
  formatBytes,
  validateFileForPage,
} from './utils/fileHelpers';
import {
  deleteCategoryAndFiles,
  deleteFileById,
  loadAllVaultData,
  saveCategory,
  saveFiles,
  seedDefaultCategoriesIfEmpty,
  updateFileRecord,
} from './utils/vaultDb';

const THEME_STORAGE_KEY = 'ridge-vault-theme';

export default function App() {
  const pageFileInputRef = useRef<HTMLInputElement | null>(null);
  const newCategoryInputRef = useRef<HTMLInputElement | null>(null);

  const [activePage, setActivePage] = useState<VaultPageType>('excel');
  const [categories, setCategories] = useState<VaultCategory[]>([]);
  const [files, setFiles] = useState<VaultFileRecord[]>([]);
  const [isLoadingVault, setIsLoadingVault] = useState(true);
  const [storageError, setStorageError] = useState<string | null>(null);

  const [selectedUploadCategoryId, setSelectedUploadCategoryId] = useState<string>('');
  const [isPageDragging, setIsPageDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const [isCreatingCategory, setIsCreatingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryColor, setNewCategoryColor] = useState<VaultCategoryColor>('emerald');

  const [searchQuery, setSearchQuery] = useState('');
  const [previewFile, setPreviewFile] = useState<VaultFileRecord | null>(null);
  const [pendingDeleteCategory, setPendingDeleteCategory] = useState<{
    category: VaultCategory;
    fileCount: number;
  } | null>(null);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    let cancelled = false;
    async function initVault() {
      setIsLoadingVault(true);
      try {
        const data = await loadAllVaultData();
        let loadedCategories = data.categories;
        if (loadedCategories.length === 0) {
          loadedCategories = await seedDefaultCategoriesIfEmpty(loadedCategories);
        }
        if (!cancelled) {
          setCategories(loadedCategories);
          setFiles(data.files);
          setStorageError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setStorageError(
            err instanceof Error
              ? err.message
              : 'Unable to initialize persistent browser storage.'
          );
        }
      } finally {
        if (!cancelled) setIsLoadingVault(false);
      }
    }
    initVault();
    return () => {
      cancelled = true;
    };
  }, []);

  const pushToast = (toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 6500);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const activePageConfig = VAULT_PAGES[activePage];

  const pageCategories = useMemo(
    () => categories.filter((c) => c.pageType === activePage),
    [categories, activePage]
  );

  // Keep selected upload target category synced to a valid category on the active page
  useEffect(() => {
    if (pageCategories.length === 0) {
      setSelectedUploadCategoryId('');
      return;
    }
    const stillValid = pageCategories.some((c) => c.id === selectedUploadCategoryId);
    if (!stillValid) {
      setSelectedUploadCategoryId(pageCategories[0].id);
    }
  }, [pageCategories, selectedUploadCategoryId]);

  const countsByPage = useMemo(() => {
    const counts: Record<VaultPageType, number> = {
      excel: 0,
      json: 0,
      md: 0,
      text: 0,
    };
    files.forEach((f) => {
      counts[f.pageType] += 1;
    });
    return counts;
  }, [files]);

  const pageFiles = useMemo(
    () => files.filter((f) => f.pageType === activePage),
    [files, activePage]
  );

  const pageTotalBytes = useMemo(
    () => pageFiles.reduce((sum, f) => sum + f.size, 0),
    [pageFiles]
  );

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const filesByCategory = useMemo(() => {
    const map = new Map<string, VaultFileRecord[]>();
    pageCategories.forEach((cat) => map.set(cat.id, []));

    pageFiles.forEach((file) => {
      if (
        normalizedSearch &&
        !file.name.toLowerCase().includes(normalizedSearch) &&
        !file.fileTypeLabel.toLowerCase().includes(normalizedSearch)
      ) {
        return;
      }
      const list = map.get(file.categoryId);
      if (list) {
        list.push(file);
      }
    });
    return map;
  }, [pageCategories, pageFiles, normalizedSearch]);

  const crossPageMatches = useMemo(() => {
    if (!normalizedSearch) return [];
    const categoryLookup = new Map(categories.map((c) => [c.id, c.name]));
    return files
      .filter((f) => f.pageType !== activePage)
      .filter(
        (f) =>
          f.name.toLowerCase().includes(normalizedSearch) ||
          f.fileTypeLabel.toLowerCase().includes(normalizedSearch) ||
          (categoryLookup.get(f.categoryId) ?? '').toLowerCase().includes(normalizedSearch)
      )
      .map((f) => ({
        file: f,
        categoryName: categoryLookup.get(f.categoryId) ?? 'Vault',
      }));
  }, [files, categories, activePage, normalizedSearch]);

  const handleOpenCreateCategory = () => {
    const nextColor =
      CATEGORY_COLOR_ORDER[pageCategories.length % CATEGORY_COLOR_ORDER.length];
    setNewCategoryColor(nextColor);
    setIsCreatingCategory(true);
    setNewCategoryName('');
    window.setTimeout(() => newCategoryInputRef.current?.focus(), 40);
  };

  const handleCreateCategory = async (
    customName?: string,
    customColor?: VaultCategoryColor
  ): Promise<VaultCategory | null> => {
    const name = (customName ?? newCategoryName).trim();
    if (!name) return null;

    const chosenColor = customColor ?? newCategoryColor;
    const now = new Date().toISOString();
    const category: VaultCategory = {
      id: `cat_${activePage}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      pageType: activePage,
      name,
      color: chosenColor,
      createdAt: now,
      updatedAt: now,
    };

    try {
      await saveCategory(category);
      setCategories((prev) => [...prev, category]);
      setSelectedUploadCategoryId(category.id);
      setNewCategoryName('');
      setIsCreatingCategory(false);
      pushToast({
        variant: 'success',
        title: `Created vault "${category.name}"`,
        detail: `Ready for ${activePageConfig.shortLabel} files.`,
      });
      return category;
    } catch (err) {
      pushToast({
        variant: 'error',
        title: 'Failed to create vault',
        detail: err instanceof Error ? err.message : 'Storage write error.',
      });
      return null;
    }
  };

  const handleRenameCategory = async (categoryId: string, nextName: string) => {
    const target = categories.find((c) => c.id === categoryId);
    if (!target) return;
    const updated: VaultCategory = {
      ...target,
      name: nextName,
      updatedAt: new Date().toISOString(),
    };
    try {
      await saveCategory(updated);
      setCategories((prev) => prev.map((c) => (c.id === categoryId ? updated : c)));
      pushToast({
        variant: 'info',
        title: `Renamed vault to "${nextName}"`,
      });
    } catch (err) {
      pushToast({
        variant: 'error',
        title: 'Failed to rename vault',
        detail: err instanceof Error ? err.message : 'Storage update failed.',
      });
    }
  };

  const handleChangeCategoryColor = async (
    categoryId: string,
    nextColor: VaultCategoryColor
  ) => {
    const target = categories.find((c) => c.id === categoryId);
    if (!target) return;
    const updated: VaultCategory = {
      ...target,
      color: nextColor,
      updatedAt: new Date().toISOString(),
    };
    try {
      await saveCategory(updated);
      setCategories((prev) => prev.map((c) => (c.id === categoryId ? updated : c)));
      pushToast({
        variant: 'info',
        title: `Updated "${target.name}" color to ${CATEGORY_COLORS[nextColor].label}`,
      });
    } catch (err) {
      pushToast({
        variant: 'error',
        title: 'Failed to update category color',
        detail: err instanceof Error ? err.message : 'Storage update failed.',
      });
    }
  };

  const handleConfirmDeleteCategory = async () => {
    if (!pendingDeleteCategory) return;
    const { category, fileCount } = pendingDeleteCategory;
    try {
      await deleteCategoryAndFiles(category.id);
      setCategories((prev) => prev.filter((c) => c.id !== category.id));
      setFiles((prev) => prev.filter((f) => f.categoryId !== category.id));
      if (previewFile && previewFile.categoryId === category.id) {
        setPreviewFile(null);
      }
      setPendingDeleteCategory(null);
      pushToast({
        variant: 'info',
        title: `Deleted vault "${category.name}"`,
        detail:
          fileCount > 0
            ? `Removed ${fileCount} stored ${fileCount === 1 ? 'file' : 'files'}.`
            : undefined,
      });
    } catch (err) {
      pushToast({
        variant: 'error',
        title: 'Failed to delete vault',
        detail: err instanceof Error ? err.message : 'Storage delete failed.',
      });
    }
  };

  const handleUploadFiles = async (
    fileList: FileList | File[],
    explicitCategoryId?: string
  ) => {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    setIsUploading(true);
    try {
      const validFiles: File[] = [];
      const rejectedOutcomes: Array<{
        message: string;
        suggestedPage?: VaultPageType;
      }> = [];

      incoming.forEach((file) => {
        const outcome = validateFileForPage(file.name, activePage);
        if (outcome.accepted) {
          validFiles.push(file);
        } else {
          rejectedOutcomes.push({
            message:
              outcome.errorMessage ??
              `Rejected "${file.name}" on ${activePageConfig.shortLabel} page.`,
            suggestedPage: outcome.suggestedPage,
          });
        }
      });

      // Notify on every rejected file (or summarize if many)
      if (rejectedOutcomes.length > 0) {
        const first = rejectedOutcomes[0];
        pushToast({
          variant: 'error',
          title:
            rejectedOutcomes.length === 1
              ? 'Wrong file type rejected'
              : `${rejectedOutcomes.length} invalid files rejected`,
          detail: first.message,
          actionLabel: first.suggestedPage
            ? `Go to ${VAULT_PAGES[first.suggestedPage].shortLabel} page`
            : undefined,
          actionPage: first.suggestedPage,
        });
      }

      if (validFiles.length === 0) {
        return;
      }

      let targetCategoryId = explicitCategoryId || selectedUploadCategoryId;
      if (!targetCategoryId || !pageCategories.some((c) => c.id === targetCategoryId)) {
        const created = await handleCreateCategory(`General ${activePageConfig.shortLabel}`);
        if (!created) return;
        targetCategoryId = created.id;
      }

      const builtRecords = await Promise.all(
        validFiles.map((f) => buildVaultFileRecord(f, activePage, targetCategoryId))
      );

      await saveFiles(builtRecords);
      setFiles((prev) => [...builtRecords, ...prev]);

      const warningCount = builtRecords.filter((r) => Boolean(r.validationWarning)).length;
      const targetCatName =
        categories.find((c) => c.id === targetCategoryId)?.name ?? 'vault';

      if (warningCount > 0) {
        const firstWarn = builtRecords.find((r) => r.validationWarning);
        pushToast({
          variant: 'warning',
          title: `Stored ${builtRecords.length} ${builtRecords.length === 1 ? 'file' : 'files'} with syntax warning`,
          detail: firstWarn?.validationWarning,
        });
      } else {
        pushToast({
          variant: 'success',
          title: `Stored ${builtRecords.length} ${builtRecords.length === 1 ? 'file' : 'files'}`,
          detail: `Saved to "${targetCatName}".`,
        });
      }
    } catch (err) {
      pushToast({
        variant: 'error',
        title: 'Upload failed',
        detail: err instanceof Error ? err.message : 'Unable to save files.',
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleRenameFile = async (fileId: string, newName: string) => {
    const target = files.find((f) => f.id === fileId);
    if (!target) return;

    const updated: VaultFileRecord = {
      ...target,
      name: newName,
      updatedAt: new Date().toISOString(),
    };

    try {
      await updateFileRecord(updated);
      setFiles((prev) => prev.map((f) => (f.id === fileId ? updated : f)));
      if (previewFile?.id === fileId) {
        setPreviewFile(updated);
      }
      pushToast({
        variant: 'info',
        title: `Renamed file to "${newName}"`,
      });
    } catch (err) {
      pushToast({
        variant: 'error',
        title: 'Rename failed',
        detail: err instanceof Error ? err.message : 'Unable to update file name.',
      });
    }
  };

  const handleDeleteFile = async (file: VaultFileRecord) => {
    try {
      await deleteFileById(file.id);
      setFiles((prev) => prev.filter((f) => f.id !== file.id));
      if (previewFile?.id === file.id) {
        setPreviewFile(null);
      }
      pushToast({
        variant: 'info',
        title: `Deleted "${file.name}"`,
      });
    } catch (err) {
      pushToast({
        variant: 'error',
        title: 'Delete failed',
        detail: err instanceof Error ? err.message : 'Unable to delete file.',
      });
    }
  };

  const handleDownloadFile = (file: VaultFileRecord) => {
    downloadVaultFile(file);
    pushToast({
      variant: 'success',
      title: `Downloading "${file.name}"`,
      detail: `${file.fileTypeLabel} · ${formatBytes(file.size)}`,
    });
  };

  const renderPageIcon = (pageId: VaultPageType) => {
    switch (pageId) {
      case 'excel':
        return <FileSpreadsheet className="w-4 h-4 shrink-0" />;
      case 'json':
        return <FileCode className="w-4 h-4 shrink-0" />;
      case 'md':
      case 'text':
      default:
        return <FileText className="w-4 h-4 shrink-0" />;
    }
  };

  const previewCategory = previewFile
    ? categories.find((c) => c.id === previewFile.categoryId)
    : undefined;
  const previewCategoryName = previewCategory?.name;
  const previewCategoryColor = previewCategory?.color ?? 'emerald';

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-[#080c14] text-slate-900 dark:text-slate-100 transition-colors duration-150">
      <input
        ref={pageFileInputRef}
        type="file"
        multiple
        accept={activePageConfig.acceptAttr}
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            handleUploadFiles(e.target.files);
            e.target.value = '';
          }
        }}
      />

      {/* Top Bar Contract: 3 zones */}
      <header className="bg-white/95 dark:bg-[#080c14]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/90 sticky top-0 z-40">
        <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Title */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-2.5 text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Ridge File Vault</span>
          </a>

          {/* Zone 2: 4 Format Pages Navigation */}
          <nav
            aria-label="File format vaults"
            className="hidden md:flex items-center gap-7 h-full"
          >
            {VAULT_PAGE_ORDER.map((pageId) => {
              const cfg = VAULT_PAGES[pageId];
              const isActive = activePage === pageId;
              const count = countsByPage[pageId];
              return (
                <button
                  key={pageId}
                  type="button"
                  onClick={() => {
                    setActivePage(pageId);
                    setIsCreatingCategory(false);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative h-full inline-flex items-center gap-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {renderPageIcon(pageId)}
                  <span>{cfg.shortLabel}</span>
                  <span className="font-mono tabular-nums text-xs text-slate-400 dark:text-slate-500">
                    ({count})
                  </span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-0.5 bg-emerald-600 dark:bg-emerald-400 rounded-t"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleOpenCreateCategory}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white dark:text-slate-950 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Category</span>
            </button>
          </div>
        </div>

        {/* Mobile Format Switcher */}
        <nav
          aria-label="Mobile file format vaults"
          className="md:hidden border-t border-slate-200 dark:border-slate-800 px-4 py-2 flex items-center gap-2 overflow-x-auto"
        >
          {VAULT_PAGE_ORDER.map((pageId) => {
            const cfg = VAULT_PAGES[pageId];
            const isActive = activePage === pageId;
            return (
              <button
                key={pageId}
                type="button"
                onClick={() => {
                  setActivePage(pageId);
                  setIsCreatingCategory(false);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/35'
                    : 'text-slate-600 dark:text-slate-400 border border-transparent'
                }`}
              >
                <span>{cfg.shortLabel}</span>
                <span className="font-mono tabular-nums text-[11px] opacity-75">
                  ({countsByPage[pageId]})
                </span>
              </button>
            );
          })}
        </nav>
      </header>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-6 py-8 space-y-6">
        {storageError && (
          <div
            role="alert"
            className="bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-500/40 text-rose-800 dark:text-rose-200 rounded-lg px-5 py-3.5 text-sm flex items-center gap-3"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{storageError}</span>
          </div>
        )}

        {/* Page Title + Workspace Toolbar */}
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
              {activePageConfig.label} Vault
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
              {activePageConfig.description}
            </p>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums pt-1">
              <span>
                {pageCategories.length}{' '}
                {pageCategories.length === 1 ? 'category' : 'categories'}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {pageFiles.length} {pageFiles.length === 1 ? 'file' : 'files'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{formatBytes(pageTotalBytes)} stored</span>
              <span aria-hidden="true">·</span>
              <span>Accepts {activePageConfig.extensions.join(', ')}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0 w-full lg:w-auto">
            {/* Global Search */}
            <div className="relative flex-1 sm:w-72 sm:flex-none">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search files across vaults..."
                aria-label="Search files across vaults"
                className="w-full pl-9 pr-8 py-2 text-xs bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 dark:focus:border-emerald-400 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Light / Dark Mode Switcher */}
            <div
              role="group"
              aria-label="Color theme"
              className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-[#0c121e] border border-slate-200 dark:border-slate-800 rounded-md shrink-0"
            >
              <button
                type="button"
                onClick={() => setTheme('light')}
                aria-pressed={theme === 'light'}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  theme === 'light'
                    ? 'bg-white text-slate-900 shadow-xs border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 border border-transparent'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>Light</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                aria-pressed={theme === 'dark'}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-slate-800 text-white border border-slate-700'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 border border-transparent'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>Dark</span>
              </button>
            </div>
          </div>
        </div>

        {/* Inline New Category Form */}
        {isCreatingCategory && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleCreateCategory();
            }}
            className="bg-slate-50 dark:bg-[#0c121e] border border-emerald-500/50 rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="flex flex-wrap items-center gap-4 flex-1 min-w-[260px]">
              <div className="flex items-center gap-3 flex-1 min-w-[240px]">
                <FolderPlus className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <input
                  ref={newCategoryInputRef}
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder={`New ${activePageConfig.shortLabel} category name (e.g. Client A, Invoices, Q4 Reports)`}
                  className="w-full max-w-md px-3 py-2 text-sm bg-white dark:bg-[#080c14] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div
                role="radiogroup"
                aria-label="Category color"
                className="flex items-center gap-1.5 shrink-0"
              >
                <span className="text-xs text-slate-500 dark:text-slate-400 mr-1">
                  Color:
                </span>
                {CATEGORY_COLOR_ORDER.map((colorId) => {
                  const option = CATEGORY_COLORS[colorId];
                  const selected = newCategoryColor === colorId;
                  return (
                    <button
                      key={colorId}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      aria-label={option.label}
                      title={option.label}
                      onClick={() => setNewCategoryColor(colorId)}
                      className={`w-6 h-6 rounded-full flex items-center justify-center transition-transform cursor-pointer ${
                        option.swatchClass
                      } ${
                        selected
                          ? 'ring-2 ring-offset-2 ring-offset-slate-50 dark:ring-offset-[#0c121e] ring-slate-900 dark:ring-white scale-110'
                          : 'opacity-75 hover:opacity-100'
                      }`}
                    >
                      {selected && <Check className="w-3 h-3 text-white" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsCreatingCategory(false);
                  setNewCategoryName('');
                }}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-[#080c14] border border-slate-200 dark:border-slate-700 rounded-md hover:border-slate-300 dark:hover:border-slate-600 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!newCategoryName.trim()}
                className="px-4 py-2 text-xs font-semibold text-white dark:text-slate-950 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 rounded-md disabled:opacity-50 transition-colors cursor-pointer"
              >
                Create Vault
              </button>
            </div>
          </form>
        )}

        {/* Page Upload Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsPageDragging(true);
          }}
          onDragLeave={() => setIsPageDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsPageDragging(false);
            if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
              handleUploadFiles(e.dataTransfer.files);
            }
          }}
          className={`rounded-xl border-2 border-dashed px-6 py-6 flex flex-wrap items-center justify-between gap-5 transition-colors ${
            isPageDragging
              ? 'border-emerald-600 dark:border-emerald-400 bg-emerald-50/80 dark:bg-emerald-950/20'
              : 'border-slate-300 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0c121e]/70 hover:border-emerald-500/50'
          }`}
        >
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-11 h-11 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-center shrink-0">
              <Upload className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {isUploading
                  ? 'Validating and saving files...'
                  : `Drop ${activePageConfig.extensions.join(', ')} files to store in this vault`}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Strict format protection active — non-{activePageConfig.shortLabel} files are automatically rejected.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {pageCategories.length > 0 && (
              <div className="flex items-center gap-2">
                <label
                  htmlFor="upload-target-vault"
                  className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap"
                >
                  Save into:
                </label>
                <select
                  id="upload-target-vault"
                  value={selectedUploadCategoryId}
                  onChange={(e) => setSelectedUploadCategoryId(e.target.value)}
                  className="px-3 py-2 text-xs font-medium bg-white dark:bg-[#080c14] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
                >
                  {pageCategories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              onClick={() => pageFileInputRef.current?.click()}
              disabled={isUploading}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white dark:text-slate-950 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 rounded-md disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload {activePageConfig.shortLabel} Files</span>
            </button>
          </div>
        </div>

        {/* Cross-page Global Search Matches */}
        {normalizedSearch && crossPageMatches.length > 0 && (
          <section className="bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
              <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Matches on other pages ({crossPageMatches.length})
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Click a file to preview or jump to its page
              </span>
            </div>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {crossPageMatches.slice(0, 8).map(({ file, categoryName }) => (
                <li
                  key={file.id}
                  className="px-5 py-3 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-[#080c14]/60 transition-colors"
                >
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => setPreviewFile(file)}
                      className="text-sm font-medium text-slate-900 dark:text-slate-100 hover:text-emerald-700 dark:hover:text-emerald-400 truncate text-left cursor-pointer"
                    >
                      {file.name}
                    </button>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      <span className="font-medium text-emerald-700 dark:text-emerald-400">
                        {VAULT_PAGES[file.pageType].shortLabel} page
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{categoryName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{formatBytes(file.size)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPreviewFile(file)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#080c14] border border-slate-200 dark:border-slate-700 rounded-md cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Preview</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadFile(file)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#080c14] border border-slate-200 dark:border-slate-700 rounded-md cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePage(file.pageType)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 rounded-md cursor-pointer"
                    >
                      <span>Open {VAULT_PAGES[file.pageType].shortLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Category Vaults List */}
        {isLoadingVault ? (
          <div className="space-y-4">
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className="h-36 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0c121e] animate-pulse"
              />
            ))}
          </div>
        ) : pageCategories.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c121e] px-6 py-14 text-center space-y-4">
            <div className="w-12 h-12 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 flex items-center justify-center mx-auto">
              <FolderPlus className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                No {activePageConfig.shortLabel} categories yet
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                Create a vault category to organize your {activePageConfig.extensions.join(', ')} files, or drop files directly into the upload area above.
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpenCreateCategory}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white dark:text-slate-950 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 rounded-md transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create First Category</span>
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {pageCategories.map((category) => {
              const catFiles = filesByCategory.get(category.id) ?? [];
              return (
                <CategoryVaultCard
                  key={category.id}
                  category={category}
                  files={catFiles}
                  isFiltered={Boolean(normalizedSearch)}
                  onUploadFilesToCategory={handleUploadFiles}
                  onRenameCategory={handleRenameCategory}
                  onChangeCategoryColor={handleChangeCategoryColor}
                  onRequestDeleteCategory={(cat, fileCount) =>
                    setPendingDeleteCategory({ category: cat, fileCount })
                  }
                  onPreviewFile={(file) => setPreviewFile(file)}
                  onDownloadFile={handleDownloadFile}
                  onRenameFile={handleRenameFile}
                  onDeleteFile={handleDeleteFile}
                />
              );
            })}
          </div>
        )}
      </main>

      {/* File Preview Modal */}
      <FilePreviewModal
        file={previewFile}
        categoryName={previewCategoryName}
        categoryColor={previewCategoryColor}
        onClose={() => setPreviewFile(null)}
        onDownloadNotify={(downloaded) =>
          pushToast({
            variant: 'success',
            title: `Downloading "${downloaded.name}"`,
            detail: `${downloaded.fileTypeLabel} · ${formatBytes(downloaded.size)}`,
          })
        }
      />

      {/* Category Deletion Confirmation */}
      <ConfirmDialog
        open={Boolean(pendingDeleteCategory)}
        title={
          pendingDeleteCategory
            ? `Delete "${pendingDeleteCategory.category.name}"?`
            : 'Delete vault?'
        }
        message={
          pendingDeleteCategory && pendingDeleteCategory.fileCount > 0
            ? `This vault contains ${pendingDeleteCategory.fileCount} stored ${
                pendingDeleteCategory.fileCount === 1 ? 'file' : 'files'
              }. Deleting the vault will permanently remove all files inside it.`
            : 'This empty vault will be permanently removed.'
        }
        confirmLabel="Delete Vault"
        onConfirm={handleConfirmDeleteCategory}
        onCancel={() => setPendingDeleteCategory(null)}
      />

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)]"
        >
          {toasts.map((toast) => {
            const borderClass =
              toast.variant === 'error'
                ? 'border-rose-500/50'
                : toast.variant === 'warning'
                ? 'border-amber-500/50'
                : 'border-emerald-500/40';

            const iconEl =
              toast.variant === 'error' ? (
                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              ) : toast.variant === 'warning' ? (
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              );

            return (
              <div
                key={toast.id}
                role={toast.variant === 'error' ? 'alert' : 'status'}
                className={`bg-white dark:bg-[#0c121e] border ${borderClass} shadow-xl rounded-lg px-4 py-3 flex items-start justify-between gap-3 text-xs`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  {iconEl}
                  <div className="min-w-0 space-y-1">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {toast.title}
                    </p>
                    {toast.detail && (
                      <p className="text-slate-600 dark:text-slate-400 leading-relaxed break-words">
                        {toast.detail}
                      </p>
                    )}
                    {toast.actionLabel && toast.actionPage && (
                      <button
                        type="button"
                        onClick={() => {
                          setActivePage(toast.actionPage!);
                          dismissToast(toast.id);
                        }}
                        className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold hover:underline underline-offset-2 pt-0.5 cursor-pointer"
                      >
                        <span>{toast.actionLabel}</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Dismiss notification"
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-white shrink-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <footer className="border-t border-slate-200 dark:border-slate-900 bg-white dark:bg-[#080c14] mt-12">
        <div className="max-w-[1440px] mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>Ridge File Vault</span>
          <span>Local persistent browser storage for Excel, JSON, Markdown, and Text files.</span>
        </div>
      </footer>
    </div>
  );
}
