import { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  Maximize2,
  Minimize2,
  RotateCcw,
  Send,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { assistantService } from '../../services/assistantService';
import { extractErrorMessage } from '../../services/api';

const QUICK_PROMPTS = [
  {
    label: 'How DeployGuard works',
    prompt: 'How does DeployGuard work?',
  },
  {
    label: 'Risk score (0–100)',
    prompt: 'How is the risk score calculated?',
  },
  {
    label: '6-stage simulator',
    prompt: 'How does the 6-stage simulator work?',
  },
  {
    label: 'Safe rollbacks',
    prompt: 'How do safe rollbacks work?',
  },
];

function createInitialMessage() {
  return {
    id: 'welcome',
    role: 'model',
    text: 'Hi! I am the **DeployGuard AI Guide**. Ask me how the Risk Analyzer, 6-Stage Pipeline Simulator, Secret Hygiene checks, or Safe Rollbacks work.',
    timestamp: formatTime(),
  };
}

function formatTime() {
  try {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function renderInlineFormatting(text) {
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
        <code
          key={idx}
          className="rounded border border-slate-700/80 bg-slate-900/90 px-1.5 py-0.5 font-mono text-[11px] text-blue-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

function MessageContent({ text }) {
  const lines = String(text || '').split(/\r?\n/);
  const blocks = [];
  let listBuffer = null;

  const flushList = () => {
    if (listBuffer) {
      blocks.push(listBuffer);
      listBuffer = null;
    }
  };

  lines.forEach((rawLine, index) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList();
      return;
    }

    const bulletMatch = trimmed.match(/^[-*]\s+(.+)$/);
    if (bulletMatch) {
      if (!listBuffer || listBuffer.type !== 'ul') {
        flushList();
        listBuffer = { type: 'ul', items: [], key: `ul-${index}` };
      }
      listBuffer.items.push(bulletMatch[1]);
      return;
    }

    const orderedMatch = trimmed.match(/^(\d+)\.\s+(.+)$/);
    if (orderedMatch) {
      if (!listBuffer || listBuffer.type !== 'ol') {
        flushList();
        listBuffer = { type: 'ol', items: [], key: `ol-${index}` };
      }
      listBuffer.items.push({ num: orderedMatch[1], text: orderedMatch[2] });
      return;
    }

    flushList();
    blocks.push({ type: 'p', text: trimmed, key: `p-${index}` });
  });

  flushList();

  return (
    <div className="space-y-2">
      {blocks.map((block) => {
        if (block.type === 'ul') {
          return (
            <ul key={block.key} className="space-y-1.5 pl-1">
              {block.items.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-400" />
                  <span>{renderInlineFormatting(item)}</span>
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === 'ol') {
          return (
            <ol key={block.key} className="space-y-1.5 pl-0.5">
              {block.items.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-0.5 inline-flex h-4 min-w-[16px] shrink-0 items-center justify-center rounded bg-blue-500/20 px-1 text-[10px] font-semibold text-blue-300">
                    {item.num}
                  </span>
                  <span>{renderInlineFormatting(item.text)}</span>
                </li>
              ))}
            </ol>
          );
        }

        return <p key={block.key}>{renderInlineFormatting(block.text)}</p>;
      })}
    </div>
  );
}

export default function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState('');
  const [status, setStatus] = useState({ configured: false, mode: 'guide', model: 'gemini-2.5-flash' });
  const [messages, setMessages] = useState(() => [createInitialMessage()]);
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
  }, [messages, loading, open]);

  const sendMessage = async (rawText) => {
    const question = (rawText ?? input).trim();
    if (!question || loading) {
      return;
    }

    setError('');
    const priorHistory = messages
      .filter((item) => item.id !== 'welcome')
      .slice(-8)
      .map((item) => ({ role: item.role, text: item.text }));

    setMessages((prev) => [
      ...prev,
      {
        id: `user-${Date.now()}`,
        role: 'user',
        text: question,
        timestamp: formatTime(),
      },
    ]);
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
      setMessages((prev) => [
        ...prev,
        {
          id: `model-${Date.now()}`,
          role: 'model',
          text: reply,
          timestamp: formatTime(),
        },
      ]);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to get a response from the assistant.'));
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage();
  };

  const handleReset = () => {
    setMessages([createInitialMessage()]);
    setError('');
    inputRef.current?.focus();
  };

  const handleCopy = async (id, text) => {
    try {
      await navigator.clipboard?.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? '' : prev)), 1500);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  const hasUserMessages = messages.some((item) => item.role === 'user');

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end sm:bottom-5 sm:right-5">
      {open && (
        <section
          aria-label="DeployGuard AI Guide"
          className={`mb-3 flex flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-navy-900/95 shadow-2xl shadow-black/75 ring-1 ring-white/10 backdrop-blur-xl transition-all duration-200 ${
            expanded
              ? 'h-[min(640px,82vh)] w-[min(520px,calc(100vw-2rem))]'
              : 'h-[min(540px,78vh)] w-[min(410px,calc(100vw-2rem))]'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-800/90 bg-gradient-to-r from-navy-850 via-navy-900 to-navy-850 px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-md shadow-blue-950/60">
                <Bot className="h-4.5 w-4.5" />
                <span
                  className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-navy-900 ${
                    status.configured ? 'bg-emerald-400' : 'bg-blue-400'
                  }`}
                />
              </div>
              <div>
                <h2 className="text-sm font-semibold tracking-tight text-white">
                  DeployGuard AI Guide
                </h2>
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
                onClick={() => setExpanded((prev) => !prev)}
                className="hidden rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white sm:inline-flex"
                aria-label={expanded ? 'Compact assistant window' : 'Expand assistant window'}
                title={expanded ? 'Compact window' : 'Expand window'}
              >
                {expanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                aria-label="Reset conversation"
                title="Reset conversation"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                aria-label="Close DeployGuard AI Guide"
                title="Close (Esc)"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Suggested Prompts */}
          <div className="border-b border-slate-800/80 bg-navy-950/60 px-3.5 py-2.5">
            {!hasUserMessages ? (
              <div className="grid grid-cols-2 gap-1.5">
                {QUICK_PROMPTS.map((item) => (
                  <button
                    key={item.prompt}
                    type="button"
                    disabled={loading}
                    onClick={() => sendMessage(item.prompt)}
                    className="rounded-xl border border-slate-800 bg-navy-850/90 px-2.5 py-2 text-left text-[11px] font-medium text-slate-300 transition-all hover:border-blue-500/50 hover:bg-navy-800 hover:text-white disabled:opacity-50"
                  >
                    <span className="line-clamp-1">{item.label}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                {QUICK_PROMPTS.map((item) => (
                  <button
                    key={item.prompt}
                    type="button"
                    disabled={loading}
                    onClick={() => sendMessage(item.prompt)}
                    className="shrink-0 rounded-full border border-slate-800 bg-navy-850 px-2.5 py-1 text-[11px] text-slate-300 transition-colors hover:border-blue-500/60 hover:text-white disabled:opacity-50"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3.5 overflow-y-auto px-3.5 py-3.5 text-xs leading-relaxed">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex items-end gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600/30 to-violet-600/30 text-blue-300 ring-1 ring-blue-500/30">
                      <Bot className="h-3.5 w-3.5" />
                    </div>
                  )}

                  <div
                    className={`group relative max-w-[82%] rounded-2xl px-3.5 py-2.5 ${
                      isUser
                        ? 'rounded-br-sm bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-md shadow-blue-950/50'
                        : 'rounded-bl-sm border border-slate-800/90 bg-navy-850/95 text-slate-200'
                    }`}
                  >
                    <MessageContent text={msg.text} />

                    <div
                      className={`mt-1.5 flex items-center gap-2 text-[10px] ${
                        isUser ? 'justify-end text-blue-200/80' : 'justify-between text-slate-500'
                      }`}
                    >
                      <span>{msg.timestamp}</span>
                      {!isUser && (
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.text)}
                          aria-label="Copy response"
                          className="inline-flex items-center gap-1 rounded px-1 py-0.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-200"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-400" />
                              <span className="text-emerald-400">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {isUser && (
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-slate-300 ring-1 ring-slate-700">
                      <User className="h-3.5 w-3.5" />
                    </div>
                  )}
                </div>
              );
            })}

            {loading && (
              <div className="flex items-end gap-2">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600/30 to-violet-600/30 text-blue-300 ring-1 ring-blue-500/30">
                  <Bot className="h-3.5 w-3.5" />
                </div>
                <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-slate-800 bg-navy-850 px-3.5 py-2.5 text-slate-400">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-400 [animation-delay:-0.2s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-400 [animation-delay:-0.1s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-400" />
                  <span className="ml-1 text-[11px]">
                    {status.configured ? 'Asking Gemini...' : 'Thinking...'}
                  </span>
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-red-300"
              >
                {error}
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Input Composer */}
          <form onSubmit={handleSubmit} className="border-t border-slate-800/90 bg-navy-850/90 p-3">
            <div className="flex items-center gap-2 rounded-xl border border-slate-700/80 bg-navy-950/90 px-2.5 py-1.5 focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500/30">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask how DeployGuard works..."
                aria-label="Ask DeployGuard AI Guide"
                maxLength={1000}
                className="flex-1 bg-transparent px-1 py-1 text-xs text-slate-100 placeholder-slate-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-sm transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="mt-1.5 flex items-center justify-between px-1 text-[10px] text-slate-500">
              <span>Enter to send • Esc to close</span>
              {input.length > 0 && <span>{input.length}/1000</span>}
            </div>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Toggle DeployGuard AI Guide"
        className="group inline-flex items-center gap-2.5 rounded-full border border-blue-400/40 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xl shadow-blue-950/80 transition-all hover:scale-[1.03] hover:brightness-110"
      >
        <span className="relative flex h-5 w-5 items-center justify-center">
          <Bot className="h-4.5 w-4.5" />
          <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-indigo-600" />
        </span>
        <span>{open ? 'Close Guide' : 'Ask DeployGuard AI'}</span>
      </button>
    </div>
  );
}
