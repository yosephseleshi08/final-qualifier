import * as XLSX from 'xlsx';
import {
  VAULT_PAGES,
  VAULT_PAGE_ORDER,
  type VaultFileRecord,
  type VaultPageType,
} from '../types/vault';

export interface FileValidationOutcome {
  accepted: boolean;
  extension: string;
  suggestedPage?: VaultPageType;
  errorMessage?: string;
}

export interface ExcelPreviewSheet {
  name: string;
  headers: string[];
  rows: string[][];
  totalRows: number;
  truncated: boolean;
}

export function getFileExtension(fileName: string): string {
  const idx = fileName.lastIndexOf('.');
  if (idx <= 0 || idx === fileName.length - 1) return '';
  return fileName.slice(idx).toLowerCase();
}

export function getFileTypeLabel(extension: string): string {
  if (!extension) return 'FILE';
  return extension.replace('.', '').toUpperCase();
}

export function detectPageForExtension(extension: string): VaultPageType | undefined {
  const normalized = extension.toLowerCase();
  return VAULT_PAGE_ORDER.find((pageId) =>
    VAULT_PAGES[pageId].extensions.includes(normalized)
  );
}

export function validateFileForPage(
  fileName: string,
  activePage: VaultPageType
): FileValidationOutcome {
  const ext = getFileExtension(fileName);
  const pageConfig = VAULT_PAGES[activePage];

  if (ext && pageConfig.extensions.includes(ext)) {
    return {
      accepted: true,
      extension: ext,
    };
  }

  const matchedOtherPage = ext ? detectPageForExtension(ext) : undefined;
  const pageDisplay = pageConfig.shortLabel;

  if (matchedOtherPage && matchedOtherPage !== activePage) {
    const targetConfig = VAULT_PAGES[matchedOtherPage];
    return {
      accepted: false,
      extension: ext,
      suggestedPage: matchedOtherPage,
      errorMessage: `This is not a ${pageDisplay} file ("${fileName}"). Please go to the ${targetConfig.shortLabel} page.`,
    };
  }

  return {
    accepted: false,
    extension: ext,
    errorMessage: `"${fileName}" is not supported here. The ${pageDisplay} page accepts only ${pageConfig.extensions.join(', ')} files.`,
  };
}

export function decodeBufferAsText(buffer: ArrayBuffer): string {
  const decoder = new TextDecoder('utf-8', { fatal: false });
  return decoder.decode(buffer);
}

export function resolveMimeType(file: File, extension: string): string {
  if (file.type && file.type.trim().length > 0) {
    return file.type;
  }
  switch (extension) {
    case '.xlsx':
      return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    case '.xls':
      return 'application/vnd.ms-excel';
    case '.csv':
      return 'text/csv;charset=utf-8';
    case '.json':
      return 'application/json;charset=utf-8';
    case '.md':
    case '.markdown':
      return 'text/markdown;charset=utf-8';
    case '.txt':
    default:
      return 'text/plain;charset=utf-8';
  }
}

export async function buildVaultFileRecord(
  file: File,
  pageType: VaultPageType,
  categoryId: string
): Promise<VaultFileRecord> {
  const extension = getFileExtension(file.name);
  const buffer = await file.arrayBuffer();
  const now = new Date().toISOString();
  let validationWarning: string | undefined;

  if (pageType === 'json') {
    try {
      const rawText = decodeBufferAsText(buffer);
      JSON.parse(rawText);
    } catch (err) {
      validationWarning =
        err instanceof Error
          ? `Invalid JSON syntax: ${err.message}`
          : 'Invalid JSON syntax detected.';
    }
  } else if (pageType === 'excel') {
    try {
      const wb = XLSX.read(buffer, { type: 'array' });
      if (!wb.SheetNames || wb.SheetNames.length === 0) {
        validationWarning = 'Workbook appears to have no readable sheets.';
      }
    } catch {
      validationWarning = 'Could not parse spreadsheet structure for preview.';
    }
  }

  return {
    id: `file_${pageType}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    categoryId,
    pageType,
    name: file.name,
    extension,
    fileTypeLabel: getFileTypeLabel(extension),
    mimeType: resolveMimeType(file, extension),
    size: file.size,
    createdAt: now,
    updatedAt: now,
    data: buffer,
    validationWarning,
  };
}

export function downloadVaultFile(file: VaultFileRecord): void {
  const blob = new Blob([file.data], {
    type: file.mimeType || 'application/octet-stream',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = file.name;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(mb >= 100 ? 0 : 1)} MB`;
  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB`;
}

export function formatTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Unknown date';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function ensureRenamedFilename(nextInput: string, originalExtension: string): string {
  const trimmed = nextInput.trim();
  if (!trimmed) return '';
  if (!originalExtension) return trimmed;
  if (trimmed.toLowerCase().endsWith(originalExtension.toLowerCase())) {
    return trimmed;
  }
  return `${trimmed}${originalExtension}`;
}

const MAX_PREVIEW_ROWS = 500;

export function parseExcelForPreview(file: VaultFileRecord): {
  sheets: ExcelPreviewSheet[];
  error?: string;
} {
  try {
    const workbook = XLSX.read(file.data, { type: 'array' });
    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      return { sheets: [], error: 'No worksheets found in this file.' };
    }

    const sheets: ExcelPreviewSheet[] = workbook.SheetNames.map((sheetName) => {
      const sheet = workbook.Sheets[sheetName];
      const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
        header: 1,
        defval: '',
        blankrows: false,
      });

      if (matrix.length === 0) {
        return {
          name: sheetName,
          headers: [],
          rows: [],
          totalRows: 0,
          truncated: false,
        };
      }

      const maxCols = matrix.reduce(
        (max, row) => Math.max(max, Array.isArray(row) ? row.length : 0),
        0
      );

      const firstRow = Array.isArray(matrix[0]) ? matrix[0] : [];
      const headers = Array.from({ length: maxCols }, (_, idx) => {
        const val = firstRow[idx];
        const str = val === null || val === undefined ? '' : String(val).trim();
        return str || `Column ${idx + 1}`;
      });

      const bodyMatrix = matrix.slice(1);
      const totalRows = bodyMatrix.length;
      const truncated = totalRows > MAX_PREVIEW_ROWS;
      const sliced = truncated ? bodyMatrix.slice(0, MAX_PREVIEW_ROWS) : bodyMatrix;

      const rows = sliced.map((row) =>
        Array.from({ length: maxCols }, (_, idx) => {
          const cell = Array.isArray(row) ? row[idx] : '';
          return cell === null || cell === undefined ? '' : String(cell);
        })
      );

      return {
        name: sheetName,
        headers,
        rows,
        totalRows,
        truncated,
      };
    });

    return { sheets };
  } catch (err) {
    return {
      sheets: [],
      error:
        err instanceof Error
          ? err.message
          : 'Unable to parse spreadsheet for preview.',
    };
  }
}

export interface EditableExcelSheet {
  name: string;
  headers: string[];
  rows: string[][];
  tailRows?: string[][];
}

export function encodeTextToBuffer(text: string): ArrayBuffer {
  const bytes = new TextEncoder().encode(text);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
}

const MAX_EDIT_ROWS = 500;

export function parseExcelForEditing(file: VaultFileRecord): {
  sheets: EditableExcelSheet[];
  error?: string;
} {
  try {
    const workbook = XLSX.read(file.data, { type: 'array' });
    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      return {
        sheets: [{ name: 'Sheet1', headers: ['Column 1'], rows: [['']] }],
      };
    }

    const sheets: EditableExcelSheet[] = workbook.SheetNames.map((sheetName) => {
      const sheet = workbook.Sheets[sheetName];
      const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
        header: 1,
        defval: '',
        blankrows: false,
      });

      if (matrix.length === 0) {
        return {
          name: sheetName,
          headers: ['Column 1'],
          rows: [],
        };
      }

      const maxCols = Math.max(
        1,
        matrix.reduce(
          (max, row) => Math.max(max, Array.isArray(row) ? row.length : 0),
          0
        )
      );

      const firstRow = Array.isArray(matrix[0]) ? matrix[0] : [];
      const headers = Array.from({ length: maxCols }, (_, idx) => {
        const val = firstRow[idx];
        return val === null || val === undefined ? '' : String(val);
      });

      const bodyMatrix = matrix.slice(1).map((row) =>
        Array.from({ length: maxCols }, (_, idx) => {
          const cell = Array.isArray(row) ? row[idx] : '';
          return cell === null || cell === undefined ? '' : String(cell);
        })
      );

      const rows = bodyMatrix.slice(0, MAX_EDIT_ROWS);
      const tailRows =
        bodyMatrix.length > MAX_EDIT_ROWS
          ? bodyMatrix.slice(MAX_EDIT_ROWS)
          : undefined;

      return {
        name: sheetName,
        headers,
        rows,
        tailRows,
      };
    });

    return { sheets };
  } catch (err) {
    return {
      sheets: [],
      error:
        err instanceof Error
          ? err.message
          : 'Unable to open spreadsheet for editing.',
    };
  }
}

export function serializeExcelSheetsToBuffer(
  sheets: EditableExcelSheet[],
  extension: string
): ArrayBuffer {
  const wb = XLSX.utils.book_new();
  const ext = extension.toLowerCase();

  sheets.forEach((sheetData, idx) => {
    const colCount = Math.max(1, sheetData.headers.length);
    const normalizeRow = (row: string[]) =>
      Array.from({ length: colCount }, (_, cIdx) => row[cIdx] ?? '');

    const allRows = [
      normalizeRow(sheetData.headers),
      ...sheetData.rows.map(normalizeRow),
      ...(sheetData.tailRows ?? []).map(normalizeRow),
    ];
    const ws = XLSX.utils.aoa_to_sheet(allRows);
    const safeName = (sheetData.name || `Sheet${idx + 1}`).slice(0, 31);
    XLSX.utils.book_append_sheet(wb, ws, safeName);
  });

  if (ext === '.csv') {
    const firstSheetName = wb.SheetNames[0];
    const csvText = firstSheetName ? XLSX.utils.sheet_to_csv(wb.Sheets[firstSheetName]) : '';
    return encodeTextToBuffer(csvText);
  }

  const bookType: XLSX.BookType = ext === '.xls' ? 'xls' : 'xlsx';
  const out = XLSX.write(wb, { type: 'array', bookType }) as ArrayBuffer | Uint8Array;
  if (out instanceof ArrayBuffer) return out;
  return out.buffer.slice(out.byteOffset, out.byteOffset + out.byteLength) as ArrayBuffer;
}

