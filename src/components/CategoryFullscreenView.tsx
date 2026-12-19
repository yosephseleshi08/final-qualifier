import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Download,
  Eye,
  FileCode,
  FileSpreadsheet,
  FileText,
  Folder,
  GripVertical,
  Palette,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  VAULT_PAGES,
  type VaultCategory,
  type VaultCategoryColor,
  type VaultFileRecord,
} from '../types/vault';
import {
  getCategoryColorLabel,
  getCategoryCssVars,
} from '../utils/categoryTheme';
import {
  DRAG_MIME_FILE,
  getVerticalDropPosition,
  isExternalFileDrag,
  type DropPosition,
} from '../utils/dragHelpers';
import {
  ensureRenamedFilename,
  formatBytes,
  formatTimestamp,
} from '../utils/fileHelpers';
import { CategoryColorPicker } from './CategoryColorPicker';

interface CategoryFullscreenViewProps {
  category: VaultCategory;
  categoriesOnPage: VaultCategory[];
  files: VaultFileRecord[];
  searchQuery: string;
  isModalOpenAbove: boolean;
  onSearchChange: (value: string) => void;
  onClose: () => void;
  onSelectCategory: (categoryId: string) => void;
  onUploadFilesToCategory: (files: FileList | File[], categoryId: string) => void;
  onMoveOrReorderFile: (
    draggedFileId: string,
    targetCategoryId: string,
    targetFileId: string | null,
    position: DropPosition
  ) => void;
  onRenameCategory: (categoryId: string, newName: string) => void;
  onChangeCategoryColor: (categoryId: string, color: VaultCategoryColor) => void;
  onRequestDeleteCategory: (category: VaultCategory, fileCount: number) => void;
  onPreviewFile: (file: VaultFileRecord) => void;
  onDownloadFile: (file: VaultFileRecord) => void;
  onRenameFile: (fileId: string, newName: string) => void;
  onDeleteFile: (file: VaultFileRecord) => void;
}

export function CategoryFullscreenView({
  category,
  categoriesOnPage,
  files,
  searchQuery,
  isModalOpenAbove,
  onSearchChange,
  onClose,
  onSelectCategory,
  onUploadFilesToCategory,
  onMoveOrReorderFile,
  onRenameCategory,
  onChangeCategoryColor,
  onRequestDeleteCategory,
  onPreviewFile,
  onDownloadFile,
  onRenameFile,
  onDeleteFile,
}: CategoryFullscreenViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const colorMenuRef = useRef<HTMLDivElement | null>(null);

  const [isDragOver, setIsDragOver] = useState(false);
  const [draggingFileId, setDraggingFileId] = useState<string | null>(null);
  const [fileDropTarget, setFileDropTarget] = useState<{
    id: string;
    position: DropPosition;
  } | null>(null);
  const [isColorPickerOpen, setIsColorPickerOpen] = useState(false);
  const [isRenamingCategory, setIsRenamingCategory] = useState(false);
  const [categoryDraft, setCategoryDraft] = useState(category.name);
  const [renamingFileId, setRenamingFileId] = useState<string | null>(null);
  const [fileDraft, setFileDraft] = useState('');

  useEffect(() => {
    setCategoryDraft(category.name);
    setIsRenamingCategory(false);
    setRenamingFileId(null);
    setIsColorPickerOpen(false);
  }, [category.id, category.name]);

  const currentIndex = categoriesOnPage.findIndex((c) => c.id === category.id);
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex >= 0 && currentIndex < categoriesOnPage.length - 1;
  const prevCategory = hasPrev ? categoriesOnPage[currentIndex - 1] : null;
  const nextCategory = hasNext ? categoriesOnPage[currentIndex + 1] : null;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isModalOpenAbove) return;

      const target = e.target as HTMLElement | null;
      const isEditingInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');

      if (e.key === 'Escape') {
        if (isColorPickerOpen) {
          setIsColorPickerOpen(false);
          return;
        }
        if (!isEditingInput) {
          onClose();
        }
        return;
      }

      if (isEditingInput) return;

      if (e.key === 'ArrowLeft' && prevCategory) {
        e.preventDefault();
        onSelectCategory(prevCategory.id);
      } else if (e.key === 'ArrowRight' && nextCategory) {
        e.preventDefault();
        onSelectCategory(nextCategory.id);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isModalOpenAbove,
    isColorPickerOpen,
    prevCategory,
    nextCategory,
    onClose,
    onSelectCategory,
  ]);

  useEffect(() => {
    if (!isColorPickerOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (colorMenuRef.current && !colorMenuRef.current.contains(e.target as Node)) {
        setIsColorPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isColorPickerOpen]);

  const pageConfig = VAULT_PAGES[category.pageType];
  const colorVars = getCategoryCssVars(category.color);
  const colorLabel = getCategoryColorLabel(category.color);
  const totalBytes = files.reduce((sum, f) => sum + f.size, 0);

  const commitCategoryRename = () => {
    const trimmed = categoryDraft.trim();
    if (trimmed && trimmed !== category.name) {
      onRenameCategory(category.id, trimmed);
    }
    setIsRenamingCategory(false);
  };

  const commitFileRename = (file: VaultFileRecord) => {
    const nextName = ensureRenamedFilename(fileDraft, file.extension);
    if (nextName && nextName !== file.name) {
      onRenameFile(file.id, nextName);
    }
    setRenamingFileId(null);
  };

  const renderFileIcon = (file: VaultFileRecord) => {
    if (file.pageType === 'excel') {
      return <FileSpreadsheet className="w-4 h-4 shrink-0 cat-text" />;
    }
    if (file.pageType === 'json') {
      return <FileCode className="w-4 h-4 shrink-0 cat-text" />;
    }
    return <FileText className="w-4 h-4 shrink-0 cat-text" />;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${category.name} full-screen category view`}
      style={colorVars}
      onDragOver={(e) => {
        if (draggingFileId || !isExternalFileDrag(e.dataTransfer)) return;
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(true);
      }}
      onDragLeave={(e) => {
        const nextTarget = e.relatedTarget as Node | null;
        if (nextTarget && e.currentTarget.contains(nextTarget)) return;
        setIsDragOver(false);
      }}
      onDrop={(e) => {
        if (draggingFileId || !isExternalFileDrag(e.dataTransfer)) {
          setIsDragOver(false);
          setDraggingFileId(null);
          setFileDropTarget(null);
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          onUploadFilesToCategory(e.dataTransfer.files, category.id);
        }
      }}
      className={`fixed inset-0 z-40 flex flex-col bg-white dark:bg-[#080c14] text-slate-900 dark:text-slate-100 ${
        isDragOver ? 'cat-fullscreen-drag' : ''
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={pageConfig.acceptAttr}
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onUploadFilesToCategory(e.target.files, category.id);
            e.target.value = '';
          }
        }}
      />

      {/* Full-Screen Top Bar */}
      <header className="border-b border-slate-200 dark:border-slate-800 shrink-0 cat-header">
        <div className="max-w-[1440px] mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-6">
          {/* Left: Folder + Category Title + Metadata */}
          <div className="flex items-center gap-3.5 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 cat-icon-box">
              <Folder className="w-5 h-5" />
            </div>

            {isRenamingCategory ? (
              <div className="flex items-center gap-2 flex-1 max-w-md">
                <input
                  type="text"
                  value={categoryDraft}
                  autoFocus
                  onChange={(e) => setCategoryDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitCategoryRename();
                    if (e.key === 'Escape') {
                      setCategoryDraft(category.name);
                      setIsRenamingCategory(false);
                    }
                  }}
                  aria-label="Category name"
                  className="w-full px-3 py-1.5 text-sm font-medium bg-white dark:bg-[#080c14] border rounded-md text-slate-900 dark:text-white focus:outline-none cat-focus-border"
                />
                <button
                  type="button"
                  onClick={commitCategoryRename}
                  aria-label="Save category name"
                  className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800/60 rounded cursor-pointer cat-text"
                >
                  <Check className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCategoryDraft(category.name);
                    setIsRenamingCategory(false);
                  }}
                  aria-label="Cancel rename"
                  className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="min-w-0">
                <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white truncate">
                  {category.name}
                </h1>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                  <span className="font-sans font-medium cat-text">{colorLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="whitespace-nowrap">
                    {files.length} {files.length === 1 ? 'file' : 'files'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="whitespace-nowrap">{formatBytes(totalBytes)}</span>
                  {categoriesOnPage.length > 1 && currentIndex >= 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="whitespace-nowrap">
                        {currentIndex + 1} / {categoriesOnPage.length}
                      </span>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right: Arrow Prev/Next + Category Actions + Close X */}
          <div className="flex items-center gap-2 shrink-0">
            {categoriesOnPage.length > 1 && (
              <div
                role="group"
                aria-label="Switch category"
                className="inline-flex items-center gap-1.5"
              >
                <button
                  type="button"
                  disabled={!hasPrev}
                  onClick={() => prevCategory && onSelectCategory(prevCategory.id)}
                  aria-label={
                    prevCategory
                      ? `Previous category: ${prevCategory.name}`
                      : 'Previous category'
                  }
                  title={prevCategory ? `Previous: ${prevCategory.name}` : 'First category'}
                  className="inline-flex items-center justify-center w-9 h-9 text-slate-700 dark:text-slate-200 bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-500 rounded-md disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  disabled={!hasNext}
                  onClick={() => nextCategory && onSelectCategory(nextCategory.id)}
                  aria-label={
                    nextCategory
                      ? `Next category: ${nextCategory.name}`
                      : 'Next category'
                  }
                  title={nextCategory ? `Next: ${nextCategory.name}` : 'Last category'}
                  className="inline-flex items-center justify-center w-9 h-9 text-slate-700 dark:text-slate-200 bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-500 rounded-md disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {categoriesOnPage.length > 1 && (
              <span
                aria-hidden="true"
                className="h-5 w-px bg-slate-200 dark:bg-slate-800 mx-1"
              />
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 h-9 text-xs font-semibold border rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer cat-add-btn"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Files</span>
            </button>

            {/* Color Picker */}
            <div ref={colorMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setIsColorPickerOpen((prev) => !prev)}
                aria-expanded={isColorPickerOpen}
                aria-label={`Change color for ${category.name}`}
                title={`Color: ${colorLabel}`}
                className="inline-flex items-center gap-1.5 px-2.5 h-9 bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-md transition-colors cursor-pointer"
              >
                <span
                  aria-hidden="true"
                  className="w-3 h-3 rounded-full cat-swatch"
                />
                <Palette className="w-3.5 h-3.5" />
              </button>

              {isColorPickerOpen && (
                <div
                  role="menu"
                  aria-label="Choose category color"
                  className="absolute right-0 mt-2 z-50 w-60 p-3.5 bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl"
                >
                  <CategoryColorPicker
                    value={category.color ?? 'emerald'}
                    onChange={(nextColor) => onChangeCategoryColor(category.id, nextColor)}
                    onDone={() => setIsColorPickerOpen(false)}
                  />
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setCategoryDraft(category.name);
                setIsRenamingCategory(true);
              }}
              aria-label={`Rename ${category.name}`}
              title="Rename category"
              className="inline-flex items-center justify-center w-9 h-9 bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-md transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => onRequestDeleteCategory(category, files.length)}
              aria-label={`Delete ${category.name}`}
              title="Delete category"
              className="inline-flex items-center justify-center w-9 h-9 bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-300 dark:hover:border-rose-500/40 rounded-md transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>

            <span
              aria-hidden="true"
              className="h-5 w-px bg-slate-200 dark:bg-slate-800 mx-1"
            />

            <button
              type="button"
              onClick={onClose}
              aria-label="Close and see all categories"
              title="Close (Esc)"
              className="inline-flex items-center justify-center w-9 h-9 bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-500 rounded-md transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Full-Screen Body */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-[1440px] mx-auto px-6 py-6 space-y-5">
          {/* Toolbar: Search inside category + Drop hint */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={`Filter files in ${category.name}...`}
                aria-label={`Filter files in ${category.name}`}
                className="w-full pl-9 pr-8 py-2 text-xs bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none transition-colors cat-focus-border"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear filter"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Drop {pageConfig.extensions.join(', ')} files anywhere here to add to{' '}
              <span className="font-medium cat-text">{category.name}</span>
            </p>
          </div>

          {/* Full-Screen Files Surface */}
          <div className="bg-white dark:bg-[#0c121e] border rounded-xl overflow-hidden cat-card">
            {files.length === 0 ? (
              <div className="px-6 py-16 text-center space-y-4">
                <div className="w-12 h-12 rounded-lg border flex items-center justify-center mx-auto cat-icon-box">
                  <Upload className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    {searchQuery.trim()
                      ? `No files matching "${searchQuery}"`
                      : `No files in "${category.name}" yet`}
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                    {searchQuery.trim()
                      ? 'Clear the filter or switch to another category using the arrows above.'
                      : `Drag and drop ${pageConfig.extensions.join(', ')} files anywhere on this screen or click Add Files.`}
                  </p>
                </div>
                {!searchQuery.trim() && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer cat-download-btn"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload {pageConfig.shortLabel} Files</span>
                  </button>
                )}
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {files.map((file) => {
                  const isRenaming = renamingFileId === file.id;
                  const isFileDragging = draggingFileId === file.id;
                  const dropPos = fileDropTarget?.id === file.id ? fileDropTarget.position : null;
                  const dropLineClass =
                    dropPos === 'before'
                      ? 'cat-drop-top'
                      : dropPos === 'after'
                      ? 'cat-drop-bottom'
                      : '';
                  return (
                    <li
                      key={file.id}
                      draggable={!isRenaming}
                      onDragStart={(e) => {
                        const target = e.target as HTMLElement | null;
                        if (
                          target &&
                          target.closest('button, input, select, label, a') &&
                          !target.closest('[data-drag-handle="file"]')
                        ) {
                          e.preventDefault();
                          return;
                        }
                        e.stopPropagation();
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData(DRAG_MIME_FILE, file.id);
                        e.dataTransfer.setData('text/plain', file.name);
                        setDraggingFileId(file.id);
                      }}
                      onDragOver={(e) => {
                        if (!draggingFileId) return;
                        e.preventDefault();
                        e.stopPropagation();
                        e.dataTransfer.dropEffect = 'move';
                        if (draggingFileId === file.id) {
                          setFileDropTarget(null);
                          return;
                        }
                        const position = getVerticalDropPosition(
                          e.clientY,
                          e.currentTarget.getBoundingClientRect()
                        );
                        setFileDropTarget({ id: file.id, position });
                      }}
                      onDragLeave={(e) => {
                        const nextTarget = e.relatedTarget as Node | null;
                        if (nextTarget && e.currentTarget.contains(nextTarget)) return;
                        setFileDropTarget((prev) => (prev?.id === file.id ? null : prev));
                      }}
                      onDrop={(e) => {
                        const draggedId =
                          e.dataTransfer.getData(DRAG_MIME_FILE) || draggingFileId || '';
                        if (!draggedId) return;
                        e.preventDefault();
                        e.stopPropagation();
                        const position = getVerticalDropPosition(
                          e.clientY,
                          e.currentTarget.getBoundingClientRect()
                        );
                        setFileDropTarget(null);
                        setDraggingFileId(null);
                        onMoveOrReorderFile(draggedId, category.id, file.id, position);
                      }}
                      onDragEnd={() => {
                        setFileDropTarget(null);
                        setDraggingFileId(null);
                      }}
                      className={`px-5 py-4 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-[#080c14]/60 transition-colors cursor-grab active:cursor-grabbing ${dropLineClass} ${
                        isFileDragging ? 'opacity-40' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span
                          data-drag-handle="file"
                          title="Drag to reorder file"
                          aria-hidden="true"
                          className="p-0.5 -ml-1 text-slate-300 hover:text-slate-500 dark:text-slate-600 dark:hover:text-slate-400 shrink-0 cursor-grab active:cursor-grabbing"
                        >
                          <GripVertical className="w-4 h-4" />
                        </span>

                        {renderFileIcon(file)}

                        {isRenaming ? (
                          <div className="flex items-center gap-2 flex-1 max-w-md">
                            <input
                              type="text"
                              value={fileDraft}
                              autoFocus
                              onChange={(e) => setFileDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitFileRename(file);
                                if (e.key === 'Escape') setRenamingFileId(null);
                              }}
                              aria-label="New file name"
                              className="w-full px-2.5 py-1 text-sm bg-white dark:bg-[#080c14] border rounded-md text-slate-900 dark:text-white focus:outline-none cat-focus-border"
                            />
                            <button
                              type="button"
                              onClick={() => commitFileRename(file)}
                              aria-label="Save file name"
                              className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800/60 rounded cursor-pointer cat-text"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setRenamingFileId(null)}
                              aria-label="Cancel file rename"
                              className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onPreviewFile(file)}
                              className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate text-left transition-colors cursor-pointer cat-hover-text"
                            >
                              {file.name}
                            </button>

                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              <span className="font-mono font-medium text-slate-700 dark:text-slate-300">
                                {file.fileTypeLabel}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {formatBytes(file.size)}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">
                                {formatTimestamp(file.createdAt)}
                              </span>
                              {file.validationWarning && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium">
                                    <AlertTriangle className="w-3 h-3" />
                                    <span>Syntax warning</span>
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      {!isRenaming && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onPreviewFile(file)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#080c14] border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Preview</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onDownloadFile(file)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer cat-download-btn"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setRenamingFileId(file.id);
                              setFileDraft(file.name);
                            }}
                            aria-label={`Rename ${file.name}`}
                            title="Rename file"
                            className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70 rounded-md transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => onDeleteFile(file)}
                            aria-label={`Delete ${file.name}`}
                            title="Delete file"
                            className="p-2 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-md transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
