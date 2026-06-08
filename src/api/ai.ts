import type { AIProvider } from '../types';

export const AI_PROVIDERS: AIProvider[] = [
  {
    id: 'deepseek',
    name: 'DeepSeek',
    baseURL: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
  },
  {
    id: 'tongyi',
    name: '通义千问',
    baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    defaultModel: 'qwen-turbo',
  },
  {
    id: 'kimi',
    name: 'Kimi (月之暗面)',
    baseURL: 'https://api.moonshot.cn/v1',
    defaultModel: 'moonshot-v1-8k',
  },
  {
    id: 'zhipu',
    name: '智谱 GLM',
    baseURL: 'https://open.bigmodel.cn/api/paas/v4',
    defaultModel: 'glm-4-flash',
  },
  {
    id: 'siliconflow',
    name: '硅基流动',
    baseURL: 'https://api.siliconflow.cn/v1',
    defaultModel: 'Qwen/Qwen2.5-7B-Instruct',
  },
  {
    id: 'custom',
    name: '自定义',
    baseURL: '',
    defaultModel: '',
  },
];

export interface AISettings {
  providerId: string;
  apiKey: string;
  model: string;
  enabled: boolean;
}

export function getAISettings(): AISettings {
  const stored = localStorage.getItem('dudao-ai-settings');
  if (!stored) {
    return { providerId: 'deepseek', apiKey: '', model: 'deepseek-chat', enabled: false };
  }
  return JSON.parse(stored);
}

export function saveAISettings(s: AISettings) {
  localStorage.setItem('dudao-ai-settings', JSON.stringify(s));
}

/**
 * Send a prompt to the configured AI provider.
 * Compatible with OpenAI-format API.
 */
export async function aiChat(messages: { role: string; content: string }[]): Promise<string> {
  const settings = getAISettings();
  if (!settings.enabled || !settings.apiKey) {
    throw new Error('AI not configured');
  }

  const provider = AI_PROVIDERS.find(p => p.id === settings.providerId);
  const baseURL = provider?.baseURL || settings.providerId;

  const res = await fetch(`${baseURL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${settings.apiKey}`,
    },
    body: JSON.stringify({
      model: settings.model,
      messages,
      max_tokens: 500,
      temperature: 0.1,
    }),
  });

  if (!res.ok) {
    throw new Error(`AI API error: ${res.status} ${res.statusText}`);
  }

  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? '';
}

/**
 * AI: Analyze Excel structure from column headers and sample data
 */
export async function aiAnalyzeStructure(
  sheetNames: string[],
  headers: Record<string, string[]>
): Promise<{ nameColumn: string; targetColumn: string } | null> {
  const prompt = `You are analyzing an Excel spreadsheet for comprehensive evaluation scoring.

Sheet names: ${sheetNames.join(', ')}

Column headers per sheet:
${Object.entries(headers).map(([s, h]) => `  ${s}: ${h.join(', ')}`).join('\n')}

Identify:
1. The column letter that contains student NAMES (look for 姓名)
2. The column letter that is the TARGET to write scores (look for 加减分/项目/A3)

Reply in JSON format: {"nameColumn":"D","targetColumn":"F"}`;

  try {
    const result = await aiChat([{ role: 'user', content: prompt }]);
    const jsonMatch = result.match(/\{[\s\S]*\}/);
    if (jsonMatch) return JSON.parse(jsonMatch[0]);
  } catch {
    // AI failed, use rule-based fallback
  }
  return null;
}

/**
 * AI: Infer activity name and score from file name / header text
 */
export async function aiInferActivity(
  filename: string,
  sampleText?: string
): Promise<{ name: string; score: number } | null> {
  const prompt = `From this file info, infer the activity type and score for comprehensive evaluation:

Filename: ${filename}
${sampleText ? `First lines: ${sampleText.slice(0, 500)}` : ''}

Reply in JSON format: {"name":"活动名称","score":-1}
Score is -1 for violation, +0.2 or +1 for positive activities, etc.`;

  try {
    const result = await aiChat([{ role: 'user', content: prompt }]);
    const jsonMatch = result.match(/\{[\s\S]*\}/);
    if (jsonMatch) return JSON.parse(jsonMatch[0]);
  } catch {
    // AI failed, use manual
  }
  return null;
}
