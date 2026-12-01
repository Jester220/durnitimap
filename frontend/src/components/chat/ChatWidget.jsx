// Floating AI assistant: official office info from the database, places from OpenStreetMap, nearest office, optional web.
import { useEffect, useRef, useState } from "react";
import { apiFetch } from "../../api/client";
import "./chat.css";
import { NearestCard, PlaceCard, ServiceCard, WebList } from "./Cards";
import { ChatIcon, CloseIcon, ExpandIcon, MicIcon, PinIcon, SendIcon, ShrinkIcon, SparkIcon, TrashIcon } from "./Icons";
import Markdown from "./Markdown";

const SR = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

const TILES = [
  { icon: "৳", title: "Fees", q: "What is the passport fee?" },
  { icon: "✓", title: "Documents", q: "What documents are needed for land mutation?" },
  { icon: "⏱", title: "Time", q: "ড্রাইভিং লাইসেন্স কতদিন লাগে?" },
  { icon: "📍", title: "Find an office", q: "Where is the Savar Upazila Land Office?" },
];

function ModeTag({ m }) {
  const text = m.mode === "ai+web" ? "AI answer - includes web results (unverified)" : m.mode === "ai" ? "AI answer from DurnitiMap data" : m.services?.length ? "From DurnitiMap official data" : "";
  return text ? <p className="text-[10px] uppercase tracking-wide text-stone-400 font-semibold px-1">{text}</p> : null;
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [wide, setWide] = useState(false);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [listening, setListening] = useState(false);
  const [voiceLang, setVoiceLang] = useState("bn-BD");
  const endRef = useRef(null);
  const inputRef = useRef(null);
  const recRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: "smooth", block: "end" });
  }, [messages, busy, open]);

  useEffect(() => {
    if (!open) return undefined;
    inputRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function send(question, extra = {}) {
    const q = question.trim();
    if (!q || busy) return;
    setError("");
    setText("");
    const history = messages.slice(-8).map((m) => ({ role: m.role, content: m.text }));
    const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
    const last_service_ids = (lastAssistant?.services || []).map((s) => s.service_id);
    setMessages((m) => [...m, { role: "user", text: q }]);
    setBusy(true);
    try {
      const d = await apiFetch("/chat", { method: "POST", body: { message: q, history, last_service_ids, ...extra } });
      setMessages((m) => [...m, { role: "assistant", text: d.reply, ...d }]);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function shareLocation(question = "Nearest office to me") {
    if (!navigator.geolocation) {
      setError("Your browser cannot share location.");
      return;
    }
    setError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => send(question, { location: { lat: pos.coords.latitude, lng: pos.coords.longitude } }),
      () => setError("Location permission was denied. You can still type a place name."),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  }

  function toggleMic() {
    if (!SR) return;
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const rec = new SR();
    rec.lang = voiceLang;
    rec.interimResults = true;
    rec.onresult = (e) => setText(Array.from(e.results).map((r) => r[0].transcript).join(""));
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    rec.start();
    setListening(true);
  }

  const lastBot = [...messages].reverse().find((m) => m.role === "assistant");
  const chips = busy ? [] : lastBot?.suggestions || [];

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="chat-launcher fixed bottom-5 right-5 z-[2000] flex items-center gap-2 rounded-full bg-gradient-to-br from-[#0b3d2e] to-[#0f766e] text-white pl-4 pr-5 py-3 shadow-[0_12px_30px_-8px_rgba(11,61,46,.6)] hover:scale-105 transition-transform font-semibold"
        aria-label="Open the DurnitiMap assistant"
      >
        <ChatIcon size={22} />
        <span className="hidden sm:inline">Ask AI</span>
      </button>
    );
  }

  const size = wide
    ? "sm:w-[min(960px,calc(100vw-2rem))] sm:h-[calc(100vh-2rem)]"
    : "sm:w-[410px] sm:h-[min(680px,calc(100vh-2rem))]";

  return (
    <section
      role="dialog"
      aria-label="DurnitiMap assistant"
      className={`chat-panel fixed z-[2000] inset-0 sm:inset-auto sm:bottom-4 sm:right-4 ${size} flex flex-col bg-white sm:rounded-3xl overflow-hidden border border-stone-200 shadow-[0_24px_70px_-20px_rgba(11,61,46,.55)]`}
    >
      <header className="relative flex items-center gap-3 px-4 py-3 text-white bg-gradient-to-br from-[#0b3d2e] via-[#0e5a47] to-[#0f766e]">
        <span className="grid place-items-center w-10 h-10 rounded-2xl bg-white/15 backdrop-blur"><SparkIcon size={22} /></span>
        <div className="flex-1 min-w-0">
          <p className="font-display font-bold leading-tight">DurnitiMap Assistant</p>
          <p className="text-xs text-white/80 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-300" />Online · fees, documents, places</p>
        </div>
        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <button className="p-2 rounded-xl hover:bg-white/15" onClick={() => { setMessages([]); setError(""); }} aria-label="Clear conversation" title="Clear"><TrashIcon /></button>
          )}
          <button className="hidden sm:block p-2 rounded-xl hover:bg-white/15" onClick={() => setWide((w) => !w)} aria-label={wide ? "Make smaller" : "Make larger"} title={wide ? "Smaller" : "Larger"}>
            {wide ? <ShrinkIcon /> : <ExpandIcon />}
          </button>
          <button className="p-2 rounded-xl hover:bg-white/15" onClick={() => setOpen(false)} aria-label="Close chat"><CloseIcon /></button>
        </div>
      </header>

      <div className="chat-scroll flex-1 overflow-y-auto bg-gradient-to-b from-stone-50 to-white px-3 py-4 space-y-4 text-sm" aria-live="polite">
        {messages.length === 0 && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-white border border-stone-200 p-4 shadow-sm space-y-1">
              <p className="font-display text-lg font-bold text-[#0b3d2e]">Hello! How can I help?</p>
              <p className="text-stone-600">Ask in English or Bangla. I use official data from DurnitiMap, and I can find office locations from the map.</p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {TILES.map((t) => (
                <button key={t.title} onClick={() => send(t.q)} className="text-left rounded-2xl border border-stone-200 bg-white p-3 shadow-sm hover:border-teal-400 hover:-translate-y-0.5 transition-all">
                  <span className="text-lg">{t.icon}</span>
                  <p className="font-semibold mt-1">{t.title}</p>
                  <p className="text-xs text-stone-500 line-clamp-2">{t.q}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="chat-msg flex justify-end">
              <p className="max-w-[85%] rounded-2xl rounded-br-md bg-gradient-to-br from-[#0b3d2e] to-[#0f766e] text-white px-3.5 py-2 shadow-sm">{m.text}</p>
            </div>
          ) : (
            <div key={i} className="chat-msg flex gap-2 items-start">
              <span className="grid place-items-center w-8 h-8 rounded-xl bg-teal-50 text-teal-700 shrink-0"><SparkIcon size={16} /></span>
              <div className="min-w-0 flex-1 space-y-2">
                <div className="rounded-2xl rounded-tl-md bg-white border border-stone-200 px-3.5 py-2.5 shadow-sm text-stone-800"><Markdown text={m.text} /></div>
                {(m.nearest || []).map((o, k) => <NearestCard key={o.office_id} o={o} rank={k + 1} />)}
                {(m.services || []).map((s) => <ServiceCard key={s.service_id} s={s} stat={m.stats?.[s.service_id]} />)}
                {(m.places || []).map((p, k) => <PlaceCard key={`${p.latitude}-${p.longitude}`} p={p} first={k === 0} />)}
                {m.web?.length > 0 && <WebList web={m.web} />}
                {m.ask_location && (
                  <button onClick={() => shareLocation()} className="inline-flex items-center gap-2 rounded-full bg-teal-600 text-white px-4 py-2 font-semibold shadow hover:bg-teal-700"><PinIcon size={16} />Share my location</button>
                )}
                <ModeTag m={m} />
              </div>
            </div>
          )
        )}

        {busy && (
          <div className="chat-msg flex gap-2 items-center">
            <span className="grid place-items-center w-8 h-8 rounded-xl bg-teal-50 text-teal-700"><SparkIcon size={16} /></span>
            <div className="rounded-2xl rounded-tl-md bg-white border border-stone-200 px-4 py-3 flex gap-1.5" aria-label="Assistant is typing"><i className="chat-dot" /><i className="chat-dot" /><i className="chat-dot" /></div>
          </div>
        )}
        {error && <div className="rounded-xl border border-red-200 bg-red-50 text-red-700 px-3 py-2 text-xs font-semibold">{error}</div>}
        <div ref={endRef} />
      </div>

      <div className="border-t border-stone-200 bg-white px-3 pt-2 pb-3 space-y-2">
        <div className="chat-chips flex gap-2 overflow-x-auto pb-0.5">
          <button onClick={() => shareLocation()} disabled={busy} className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 px-3 py-1.5 text-xs font-semibold hover:bg-teal-100 disabled:opacity-50">
            <PinIcon size={14} />Near me
          </button>
          {chips.map((c) => (
            <button key={c} onClick={() => send(c)} className="shrink-0 rounded-full border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-700 hover:border-teal-400 hover:bg-white">{c}</button>
          ))}
        </div>
        <form
          className="flex items-center gap-2 rounded-full border border-stone-300 bg-stone-50 pl-4 pr-1.5 py-1.5 focus-within:border-teal-600 focus-within:bg-white focus-within:ring-4 focus-within:ring-teal-600/15 transition"
          onSubmit={(e) => { e.preventDefault(); send(text); }}
        >
          <input ref={inputRef} className="flex-1 bg-transparent outline-none text-sm py-1.5" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask about any office..." maxLength={500} aria-label="Your question" />
          {SR && (
            <>
              <button type="button" onClick={() => setVoiceLang((l) => (l === "bn-BD" ? "en-US" : "bn-BD"))} className="text-[11px] font-bold text-stone-500 hover:text-teal-700 px-1" aria-label="Switch voice language" title="Voice language">{voiceLang === "bn-BD" ? "বাং" : "EN"}</button>
              <button type="button" onClick={toggleMic} className={`grid place-items-center w-9 h-9 rounded-full ${listening ? "chat-mic-on bg-red-500 text-white" : "text-stone-500 hover:bg-stone-200"}`} aria-label={listening ? "Stop listening" : "Speak your question"}><MicIcon /></button>
            </>
          )}
          <button disabled={busy || !text.trim()} className="grid place-items-center w-9 h-9 rounded-full bg-gradient-to-br from-[#0b3d2e] to-[#0f766e] text-white disabled:opacity-40" aria-label="Send"><SendIcon size={16} /></button>
        </form>
        <p className="text-[10px] text-stone-400 text-center">Answers can be wrong or outdated. Always confirm with the office. Reports are not discussed here.</p>
      </div>
    </section>
  );
}
