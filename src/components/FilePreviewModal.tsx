import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Download,
  FileCode,
  FileSpreadsheet,
  FileText,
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
  formatBytes,
  formatTimestamp,
  parseExcelForPreview,
} from '../utils/fileHelpers';
import { MarkdownRenderer } from './MarkdownRenderer';

interface FilePreviewModalProps {
  file: VaultFileRecord | null;
  filesInCategory?: VaultFileRecord[];
  categoryName?: string;
  categoryColor?: VaultCategoryColor;
  onClose: () => void;
  onSelectFile?: (file: VaultFileRecord) => void;
  onDownloadNotify?: (file: VaultFileRecord) => void;
}

export function FilePreviewModal({
  file,
  filesInCategory = [],
  categoryName,
  categoryColor = 'emerald',
  onClose,
  onSelectFile,
  onDownloadNotify,
}: FilePreviewModalProps) {
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const [viewMode, setViewMode] = useState<'formatted' | 'raw'>('formatted');
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  const isFullScreen = file?.pageType === 'md';

  const currentIndex = useMemo(() => {
    if (!file) return -1;
    return filesInCategory.findIndex((item) => item.id === file.id);
  }, [file, filesInCategory]);

  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex >= 0 && currentIndex < filesInCategory.length - 1;
  const prevFile = hasPrev ? filesInCategory[currentIndex - 1] : null;
  const nextFile = hasNext ? filesInCategory[currentIndex + 1] : null;
  const canNavigateFiles = Boolean(onSelectFile && filesInCategory.length > 1 && currentIndex >= 0);

  useEffect(() => {
    setViewMode('formatted');
  }, [file?.pageType]);

  useEffect(() => {
    setActiveSheetIdx(0);
    setCopied(false);
    if (bodyRef.current) {
      bodyRef.current.scrollTop = 0;
    }
  }, [file?.id]);

  useEffect(() => {
    if (!file) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');

      if (e.key === 'Escape') {
        onClose();
        return;
      }

      if (isEditingInput || !onSelectFile) return;

      if (e.key === 'ArrowLeft' && prevFile) {
        e.preventDefault();
        onSelectFile(prevFile);
      } else if (e.key === 'ArrowRight' && nextFile) {
        e.preventDefault();
        onSelectFile(nextFile);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [file, onClose, onSelectFile, prevFile, nextFile]);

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

  const excelPreview = useMemo(() => {
    if (!file || file.pageType !== 'excel') return null;
    return parseExcelForPreview(file);
  }, [file]);

  if (!file) return null;

  const activeExcelSheet =
    excelPreview && excelPreview.sheets.length > 0
      ? excelPreview.sheets[activeSheetIdx] ?? excelPreview.sheets[0]
      : null;

  const handleCopy = async () => {
    if (file.pageType === 'excel') return;
    const textToCopy =
      file.pageType === 'json' && viewMode === 'formatted' && jsonInfo?.valid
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

  return (
    <div
      className={
        isFullScreen
          ? 'fixed inset-0 z-50 flex flex-col bg-white dark:bg-[#080c14]'
          : 'fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/75 backdrop-blur-xs'
      }
      onClick={isFullScreen ? undefined : onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="preview-modal-title"
        style={colorVars}
        onClick={(e) => e.stopPropagation()}
        className={
          isFullScreen
            ? 'w-full h-full flex flex-col bg-white dark:bg-[#080c14] overflow-hidden'
            : 'w-full max-w-5xl max-h-[88vh] flex flex-col bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden'
        }
      >
        {/* Modal / Full-Screen Header */}
        <div
          className={
            isFullScreen
              ? 'border-b border-slate-200 dark:border-slate-800 shrink-0 cat-header'
              : 'px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 shrink-0 cat-header'
          }
        >
          <div
            className={
              isFullScreen
                ? 'max-w-[1440px] mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4'
                : 'contents'
            }
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 cat-icon-box">
                {renderTypeIcon()}
              </div>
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
            </div>

            <div className="flex items-center gap-2 shrink-0">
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
                      onClick={() => prevFile && onSelectFile(prevFile)}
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
                      onClick={() => nextFile && onSelectFile(nextFile)}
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

              {file.pageType !== 'excel' && (
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#080c14] border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer cat-download-btn"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close preview"
                title="Close preview (Esc)"
                className="inline-flex items-center justify-center w-9 h-9 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70 rounded-md transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Optional Validation Warning */}
        {(file.validationWarning || (jsonInfo && !jsonInfo.valid)) && (
          <div className="px-6 py-2.5 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-200 text-xs flex items-center gap-2 shrink-0">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              {jsonInfo && !jsonInfo.valid
                ? `Invalid JSON syntax: ${jsonInfo.error}`
                : file.validationWarning}
            </span>
          </div>
        )}

        {/* Modal / Full-Screen Body */}
        <div ref={bodyRef} className="flex-1 overflow-auto bg-slate-50/60 dark:bg-[#080c14]">
          {file.pageType === 'excel' && excelPreview && (
            <div className="flex flex-col h-full">
              {excelPreview.error ? (
                <div className="p-8 text-sm text-rose-600 dark:text-rose-400">
                  {excelPreview.error}
                </div>
              ) : (
                <>
                  {excelPreview.sheets.length > 1 && (
                    <div className="px-6 py-2.5 bg-white dark:bg-[#0c121e] border-b border-slate-200 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto shrink-0">
                      {excelPreview.sheets.map((sheet, idx) => {
                        const isActive = idx === activeSheetIdx;
                        return (
                          <button
                            key={sheet.name}
                            type="button"
                            onClick={() => setActiveSheetIdx(idx)}
                            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              isActive
                                ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/35'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-transparent'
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
                              Showing first 500 of {activeExcelSheet.totalRows.toLocaleString()} rows. Download the file for the complete dataset.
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
            <div className="p-6">
              <pre className="text-xs font-mono text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap break-words">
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
                <MarkdownRenderer content={rawText} fullScreen={isFullScreen} />
              ) : (
                <pre className="max-w-4xl mx-auto text-xs sm:text-[13px] font-mono text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap break-words">
                  <code>{rawText}</code>
                </pre>
              )}
            </div>
          )}

          {file.pageType === 'text' && (
            <div className="p-6">
              {rawText.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 italic">
                  This text file is empty.
                </p>
              ) : (
                <div className="font-mono text-xs leading-relaxed">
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
        </div>
      </div>
    </div>
  );
}
