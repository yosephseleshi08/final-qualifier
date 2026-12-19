import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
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
  DRAG_MIME_CATEGORY,
  DRAG_MIME_FILE,
  getVerticalDropPosition,
  isExternalFileDrag,
  type ActiveDragItem,
  type DropPosition,
} from '../utils/dragHelpers';
import {
  ensureRenamedFilename,
  formatBytes,
  formatTimestamp,
} from '../utils/fileHelpers';
import { CategoryColorPicker } from './CategoryColorPicker';

interface CategoryVaultCardProps {
  category: VaultCategory;
  files: VaultFileRecord[];
  isFiltered: boolean;
  activeDrag: ActiveDragItem | null;
  categoryDropPosition: DropPosition | null;
  onDragStartItem: (item: ActiveDragItem) => void;
  onDragEndItem: () => void;
  onCategoryDragOver: (targetCategoryId: string, position: DropPosition) => void;
  onCategoryDragLeave: (targetCategoryId: string) => void;
  onDropCategory: (draggedCategoryId: string, targetCategoryId: string, position: DropPosition) => void;
  onMoveOrReorderFile: (
    draggedFileId: string,
    targetCategoryId: string,
    targetFileId: string | null,
    position: DropPosition
  ) => void;
  onUploadFilesToCategory: (files: FileList | File[], categoryId: string) => void;
  onRenameCategory: (categoryId: string, newName: string) => void;
  onChangeCategoryColor: (categoryId: string, color: VaultCategoryColor) => void;
  onRequestDeleteCategory: (category: VaultCategory, fileCount: number) => void;
  onPreviewFile: (file: VaultFileRecord) => void;
  onDownloadFile: (file: VaultFileRecord) => void;
  onRenameFile: (fileId: string, newName: string) => void;
  onDeleteFile: (file: VaultFileRecord) => void;
}

export function CategoryVaultCard({
  category,
  files,
  isFiltered,
  activeDrag,
  categoryDropPosition,
  onDragStartItem,
  onDragEndItem,
  onCategoryDragOver,
  onCategoryDragLeave,
  onDropCategory,
  onMoveOrReorderFile,
  onUploadFilesToCategory,
  onRenameCategory,
  onChangeCategoryColor,
  onRequestDeleteCategory,
  onPreviewFile,
  onDownloadFile,
  onRenameFile,
  onDeleteFile,
}: CategoryVaultCardProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const colorMenuRef = useRef<HTMLDivElement | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [isExternalDragOver, setIsExternalDragOver] = useState(false);
  const [isCrossFileDragOver, setIsCrossFileDragOver] = useState(false);
  const [isColorPickerOpen, setIsColorPickerOpen] = useState(false);

  const [fileDropTarget, setFileDropTarget] = useState<{
    id: string;
    position: DropPosition;
  } | null>(null);

  const [isRenamingCategory, setIsRenamingCategory] = useState(false);
  const [categoryDraft, setCategoryDraft] = useState(category.name);

  const [renamingFileId, setRenamingFileId] = useState<string | null>(null);
  const [fileDraft, setFileDraft] = useState('');

  useEffect(() => {
    if (!activeDrag) {
      setFileDropTarget(null);
      setIsCrossFileDragOver(false);
    }
  }, [activeDrag]);

  useEffect(() => {
    if (!isColorPickerOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (colorMenuRef.current && !colorMenuRef.current.contains(e.target as Node)) {
        setIsColorPickerOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsColorPickerOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isColorPickerOpen]);

  const pageConfig = VAULT_PAGES[category.pageType];
  const colorVars = getCategoryCssVars(category.color);
  const colorLabel = getCategoryColorLabel(category.color);
  const totalBytes = files.reduce((sum, f) => sum + f.size, 0);

  const isBeingDragged = activeDrag?.type === 'category' && activeDrag.id === category.id;

  const commitCategoryRename = () => {
    const trimmed = categoryDraft.trim();
    if (trimmed && trimmed !== category.name) {
      onRenameCategory(category.id, trimmed);
    }
    setIsRenamingCategory(false);
  };

  const startFileRename = (file: VaultFileRecord) => {
    setRenamingFileId(file.id);
    setFileDraft(file.name);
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

  const cardDropClass =
    isExternalDragOver || isCrossFileDragOver
      ? 'cat-card-drag'
      : categoryDropPosition === 'before'
      ? 'cat-card cat-drop-top'
      : categoryDropPosition === 'after'
      ? 'cat-card cat-drop-bottom'
      : 'cat-card';

  return (
    <section
      style={colorVars}
      onDragOver={(e) => {
        if (activeDrag?.type === 'category') {
          if (activeDrag.id === category.id) return;
          e.preventDefault();
          e.stopPropagation();
          e.dataTransfer.dropEffect = 'move';
          const position = getVerticalDropPosition(
            e.clientY,
            e.currentTarget.getBoundingClientRect()
          );
          onCategoryDragOver(category.id, position);
          return;
        }

        if (activeDrag?.type === 'file') {
          e.preventDefault();
          e.stopPropagation();
          e.dataTransfer.dropEffect = 'move';
          if (activeDrag.sourceCategoryId !== category.id) {
            setIsCrossFileDragOver(true);
          }
          return;
        }

        if (isExternalFileDrag(e.dataTransfer)) {
          e.preventDefault();
          e.stopPropagation();
          setIsExternalDragOver(true);
        }
      }}
      onDragLeave={(e) => {
        const nextTarget = e.relatedTarget as Node | null;
        if (nextTarget && e.currentTarget.contains(nextTarget)) return;
        setIsExternalDragOver(false);
        setIsCrossFileDragOver(false);
        setFileDropTarget(null);
        onCategoryDragLeave(category.id);
      }}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsExternalDragOver(false);
        setIsCrossFileDragOver(false);
        setFileDropTarget(null);

        const draggedCatId =
          e.dataTransfer.getData(DRAG_MIME_CATEGORY) ||
          (activeDrag?.type === 'category' ? activeDrag.id : '');
        if (draggedCatId) {
          const position = getVerticalDropPosition(
            e.clientY,
            e.currentTarget.getBoundingClientRect()
          );
          onDropCategory(draggedCatId, category.id, position);
          onDragEndItem();
          return;
        }

        const draggedFileId =
          e.dataTransfer.getData(DRAG_MIME_FILE) ||
          (activeDrag?.type === 'file' ? activeDrag.id : '');
        if (draggedFileId) {
          if (activeDrag?.sourceCategoryId !== category.id) {
            onMoveOrReorderFile(draggedFileId, category.id, null, 'before');
          }
          onDragEndItem();
          return;
        }

        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          onUploadFilesToCategory(e.dataTransfer.files, category.id);
        }
      }}
      className={`bg-white dark:bg-[#0c121e] border rounded-xl transition-all overflow-visible ${cardDropClass} ${
        isBeingDragged ? 'opacity-45' : ''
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

      {/* Category Header (Draggable to reorder categories) */}
      <div
        draggable={!isRenamingCategory && !isColorPickerOpen}
        onDragStart={(e) => {
          const target = e.target as HTMLElement | null;
          if (
            target &&
            target.closest('button, input, select, label, a, [role="menu"]') &&
            !target.closest('[data-drag-handle="category"]')
          ) {
            e.preventDefault();
            return;
          }
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData(DRAG_MIME_CATEGORY, category.id);
          e.dataTransfer.setData('text/plain', category.name);
          onDragStartItem({ type: 'category', id: category.id });
        }}
        onDragEnd={() => {
          setIsExternalDragOver(false);
          setIsCrossFileDragOver(false);
          setFileDropTarget(null);
          onDragEndItem();
        }}
        className="px-5 py-4 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800/80 rounded-t-xl cat-header cursor-grab active:cursor-grabbing"
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span
            data-drag-handle="category"
            title="Drag to reorder category"
            aria-hidden="true"
            className="p-1 -ml-1 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 shrink-0 cursor-grab active:cursor-grabbing"
          >
            <GripVertical className="w-4 h-4" />
          </span>

          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-expanded={!collapsed}
            aria-label={collapsed ? `Expand ${category.name}` : `Collapse ${category.name}`}
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors shrink-0 cursor-pointer"
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>

          <div className="w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 transition-colors cat-icon-box">
            <Folder className="w-4 h-4" />
          </div>

          {isRenamingCategory ? (
            <div className="flex items-center gap-2 flex-1 max-w-sm">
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
                className="w-full px-2.5 py-1 text-sm font-medium bg-slate-50 dark:bg-[#080c14] border rounded-md text-slate-900 dark:text-white focus:outline-none cat-focus-border"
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
              <h2 className="text-base font-semibold text-slate-900 dark:text-white truncate">
                {category.name}
              </h2>
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                <span className="font-sans font-medium cat-text">{colorLabel}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {files.length} {files.length === 1 ? 'file' : 'files'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{formatBytes(totalBytes)}</span>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer cat-add-btn"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Files</span>
          </button>

          {/* Category Color Picker */}
          <div ref={colorMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setIsColorPickerOpen((prev) => !prev)}
              aria-expanded={isColorPickerOpen}
              aria-label={`Change color for ${category.name}`}
              title={`Color: ${colorLabel}`}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70 rounded-md transition-colors cursor-pointer"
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
                className="absolute right-0 mt-2 z-30 w-60 p-3.5 bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl"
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
            title="Rename vault"
            className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70 rounded-md transition-colors cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onRequestDeleteCategory(category, files.length)}
            aria-label={`Delete ${category.name}`}
            title="Delete vault"
            className="p-2 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-md transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Category Body */}
      {!collapsed && (
        <div>
          {files.length === 0 ? (
            <div className="px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
              <div>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  {isFiltered
                    ? 'No matching files in this vault.'
                    : `Drop ${pageConfig.extensions.join(', ')} files here to store them in "${category.name}".`}
                </p>
                {!isFiltered && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Only {pageConfig.shortLabel} files are accepted on this page.
                  </p>
                )}
              </div>
              {!isFiltered && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#080c14] border border-slate-200 dark:border-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer cat-browse-btn"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Browse {pageConfig.shortLabel} Files</span>
                </button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {files.map((file) => {
                const isRenaming = renamingFileId === file.id;
                const isFileDragging = activeDrag?.type === 'file' && activeDrag.id === file.id;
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
                      onDragStartItem({
                        type: 'file',
                        id: file.id,
                        sourceCategoryId: category.id,
                      });
                    }}
                    onDragOver={(e) => {
                      if (activeDrag?.type !== 'file') return;
                      e.preventDefault();
                      e.stopPropagation();
                      e.dataTransfer.dropEffect = 'move';
                      if (activeDrag.sourceCategoryId !== category.id) {
                        setIsCrossFileDragOver(true);
                      }
                      if (activeDrag.id === file.id) {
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
                      if (activeDrag?.type !== 'file' && !e.dataTransfer.getData(DRAG_MIME_FILE)) {
                        return;
                      }
                      e.preventDefault();
                      e.stopPropagation();
                      const draggedFileId =
                        e.dataTransfer.getData(DRAG_MIME_FILE) || activeDrag?.id || '';
                      const position = getVerticalDropPosition(
                        e.clientY,
                        e.currentTarget.getBoundingClientRect()
                      );
                      setFileDropTarget(null);
                      setIsCrossFileDragOver(false);
                      if (draggedFileId) {
                        onMoveOrReorderFile(draggedFileId, category.id, file.id, position);
                      }
                      onDragEndItem();
                    }}
                    onDragEnd={() => {
                      setFileDropTarget(null);
                      setIsCrossFileDragOver(false);
                      onDragEndItem();
                    }}
                    className={`px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-[#080c14]/60 transition-colors cursor-grab active:cursor-grabbing ${dropLineClass} ${
                      isFileDragging ? 'opacity-40' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span
                        data-drag-handle="file"
                        title="Drag to reorder or move file"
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
                          <div className="flex items-center gap-2 min-w-0">
                            <button
                              type="button"
                              onClick={() => onPreviewFile(file)}
                              className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate text-left transition-colors cursor-pointer cat-hover-text"
                            >
                              {file.name}
                            </button>
                          </div>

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
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#080c14] border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Preview</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onDownloadFile(file)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer cat-download-btn"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => startFileRename(file)}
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
      )}
    </section>
  );
}

