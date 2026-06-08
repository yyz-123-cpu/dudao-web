import { useState, type DragEvent } from 'react';

interface FileUploadProps {
  label: string;
  hint: string;
  accept: string;
  file: File | null;
  onFile: (f: File) => void;
  onText?: (t: string) => void;
}

export default function FileUpload({ label, hint, accept, file, onFile, onText }: FileUploadProps) {
  const [dragActive, setDragActive] = useState(false);
  const [textInput, setTextInput] = useState('');

  const handleDrag = (e: DragEvent) => {
    e.preventDefault();
    setDragActive(e.type === 'dragover' || e.type === 'dragenter');
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const f = e.dataTransfer.files[0];
    if (f) onFile(f);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) onFile(f);
  };

  if (file) {
    return (
      <div className="border border-[#30363d] rounded-lg p-4 bg-[#161b22]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-green-400 text-lg">✓</span>
            <div>
              <div className="text-sm font-medium">{label}</div>
              <div className="text-xs text-[#8b949e]">{file.name} ({(file.size / 1024).toFixed(1)} KB)</div>
            </div>
          </div>
          <button
            onClick={() => onFile(null as any)}
            className="text-xs text-[#8b949e] hover:text-[#f0f6fc] px-2 py-1"
          >
            移除
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div
        className={`drop-zone border-2 border-dashed border-[#30363d] rounded-lg p-8 text-center
          hover:border-[#58a6ff] hover:bg-[#1c2533] transition-colors cursor-pointer
          ${dragActive ? 'active' : ''}`}
        onDragOver={handleDrag}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={() => document.getElementById(`file-${label}`)?.click()}
      >
        <div className="text-2xl mb-2">📁</div>
        <div className="text-sm font-medium mb-1">{label}</div>
        <div className="text-xs text-[#8b949e]">{hint}</div>
        <input
          id={`file-${label}`}
          type="file"
          accept={accept}
          className="hidden"
          onChange={handleFileChange}
        />
      </div>

      {/* Text paste area for task files */}
      {onText && accept === '.txt' && (
        <details className="mt-3">
          <summary className="text-xs text-[#8b949e] cursor-pointer hover:text-[#58a6ff]">
            或直接粘贴文本
          </summary>
          <textarea
            className="w-full h-32 mt-2 bg-[#0d1117] border border-[#30363d] rounded-md p-3
              text-sm text-[#f0f6fc] resize-y focus:outline-none focus:border-[#58a6ff]"
            placeholder="粘贴查寝通报、接龙名单等..."
            value={textInput}
            onChange={e => setTextInput(e.target.value)}
          />
          <button
            className="mt-2 px-3 py-1 text-xs bg-[#1f6feb] text-white rounded hover:bg-[#388bfd]"
            onClick={() => textInput.trim() && onText(textInput.trim())}
          >
            使用这段文本
          </button>
        </details>
      )}
    </div>
  );
}
