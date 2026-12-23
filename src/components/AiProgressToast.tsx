import { Lock, Sparkles } from 'lucide-react';
import type { AiRemovalProgress } from '../types/sticker';

interface AiProgressToastProps {
  progress: AiRemovalProgress;
}

export function AiProgressToast({ progress }: AiProgressToastProps) {
  if (!progress.active) return null;

  return (
    <div className="ai-toast" role="status" aria-live="polite">
      <div className="ai-toast-top">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Sparkles size={15} color="#F2B84B" />
          {progress.label}
        </span>
        <span className="tabular">{progress.percent}%</span>
      </div>
      <div className="ai-progress-track">
        <div
          className="ai-progress-bar"
          style={{ width: `${Math.max(4, Math.min(100, progress.percent))}%` }}
        />
      </div>
      <div className="ai-toast-note" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        <Lock size={13} />
        <span>{progress.note}</span>
      </div>
    </div>
  );
}
