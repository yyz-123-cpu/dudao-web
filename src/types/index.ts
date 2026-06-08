// Shared types for dudao-web

export interface Student {
  row: number;
  name: string;
  bed?: string;
}

export interface SheetInfo {
  name: string;
  studentCount: number;
  filledCount: number;
}

export interface FileAnalysis {
  sheets: SheetInfo[];
  nameColumn: string;    // e.g. 'D'
  targetColumn: string;  // e.g. 'F'
  auxColumn?: string;    // e.g. 'E' for bed numbers
  nameColumnIndex: number;
  targetColumnIndex: number;
  auxColumnIndex?: number;
  students: Student[];
  headerRow: number;
}

export interface MatchResult {
  exact: string[];
  fuzzy: FuzzyCandidate[];
  unmatched: string[];
}

export interface FuzzyCandidate {
  input: string;
  candidate: string;
  row: number;
}

export interface ActivityTemplate {
  id: string;
  name: string;         // e.g. '查寝违规'
  pattern: string;      // e.g. '{type}-1（{date}）'
  score: number;        // e.g. -1
  category: string;     // e.g. 'dorm' | 'sport' | 'event'
  dateFormat: string;   // how to format date
  dedupRule: 'daily' | 'cumulative' | 'none'; // same-day dedup
}

export interface WriteEntry {
  row: number;
  name: string;
  currentValue: string;
  newValue: string;
  flag: 'NEW' | 'APPEND';
}

export interface WritePreview {
  sheetName: string;
  entries: WriteEntry[];
}

export interface AIProvider {
  id: string;
  name: string;
  baseURL: string;
  defaultModel: string;
}

// App state
export interface AppState {
  step: 'upload' | 'analyze' | 'confirm' | 'preview' | 'done';
  targetFile: File | null;
  taskFile: File | null;
  taskText: string | null;
  analysis: FileAnalysis | null;
  taskNames: string[];
  matchResult: MatchResult | null;
  selectedTemplate: ActivityTemplate | null;
  selectedMonth: string;
  preview: WritePreview | null;
}
