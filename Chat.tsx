"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { type Conv, type Msg, MODELS, load, save, uid } from "@/lib/store";

const fresh = (): Conv => ({ id: uid(), title: "New chat", msgs: [], t: Date.now() });

function Dots() {
  return (
    <span className="inline-flex items-center gap-1 py-1" role="status" aria-label="ULTRON is thinking">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-ember motion-reduce:animate-none"
          style={{ animationDelay: `${i * 0.2}s` }}
        />
      ))}
    </span>
  );
}

export default function Chat({ initial, onConsumed }: { initial: string; onConsumed: () => void }) {
  const [convs, setConvs] = useState<Conv[]>([]);
  const [active, setActive] = useState("");
  const [ready, setReady] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [list, setList] = useState(false);
  const [copied, setCopied] = useState(-1);
  const abort = useRef<AbortController | null>(null);
  const bottom = useRef<HTMLDivElement>(null);

  // Load saved chats once (browser only).
  useEffect(() => {
    const saved = load<Conv[]>("ultron.convs", []);
    const all = saved.length ? saved : [fresh()];
    const a = load<string>("ultron.active", "");
    setConvs(all);
    setActive(all.some((c) => c.id === a) ? a : all[0].id);
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) {
      save("ultron.convs", convs);
      save("ultron.active", active);
    }
  }, [convs, active, ready]);

  const cur = convs.find((c) => c.id === active);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [cur?.msgs]);

  // A question typed on the Home screen arrives here.
  useEffect(() => {
    if (initial && ready) {
      if (busy) setText(initial);
      else send(initial);
      onConsumed();
    }
  }, [initial, ready]);

  function setMsgs(id: string, msgs: Msg[]) {
    setConvs((cs) =>
      cs.map((c) =>
        c.id === id
          ? {
              ...c,
              msgs,
              t: Date.now(),
              title: msgs.length === 0 ? "New chat" : c.title === "New chat" ? msgs[0].text.slice(0, 40) : c.title,
            }
          : c,
      ),
    );
  }

  async function send(raw: string) {
    const q = raw.trim();
    if (!q || busy || !cur) return;
    const id = cur.id;
    const before = cur.msgs;
    const base: Msg[] = [...before, { role: "user", text: q }];
    setMsgs(id, [...base, { role: "assistant", text: "" }]);
    setText("");
    setError("");
    setBusy(true);
    const ac = new AbortController();
    abort.current = ac;
    let acc = "";
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json", "x-access-code": encodeURIComponent(load("ultron.code", "")) },
        body: JSON.stringify({
          messages: base,
          model: load("ultron.model", MODELS[0].id),
          lang: load("ultron.lang", "auto"),
        }),
        signal: ac.signal,
      });
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || `Request failed (${res.status})`);
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true });
        setMsgs(id, [...base, { role: "assistant", text: acc }]);
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError((e as Error).message || "Something went wrong.");
    } finally {
      if (!acc) {
        // Nothing came back: undo this turn and give the text back to the box.
        setMsgs(id, before);
        setText(q);
      }
      setBusy(false);
      abort.current = null;
    }
  }

  function newChat() {
    if (busy) return;
    if (cur && cur.msgs.length === 0) {
      setList(false);
      return;
    }
    const c = fresh();
    setConvs([c, ...convs].slice(0, 30));
    setActive(c.id);
    setList(false);
    setError("");
  }

  function clear() {
    if (!cur || busy || cur.msgs.length === 0) return;
    if (confirm("Clear all messages in this chat?")) {
      setMsgs(cur.id, []);
      setError("");
    }
  }

  function remove(id: string) {
    if (busy || !confirm("Delete this chat?")) return;
    const rest = convs.filter((c) => c.id !== id);
    const next = rest.length ? rest : [fresh()];
    setConvs(next);
    if (id === active) setActive(next[0].id);
  }

  async function copy(i: number, t: string) {
    try {
      await navigator.clipboard.writeText(t);
      setCopied(i);
      setTimeout(() => setCopied(-1), 1500);
    } catch {
      setError("This browser blocked copying.");
    }
  }

  if (!cur) return null;
  const last = cur.msgs.length - 1;

  return (
    <div className="relative flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-white/10 px-3 py-2">
        <div className="min-w-0 flex-1 truncate text-sm text-silver">{cur.title}</div>
        <button className="btn btn-ghost" onClick={() => setList(!list)}>History</button>
        <button className="btn btn-ghost" onClick={newChat} disabled={busy}>New</button>
        <button className="btn btn-ghost" onClick={clear} disabled={busy || cur.msgs.length === 0}>Clear</button>
      </div>

      {list && (
        <div className="panel absolute inset-x-3 top-12 z-10 max-h-72 overflow-y-auto p-1 shadow-xl">
          {convs.map((c) => (
            <div key={c.id} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${c.id === active ? "bg-ember/15" : ""}`}>
              <button
                className="min-w-0 flex-1 truncate py-1 text-left text-sm"
                disabled={busy}
                onClick={() => {
                  setActive(c.id);
                  setList(false);
                  setError("");
                }}
              >
                {c.title}
              </button>
              <button className="btn btn-ghost" disabled={busy} onClick={() => remove(c.id)}>Delete</button>
            </div>
          ))}
        </div>
      )}

      <div className="flex-1 space-y-4 overflow-y-auto px-3 py-4">
        {cur.msgs.length === 0 && (
          <div className="mx-auto mt-10 max-w-sm text-center text-sm text-mute">
            Ask ULTRON anything in Hindi or English. Chats are saved on this device only.
          </div>
        )}
        {cur.msgs.map((m, i) => (
          <div key={i} className={m.role === "user" ? "flex justify-end" : "flex flex-col items-start"}>
            <div
              className={`max-w-[90%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                m.role === "user" ? "bg-ember/20 ring-1 ring-ember/40" : "panel"
              }`}
            >
              {m.text || (busy && i === last ? <Dots /> : null)}
            </div>
            {m.role === "assistant" && m.text && !(busy && i === last) && (
              <button className="mt-1 px-1 text-xs text-mute hover:text-silver" onClick={() => copy(i, m.text)}>
                {copied === i ? "Copied" : "Copy"}
              </button>
            )}
          </div>
        ))}
        {error && (
          <div role="alert" className="rounded-lg border border-ember/60 bg-ember/10 px-3 py-2 text-sm text-red-200">
            {error}
          </div>
        )}
        <div ref={bottom} />
      </div>

      <form
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          send(text);
        }}
        className="flex items-end gap-2 border-t border-white/10 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        <textarea
          value={text}
          rows={2}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send(text);
            }
          }}
          placeholder="Message ULTRON…"
          aria-label="Message ULTRON"
          className="field max-h-40 min-h-[2.75rem] flex-1 resize-none"
        />
        {busy ? (
          <button type="button" className="btn" onClick={() => abort.current?.abort()}>Stop</button>
        ) : (
          <button className="btn" disabled={!text.trim()}>Send</button>
        )}
      </form>
    </div>
  );
}
