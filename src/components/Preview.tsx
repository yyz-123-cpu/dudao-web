import type { WriteEntry } from '../types';

interface PreviewProps {
  sheetName: string;
  entries: WriteEntry[];
  onConfirm: () => void;
  onBack: () => void;
}

export default function Preview({ sheetName, entries, onConfirm, onBack }: PreviewProps) {
  const newCount = entries.filter(e => e.flag === 'NEW').length;
  const appendCount = entries.filter(e => e.flag === 'APPEND').length;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 text-sm">
        <span className="text-[#8b949e]">写入Sheet:</span>
        <span className="font-medium">{sheetName}</span>
        <span className="text-xs text-[#8b949e] ml-auto">
          {entries.length}人（{newCount}新增 · {appendCount}追加）
        </span>
      </div>

      <div className="max-h-[50vh] overflow-y-auto border border-[#30363d] rounded-lg">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-[#161b22] border-b border-[#30363d]">
            <tr>
              <th className="text-left p-3 text-[#8b949e] font-medium w-12">行</th>
              <th className="text-left p-3 text-[#8b949e] font-medium">姓名</th>
              <th className="text-left p-3 text-[#8b949e] font-medium">写入内容</th>
              <th className="p-3 text-[#8b949e] font-medium w-16">标记</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e, i) => (
              <tr key={i} className="border-b border-[#21262d] hover:bg-[#1c2128]">
                <td className="p-3 text-[#8b949e]">{e.row}</td>
                <td className="p-3 font-medium">{e.name}</td>
                <td className="p-3">
                  <div className="text-xs text-[#8b949e] line-through mb-1">
                    {e.currentValue || '（空）'}
                  </div>
                  <div className="text-[#58a6ff]">{e.newValue}</div>
                </td>
                <td className="p-3">
                  {e.flag === 'NEW' ? (
                    <span className="text-xs bg-[#1f6feb20] text-[#58a6ff] px-2 py-0.5 rounded-full">新增</span>
                  ) : (
                    <span className="text-xs bg-[#d2992220] text-[#d29922] px-2 py-0.5 rounded-full">追加</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Duplicate detection warning */}
      {entries.some(e => e.currentValue.includes(e.newValue)) && (
        <div className="bg-[#d2992220] border border-[#d29922] rounded-lg p-3 text-sm text-[#d29922]">
          ⚠ 部分条目已存在相同活动，将产生重复写入
        </div>
      )}

      <div className="flex gap-3 pt-2">
        <button
          onClick={onBack}
          className="px-4 py-2 text-sm border border-[#30363d] rounded-lg text-[#8b949e]
            hover:border-[#f0f6fc] hover:text-[#f0f6fc] transition-colors"
        >
          返回修改
        </button>
        <button
          onClick={onConfirm}
          className="px-6 py-2 text-sm bg-[#238636] text-white rounded-lg
            hover:bg-[#2ea043] transition-colors font-medium"
        >
          确认写入
        </button>
      </div>
    </div>
  );
}
