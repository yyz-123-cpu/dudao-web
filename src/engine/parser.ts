import * as XLSX from 'xlsx';
import type { FileAnalysis, SheetInfo, Student } from '../types';

/**
 * Parse an Excel file and auto-detect structure:
 * - Sheet names
 * - Name column (search headers with 姓名)
 * - Target column (search headers with 加减分/项目/原因/A3)
 * - Aux column (bed numbers with - separator)
 * - Student roster from the name column
 */
export function analyzeWorkbook(file: ArrayBuffer): FileAnalysis {
  const wb = XLSX.read(file, { type: 'array' });
  const sheets: SheetInfo[] = [];

  // Find the best candidate for reading structure (first real sheet)
  let bestSheet = wb.SheetNames[0];
  for (const sn of wb.SheetNames) {
    if (sn.includes('n') || sn === 'Sheet1') continue;
    bestSheet = sn;
    break;
  }

  const ws = wb.Sheets[bestSheet];
  const data = XLSX.utils.sheet_to_json(ws, { header: 1 }) as unknown[][];

  // Auto-detect header row (search for row containing 姓名 or 学号)
  let headerRow = 3; // default (0-indexed)
  let nameColIdx = 3;  // default D column
  let targetColIdx = 5; // default F column
  let auxColIdx: number | undefined;

  for (let r = 0; r < Math.min(8, data.length); r++) {
    const row = data[r] as unknown[];
    for (let c = 0; c < row.length; c++) {
      const val = String(row[c] ?? '');
      if (val.includes('姓名') || val === '姓名') {
        headerRow = r;
        nameColIdx = c;
      }
      if (val.includes('加减分') || val.includes('项目') || val.includes('A3')) {
        targetColIdx = c;
      }
      if (val.includes('床位') || val.includes('楼宇')) {
        auxColIdx = c;
      }
    }
  }

  // Read students from the name column
  const students: Student[] = [];
  for (let r = headerRow + 1; r < data.length; r++) {
    const name = String(data[r]?.[nameColIdx] ?? '').trim();
    if (!name || name === 'undefined') continue;
    const bed = auxColIdx !== undefined
      ? String(data[r]?.[auxColIdx] ?? '').trim()
      : undefined;
    students.push({
      row: r + 1, // 1-indexed for display
      name,
      bed: bed || undefined,
    });
  }

  // Build sheet info for all sheets
  for (const sn of wb.SheetNames) {
    const s = wb.Sheets[sn];
    const range = XLSX.utils.decode_range(s['!ref'] ?? 'A1');
    const filledCount = countFilledRows(s, targetColIdx);
    sheets.push({
      name: sn,
      studentCount: range.e.r - headerRow,
      filledCount,
    });
  }

  // Convert column index to letter
  const colLetter = (idx: number) => String.fromCharCode(65 + idx);

  return {
    sheets,
    nameColumn: colLetter(nameColIdx),
    targetColumn: colLetter(targetColIdx),
    auxColumn: auxColIdx !== undefined ? colLetter(auxColIdx) : undefined,
    nameColumnIndex: nameColIdx,
    targetColumnIndex: targetColIdx,
    auxColumnIndex: auxColIdx,
    students,
    headerRow: headerRow + 1, // 1-indexed
  };
}

function countFilledRows(ws: XLSX.WorkSheet, colIdx: number): number {
  const data = XLSX.utils.sheet_to_json(ws, { header: 1 }) as unknown[][];
  let count = 0;
  for (let r = 4; r < data.length; r++) {
    if (data[r]?.[colIdx]) count++;
  }
  return count;
}

/**
 * Extract names from a text file (plain text with names or bed numbers).
 * Supports line-separated names, comma-separated, and bed-number format.
 */
export function extractNamesFromText(text: string): string[] {
  const names = new Set<string>();

  // Match bed numbers: 1003-1, 805-2, etc.
  const bedPattern = /\d{2,4}-\d+/g;

  // Match names: 2-3 Chinese characters (may appear in lines)
  const namePattern = /[\u4e00-\u9fff]{2,4}/g;

  // Try each line
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // Skip header lines
    if (/瀚海|英华|优寝|内务|抽查|通报|查寝|今日|情况/.test(trimmed)) continue;

    // Extract bed numbers first
    const beds = trimmed.match(bedPattern);
    if (beds) {
      beds.forEach(b => names.add(b));
      continue;
    }

    // Otherwise extract Chinese names
    const found = trimmed.match(namePattern);
    if (found) {
      found.forEach(n => {
        if (n.length >= 2 && n.length <= 4) names.add(n);
      });
    }
  }

  return [...names];
}

/**
 * Extract names from an Excel task file (activity名单)
 */
export function extractNamesFromExcel(file: ArrayBuffer): string[] {
  const wb = XLSX.read(file, { type: 'array' });
  const names = new Set<string>();

  for (const sn of wb.SheetNames) {
    const snClean = sn.toLowerCase();
    // Skip summary/stats sheets
    if (snClean.includes('统计') || snClean.includes('总') || snClean.includes('sheet')) continue;

    const ws = wb.Sheets[sn];
    const data = XLSX.utils.sheet_to_json(ws, { header: 1 }) as unknown[][];

    for (const row of data) {
      for (const cell of row) {
        const val = String(cell ?? '').trim();
        // Chinese name: 2-4 characters
        if (/^[\u4e00-\u9fff]{2,4}$/.test(val)) {
          names.add(val);
        }
        // Bed number
        if (/^\d{2,4}-\d+$/.test(val)) {
          names.add(val);
        }
      }
    }
  }

  return [...names];
}
