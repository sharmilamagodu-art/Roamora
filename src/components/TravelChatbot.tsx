import { FormEvent, useEffect, useRef, useState } from 'react';
import { BookOpen, Loader2, MessageSquare, RotateCcw, Send, Sparkles, X } from 'lucide-react';

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  source?: 'gemini' | 'catalogue';
}

const CHAT_MODELS = [
  { id: 'gemini-4-hydrogen', label: 'Hydrogen (Default)' },
  { id: 'gemini-3.1-flash-lite', label: 'Flash Lite (Fast)' },
  { id: 'gemini-4-neon', label: 'Neon (Complex)' },
  { id: 'gemini-4-carbon', label: 'Carbon (Deep Reasoning)' },
];

const STARTER_PROMPTS = [
  'Suggest a quiet 3-day hillside trip in South India.',
  'What should I know before planning Fulidhoo, Maldives?',
  'Compare Dzükou Valley and Tirthan Valley for trekking.',
];

export function TravelChatbot() {
  const [open, setOpen] = useState(false);
  const [model, setModel] = useState('gemini-4-hydrogen');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fallbackNotice, setFallbackNotice] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'model',
      text: 'Welcome to ROAMORA. Ask me about our 30 local, national, and international destinations, best travel seasons, regional dishes, meal plans, or custom itineraries.',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, loading]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const updated: ChatMessage[] = [...messages, { role: 'user', text: trimmed }];
    setMessages(updated);
    setInput('');
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          messages: updated.slice(1).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = (await res.json()) as {
        text?: string;
        error?: string;
        source?: 'gemini' | 'catalogue';
        notice?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Could not reach ROAMORA concierge.');
      if (data.source === 'catalogue' && data.notice) {
        setFallbackNotice(data.notice);
      } else if (data.source === 'gemini') {
        setFallbackNotice('');
      }
      setMessages((prev) => [
        ...prev,
        { role: 'model', text: data.text || '', source: data.source },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected error.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleReset = () => {
    setError('');
    setFallbackNotice('');
    setMessages([
      {
        role: 'model',
        text: 'Conversation cleared. How can I help plan your next ROAMORA journey?',
      },
    ]);
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {open ? (
        <section
          aria-label="ROAMORA Travel Concierge chat"
          className="w-[calc(100vw-2.5rem)] sm:w-[400px] h-[560px] max-h-[82vh] flex flex-col rounded-2xl bg-white dark:bg-[#15221F] border border-[#153C35]/18 dark:border-white/15 shadow-2xl overflow-hidden"
        >
          <div className="px-4 py-3 bg-[#153C35] dark:bg-[#091210] text-white flex items-center justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <h2 className="font-display text-base font-semibold text-white truncate">
                ROAMORA Concierge
              </h2>
              <select
                aria-label="Select Gemini model"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="mt-0.5 text-[11px] bg-white/10 text-[#D8C7A7] rounded px-1.5 py-0.5 border border-white/15 focus:outline-none cursor-pointer"
              >
                {CHAT_MODELS.map((m) => (
                  <option key={m.id} value={m.id} className="bg-[#153C35] text-white">
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleReset}
                aria-label="Reset conversation"
                title="Reset conversation"
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-white/75 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close travel concierge"
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-white/75 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {fallbackNotice && (
            <div className="px-3.5 py-2 bg-[#D8C7A7]/35 dark:bg-[#D8C7A7]/12 border-b border-[#D8C7A7]/60 dark:border-white/10 text-[11px] text-[#153C35] dark:text-[#D8C7A7] flex items-center gap-2 shrink-0">
              <BookOpen className="w-3.5 h-3.5 text-[#D98254] shrink-0" aria-hidden="true" />
              <span className="leading-snug">{fallbackNotice}</span>
            </div>
          )}

          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F7F5EF] dark:bg-[#0E1715]"
          >
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#153C35] text-white'
                      : 'bg-white dark:bg-[#15221F] text-[#202522] dark:text-[#EEF1ED] border border-[#153C35]/10 dark:border-white/10'
                  }`}
                >
                  {msg.text}
                </div>
                {msg.role === 'model' && msg.source && (
                  <span className="mt-1 px-1 text-[10px] text-[#202522]/55 dark:text-[#EEF1ED]/55 inline-flex items-center gap-1">
                    {msg.source === 'gemini' ? (
                      <>
                        <Sparkles className="w-2.5 h-2.5 text-[#D98254]" aria-hidden="true" />
                        Gemini Live
                      </>
                    ) : (
                      <>
                        <BookOpen className="w-2.5 h-2.5 text-[#D98254]" aria-hidden="true" />
                        Verified Catalogue Mode
                      </>
                    )}
                  </span>
                )}
              </div>
            ))}

            {messages.length === 1 && !loading && (
              <div className="pt-2 space-y-1.5">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="w-full text-left text-xs px-3 py-2 rounded-lg bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 text-[#153C35] dark:text-[#D8C7A7] hover:border-[#D98254] transition-colors cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {loading && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs bg-white dark:bg-[#15221F] text-[#202522]/70 dark:text-[#EEF1ED]/70 border border-[#153C35]/10 dark:border-white/10">
                  <Loader2
                    className="w-3.5 h-3.5 animate-spin text-[#D98254]"
                    aria-hidden="true"
                  />
                  <span>Thinking...</span>
                </div>
              </div>
            )}

            {error && (
              <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5] bg-[#991B1B]/10 dark:bg-[#991B1B]/25 px-3 py-2 rounded-lg">
                {error}
              </p>
            )}
          </div>

          <form
            onSubmit={handleSubmit}
            className="p-3 bg-white dark:bg-[#15221F] border-t border-[#153C35]/12 dark:border-white/10 flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about destinations, seasons..."
              className="flex-1 min-w-0 px-3 py-2 text-sm rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/15 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED] placeholder:text-[#202522]/45 dark:placeholder:text-[#EEF1ED]/45"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="w-10 h-10 inline-flex items-center justify-center rounded-lg bg-[#D98254] text-white hover:bg-[#C57044] disabled:opacity-50 shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open ROAMORA Travel Concierge"
          className="inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-[#153C35] dark:bg-[#D98254] text-white shadow-xl hover:bg-[#0F2C27] dark:hover:bg-[#C57044] transition-colors border border-white/15 cursor-pointer"
        >
          <MessageSquare className="w-4 h-4" aria-hidden="true" />
          <span className="text-sm font-medium whitespace-nowrap">Ask Concierge</span>
        </button>
      )}
    </div>
  );
}
