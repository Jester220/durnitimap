import { useEffect, useState } from "react";
import { apiBlob } from "../api/client";

// Shows a protected proof photo (needs the login token, so it is loaded as a blob) with an optional remove button.
export default function EvidencePhoto({ id, index, onRemove }) {
  const [state, setState] = useState({ id: null, url: "", failed: false });

  useEffect(() => {
    let cancelled = false;
    let objectUrl = "";
    apiBlob(`/reports/evidence/${id}`)
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob);
        if (!cancelled) setState({ id, url: objectUrl, failed: false });
      })
      .catch(() => !cancelled && setState({ id, url: "", failed: true }));
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [id]);

  const ready = state.id === id;
  return (
    <div className="relative w-24 h-24 border-2 border-ink rounded-md overflow-hidden bg-stone-100 shrink-0">
      {ready && state.url && (
        <a href={state.url} target="_blank" rel="noopener noreferrer" aria-label={`Open proof photo ${index}`}>
          <img src={state.url} alt={`Proof photo ${index}`} className="w-full h-full object-cover" />
        </a>
      )}
      {ready && state.failed && <span className="absolute inset-0 grid place-items-center text-[11px] text-stone-500 text-center px-1">Photo unavailable</span>}
      {!ready && <span className="absolute inset-0 grid place-items-center text-[11px] text-stone-500">Loading</span>}
      {onRemove && (
        <button
          type="button"
          onClick={() => onRemove(id)}
          className="absolute top-1 right-1 bg-ink text-paper rounded-full w-6 h-6 text-sm font-bold leading-none cursor-pointer"
          aria-label={`Remove proof photo ${index}`}
        >
          ×
        </button>
      )}
    </div>
  );
}
