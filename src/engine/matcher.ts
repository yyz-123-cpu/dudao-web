import type { Student, MatchResult, FuzzyCandidate } from '../types';

/**
 * Three-level name matching:
 * 1. Exact match - name or bed number matches exactly
 * 2. Fuzzy match - 1 character difference
 * 3. No match - silently ignored
 */
export function matchNames(
  inputs: string[],
  students: Student[]
): MatchResult {
  const studentNames = new Set(students.map(s => s.name));
  const bedToName = new Map<string, Student>();
  const nameToStudent = new Map<string, Student>();

  for (const s of students) {
    nameToStudent.set(s.name, s);
    if (s.bed) {
      // Normalize bed number
      const bed = s.bed.replace(/[（(].*[）)]/, '').trim();
      bedToName.set(bed, s);
    }
  }

  const exact: string[] = [];
  const fuzzy: FuzzyCandidate[] = [];
  const unmatched: string[] = [];

  for (const input of inputs) {
    const cleanInput = input.trim();

    // Try bed number match first
    const bedMatch = cleanInput.match(/^(\d{2,4}-\d+)$/);
    if (bedMatch) {
      const student = bedToName.get(cleanInput);
      if (student) {
        exact.push(student.name);
        continue;
      }
    }

    // Try exact name match
    if (nameToStudent.has(cleanInput)) {
      exact.push(cleanInput);
      continue;
    }

    // Try fuzzy match (1 char diff)
    const candidate = fuzzyMatch(cleanInput, Array.from(studentNames));
    if (candidate) {
      fuzzy.push({
        input: cleanInput,
        candidate,
        row: nameToStudent.get(candidate)!.row,
      });
    } else {
      unmatched.push(cleanInput);
    }
  }

  return { exact, fuzzy, unmatched };
}

function fuzzyMatch(input: string, candidates: string[]): string | null {
  for (const cand of candidates) {
    if (input.length === cand.length) {
      let diff = 0;
      for (let i = 0; i < input.length; i++) {
        if (input[i] !== cand[i]) diff++;
        if (diff > 1) break;
      }
      if (diff === 1) return cand;
    }
    // Length diff by 1, all others same
    if (Math.abs(input.length - cand.length) === 1) {
      const shorter = input.length < cand.length ? input : cand;
      const longer = input.length < cand.length ? cand : input;
      let i = 0, j = 0, diff = 0;
      while (i < shorter.length && j < longer.length) {
        if (shorter[i] !== longer[j]) {
          diff++;
          j++;
          if (diff > 1) break;
        } else {
          i++; j++;
        }
      }
      if (diff <= 1) return cand;
    }
  }
  return null;
}

/**
 * Deduplicate names (same person appears multiple times → keep one)
 */
export function dedupNames(names: string[]): string[] {
  return [...new Set(names)];
}
