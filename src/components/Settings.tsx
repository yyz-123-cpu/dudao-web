import { useState } from 'react';
import { AI_PROVIDERS, type AISettings, getAISettings, saveAISettings } from '../api/ai';

interface SettingsProps {
  onClose: () => void;
}

export default function Settings({ onClose }: SettingsProps) {
  const [settings, setSettings] = useState<AISettings>(getAISettings());

  const handleSave = () => {
    saveAISettings(settings);
    onClose();
  };

  const selectedProvider = AI_PROVIDERS.find(p => p.id === settings.providerId);

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={onClose}>
      <div
        className="bg-[#161b22] border border-[#30363d] rounded-xl p-6 w-full max-w-md mx-4"
        onClick={e => e.stopPropagation()}
      >
        <h2 className="text-lg font-bold mb-4">⚙️ AI 增强设置</h2>

        {/* Enable toggle */}
        <label className="flex items-center gap-3 mb-4 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.enabled}
            onChange={e => setSettings({ ...settings, enabled: e.target.checked })}
            className="w-4 h-4 accent-[#58a6ff]"
          />
          <span className="text-sm">启用 AI 智能分析（可选）</span>
        </label>

        {settings.enabled && (
          <div className="space-y-4">
            {/* Provider */}
            <div>
              <label className="block text-xs text-[#8b949e] mb-1">模型服务商</label>
              <select
                className="w-full bg-[#0d1117] border border-[#30363d] rounded-lg px-3 py-2 text-sm
                  text-[#f0f6fc] focus:outline-none focus:border-[#58a6ff]"
                value={settings.providerId}
                onChange={e => {
                  const p = AI_PROVIDERS.find(p => p.id === e.target.value);
                  setSettings({
                    ...settings,
                    providerId: e.target.value,
                    model: p?.defaultModel ?? '',
                  });
                }}
              >
                {AI_PROVIDERS.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            {/* API Key */}
            <div>
              <label className="block text-xs text-[#8b949e] mb-1">API Key</label>
              <input
                type="password"
                className="w-full bg-[#0d1117] border border-[#30363d] rounded-lg px-3 py-2 text-sm
                  text-[#f0f6fc] focus:outline-none focus:border-[#58a6ff] font-mono"
                placeholder={selectedProvider?.baseURL ? `${selectedProvider.baseURL}/...` : '自定义地址'}
                value={settings.apiKey}
                onChange={e => setSettings({ ...settings, apiKey: e.target.value })}
              />
              <p className="text-[10px] text-[#8b949e] mt-1">
                Key 仅存于你的浏览器中，不会上传到任何服务器
              </p>
            </div>

            {/* Custom URL for 'custom' provider */}
            {settings.providerId === 'custom' && (
              <div>
                <label className="block text-xs text-[#8b949e] mb-1">API 地址</label>
                <input
                  type="text"
                  className="w-full bg-[#0d1117] border border-[#30363d] rounded-lg px-3 py-2 text-sm
                    text-[#f0f6fc] focus:outline-none focus:border-[#58a6ff] font-mono"
                  placeholder="https://api.example.com/v1"
                  value={settings.providerId}
                  onChange={e => setSettings({ ...settings, providerId: e.target.value })}
                />
              </div>
            )}

            {/* Model */}
            <div>
              <label className="block text-xs text-[#8b949e] mb-1">模型名称</label>
              <input
                type="text"
                className="w-full bg-[#0d1117] border border-[#30363d] rounded-lg px-3 py-2 text-sm
                  text-[#f0f6fc] focus:outline-none focus:border-[#58a6ff]"
                value={settings.model}
                onChange={e => setSettings({ ...settings, model: e.target.value })}
              />
            </div>

            <div className="bg-[#1f6feb20] border border-[#1f6feb40] rounded-lg p-3 text-xs text-[#58a6ff]">
              💡 AI 仅用于智能分析文件结构。无网络时自动降级为规则引擎。
              每次分析约消耗 500 tokens（约 0.001 元）。
            </div>
          </div>
        )}

        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 text-sm border border-[#30363d] rounded-lg
              text-[#8b949e] hover:text-[#f0f6fc] transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleSave}
            className="flex-1 px-4 py-2 text-sm bg-[#1f6feb] text-white rounded-lg
              hover:bg-[#388bfd] transition-colors font-medium"
          >
            保存
          </button>
        </div>
      </div>
    </div>
  );
}
