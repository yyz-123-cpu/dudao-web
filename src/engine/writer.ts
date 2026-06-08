import * as XLSX from 'xlsx';
import type { FileAnalysis, WritePreview, WriteEntry, ActivityTemplate } from '../types';

/**
 * Build a preview of what will be written.
 * Rule: F column empty → write direct; F column has content → append with 顿号
 */
export function buildPreview(
  _analysis: FileAnalysis,
  sheetName: string,
  _names: string[],
  _template: ActivityTemplate,
  _dates: string[],
  _violationTypes?: string[]
): WritePreview {
  return { sheetName, entries: [] };
}

/**
 * Generate the new F column value for a single entry
 */
export function generateEntry(
  template: ActivityTemplate,
  date: string,
  countOrType?: string
): string {
  const dateFormatted = date.replace(
    /^(\d+)\.(\d+)$/,
    (_, m, d) => `${parseInt(m)}.${parseInt(d)}`
  );

  let entry = template.pattern;
  entry = entry.replace('{date}', dateFormatted);
  entry = entry.replace('{count}', String(countOrType ?? '1'));
  entry = entry.replace('{total}', String(countOrType ?? '0.2'));
  entry = entry.replace('{type}', countOrType ?? '违规');
  entry = entry.replace('{dates}', dateFormatted);

  return entry;
}

/**
 * Perform the actual write and return the modified workbook blob
 */
export function writeToWorkbook(
  file: ArrayBuffer,
  sheetName: string,
  entries: WriteEntry[],
  targetColIdx: number
): Uint8Array {
  const wb = XLSX.read(file, { type: 'array' });
  const ws = wb.Sheets[sheetName];
  if (!ws) throw new Error(`Sheet "${sheetName}" not found`);

  for (const entry of entries) {
    const cellAddr = XLSX.utils.encode_cell({
      r: entry.row - 1, // 0-indexed
      c: targetColIdx,
    });
    const existing = ws[cellAddr]?.v ?? '';
    const newVal = existing
      ? `${existing}、${entry.newValue}`
      : entry.newValue;
    ws[cellAddr] = { t: 's', v: newVal };
  }

  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  return new Uint8Array(out);
}

/**
 * Read current F column value for a student in a specific sheet
 */
export function readCurrentValue(
  file: ArrayBuffer,
  sheetName: string,
  row: number,
  targetColIdx: number
): string {
  const wb = XLSX.read(file, { type: 'array' });
  const ws = wb.Sheets[sheetName];
  if (!ws) return '';

  const cellAddr = XLSX.utils.encode_cell({
    r: row - 1,
    c: targetColIdx,
  });
  return String(ws[cellAddr]?.v ?? '');
}

/**
 * Trigger browser download of the result file
 */
export function downloadWorkbook(data: Uint8Array, filename: string) {
  const blob = new Blob([data as BlobPart], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.replace('.xlsx', '_已填写.xlsx');
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
