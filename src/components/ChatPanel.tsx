import { useRef, useState, type FormEvent } from 'react';
import { Send, Wrench, MessageSquare } from 'lucide-react';
import type { ChatApiResponse, ToolCallTrace } from '../../shared/types.ts';
import { parseApiJsonResponse } from '../utils/chatResponse.ts';

export interface UiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  toolsUsed?: ToolCallTrace[];
  isError?: boolean;
}

const SUGGESTED_QUESTIONS = [
  '¿Qué distritos de Loreto concentran más alumnos sin internet y qué opción conviene evaluar?',
  '¿Cuántos colegios sin internet de Loreto no tienen electricidad?',
  '¿Cuántos colegios sin internet de Huancavelica tienen un nodo de fibra del Estado a 5 km o menos?',
];

interface ChatPanelProps {
  selectedRegion: string;
}

function formatToolArgs(args: Record<string, unknown>): string {
  const entries = Object.entries(args).filter(
    ([, v]) => v !== undefined && v !== null && String(v).trim() !== ''
  );
  if (entries.length === 0) return '';
  return entries.map(([k, v]) => `${k}: ${String(v)}`).join(', ');
}

export function ChatPanel({ selectedRegion }: ChatPanelProps) {
  const [messages, setMessages] = useState<UiChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || sending) return;

    const userMsg: UiChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextHistory = messages
      .filter((m) => !m.isError)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory,
          regionContext: selectedRegion,
        }),
      });

      const payload = await parseApiJsonResponse<Partial<ChatApiResponse>>(res);

      if (!payload.reply) {
        throw new Error('No se pudo obtener respuesta del asistente.');
      }

      const assistantMsg: UiChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: payload.reply,
        toolsUsed: payload.toolsUsed ?? [],
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const errText =
        err instanceof Error
          ? err.message
          : 'Error inesperado al consultar el asistente.';
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: errText,
          isError: true,
        },
      ]);
    } finally {
      setSending(false);
      setTimeout(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Suggested Questions Header */}
      <div className="p-4 border-b border-white/10 space-y-2.5 shrink-0">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
          <MessageSquare className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
          <span>Consultas sugeridas</span>
        </div>
        <div className="space-y-2">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={sending}
              onClick={() => void sendQuestion(q)}
              className="w-full text-left px-3 py-2 text-xs leading-relaxed text-slate-200 bg-slate-900/70 hover:bg-slate-800 border border-white/10 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Transcript */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="text-xs text-slate-400 leading-relaxed space-y-2 pt-2">
            <p className="text-slate-300 font-medium">
              Asistente de planificación territorial
            </p>
            <p>
              Pregunta por brechas de conectividad, distritos con más alumnos sin internet, escuelas sin electricidad o fichas por código local. Todas las cifras se calculan en el servidor a partir de los datos oficiales.
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={
                msg.role === 'user'
                  ? 'ml-6 bg-sky-500/15 border border-sky-400/25 rounded-lg p-3 text-sm text-slate-100'
                  : msg.isError
                    ? 'mr-2 bg-red-950/40 border border-red-500/30 rounded-lg p-3 text-xs text-red-200'
                    : 'mr-2 bg-slate-900/75 border border-white/10 rounded-lg p-3.5 text-sm text-slate-100 space-y-2.5'
              }
            >
              {msg.toolsUsed && msg.toolsUsed.length > 0 && (
                <div className="pb-2 border-b border-white/10 space-y-1">
                  {msg.toolsUsed.map((t, idx) => {
                    const argStr = formatToolArgs(t.args);
                    return (
                      <div
                        key={`${t.name}-${idx}`}
                        className="flex items-start gap-1.5 text-[11px] font-mono-tabular text-sky-300"
                      >
                        <Wrench className="w-3 h-3 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          Herramienta usada: {t.name}
                          {argStr ? ` (${argStr})` : ''}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              <p className="leading-relaxed whitespace-pre-line">{msg.text}</p>
            </div>
          ))
        )}

        {sending && (
          <div className="mr-2 bg-slate-900/60 border border-white/10 rounded-lg p-3 text-xs text-slate-300">
            Consultando herramientas oficiales del servidor...
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="p-3 border-t border-white/10 bg-[#0B111E] shrink-0"
      >
        <label htmlFor="chat-input" className="sr-only">
          Escribe una consulta sobre conectividad escolar
        </label>
        <div className="flex items-center gap-2">
          <input
            id="chat-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Pregunta por región, distrito o código..."
            disabled={sending}
            className="flex-1 min-w-0 bg-slate-900 border border-white/15 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-sky-500 text-slate-950 rounded-lg hover:bg-sky-400 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="Enviar consulta"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Consultar</span>
          </button>
        </div>
      </form>
    </div>
  );
}
