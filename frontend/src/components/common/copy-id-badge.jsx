import { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { toast } from 'sonner';

/**
 * Compact 1-click Copy ID badge for Roll Numbers, Employee IDs, and Invoice Codes.
 */
export default function CopyIdBadge({
  value,
  label,
  className = '',
  showToast = false,
}) {
  const [copied, setCopied] = useState(false);

  if (!value) return null;

  const handleCopy = async (e) => {
    e.stopPropagation();
    e.preventDefault();
    try {
      await navigator.clipboard.writeText(String(value));
      setCopied(true);
      if (showToast) {
        toast.success(`${label || 'ID'} copied: ${value}`);
      }
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error('Clipboard copy unavailable in this context.');
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={`Copy ${label || 'ID'}: ${value}`}
      aria-label={`Copy ${label || 'ID'} ${value}`}
      className={`inline-flex items-center gap-1.5 font-mono text-xs px-2 py-0.5 rounded-md bg-secondary/70 hover:bg-secondary border border-border hover:border-primary/40 text-foreground transition-colors cursor-pointer group ${className}`}
    >
      <span className="truncate">{value}</span>
      {copied ? (
        <Check className="w-3 h-3 text-emerald-500 shrink-0" />
      ) : (
        <Copy className="w-3 h-3 text-muted-foreground group-hover:text-primary shrink-0 transition-colors" />
      )}
    </button>
  );
}
