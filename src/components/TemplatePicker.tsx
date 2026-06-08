import type { ActivityTemplate } from '../types';
import { getAllTemplates } from '../engine/templates';

interface TemplatePickerProps {
  selected: ActivityTemplate | null;
  onSelect: (t: ActivityTemplate) => void;
}

export default function TemplatePicker({ selected, onSelect }: TemplatePickerProps) {
  const templates = getAllTemplates();
  const categories = [
    { key: 'dorm', label: '🏠 查寝' },
    { key: 'sport', label: '🏃 体育/运动会' },
    { key: 'event', label: '📋 活动/讲座' },
  ];

  return (
    <div>
      <label className="block text-sm font-medium mb-3">选择活动模板</label>
      {categories.map(cat => {
        const catTemplates = templates.filter(t => t.category === cat.key);
        if (catTemplates.length === 0) return null;
        return (
          <div key={cat.key} className="mb-3">
            <div className="text-xs text-[#8b949e] mb-2">{cat.label}</div>
            <div className="flex flex-wrap gap-2">
              {catTemplates.map(t => (
                <button
                  key={t.id}
                  className={`px-3 py-1.5 text-xs rounded-full border transition-colors
                    ${selected?.id === t.id
                      ? 'bg-[#1f6feb] border-[#58a6ff] text-white'
                      : 'border-[#30363d] text-[#8b949e] hover:border-[#58a6ff] hover:text-[#f0f6fc]'
                    }`}
                  onClick={() => onSelect(t)}
                >
                  {t.name} {t.score > 0 ? `+${t.score}` : t.score}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
