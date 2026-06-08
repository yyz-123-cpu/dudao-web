import type { ActivityTemplate } from '../types';

/**
 * Built-in activity templates, auto-loaded.
 * Users can also add custom templates stored in localStorage.
 */

export const DEFAULT_TEMPLATES: ActivityTemplate[] = [
  {
    id: 'dorm-violation',
    name: '查寝违规',
    pattern: '{type}-1（{date}）',
    score: -1,
    category: 'dorm',
    dateFormat: 'M.D',
    dedupRule: 'daily',
  },
  {
    id: 'dorm-youqin',
    name: '查寝优寝',
    pattern: '优寝+0.2（{date}）',
    score: 0.2,
    category: 'dorm',
    dateFormat: 'M.D',
    dedupRule: 'none',
  },
  {
    id: 'evening-checkin',
    name: '晚打卡未打卡',
    pattern: '未打卡-{count}（{dates}）',
    score: -1,
    category: 'dorm',
    dateFormat: 'M.D',
    dedupRule: 'cumulative',
  },
  {
    id: 'sports-am',
    name: '上午运动会出勤',
    pattern: '上午运动会出勤+1（{date}）',
    score: 1,
    category: 'sport',
    dateFormat: 'M.D',
    dedupRule: 'none',
  },
  {
    id: 'sports-pm',
    name: '下午运动会出勤',
    pattern: '下午运动会出勤+1（{date}）',
    score: 1,
    category: 'sport',
    dateFormat: 'M.D',
    dedupRule: 'none',
  },
  {
    id: 'march-training',
    name: '方阵训练',
    pattern: '方阵训练x{count}+{total}（{date}）',
    score: 0.2,
    category: 'sport',
    dateFormat: 'M.D',
    dedupRule: 'cumulative',
  },
  {
    id: 'flag-squad',
    name: '红旗方阵',
    pattern: '红旗方阵+1.5（{date}）',
    score: 1.5,
    category: 'sport',
    dateFormat: 'M.D',
    dedupRule: 'none',
  },
  {
    id: 'lecture',
    name: '讲座',
    pattern: '讲座+0.2（{date}）',
    score: 0.2,
    category: 'event',
    dateFormat: 'M.D',
    dedupRule: 'none',
  },
  {
    id: 'labor-week',
    name: '劳动周',
    pattern: '劳动周+0.2（{date}）',
    score: 0.2,
    category: 'event',
    dateFormat: 'M.D',
    dedupRule: 'none',
  },
  {
    id: 'extra-labor',
    name: '额外劳动',
    pattern: '额外劳动x{count}+{total}（{date}）',
    score: 0.1,
    category: 'event',
    dateFormat: 'M.D',
    dedupRule: 'cumulative',
  },
  {
    id: 'dorm-not-clean',
    name: '内务不合格',
    pattern: '内务不合格-1（{date}）',
    score: -1,
    category: 'dorm',
    dateFormat: 'M.D',
    dedupRule: 'daily',
  },
  {
    id: 'dorm-not-up',
    name: '未起床',
    pattern: '未起床-1（{date}）',
    score: -1,
    category: 'dorm',
    dateFormat: 'M.D',
    dedupRule: 'daily',
  },
  {
    id: 'dorm-not-out',
    name: '未离寝',
    pattern: '未离寝-1（{date}）',
    score: -1,
    category: 'dorm',
    dateFormat: 'M.D',
    dedupRule: 'daily',
  },
];

/**
 * Activity violation sub-types for 查寝
 */
export const VIOLATION_TYPES = [
  '未起床', '未离寝', '被子问题', '内务没收',
  '内务问题', '桌面问题', '地面问题', '床铺问题', '杂物问题',
];

export function getCustomTemplates(): ActivityTemplate[] {
  try {
    const stored = localStorage.getItem('dudao-templates');
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

export function saveCustomTemplate(t: ActivityTemplate) {
  const existing = getCustomTemplates();
  const idx = existing.findIndex(e => e.id === t.id);
  if (idx >= 0) existing[idx] = t;
  else existing.push(t);
  localStorage.setItem('dudao-templates', JSON.stringify(existing));
}

export function deleteCustomTemplate(id: string) {
  const existing = getCustomTemplates().filter(t => t.id !== id);
  localStorage.setItem('dudao-templates', JSON.stringify(existing));
}

export function getAllTemplates(): ActivityTemplate[] {
  return [...DEFAULT_TEMPLATES, ...getCustomTemplates()];
}

/**
 * Guess the month sheet based on a date string
 */
export function guessMonthSheet(date: string, sheets: string[]): string {
  const m = date.match(/(\d+)\.(\d+)/);
  if (!m) return sheets[0];
  const month = parseInt(m[0].split('.')[0]);

  for (const s of sheets) {
    const parts = s.split(/[,，]/);
    for (const p of parts) {
      if (parseInt(p) === month) return s;
    }
    // Check combined like "6,7"
    if (parts.length > 1) {
      const range = parts.map(p => parseInt(p.replace('月', '')));
      if (range.includes(month)) return s;
    }
  }
  return sheets[0];
}
