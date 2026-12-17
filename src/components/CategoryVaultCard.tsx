import { useRef, useState } from 'react';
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
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  VAULT_PAGES,
  type VaultCategory,
  type VaultFileRecord,
} from '../types/vault';
import {
  ensureRenamedFilename,
  formatBytes,
  formatTimestamp,
} from '../utils/fileHelpers';

interface CategoryVaultCardProps {
  category: VaultCategory;
  files: VaultFileRecord[];
  isFiltered: boolean;
  onUploadFilesToCategory: (files: FileList | File[], categoryId: string) => void;
  onRenameCategory: (categoryId: string, newName: string) => void;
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
  onUploadFilesToCategory,
  onRenameCategory,
  onRequestDeleteCategory,
  onPreviewFile,
  onDownloadFile,
  onRenameFile,
  onDeleteFile,
}: CategoryVaultCardProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  const [isRenamingCategory, setIsRenamingCategory] = useState(false);
  const [categoryDraft, setCategoryDraft] = useState(category.name);

  const [renamingFileId, setRenamingFileId] = useState<string | null>(null);
  const [fileDraft, setFileDraft] = useState('');

  const pageConfig = VAULT_PAGES[category.pageType];
  const totalBytes = files.reduce((sum, f) => sum + f.size, 0);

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
      return <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />;
    }
    if (file.pageType === 'json') {
      return <FileCode className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />;
    }
    return <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />;
  };

  return (
    <section
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(true);
      }}
      onDragLeave={(e) => {
        e.stopPropagation();
        setIsDragOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          onUploadFilesToCategory(e.dataTransfer.files, category.id);
        }
      }}
      className={`bg-white dark:bg-[#0c121e] border rounded-xl transition-colors ${
        isDragOver
          ? 'border-emerald-500 dark:border-emerald-400 ring-2 ring-emerald-500/20'
          : 'border-slate-200 dark:border-slate-800'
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

      {/* Category Header */}
      <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800/80">
        <div className="flex items-center gap-3 min-w-0 flex-1">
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

          <Folder className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />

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
                className="w-full px-2.5 py-1 text-sm font-medium bg-slate-50 dark:bg-[#080c14] border border-emerald-500/60 rounded-md text-slate-900 dark:text-white focus:outline-none"
              />
              <button
                type="button"
                onClick={commitCategoryRename}
                aria-label="Save category name"
                className="p-1.5 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 rounded cursor-pointer"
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
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Files</span>
          </button>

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
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#080c14] border border-slate-200 dark:border-slate-700 hover:border-emerald-500/60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                return (
                  <li
                    key={file.id}
                    className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-[#080c14]/60 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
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
                            className="w-full px-2.5 py-1 text-sm bg-white dark:bg-[#080c14] border border-emerald-500/60 rounded-md text-slate-900 dark:text-white focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => commitFileRename(file)}
                            aria-label="Save file name"
                            className="p-1.5 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 rounded cursor-pointer"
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
                              className="text-sm font-medium text-slate-900 dark:text-slate-100 hover:text-emerald-700 dark:hover:text-emerald-400 truncate text-left transition-colors cursor-pointer"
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
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-white dark:text-slate-950 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
