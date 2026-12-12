"use client";

import { useEffect, useState } from "react";
import { MODELS, type Status, load, save } from "@/lib/store";

export default function Settings({ status }: { status: Status | null | undefined }) {
  const [model, setModel] = useState(MODELS[0].id);
  const [lang, setLang] = useState("auto");
  const [code, setCode] = useState("");
  const [test, setTest] = useState("");

  useEffect(() => {
    setModel(load("ultron.model", MODELS[0].id));
    setLang(load("ultron.lang", "auto"));
    setCode(load("ultron.code", ""));
  }, []);

  function pick(key: string, v: string, set: (s: string) => void) {
    set(v);
    save(key, v);
  }

  async function run() {
    setTest("Testing…");
    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json", "x-access-code": encodeURIComponent(code) },
        body: JSON.stringify({ messages: [{ role: "user", text: "Reply with the single word OK." }], model, lang: "en" }),
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        setTest("Failed: " + (j.error ?? `HTTP ${r.status}`));
        return;
      }
      setTest("Connected. Gemini replied: " + (await r.text()).trim().slice(0, 40));
    } catch {
      setTest("Failed: network error.");
    }
  }

  const api =
    status === undefined
      ? "Checking…"
      : status === null
        ? "Cannot reach the server."
        : status.keyConfigured
          ? "API key is set on the server."
          : "API key is missing. Add GEMINI_API_KEY in Vercel, then redeploy.";

  return (
    <div className="mx-auto max-w-xl space-y-4 p-4">
      <h2 className="text-lg font-semibold text-white">Settings</h2>

      <section className="panel space-y-3 p-4">
        <h3 className="text-sm font-semibold text-white">AI connection</h3>
        <p className="text-sm text-silver">{api}</p>
        {status?.accessCodeRequired && <p className="text-sm text-silver">This site requires an access code.</p>}
        <label className="block text-sm text-silver">
          Model
          <select className="field mt-1" value={model} onChange={(e) => pick("ultron.model", e.target.value, setModel)}>
            {MODELS.map((m) => (
              <option key={m.id} value={m.id}>{m.label}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm text-silver">
          Access code
          <input
            type="password"
            autoComplete="off"
            className="field mt-1"
            value={code}
            onChange={(e) => pick("ultron.code", e.target.value, setCode)}
            placeholder="Same as ACCESS_CODE on the server"
          />
        </label>
        <button className="btn" onClick={run}>Test connection</button>
        {test && <p className="break-words text-sm text-silver" role="status">{test}</p>}
        <p className="text-xs text-mute">The Gemini API key is never shown here. It only exists on the server.</p>
      </section>

      <section className="panel space-y-3 p-4">
        <h3 className="text-sm font-semibold text-white">Language</h3>
        <label className="block text-sm text-silver">
          Reply language
          <select className="field mt-1" value={lang} onChange={(e) => pick("ultron.lang", e.target.value, setLang)}>
            <option value="auto">Match my message (Hindi / English)</option>
            <option value="hi">हिन्दी</option>
            <option value="en">English</option>
          </select>
        </label>
      </section>

      <section className="panel space-y-3 p-4">
        <h3 className="text-sm font-semibold text-white">Privacy</h3>
        <p className="text-sm text-silver">Chats, tasks and settings are stored in this browser only. Your messages are sent to Gemini to get a reply.</p>
        <button
          className="btn btn-ghost"
          onClick={() => {
            if (confirm("Delete all chats, tasks and settings stored on this device?")) {
              localStorage.clear();
              location.reload();
            }
          }}
        >
          Clear data on this device
        </button>
      </section>
    </div>
  );
}
