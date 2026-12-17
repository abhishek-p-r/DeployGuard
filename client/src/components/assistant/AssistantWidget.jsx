import { useEffect, useRef, useState } from 'react';
import { Bot, RotateCcw, Send, Sparkles, X } from 'lucide-react';
import { assistantService } from '../../services/assistantService';
import { extractErrorMessage } from '../../services/api';

const QUICK_PROMPTS = [
  'How does DeployGuard work?',
  'How is the risk score calculated?',
  'How does the 6-stage simulator work?',
  'How do safe rollbacks work?',
];

const INITIAL_MESSAGE = {
  role: 'model',
  text: 'Hi! I am the DeployGuard Guide. Ask me how the Risk Analyzer, 6-Stage Pipeline Simulator, Secret Hygiene checks, or Safe Rollbacks work.',
};

function renderFormattedText(text) {
  const parts = String(text || '').split(/(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic text-slate-300">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code key={idx} className="rounded bg-slate-800 px-1 py-0.5 font-mono text-[11px] text-blue-300">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

export default function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState({ configured: false, mode: 'guide', model: 'gemini-2.5-flash' });
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    let active = true;
    async function loadStatus() {
      try {
        const res = await assistantService.getStatus();
        if (active && res?.data) {
          setStatus(res.data);
        }
      } catch {
        // Keep default guide indicator if status check fails
      }
    }
    if (open) {
      loadStatus();
    }
    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    inputRef.current?.focus();
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView?.({ behavior: 'smooth' });
    }
  }, [messages, open]);

  const sendMessage = async (rawText) => {
    const question = (rawText ?? input).trim();
    if (!question || loading) {
      return;
    }

    setError('');
    const priorHistory = messages
      .filter((item, index) => !(index === 0 && item === INITIAL_MESSAGE))
      .slice(-8)
      .map((item) => ({ role: item.role, text: item.text }));

    setMessages((prev) => [...prev, { role: 'user', text: question }]);
    if (!rawText) {
      setInput('');
    }
    setLoading(true);

    try {
      const res = await assistantService.chat({
        message: question,
        history: priorHistory,
      });
      const reply = res?.data?.reply || 'No response received.';
      if (res?.data) {
        setStatus((prev) => ({
          ...prev,
          configured: Boolean(res.data.configured),
          mode: res.data.mode || prev.mode,
          model: res.data.model || prev.model,
        }));
      }
      setMessages((prev) => [...prev, { role: 'model', text: reply }]);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to get a response from the assistant.'));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage();
  };

  const handleReset = () => {
    setMessages([INITIAL_MESSAGE]);
    setError('');
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {open && (
        <section
          aria-label="DeployGuard AI Guide"
          className="mb-3 flex h-[480px] w-[min(380px,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-navy-900 shadow-2xl shadow-black/60"
        >
          <div className="flex items-center justify-between border-b border-slate-800 bg-navy-850 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-white">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">DeployGuard AI Guide</h2>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                    status.configured ? 'text-emerald-400' : 'text-blue-300'
                  }`}
                >
                  <Sparkles className="h-3 w-3" />
                  {status.configured ? `Gemini Live (${status.model})` : 'Built-in Guide'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleReset}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                aria-label="Reset conversation"
                title="Reset conversation"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                aria-label="Close DeployGuard AI Guide"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 border-b border-slate-800/80 bg-navy-950/60 px-3 py-2">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={loading}
                onClick={() => sendMessage(prompt)}
                className="rounded-full border border-slate-700 bg-navy-850 px-2.5 py-1 text-[11px] text-slate-300 transition-colors hover:border-blue-500/60 hover:text-white disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto px-3.5 py-3 text-xs leading-relaxed">
            {messages.map((msg, idx) => (
              <div
                key={`${msg.role}-${idx}`}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] whitespace-pre-wrap rounded-xl px-3 py-2 ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-800 bg-navy-850 text-slate-200'
                  }`}
                >
                  {renderFormattedText(msg.text)}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="rounded-xl border border-slate-800 bg-navy-850 px-3 py-2 text-slate-400">
                  Thinking...
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-red-300"
              >
                {error}
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form onSubmit={handleSubmit} className="border-t border-slate-800 bg-navy-850 p-2.5">
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask how DeployGuard works..."
                aria-label="Ask DeployGuard AI Guide"
                maxLength={1000}
                className="flex-1 rounded-lg border border-slate-700 bg-navy-950 px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Toggle DeployGuard AI Guide"
        className="inline-flex items-center gap-2 rounded-full border border-blue-500/40 bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-950/70 transition-transform hover:scale-[1.02]"
      >
        <Bot className="h-4 w-4" />
        <span>{open ? 'Close Guide' : 'Ask DeployGuard AI'}</span>
      </button>
    </div>
  );
}
