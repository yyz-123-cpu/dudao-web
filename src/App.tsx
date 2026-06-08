import { useState, useCallback } from 'react';
import FileUpload from './components/FileUpload';
import TemplatePicker from './components/TemplatePicker';
import Preview from './components/Preview';
import Settings from './components/Settings';
import { analyzeWorkbook, extractNamesFromText, extractNamesFromExcel } from './engine/parser';
import { matchNames, dedupNames } from './engine/matcher';
import { readCurrentValue, generateEntry, writeToWorkbook, downloadWorkbook } from './engine/writer';
import type { FileAnalysis, MatchResult, ActivityTemplate, WriteEntry, FuzzyCandidate } from './types';
import { guessMonthSheet } from './engine/templates';

type Step = 'upload' | 'confirm' | 'preview' | 'done';

export default function App() {
  const [step, setStep] = useState<Step>('upload');
  const [showSettings, setShowSettings] = useState(false);

  const [targetFile, setTargetFile] = useState<File | null>(null);
  const [taskFile, setTaskFile] = useState<File | null>(null);
  const [taskText, setTaskText] = useState<string | null>(null);
  const [targetBuffer, setTargetBuffer] = useState<ArrayBuffer | null>(null);
  const [taskBuffer, setTaskBuffer] = useState<ArrayBuffer | null>(null);

  const [analysis, setAnalysis] = useState<FileAnalysis | null>(null);
  const [matchResult, setMatchResult] = useState<MatchResult | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<ActivityTemplate | null>(null);
  const [selectedSheet, setSelectedSheet] = useState('');
  const [entries, setEntries] = useState<WriteEntry[]>([]);
  const [fuzzyConfirmed, setFuzzyConfirmed] = useState<Record<string, boolean>>({});

  const [activityDate, setActivityDate] = useState('');
  const [violationType, setViolationType] = useState('未起床');

  const handleTargetFile = useCallback(async (f: File | null) => {
    setTargetFile(f);
    if (f) { const buf = await f.arrayBuffer(); setTargetBuffer(buf); }
  }, []);

  const handleTaskFile = useCallback(async (f: File | null) => {
    setTaskFile(f); setTaskText(null);
    if (f) { const buf = await f.arrayBuffer(); setTaskBuffer(buf); }
  }, []);

  const handleTaskText = useCallback((t: string) => {
    setTaskText(t); setTaskFile(null); setTaskBuffer(null);
  }, []);

  const handleAnalyze = useCallback(() => {
    if (!targetBuffer) return;
    const analysis = analyzeWorkbook(targetBuffer);
    setAnalysis(analysis);

    let names: string[] = [];
    if (taskBuffer) {
      const ext = taskFile?.name?.toLowerCase() ?? '';
      if (ext.endsWith('.xlsx') || ext.endsWith('.xls')) {
        names = extractNamesFromExcel(taskBuffer);
      } else {
        names = extractNamesFromText(new TextDecoder().decode(taskBuffer));
      }
    } else if (taskText) {
      names = extractNamesFromText(taskText);
    }
    names = dedupNames(names);

    const match = matchNames(names, analysis.students);
    setMatchResult(match);
    setFuzzyConfirmed({});
    setStep('confirm');
  }, [targetBuffer, taskBuffer, taskText, targetFile, taskFile]);

  const handleBuildPreview = useCallback(() => {
    if (!analysis || !matchResult || !selectedTemplate || !targetBuffer) return;

    const names = new Set<string>();
    matchResult.exact.forEach(n => names.add(n));
    Object.entries(fuzzyConfirmed).forEach(([k, v]) => { if (v) names.add(k); });

    const sheets = analysis.sheets.map(s => s.name);
    const sheet = selectedSheet || guessMonthSheet(activityDate || '5.1', sheets);

    const writeEntries: WriteEntry[] = [];
    for (const name of names) {
      const student = analysis.students.find(s => s.name === name);
      if (!student) continue;

      const currentValue = readCurrentValue(targetBuffer, sheet, student.row, analysis.targetColumnIndex);
      const entryText = generateEntry(
        selectedTemplate,
        activityDate || '?.?',
        selectedTemplate.category === 'dorm' && selectedTemplate.dedupRule !== 'none' ? violationType : undefined
      );

      writeEntries.push({
        row: student.row, name,
        currentValue, newValue: entryText,
        flag: currentValue ? 'APPEND' : 'NEW',
      });
    }

    setEntries(writeEntries);
    setStep('preview');
  }, [analysis, matchResult, selectedTemplate, targetBuffer, fuzzyConfirmed, selectedSheet, activityDate, violationType]);

  const handleWrite = useCallback(() => {
    if (!targetBuffer || !analysis) return;
    const sheets = analysis.sheets.map(s => s.name);
    const sheet = selectedSheet || sheets[0];
    const result = writeToWorkbook(targetBuffer, sheet, entries, analysis.targetColumnIndex);
    downloadWorkbook(result, targetFile?.name ?? '综测表.xlsx');
    setStep('done');
  }, [targetBuffer, analysis, entries, selectedSheet, targetFile]);

  const handleReset = () => {
    setStep('upload'); setTargetFile(null); setTaskFile(null); setTaskText(null);
    setTargetBuffer(null); setTaskBuffer(null); setAnalysis(null);
    setMatchResult(null); setSelectedTemplate(null); setEntries([]);
    setFuzzyConfirmed({});
  };

  return (
    <div className="min-h-screen bg-[#0d1117]">
      <header className="border-b border-[#21262d] bg-[#161b22]">
        <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">督导 · 综测表自动填写</h1>
            <p className="text-xs text-[#8b949e] mt-0.5">拖入文件 → 匹配 → 预览 → 下载</p>
          </div>
          <div className="flex items-center gap-3">
            {step !== 'upload' && (
              <button onClick={handleReset} className="text-xs text-[#8b949e] hover:text-[#f0f6fc] px-3 py-1">
                重新开始
              </button>
            )}
            <button onClick={() => setShowSettings(true)} className="text-xs text-[#8b949e] hover:text-[#58a6ff] px-2 py-1" title="AI设置">
              ⚙️
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-6 py-4">
        <div className="flex items-center gap-2 text-xs text-[#8b949e]">
          {['上传文件', '确认匹配', '预览写入', step === 'done' ? '完成' : ''].filter(Boolean).map((s, i) => (
            <span key={s} className="flex items-center gap-2">
              <span className={(i===0&&step==='upload')||(i===1&&['confirm','preview'].includes(step))||(i===2&&step==='preview')||(i===3&&step==='done')?'text-[#58a6ff] font-medium':''}>{s}</span>
              {i < 3 && <span className="text-[#30363d]">→</span>}
            </span>
          ))}
        </div>
      </div>

      <main className="max-w-3xl mx-auto px-6 pb-12">
        {step === 'upload' && (
          <div className="space-y-6">
            <FileUpload label="1. 综测表（被填写文件）" hint="拖入 .xlsx 文件" accept=".xlsx,.xls" file={targetFile} onFile={handleTargetFile} />
            <FileUpload label="2. 活动名单（任务文件）" hint="拖入 .xlsx / .txt / 或粘贴文本" accept=".xlsx,.xls,.txt" file={taskFile} onFile={handleTaskFile} onText={handleTaskText} />
            {(taskText && !taskFile) && (
              <div className="border border-[#30363d] rounded-lg p-4 bg-[#161b22]">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3"><span className="text-green-400">✓</span><span className="text-sm">已粘贴文本（{taskText.length} 字）</span></div>
                  <button onClick={() => setTaskText(null)} className="text-xs text-[#8b949e] hover:text-[#f0f6fc] px-2 py-1">移除</button>
                </div>
              </div>
            )}
            <button
              disabled={!targetFile || (!taskFile && !taskText)}
              onClick={handleAnalyze}
              className="w-full py-3 bg-[#238636] text-white rounded-lg font-medium hover:bg-[#2ea043] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              开始分析
            </button>
          </div>
        )}

        {step === 'confirm' && analysis && matchResult && (
          <div className="space-y-6">
            <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-4">
              <h3 className="text-sm font-medium mb-3">📊 文件结构</h3>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div><span className="text-[#8b949e]">Sheet:</span> {analysis.sheets.map(s => s.name).join(' / ')}</div>
                <div><span className="text-[#8b949e]">学生:</span> {analysis.students.length} 人</div>
                <div><span className="text-[#8b949e]">姓名列:</span> {analysis.nameColumn}列</div>
                <div><span className="text-[#8b949e]">目标列:</span> {analysis.targetColumn}列</div>
                {analysis.auxColumn && <div><span className="text-[#8b949e]">辅助列:</span> {analysis.auxColumn}列（床位号）</div>}
              </div>
            </div>

            <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-4">
              <h3 className="text-sm font-medium mb-3">🔍 匹配结果</h3>
              <div className="flex gap-4 text-sm">
                <span className="text-[#3fb950]">✓ 精确: {matchResult.exact.length}人</span>
                <span className="text-[#d29922]">≈ 模糊: {matchResult.fuzzy.length}人</span>
                <span className="text-[#8b949e]">— 不在名单: {matchResult.unmatched.length}人</span>
              </div>
              {matchResult.fuzzy.length > 0 && (
                <div className="mt-3 space-y-2">
                  <div className="text-xs text-[#d29922] font-medium">疑似匹配，请逐一确认：</div>
                  {matchResult.fuzzy.map((f: FuzzyCandidate) => (
                    <label key={f.input} className="flex items-center gap-2 text-sm cursor-pointer">
                      <input type="checkbox" checked={fuzzyConfirmed[f.candidate] ?? false}
                        onChange={e => setFuzzyConfirmed({...fuzzyConfirmed, [f.candidate]: e.target.checked})}
                        className="accent-[#58a6ff]" />
                      <span>{f.input}</span><span className="text-[#8b949e]">→</span>
                      <span className="text-[#58a6ff]">{f.candidate}</span>
                      <span className="text-xs text-[#8b949e]">(行 {f.row})</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-4">
              <TemplatePicker selected={selectedTemplate} onSelect={setSelectedTemplate} />
            </div>

            {selectedTemplate && (
              <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-4 space-y-3">
                <div className="flex items-center gap-4">
                  <div className="flex-1">
                    <label className="block text-xs text-[#8b949e] mb-1">活动日期</label>
                    <input type="text" placeholder="如 5.19" value={activityDate}
                      onChange={e => setActivityDate(e.target.value)}
                      className="w-full bg-[#0d1117] border border-[#30363d] rounded-lg px-3 py-2 text-sm text-[#f0f6fc] focus:outline-none focus:border-[#58a6ff]" />
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs text-[#8b949e] mb-1">写入月份</label>
                    <select value={selectedSheet} onChange={e => setSelectedSheet(e.target.value)}
                      className="w-full bg-[#0d1117] border border-[#30363d] rounded-lg px-3 py-2 text-sm text-[#f0f6fc] focus:outline-none focus:border-[#58a6ff]">
                      <option value="">自动推断</option>
                      {analysis.sheets.map(s => (
                        <option key={s.name} value={s.name}>{s.name} ({s.filledCount}人已有)</option>
                      ))}
                    </select>
                  </div>
                </div>
                {selectedTemplate.category === 'dorm' && selectedTemplate.dedupRule !== 'none' && (
                  <div>
                    <label className="block text-xs text-[#8b949e] mb-1">违规类型</label>
                    <input type="text" value={violationType} onChange={e => setViolationType(e.target.value)}
                      className="w-full bg-[#0d1117] border border-[#30363d] rounded-lg px-3 py-2 text-sm text-[#f0f6fc] focus:outline-none focus:border-[#58a6ff]" />
                  </div>
                )}
                <div className="text-xs text-[#58a6ff] bg-[#1f6feb10] rounded-lg p-3">
                  💡 预览格式：<code className="text-[#f0f6fc]">{generateEntry(selectedTemplate, activityDate || '?.?', violationType)}</code>
                </div>
              </div>
            )}

            <button
              disabled={!selectedTemplate}
              onClick={handleBuildPreview}
              className="w-full py-3 bg-[#1f6feb] text-white rounded-lg font-medium hover:bg-[#388bfd] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              生成预览
            </button>
          </div>
        )}

        {step === 'preview' && (
          <Preview
            sheetName={selectedSheet || analysis?.sheets[0]?.name || ''}
            entries={entries}
            onConfirm={handleWrite}
            onBack={() => setStep('confirm')}
          />
        )}

        {step === 'done' && (
          <div className="text-center py-12">
            <div className="text-4xl mb-4">✅</div>
            <h2 className="text-xl font-bold mb-2">写入完成！</h2>
            <p className="text-[#8b949e] mb-6">文件已下载到本地。共处理 {entries.length} 条记录。</p>
            <button onClick={handleReset} className="px-6 py-3 bg-[#1f6feb] text-white rounded-lg font-medium hover:bg-[#388bfd] transition-colors">
              处理新名单
            </button>
          </div>
        )}
      </main>

      {showSettings && <Settings onClose={() => setShowSettings(false)} />}

      <footer className="border-t border-[#21262d] py-6 text-center">
        <p className="text-xs text-[#484f58]">
          督导 dudao-web · 数据全程不出浏览器 · <a href="https://github.com/yyz-123-cpu/dudao-skill" className="hover:text-[#58a6ff]" target="_blank" rel="noreferrer">GitHub</a>
        </p>
      </footer>
    </div>
  );
}
