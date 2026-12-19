import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Columns2,
  Copy,
  Download,
  FileCode,
  FileSpreadsheet,
  FileText,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {
  type VaultCategoryColor,
  type VaultFileRecord,
} from '../types/vault';
import { getCategoryCssVars } from '../utils/categoryTheme';
import {
  decodeBufferAsText,
  downloadVaultFile,
  encodeTextToBuffer,
  ensureRenamedFilename,
  formatBytes,
  formatTimestamp,
  parseExcelForEditing,
  parseExcelForPreview,
  serializeExcelSheetsToBuffer,
  type EditableExcelSheet,
} from '../utils/fileHelpers';
import { MarkdownRenderer } from './MarkdownRenderer';

interface FilePreviewModalProps {
  file: VaultFileRecord | null;
  filesInCategory?: VaultFileRecord[];
  categoryName?: string;
  categoryColor?: VaultCategoryColor;
  onClose: () => void;
  onSelectFile?: (file: VaultFileRecord) => void;
  onSaveFile?: (updated: VaultFileRecord) => Promise<void> | void;
  onDownloadNotify?: (file: VaultFileRecord) => void;
}

export function FilePreviewModal({
  file,
  filesInCategory = [],
  categoryName,
  categoryColor = 'emerald',
  onClose,
  onSelectFile,
  onSaveFile,
  onDownloadNotify,
}: FilePreviewModalProps) {
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const [viewMode, setViewMode] = useState<'formatted' | 'raw'>('formatted');
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  // Full-screen edit mode state
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [mdEditLayout, setMdEditLayout] = useState<'write' | 'split'>('write');
  const [draftName, setDraftName] = useState('');
  const [draftText, setDraftText] = useState('');
  const [draftSheets, setDraftSheets] = useState<EditableExcelSheet[]>([]);
  const [editError, setEditError] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [pendingAction, setPendingAction] = useState<
    | { type: 'close' }
    | { type: 'cancel-edit' }
    | { type: 'select-file'; file: VaultFileRecord }
    | null
  >(null);

  const currentIndex = useMemo(() => {
    if (!file) return -1;
    return filesInCategory.findIndex((item) => item.id === file.id);
  }, [file, filesInCategory]);

  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex >= 0 && currentIndex < filesInCategory.length - 1;
  const prevFile = hasPrev ? filesInCategory[currentIndex - 1] : null;
  const nextFile = hasNext ? filesInCategory[currentIndex + 1] : null;
  const canNavigateFiles = Boolean(
    onSelectFile && filesInCategory.length > 1 && currentIndex >= 0
  );

  useEffect(() => {
    setViewMode('formatted');
  }, [file?.pageType]);

  useEffect(() => {
    setActiveSheetIdx(0);
    setCopied(false);
    setIsEditing(false);
    setIsDirty(false);
    setEditError(null);
    setPendingAction(null);
    if (bodyRef.current) {
      bodyRef.current.scrollTop = 0;
    }
  }, [file?.id]);

  const rawText = useMemo(() => {
    if (!file || file.pageType === 'excel') return '';
    return decodeBufferAsText(file.data);
  }, [file]);

  const jsonInfo = useMemo(() => {
    if (!file || file.pageType !== 'json') return null;
    try {
      const parsed = JSON.parse(rawText);
      return {
        valid: true as const,
        formatted: JSON.stringify(parsed, null, 2),
      };
    } catch (err) {
      return {
        valid: false as const,
        error: err instanceof Error ? err.message : 'Invalid JSON syntax.',
        formatted: rawText,
      };
    }
  }, [file, rawText]);

  const draftJsonValidation = useMemo(() => {
    if (!file || file.pageType !== 'json' || !isEditing) return null;
    try {
      JSON.parse(draftText);
      return { valid: true as const };
    } catch (err) {
      return {
        valid: false as const,
        error: err instanceof Error ? err.message : 'Invalid JSON syntax.',
      };
    }
  }, [file, isEditing, draftText]);

  const excelPreview = useMemo(() => {
    if (!file || file.pageType !== 'excel') return null;
    return parseExcelForPreview(file);
  }, [file]);

  const enterEditMode = useCallback(() => {
    if (!file) return;
    setEditError(null);
    setPendingAction(null);
    setDraftName(file.name);
    setIsDirty(false);

    if (file.pageType === 'excel') {
      const parsed = parseExcelForEditing(file);
      if (parsed.error) {
        setEditError(parsed.error);
        setDraftSheets([]);
      } else {
        setDraftSheets(parsed.sheets);
        if (activeSheetIdx >= parsed.sheets.length) {
          setActiveSheetIdx(0);
        }
      }
    } else {
      setDraftText(rawText);
    }

    setIsEditing(true);
  }, [file, rawText, activeSheetIdx]);

  const exitEditModeImmediate = useCallback(() => {
    setIsEditing(false);
    setIsDirty(false);
    setEditError(null);
    setPendingAction(null);
  }, []);

  const requestClose = useCallback(() => {
    if (isEditing && isDirty) {
      setPendingAction({ type: 'close' });
      return;
    }
    onClose();
  }, [isEditing, isDirty, onClose]);

  const requestCancelEdit = useCallback(() => {
    if (isDirty) {
      setPendingAction({ type: 'cancel-edit' });
      return;
    }
    exitEditModeImmediate();
  }, [isDirty, exitEditModeImmediate]);

  const requestSelectFile = useCallback(
    (target: VaultFileRecord) => {
      if (!onSelectFile) return;
      if (isEditing && isDirty) {
        setPendingAction({ type: 'select-file', file: target });
        return;
      }
      onSelectFile(target);
    },
    [onSelectFile, isEditing, isDirty]
  );

  const handleConfirmDiscard = () => {
    if (!pendingAction) return;
    const action = pendingAction;
    setPendingAction(null);
    setIsDirty(false);
    setIsEditing(false);
    setEditError(null);

    if (action.type === 'close') {
      onClose();
    } else if (action.type === 'select-file' && onSelectFile) {
      onSelectFile(action.file);
    }
  };

  const handleSave = useCallback(async () => {
    if (!file || !onSaveFile || isSaving) return;

    const nextName =
      ensureRenamedFilename(draftName, file.extension) || file.name;

    setIsSaving(true);
    setEditError(null);

    try {
      let nextBuffer: ArrayBuffer;
      let nextWarning: string | undefined;

      if (file.pageType === 'excel') {
        if (draftSheets.length === 0) {
          throw new Error('Cannot save an empty spreadsheet structure.');
        }
        nextBuffer = serializeExcelSheetsToBuffer(draftSheets, file.extension);
      } else {
        nextBuffer = encodeTextToBuffer(draftText);
        if (file.pageType === 'json') {
          try {
            JSON.parse(draftText);
          } catch (err) {
            nextWarning =
              err instanceof Error
                ? `Invalid JSON syntax: ${err.message}`
                : 'Invalid JSON syntax detected.';
          }
        }
      }

      const updated: VaultFileRecord = {
        ...file,
        name: nextName,
        data: nextBuffer,
        size: nextBuffer.byteLength,
        updatedAt: new Date().toISOString(),
        validationWarning: nextWarning,
      };

      await onSaveFile(updated);
      setIsEditing(false);
      setIsDirty(false);
      setPendingAction(null);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Unable to save changes.');
    } finally {
      setIsSaving(false);
    }
  }, [file, onSaveFile, isSaving, draftName, draftSheets, draftText]);

  useEffect(() => {
    if (!file) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's' && isEditing) {
        e.preventDefault();
        handleSave();
        return;
      }

      const target = e.target as HTMLElement | null;
      const isEditingInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');

      if (e.key === 'Escape') {
        if (pendingAction) {
          setPendingAction(null);
          return;
        }
        if (isEditing) {
          requestCancelEdit();
          return;
        }
        requestClose();
        return;
      }

      if (isEditing || isEditingInput || !onSelectFile) return;

      if (e.key === 'ArrowLeft' && prevFile) {
        e.preventDefault();
        requestSelectFile(prevFile);
      } else if (e.key === 'ArrowRight' && nextFile) {
        e.preventDefault();
        requestSelectFile(nextFile);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    file,
    isEditing,
    pendingAction,
    handleSave,
    requestCancelEdit,
    requestClose,
    requestSelectFile,
    onSelectFile,
    prevFile,
    nextFile,
  ]);

  if (!file) return null;

  const activeExcelSheet =
    excelPreview && excelPreview.sheets.length > 0
      ? excelPreview.sheets[activeSheetIdx] ?? excelPreview.sheets[0]
      : null;

  const activeEditableSheet =
    draftSheets.length > 0
      ? draftSheets[activeSheetIdx] ?? draftSheets[0]
      : null;

  const handleCopy = async () => {
    if (file.pageType === 'excel') return;
    const textToCopy = isEditing
      ? draftText
      : file.pageType === 'json' && viewMode === 'formatted' && jsonInfo?.valid
      ? jsonInfo.formatted
      : rawText;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  const handleDownload = () => {
    downloadVaultFile(file);
    onDownloadNotify?.(file);
  };

  const handleFormatJsonDraft = () => {
    try {
      const parsed = JSON.parse(draftText);
      const formatted = JSON.stringify(parsed, null, 2);
      setDraftText(formatted);
      setIsDirty(true);
      setEditError(null);
    } catch (err) {
      setEditError(
        err instanceof Error
          ? `Fix JSON syntax before formatting: ${err.message}`
          : 'Invalid JSON syntax.'
      );
    }
  };

  const updateEditableHeader = (colIdx: number, value: string) => {
    setDraftSheets((prev) =>
      prev.map((sheet, idx) => {
        if (idx !== activeSheetIdx) return sheet;
        const headers = [...sheet.headers];
        headers[colIdx] = value;
        return { ...sheet, headers };
      })
    );
    setIsDirty(true);
  };

  const updateEditableCell = (rowIdx: number, colIdx: number, value: string) => {
    setDraftSheets((prev) =>
      prev.map((sheet, idx) => {
        if (idx !== activeSheetIdx) return sheet;
        const rows = sheet.rows.map((r, rI) => {
          if (rI !== rowIdx) return r;
          const nextRow = [...r];
          nextRow[colIdx] = value;
          return nextRow;
        });
        return { ...sheet, rows };
      })
    );
    setIsDirty(true);
  };

  const addEditableRow = () => {
    setDraftSheets((prev) =>
      prev.map((sheet, idx) => {
        if (idx !== activeSheetIdx) return sheet;
        const newRow = Array.from({ length: Math.max(1, sheet.headers.length) }, () => '');
        return { ...sheet, rows: [...sheet.rows, newRow] };
      })
    );
    setIsDirty(true);
  };

  const deleteEditableRow = (rowIdx: number) => {
    setDraftSheets((prev) =>
      prev.map((sheet, idx) => {
        if (idx !== activeSheetIdx) return sheet;
        return { ...sheet, rows: sheet.rows.filter((_, rI) => rI !== rowIdx) };
      })
    );
    setIsDirty(true);
  };

  const addEditableColumn = () => {
    setDraftSheets((prev) =>
      prev.map((sheet, idx) => {
        if (idx !== activeSheetIdx) return sheet;
        const nextNum = sheet.headers.length + 1;
        return {
          ...sheet,
          headers: [...sheet.headers, `Column ${nextNum}`],
          rows: sheet.rows.map((r) => [...r, '']),
          tailRows: sheet.tailRows?.map((r) => [...r, '']),
        };
      })
    );
    setIsDirty(true);
  };

  const colorVars = getCategoryCssVars(categoryColor);

  const renderTypeIcon = () => {
    if (file.pageType === 'excel') {
      return <FileSpreadsheet className="w-4 h-4" />;
    }
    if (file.pageType === 'json') {
      return <FileCode className="w-4 h-4" />;
    }
    return <FileText className="w-4 h-4" />;
  };

  const textLines = rawText.replace(/\r\n/g, '\n').split('\n');
  const draftLineCount = draftText.replace(/\r\n/g, '\n').split('\n').length;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-white dark:bg-[#080c14]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="preview-modal-title"
        style={colorVars}
        className="w-full h-full flex flex-col bg-white dark:bg-[#080c14] overflow-hidden"
      >
        {/* Full-Screen Header */}
        <div className="border-b border-slate-200 dark:border-slate-800 shrink-0 cat-header">
          <div className="max-w-[1440px] mx-auto px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 cat-icon-box">
                {renderTypeIcon()}
              </div>

              {isEditing ? (
                <div className="min-w-0 flex-1 max-w-md">
                  <input
                    id="preview-modal-title"
                    type="text"
                    value={draftName}
                    onChange={(e) => {
                      setDraftName(e.target.value);
                      setIsDirty(true);
                    }}
                    aria-label="Edit file name"
                    className="w-full px-3 py-1.5 text-sm font-semibold bg-white dark:bg-[#080c14] border rounded-md text-slate-900 dark:text-white focus:outline-none cat-focus-border"
                  />
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-1">
                    <span>Editing {file.fileTypeLabel}</span>
                    {categoryName && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-sans">{categoryName}</span>
                      </>
                    )}
                    {isDirty && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-sans font-medium cat-text">
                          Unsaved changes
                        </span>
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <div className="min-w-0">
                  <h2
                    id="preview-modal-title"
                    className="text-base font-semibold text-slate-900 dark:text-white truncate"
                  >
                    {file.name}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                    <span>{file.fileTypeLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatBytes(file.size)}</span>
                    {categoryName && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-sans">{categoryName}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="font-sans">{formatTimestamp(file.createdAt)}</span>
                    {canNavigateFiles && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="whitespace-nowrap">
                          {currentIndex + 1} / {filesInCategory.length}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isEditing ? (
                <>
                  {file.pageType === 'md' && (
                    <div
                      role="group"
                      aria-label="Markdown editor layout"
                      className="hidden sm:inline-flex items-center p-0.5 bg-slate-100 dark:bg-[#080c14] border border-slate-200 dark:border-slate-800 rounded-md"
                    >
                      <button
                        type="button"
                        onClick={() => setMdEditLayout('write')}
                        className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          mdEditLayout === 'write'
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs dark:shadow-none'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        Write
                      </button>
                      <button
                        type="button"
                        onClick={() => setMdEditLayout('split')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          mdEditLayout === 'split'
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs dark:shadow-none'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <Columns2 className="w-3.5 h-3.5" />
                        <span>Split</span>
                      </button>
                    </div>
                  )}

                  {file.pageType === 'json' && (
                    <button
                      type="button"
                      onClick={handleFormatJsonDraft}
                      className="px-3 h-9 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-500 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Format JSON
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={requestCancelEdit}
                    disabled={isSaving}
                    className="px-3.5 h-9 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-500 rounded-md disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={isSaving || (file.pageType === 'excel' && draftSheets.length === 0)}
                    className="inline-flex items-center gap-1.5 px-4 h-9 text-xs font-semibold rounded-md disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer cat-download-btn"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
                  </button>
                </>
              ) : (
                <>
                  {canNavigateFiles && onSelectFile && (
                    <>
                      <div
                        role="group"
                        aria-label="Switch file"
                        className="inline-flex items-center gap-1.5"
                      >
                        <button
                          type="button"
                          disabled={!hasPrev}
                          onClick={() => prevFile && requestSelectFile(prevFile)}
                          aria-label={
                            prevFile ? `Previous file: ${prevFile.name}` : 'Previous file'
                          }
                          title={prevFile ? `Previous: ${prevFile.name}` : 'First file'}
                          className="inline-flex items-center justify-center w-9 h-9 text-slate-700 dark:text-slate-200 bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-500 rounded-md disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
                        >
                          <ArrowLeft className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          disabled={!hasNext}
                          onClick={() => nextFile && requestSelectFile(nextFile)}
                          aria-label={
                            nextFile ? `Next file: ${nextFile.name}` : 'Next file'
                          }
                          title={nextFile ? `Next: ${nextFile.name}` : 'Last file'}
                          className="inline-flex items-center justify-center w-9 h-9 text-slate-700 dark:text-slate-200 bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-500 rounded-md disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
                        >
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>

                      <span
                        aria-hidden="true"
                        className="h-5 w-px bg-slate-200 dark:bg-slate-800 mx-1"
                      />
                    </>
                  )}

                  {(file.pageType === 'json' || file.pageType === 'md') && (
                    <div
                      role="group"
                      aria-label="Preview view mode"
                      className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-[#080c14] border border-slate-200 dark:border-slate-800 rounded-md"
                    >
                      <button
                        type="button"
                        onClick={() => setViewMode('formatted')}
                        className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          viewMode === 'formatted'
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs dark:shadow-none'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {file.pageType === 'md' ? 'Rendered' : 'Formatted'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('raw')}
                        className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          viewMode === 'raw'
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs dark:shadow-none'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        Raw
                      </button>
                    </div>
                  )}

                  {onSaveFile && (
                    <button
                      type="button"
                      onClick={enterEditMode}
                      aria-label="Edit file"
                      title="Edit file content & name"
                      className="inline-flex items-center justify-center w-9 h-9 bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-500 rounded-md transition-colors shrink-0 cursor-pointer cat-browse-btn"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {file.pageType !== 'excel' && (
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex items-center gap-1.5 px-3 h-9 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-500 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 cat-text" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleDownload}
                    className="inline-flex items-center gap-1.5 px-4 h-9 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer cat-download-btn"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={requestClose}
                aria-label="Close preview"
                title="Close preview (Esc)"
                className="inline-flex items-center justify-center w-9 h-9 bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-500 rounded-md transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Inline Unsaved Changes Prompt */}
        {pendingAction && (
          <div
            role="alert"
            className="border-b border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/50 shrink-0"
          >
            <div className="max-w-[1440px] mx-auto px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>You have unsaved edits to "{file.name}". Discard changes?</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setPendingAction(null)}
                  className="px-3 py-1 font-medium bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-md cursor-pointer"
                >
                  Keep Editing
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDiscard}
                  className="px-3 py-1 font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-md cursor-pointer"
                >
                  Discard
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Validation / Editor Error Banner */}
        {(editError ||
          (!isEditing && (file.validationWarning || (jsonInfo && !jsonInfo.valid))) ||
          (isEditing && draftJsonValidation && !draftJsonValidation.valid)) && (
          <div className="border-b border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-950/40 shrink-0">
            <div className="max-w-[1440px] mx-auto px-6 py-2.5 text-amber-800 dark:text-amber-200 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                {editError
                  ? editError
                  : isEditing && draftJsonValidation && !draftJsonValidation.valid
                  ? `Invalid JSON syntax: ${draftJsonValidation.error}`
                  : jsonInfo && !jsonInfo.valid
                  ? `Invalid JSON syntax: ${jsonInfo.error}`
                  : file.validationWarning}
              </span>
            </div>
          </div>
        )}

        {/* Full-Screen Body */}
        <div
          ref={bodyRef}
          className="flex-1 overflow-auto bg-slate-50/60 dark:bg-[#080c14] flex flex-col"
        >
          {/* EDIT MODE */}
          {isEditing ? (
            file.pageType === 'excel' ? (
              <div className="flex flex-col flex-1 min-h-0">
                <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c121e] shrink-0">
                  <div className="max-w-[1440px] mx-auto px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5 overflow-x-auto">
                      {draftSheets.map((sheet, idx) => {
                        const isActive = idx === activeSheetIdx;
                        return (
                          <button
                            key={`${sheet.name}_${idx}`}
                            type="button"
                            onClick={() => setActiveSheetIdx(idx)}
                            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                              isActive
                                ? 'cat-add-btn'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border-transparent'
                            }`}
                          >
                            {sheet.name}{' '}
                            <span className="font-mono tabular-nums text-[11px] opacity-75">
                              ({sheet.rows.length + (sheet.tailRows?.length ?? 0)})
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {activeEditableSheet && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={addEditableRow}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-white dark:bg-[#080c14] border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-500 text-slate-700 dark:text-slate-200 rounded-md cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Row</span>
                        </button>
                        <button
                          type="button"
                          onClick={addEditableColumn}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-white dark:bg-[#080c14] border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-500 text-slate-700 dark:text-slate-200 rounded-md cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Column</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {activeEditableSheet ? (
                  <div className="flex-1 overflow-auto">
                    {activeEditableSheet.tailRows && activeEditableSheet.tailRows.length > 0 && (
                      <div className="px-6 py-2 bg-slate-100 dark:bg-[#0c121e] border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                        Editing first {activeEditableSheet.rows.length} rows — the remaining{' '}
                        {activeEditableSheet.tailRows.length.toLocaleString()} rows are preserved automatically on save.
                      </div>
                    )}
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="sticky top-0 z-10 bg-slate-100 dark:bg-[#0c121e] border-b border-slate-200 dark:border-slate-800">
                        <tr>
                          <th className="px-3 py-2 font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400 w-14 border-r border-slate-200 dark:border-slate-800">
                            #
                          </th>
                          {activeEditableSheet.headers.map((header, hIdx) => (
                            <th
                              key={hIdx}
                              className="p-0 min-w-[160px] border-r border-slate-200/70 dark:border-slate-800/70 last:border-r-0"
                            >
                              <input
                                type="text"
                                value={header}
                                onChange={(e) => updateEditableHeader(hIdx, e.target.value)}
                                aria-label={`Column ${hIdx + 1} header`}
                                className="w-full px-3 py-2.5 text-xs font-semibold bg-transparent text-slate-900 dark:text-white focus:outline-none focus:bg-white dark:focus:bg-[#080c14]"
                              />
                            </th>
                          ))}
                          <th className="w-10" aria-label="Row actions" />
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70 bg-white dark:bg-[#080c14]">
                        {activeEditableSheet.rows.map((row, rIdx) => (
                          <tr
                            key={rIdx}
                            className="group hover:bg-slate-50/70 dark:hover:bg-[#0c121e]/70"
                          >
                            <td className="px-3 py-1.5 font-mono tabular-nums text-[11px] text-slate-400 dark:text-slate-500 border-r border-slate-200/70 dark:border-slate-800/70 select-none">
                              {rIdx + 1}
                            </td>
                            {activeEditableSheet.headers.map((_, cIdx) => (
                              <td
                                key={cIdx}
                                className="p-0 border-r border-slate-100 dark:border-slate-800/50 last:border-r-0"
                              >
                                <input
                                  type="text"
                                  value={row[cIdx] ?? ''}
                                  onChange={(e) =>
                                    updateEditableCell(rIdx, cIdx, e.target.value)
                                  }
                                  aria-label={`Row ${rIdx + 1} Column ${cIdx + 1}`}
                                  className="w-full px-3 py-2 text-xs bg-transparent text-slate-800 dark:text-slate-200 focus:outline-none focus:bg-slate-50 dark:focus:bg-[#0c121e]"
                                />
                              </td>
                            ))}
                            <td className="px-1.5 text-center">
                              <button
                                type="button"
                                onClick={() => deleteEditableRow(rIdx)}
                                aria-label={`Delete row ${rIdx + 1}`}
                                title="Delete row"
                                className="p-1 text-slate-300 dark:text-slate-600 hover:text-rose-600 dark:hover:text-rose-400 opacity-60 group-hover:opacity-100 rounded cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-8 text-sm text-rose-600 dark:text-rose-400">
                    {editError ?? 'Unable to load spreadsheet for editing.'}
                  </div>
                )}
              </div>
            ) : file.pageType === 'md' && mdEditLayout === 'split' ? (
              <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
                <div className="flex flex-col min-h-0 bg-white dark:bg-[#080c14]">
                  <textarea
                    value={draftText}
                    onChange={(e) => {
                      setDraftText(e.target.value);
                      setIsDirty(true);
                    }}
                    spellCheck={false}
                    aria-label="Edit Markdown content"
                    placeholder="Write your Markdown here..."
                    className="flex-1 w-full min-h-[360px] p-6 sm:p-8 text-xs sm:text-[13px] font-mono leading-relaxed bg-transparent text-slate-900 dark:text-slate-100 focus:outline-none resize-none"
                  />
                </div>
                <div className="overflow-auto px-6 sm:px-8 py-6 sm:py-8 bg-slate-50/50 dark:bg-[#0a101b]">
                  <MarkdownRenderer content={draftText} fullScreen />
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col max-w-5xl w-full mx-auto px-6 py-6">
                <textarea
                  value={draftText}
                  autoFocus
                  onChange={(e) => {
                    setDraftText(e.target.value);
                    setIsDirty(true);
                  }}
                  spellCheck={file.pageType !== 'json'}
                  aria-label={`Edit ${file.fileTypeLabel} file content`}
                  placeholder="Start typing..."
                  className="flex-1 w-full min-h-[calc(100vh-190px)] p-6 text-xs sm:text-[13px] font-mono leading-relaxed bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none resize-none cat-focus-border"
                />
                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 pt-2.5 px-1">
                  <span>
                    {draftLineCount} {draftLineCount === 1 ? 'line' : 'lines'} ·{' '}
                    {draftText.length.toLocaleString()} characters
                  </span>
                  <span>Ctrl/Cmd + S to save</span>
                </div>
              </div>
            )
          ) : (
            /* PREVIEW MODE */
            <>
              {file.pageType === 'excel' && excelPreview && (
                <div className="flex flex-col flex-1 min-h-0">
                  {excelPreview.error ? (
                    <div className="p-8 text-sm text-rose-600 dark:text-rose-400">
                      {excelPreview.error}
                    </div>
                  ) : (
                    <>
                      {excelPreview.sheets.length > 1 && (
                        <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c121e] shrink-0">
                          <div className="max-w-[1440px] mx-auto px-6 py-2.5 flex items-center gap-1.5 overflow-x-auto">
                            {excelPreview.sheets.map((sheet, idx) => {
                              const isActive = idx === activeSheetIdx;
                              return (
                                <button
                                  key={sheet.name}
                                  type="button"
                                  onClick={() => setActiveSheetIdx(idx)}
                                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                                    isActive
                                      ? 'cat-add-btn'
                                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border-transparent'
                                  }`}
                                >
                                  {sheet.name}{' '}
                                  <span className="font-mono tabular-nums text-[11px] opacity-75">
                                    ({sheet.totalRows})
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {activeExcelSheet && (
                        <div className="flex-1 overflow-auto">
                          {activeExcelSheet.headers.length === 0 ? (
                            <div className="p-8 text-sm text-slate-500 dark:text-slate-400">
                              This worksheet has no rows.
                            </div>
                          ) : (
                            <>
                              {activeExcelSheet.truncated && (
                                <div className="px-6 py-2 bg-slate-100 dark:bg-[#0c121e] border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                                  Showing first 500 of{' '}
                                  {activeExcelSheet.totalRows.toLocaleString()} rows. Download
                                  the file for the complete dataset.
                                </div>
                              )}
                              <table className="w-full text-left text-xs border-collapse">
                                <thead className="sticky top-0 z-10 bg-slate-100 dark:bg-[#0c121e] border-b border-slate-200 dark:border-slate-800">
                                  <tr>
                                    <th className="px-3.5 py-2.5 font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400 w-12 border-r border-slate-200 dark:border-slate-800">
                                      #
                                    </th>
                                    {activeExcelSheet.headers.map((header, hIdx) => (
                                      <th
                                        key={hIdx}
                                        className="px-3.5 py-2.5 font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap border-r border-slate-200/70 dark:border-slate-800/70 last:border-r-0"
                                      >
                                        {header}
                                      </th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70 bg-white dark:bg-[#080c14]">
                                  {activeExcelSheet.rows.map((row, rIdx) => (
                                    <tr
                                      key={rIdx}
                                      className="hover:bg-slate-50 dark:hover:bg-[#0c121e] transition-colors"
                                    >
                                      <td className="px-3.5 py-2 font-mono tabular-nums text-[11px] text-slate-400 dark:text-slate-500 border-r border-slate-200/70 dark:border-slate-800/70">
                                        {rIdx + 1}
                                      </td>
                                      {activeExcelSheet.headers.map((_, cIdx) => (
                                        <td
                                          key={cIdx}
                                          className="px-3.5 py-2 text-slate-700 dark:text-slate-300 max-w-xs truncate border-r border-slate-100 dark:border-slate-800/50 last:border-r-0"
                                          title={row[cIdx] ?? ''}
                                        >
                                          {row[cIdx] ?? ''}
                                        </td>
                                      ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {file.pageType === 'json' && jsonInfo && (
                <div className="max-w-5xl w-full mx-auto px-6 sm:px-10 py-8">
                  <pre className="text-xs sm:text-[13px] font-mono text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap break-words">
                    <code>
                      {viewMode === 'formatted' && jsonInfo.valid
                        ? jsonInfo.formatted
                        : rawText}
                    </code>
                  </pre>
                </div>
              )}

              {file.pageType === 'md' && (
                <div className="px-6 sm:px-10 py-8 sm:py-10">
                  {viewMode === 'formatted' ? (
                    <MarkdownRenderer content={rawText} fullScreen />
                  ) : (
                    <pre className="max-w-4xl mx-auto text-xs sm:text-[13px] font-mono text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap break-words">
                      <code>{rawText}</code>
                    </pre>
                  )}
                </div>
              )}

              {file.pageType === 'text' && (
                <div className="max-w-5xl w-full mx-auto px-6 sm:px-10 py-8">
                  {rawText.length === 0 ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400 italic">
                      This text file is empty. Click the pencil button above to add text.
                    </p>
                  ) : (
                    <div className="font-mono text-xs sm:text-[13px] leading-relaxed">
                      {textLines.map((line, idx) => (
                        <div
                          key={idx}
                          className="flex items-start gap-4 hover:bg-slate-100/70 dark:hover:bg-[#0c121e] px-2 py-0.5 rounded"
                        >
                          <span className="w-10 shrink-0 text-right text-slate-400 dark:text-slate-600 select-none tabular-nums">
                            {idx + 1}
                          </span>
                          <span className="text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-words min-w-0 flex-1">
                            {line || ' '}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

