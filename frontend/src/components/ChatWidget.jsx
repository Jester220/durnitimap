// Floating chatbot: answers questions about official office information from the database.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../api/client";

const SUGGESTIONS = [
  "What is the passport fee?",
  "What documents are needed for land mutation?",
  "ড্রাইভিং লাইসেন্স কতদিন লাগে?",
];

const money = (n) => `৳ ${Number(n).toLocaleString("en-US")}`;

function SourceCard({ s }) {
  return (
    <div className="border-2 border-ink rounded-md bg-white p-2 text-xs space-y-1">
      <p className="font-semibold">{s.service_name}</p>
      <p className="text-stone-600">{s.office_name}</p>
      <p>
        <span className="badge-official">Official</span>{" "}
        {s.official_fee !== null && <b>{money(s.official_fee)}</b>}
        {s.processing_days !== null && <> · {s.processing_days} days</>}
      </p>
      {s.required_documents.length > 0 && (
        <details>
          <summary className="cursor-pointer font-semibold">Required documents</summary>
          <ul className="list-disc ml-4 mt-1">
            {s.required_documents.map((d, i) => <li key={i}>{d}</li>)}
          </ul>
        </details>
      )}
      <Link to={`/offices/${s.office_id}`} className="underline font-semibold">View office page</Link>
    </div>
  );
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: "smooth", block: "end" });
  }, [messages, busy, open]);

  async function send(question) {
    const q = question.trim();
    if (!q || busy) return;
    setError("");
    setText("");
    const history = messages.slice(-6).map((m) => ({ role: m.role, content: m.text }));
    setMessages((m) => [...m, { role: "user", text: q }]);
    setBusy(true);
    try {
      const d = await apiFetch("/chat", { method: "POST", body: { message: q, history } });
      setMessages((m) => [...m, { role: "assistant", text: d.reply, sources: d.sources }]);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-5 right-5 z-[2000] btn btn-primary shadow-[4px_4px_0_0_var(--color-signal)]"
        aria-label="Open the office information assistant"
      >
        Ask about offices
      </button>
    );
  }

  return (
    <section
      className="fixed bottom-5 right-5 z-[2000] w-[calc(100vw-2.5rem)] max-w-md bg-paper border-2 border-ink rounded-md shadow-[6px_6px_0_0_var(--color-forest)] flex flex-col"
      style={{ height: "min(620px, calc(100vh - 2.5rem))" }}
      aria-label="Office information assistant"
    >
      <header className="flex items-center justify-between bg-forest text-paper px-4 py-2 rounded-t-[4px]">
        <div>
          <p className="font-display font-bold leading-tight">DurnitiMap Assistant</p>
          <p className="text-xs opacity-80">Official fees, documents and times</p>
        </div>
        <div className="flex gap-2">
          {messages.length > 0 && (
            <button className="text-xs underline" onClick={() => { setMessages([]); setError(""); }}>Clear</button>
          )}
          <button className="font-bold text-lg leading-none" onClick={() => setOpen(false)} aria-label="Close chat">×</button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-3 space-y-3 text-sm" aria-live="polite">
        {messages.length === 0 && (
          <div className="space-y-2">
            <p>Ask me about a public service in English or Bangla. I answer only from the official information in DurnitiMap.</p>
            <div className="flex flex-col gap-2">
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => send(s)} className="btn btn-light btn-sm text-left justify-start">{s}</button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
            <div className={`max-w-[92%] space-y-2 ${m.role === "user" ? "bg-forest text-paper" : "bg-white border-2 border-ink"} rounded-md px-3 py-2`}>
              <p className="whitespace-pre-line">{m.text}</p>
              {m.sources && m.sources.length > 0 && (
                <div className="space-y-2 text-ink">
                  {m.sources.map((s) => <SourceCard key={s.service_id} s={s} />)}
                </div>
              )}
            </div>
          </div>
        ))}

        {busy && <p className="text-stone-600">Looking it up...</p>}
        {error && <div className="alert-error">{error}</div>}
        <div ref={endRef} />
      </div>

      <form
        className="border-t-2 border-ink p-2 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          send(text);
        }}
      >
        <input
          className="input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type your question"
          maxLength={500}
          aria-label="Your question"
        />
        <button className="btn btn-primary" disabled={busy || !text.trim()}>Send</button>
      </form>
      <p className="px-3 pb-2 text-[11px] text-stone-600">
        Information can change. Confirm with the office. This assistant does not know about individual reports.
      </p>
    </section>
  );
}
