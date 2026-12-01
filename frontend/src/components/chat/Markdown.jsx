// Tiny safe renderer for the assistant's answers: **bold**, [text](https://link) and "- " lists. No raw HTML.
function inline(text, keyBase) {
  const out = [];
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;
  let last = 0;
  let m;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] !== undefined) out.push(<strong key={`${keyBase}-${i++}`}>{m[1]}</strong>);
    else out.push(<a key={`${keyBase}-${i++}`} href={m[3]} target="_blank" rel="noopener noreferrer" className="underline text-teal-700 font-medium">{m[2]}</a>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export default function Markdown({ text }) {
  const blocks = [];
  let list = null;
  String(text || "").split("\n").forEach((raw, idx) => {
    const item = raw.match(/^(\s*)[-*]\s+(.*)$/);
    if (item) {
      const level = item[1].length >= 2 ? 1 : 0;
      if (!list) {
        list = [];
        blocks.push({ type: "list", items: list });
      }
      if (level === 1 && list.length) list[list.length - 1].children.push(item[2]);
      else list.push({ text: item[2], children: [] });
    } else {
      list = null;
      if (raw.trim()) blocks.push({ type: "p", text: raw, idx });
    }
  });
  return (
    <div className="space-y-1.5 leading-relaxed">
      {blocks.map((b, i) =>
        b.type === "p" ? (
          <p key={i}>{inline(b.text, `p${i}`)}</p>
        ) : (
          <ul key={i} className="space-y-1">
            {b.items.map((it, j) => (
              <li key={j} className="flex gap-2">
                <span className="mt-2 w-1.5 h-1.5 rounded-full bg-teal-600 shrink-0" />
                <div className="min-w-0">
                  <span>{inline(it.text, `l${i}-${j}`)}</span>
                  {it.children.length > 0 && (
                    <ul className="mt-1 space-y-0.5 text-[13px] text-stone-600">
                      {it.children.map((c, k) => (
                        <li key={k} className="flex gap-1.5"><span aria-hidden>✓</span><span>{inline(c, `c${i}-${j}-${k}`)}</span></li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )
      )}
    </div>
  );
}
