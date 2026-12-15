import { useEffect } from 'react';
import { X } from 'lucide-react';
import { POLICIES } from '../data/content';
import { PolicyType } from '../types/roamora';

interface PolicyModalProps {
  policy: PolicyType | null;
  onClose: () => void;
}

export function PolicyModal({ policy, onClose }: PolicyModalProps) {
  useEffect(() => {
    if (!policy) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [policy, onClose]);

  if (!policy) return null;
  const content = POLICIES[policy];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#202522]/60 dark:bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="policy-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white dark:bg-[#15221F] rounded-xl border border-[#153C35]/15 dark:border-white/12 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#153C35]/12 dark:border-white/10">
          <div>
            <h2 id="policy-modal-title" className="text-lg font-semibold text-[#153C35] dark:text-[#F7F5EF]">
              {content.title}
            </h2>
            <p className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60">{content.updated}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close policy notice"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#202522]/65 dark:text-[#EEF1ED]/70 hover:bg-[#F7F5EF] dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-sm text-[#202522]/85 dark:text-[#EEF1ED]/85 leading-relaxed">
          {content.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>

        <div className="px-6 py-4 bg-[#F7F5EF] dark:bg-[#0E1715] border-t border-[#153C35]/12 dark:border-white/10 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-white bg-[#153C35] dark:bg-[#D98254] rounded-lg hover:bg-[#0F2C27] dark:hover:bg-[#C57044] cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
