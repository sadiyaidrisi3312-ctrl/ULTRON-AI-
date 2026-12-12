"use client";

import { type FormEvent, useEffect, useState } from "react";
import Chat from "./Chat";
import Settings from "./Settings";
import VoiceAssistant from "./VoiceAssistant";
import { type Status, type Task, load, save, uid } from "@/lib/store";

type Id = "home" | "chat" | "voice" | "vision" | "search" | "memory" | "agents" | "tasks" | "phone" | "settings" | "profile";
type Item = { id: Id; label: string; phase?: number; note?: string };

// Sections with a phase number are not built yet. They say so instead of faking it.
const NAV: Item[] = [
  { id: "home", label: "Home" },
  { id: "chat", label: "AI Chat" },
  { id: "voice", label: "Voice Assistant" },
  { id: "vision", label: "AI Vision", phase: 5, note: "Upload or capture a photo and ask Gemini questions about it." },
  { id: "search", label: "Web Search", phase: 6, note: "Real search results with source titles and links. This needs a search API to be configured, and results will never be faked." },
  { id: "memory", label: "Memory", phase: 4, note: "Memories you approve, stored privately per user in Firebase Firestore. Needs Firebase login first." },
  { id: "agents", label: "AI Agents", phase: 6, note: "Research, YouTube, Business, Writing, Productivity and Personal Assistant agents. Anything that sends, buys or deletes will ask you first." },
  { id: "tasks", label: "My Tasks" },
  { id: "phone", label: "Phone Tools", phase: 7, note: "Open links and apps, copy and share. A website cannot control Android itself; only links, sharing and features the browser allows will work." },
  { id: "settings", label: "Settings" },
  { id: "profile", label: "Profile", phase: 4, note: "Sign up, log in, reset your password and manage your account with Firebase Authentication." },
];

function NavList({ view, go }: { view: Id; go: (id: Id) => void }) {
  return (
    <nav className="flex flex-col gap-1 p-2" aria-label="Sections">
      {NAV.map((n) => (
        <button
          key={n.id}
          onClick={() => go(n.id)}
          aria-current={view === n.id ? "page" : undefined}
          className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${
            view === n.id ? "bg-ember/15 text-white ring-1 ring-ember/50" : "text-silver hover:bg-white/5"
          }`}
        >
          <span>{n.label}</span>
          {n.phase && <span className="text-xs text-mute">Phase {n.phase}</span>}
        </button>
      ))}
    </nav>
  );
}

function Soon({ item }: { item: Item }) {
  return (
    <div className="mx-auto max-w-xl p-4">
      <div className="panel glow p-5">
        <h2 className="text-lg font-semibold text-white">{item.label}</h2>
        <p className="mt-1 text-sm text-ember">Not built yet. Planned for Phase {item.phase}.</p>
        <p className="mt-3 text-sm leading-relaxed text-silver">{item.note}</p>
      </div>
    </div>
  );
}

function Tasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [ready, setReady] = useState(false);
  const [text, setText] = useState("");

  useEffect(() => {
    setTasks(load<Task[]>("ultron.tasks", []));
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) save("ultron.tasks", tasks);
  }, [tasks, ready]);

  function add(e: FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    setTasks([{ id: uid(), text: t, done: false }, ...tasks]);
    setText("");
  }

  return (
    <div className="mx-auto max-w-xl p-4">
      <h2 className="mb-3 text-lg font-semibold text-white">My Tasks</h2>
      <form onSubmit={add} className="mb-4 flex gap-2">
        <input className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a task…" aria-label="New task" />
        <button className="btn" disabled={!text.trim()}>Add</button>
      </form>
      {ready && tasks.length === 0 && <p className="text-sm text-mute">No tasks yet. Tasks are saved on this device only.</p>}
      <ul className="space-y-2">
        {tasks.map((t) => (
          <li key={t.id} className="panel flex items-center gap-3 px-3 py-2.5">
            <input
              type="checkbox"
              checked={t.done}
              onChange={() => setTasks(tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)))}
              className="h-5 w-5 accent-[#ff2a3d]"
              aria-label={`Done: ${t.text}`}
            />
            <span className={`min-w-0 flex-1 break-words text-sm ${t.done ? "text-mute line-through" : ""}`}>{t.text}</span>
            <button className="btn btn-ghost" onClick={() => setTasks(tasks.filter((x) => x.id !== t.id))}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Dashboard() {
  const [view, setView] = useState<Id>("home");
  const [menu, setMenu] = useState(false);
  const [online, setOnline] = useState(true);
  const [status, setStatus] = useState<Status | null | undefined>(undefined);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState("");

  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => setStatus(null));
  }, []);

  const go = (id: Id) => {
    setView(id);
    setMenu(false);
  };
  const item = NAV.find((n) => n.id === view) as Item;

  function ask(e: FormEvent) {
    e.preventDefault();
    const q = draft.trim();
    if (!q) return;
    setPending(q);
    setDraft("");
    go("chat");
  }

  const brain: [string, string] =
    status === undefined
      ? ["Checking…", "bg-yellow-500"]
      : status === null
        ? ["Server unreachable", "bg-red-500"]
        : status.keyConfigured
          ? ["API key set", "bg-green-500"]
          : ["API key missing", "bg-red-500"];
  const cards: [string, string, string][] = [
    ["Voice assistant", "Ready to test", "bg-green-500"],
    ["AI brain", brain[0], brain[1]],
    ["Memory", "Not connected (Phase 4)", "bg-zinc-500"],
    ["Internet", online ? "Online" : "Offline", online ? "bg-green-500" : "bg-red-500"],
  ];

  return (
    <div className="flex h-dvh">
      <aside className="panel hidden w-60 shrink-0 overflow-y-auto rounded-none border-y-0 border-l-0 md:block">
        <NavList view={view} go={go} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2 border-b border-white/10 px-3 py-2.5">
          <button className="btn btn-ghost md:hidden" onClick={() => setMenu(true)} aria-label="Open menu">Menu</button>
          <div className="min-w-0 flex-1 leading-tight">
            <div className="truncate text-base font-extrabold tracking-[0.18em] text-silver">
              ULTRON <span className="text-ember">AI</span>
            </div>
            <div className="truncate text-[11px] text-mute">Think. Analyze. Execute.</div>
          </div>
          <span className="flex items-center gap-1.5 text-xs text-silver">
            <span className={`inline-block h-2 w-2 rounded-full ${online ? "bg-green-500" : "bg-red-500"}`} />
            <span className="hidden sm:inline">{online ? "Online" : "Offline"}</span>
          </span>
          <button className="btn btn-ghost hidden sm:inline-block" onClick={() => go("profile")}>Profile</button>
          <button className="btn btn-ghost hidden sm:inline-block" onClick={() => go("settings")}>Settings</button>
        </header>

        <main className={`min-h-0 flex-1 ${view === "chat" ? "overflow-hidden" : "overflow-y-auto"}`}>
          {/* Chat stays mounted so a reply keeps streaming while you look elsewhere. */}
          <div className={view === "chat" ? "h-full" : "hidden"}>
            <Chat initial={pending} onConsumed={() => setPending("")} />
          </div>

          {view === "home" && (
            <section className="mx-auto flex max-w-2xl flex-col items-center gap-6 px-4 py-6">
              <div className="core" aria-hidden="true">
                <i className="r1" />
                <i className="r2" />
                <i className="r3" />
                <b />
              </div>
              <div className="text-center">
                <h1 className="text-xl font-semibold text-white">Think. Analyze. Execute.</h1>
                <p className="mt-1 text-sm text-mute">Ask anything, in Hindi or English.</p>
              </div>
              <form onSubmit={ask} className="flex w-full gap-2">
                <input className="field" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ask ULTRON…" aria-label="Ask ULTRON" />
                <button className="btn" disabled={!draft.trim()}>Send</button>
              </form>
              <button
                onClick={() => go("voice")}
                aria-label="Voice assistant, coming in Phase 3"
                className="grid h-20 w-20 place-items-center rounded-full border border-ember/60 bg-ember/10 shadow-[0_0_28px_rgba(255,42,61,0.3)] hover:bg-ember/20"
              >
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="text-ember">
                  <rect x="9" y="3" width="6" height="11" rx="3" />
                  <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
                </svg>
              </button>
              <p className="-mt-4 text-xs text-mute">Voice arrives in Phase 3</p>
              <div className="grid w-full grid-cols-2 gap-3">
                {cards.map(([label, value, dot]) => (
                  <div key={label} className="panel p-3">
                    <div className="text-xs text-mute">{label}</div>
                    <div className="mt-1 flex items-center gap-2 text-sm text-silver">
                      <span className={`inline-block h-2 w-2 shrink-0 rounded-full ${dot}`} />
                      <span className="min-w-0 break-words">{value}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
          {view === "voice" && <VoiceAssistant />}
          {view === "tasks" && <Tasks />}
          {view === "settings" && <Settings status={status} />}
          {item.note && <Soon item={item} />}
        </main>
      </div>

      {menu && (
        <div className="fixed inset-0 z-40 md:hidden" onClick={() => setMenu(false)}>
          <div className="absolute inset-0 bg-black/70" />
          <aside className="panel absolute inset-y-0 left-0 w-72 max-w-[85%] overflow-y-auto rounded-none" onClick={(e) => e.stopPropagation()}>
            <button className="btn btn-ghost m-2" onClick={() => setMenu(false)}>Close</button>
            <NavList view={view} go={go} />
          </aside>
        </div>
      )}
    </div>
  );
}
