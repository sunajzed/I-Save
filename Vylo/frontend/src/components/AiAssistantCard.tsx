import { useState } from 'react';
import { Sparkles, Copy, Check, Send, Loader2 } from 'lucide-react';

interface AiAssistantCardProps {
  caption?: string;
  username?: string;
  contentType: string;
}

type AiAction = 'rewrite' | 'hooks' | 'summary' | 'translate' | 'custom';

const QUICK_ACTIONS: { id: Exclude<AiAction, 'custom'>; label: string }[] = [
  { id: 'rewrite', label: 'Rewrite & Hashtags' },
  { id: 'hooks', label: '3 Viral Hooks' },
  { id: 'summary', label: 'Summarize' },
  { id: 'translate', label: 'Translate' },
];

export function AiAssistantCard({
  caption,
  username,
  contentType,
}: AiAssistantCardProps) {
  const [loading, setLoading] = useState(false);
  const [output, setOutput] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [customPrompt, setCustomPrompt] = useState('');
  const [copied, setCopied] = useState(false);

  const runAi = async (action: AiAction, promptText?: string) => {
    setLoading(true);
    setError(null);
    try {
      const apiBase = import.meta.env.VITE_API_BASE_URL || '';
      const res = await fetch(`${apiBase}/api/ai/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          caption,
          username,
          contentType,
          action,
          customPrompt: promptText,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'AI request failed.');
      }
      setOutput(data.result);
    } catch (err: any) {
      setError(err?.message || 'AI assistant is unavailable right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!output) return;
    await navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-violet-100 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-neutral-950 dark:text-white">
              VYLO AI Studio
            </h3>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
              Rewrite captions, generate hooks, or ask anything about this post
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {QUICK_ACTIONS.map((a) => (
          <button
            key={a.id}
            type="button"
            disabled={loading}
            onClick={() => runAi(a.id)}
            className="px-3 py-1.5 rounded-xl text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:border-violet-500 hover:text-violet-600 dark:hover:text-violet-400 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {a.label}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (customPrompt.trim() && !loading) {
            runAi('custom', customPrompt);
          }
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={customPrompt}
          onChange={(e) => setCustomPrompt(e.target.value)}
          placeholder="Ask AI about this post (e.g. 'turn into a tweet')..."
          disabled={loading}
          className="flex-1 h-10 px-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 text-xs sm:text-sm text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-violet-600"
        />
        <button
          type="submit"
          disabled={loading || !customPrompt.trim()}
          className="h-10 px-4 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-40 transition-colors cursor-pointer shrink-0"
        >
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
          <span>Ask</span>
        </button>
      </form>

      {error && (
        <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
      )}

      {output && (
        <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-violet-600 dark:text-violet-400">
              AI Result
            </span>
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500 hover:text-neutral-950 dark:hover:text-white cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
          <p className="text-xs sm:text-sm text-neutral-800 dark:text-neutral-200 whitespace-pre-line leading-relaxed">
            {output}
          </p>
        </div>
      )}
    </div>
  );
}
