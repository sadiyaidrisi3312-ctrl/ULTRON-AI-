"use client";

import { useEffect, useRef, useState } from "react";
import { MODELS, load } from "@/lib/store";

type SpeechResult = { transcript: string };
type SpeechEvent = { results: ArrayLike<ArrayLike<SpeechResult>> };
type Recognition = {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((event: SpeechEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void;
};
type RecognitionCtor = new () => Recognition;
type SpeechWindow = Window & {
  SpeechRecognition?: RecognitionCtor;
  webkitSpeechRecognition?: RecognitionCtor;
};

export default function VoiceAssistant() {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [heard, setHeard] = useState("");
  const [answer, setAnswer] = useState("नमस्ते! माइक दबाकर ULTRON से बात करें।");
  const [error, setError] = useState("");
  const [speak, setSpeak] = useState(true);
  const recognition = useRef<Recognition | null>(null);

  useEffect(() => {
    const w = window as SpeechWindow;
    setSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition) && "speechSynthesis" in window);
    return () => {
      recognition.current?.stop();
      window.speechSynthesis?.cancel();
    };
  }, []);

  function stopListening() {
    recognition.current?.stop();
    setListening(false);
  }

  function startListening() {
    const w = window as SpeechWindow;
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      setError("इस ब्राउज़र में आवाज़ पहचान उपलब्ध नहीं है। Chrome में खोलकर देखें।");
      return;
    }
    setError("");
    setHeard("");
    const rec = new Ctor();
    rec.lang = load("ultron.lang", "auto") === "en" ? "en-IN" : "hi-IN";
    rec.continuous = false;
    rec.interimResults = true;
    rec.onresult = (event) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) transcript += event.results[i][0].transcript;
      setHeard(transcript);
    };
    rec.onerror = (event) => {
      setError(event.error === "not-allowed" ? "माइक की अनुमति नहीं मिली। Chrome की Site settings में Microphone Allow करें।" : `आवाज़ पहचान में समस्या: ${event.error}`);
      setListening(false);
    };
    rec.onend = () => setListening(false);
    recognition.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setError("माइक शुरू नहीं हो पाया। दोबारा कोशिश करें।");
      setListening(false);
    }
  }

  async function ask(question: string) {
    const q = question.trim();
    if (!q || busy) return;
    stopListening();
    setBusy(true);
    setError("");
    setHeard(q);
    setAnswer("ULTRON सोच रहा है…");
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-access-code": encodeURIComponent(load("ultron.code", "")),
        },
        body: JSON.stringify({
          messages: [{ role: "user", text: q }],
          model: load("ultron.model", MODELS[0].id),
          lang: load("ultron.lang", "auto"),
        }),
      });
      if (!response.ok || !response.body) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || `Request failed (${response.status})`);
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let result = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        result += decoder.decode(value, { stream: true });
        setAnswer(result);
      }
      if (!result.trim()) throw new Error("जवाब खाली मिला।");
      if (speak && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(result);
        utterance.lang = /[\u0900-\u097F]/.test(result) ? "hi-IN" : "en-IN";
        utterance.rate = 1;
        window.speechSynthesis.speak(utterance);
      }
    } catch (e) {
      const message = (e as Error).message || "कनेक्शन में समस्या।";
      setError(message);
      setAnswer("जवाब नहीं मिल पाया।");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto flex max-w-xl flex-col gap-4 p-4">
      <div>
        <h2 className="text-lg font-semibold text-white">ULTRON Voice Assistant</h2>
        <p className="mt-1 text-sm text-mute">बोलकर सवाल पूछें और ULTRON का जवाब सुनें।</p>
      </div>
      <div className="panel glow flex flex-col items-center gap-4 p-6 text-center">
        <div className={`core ${listening ? "scale-110" : ""}`} aria-hidden="true">
          <i className="r1" /><i className="r2" /><i className="r3" /><b />
        </div>
        <p className="text-sm text-silver" aria-live="polite">
          {listening ? "सुन रहा हूँ… अब बोलिए" : busy ? "जवाब तैयार हो रहा है…" : "बात शुरू करने के लिए माइक दबाएँ"}
        </p>
        <button className="btn min-w-36" onClick={listening ? stopListening : startListening} disabled={!supported || busy}>
          {listening ? "सुनना बंद करें" : "🎙️ बोलना शुरू करें"}
        </button>
        <label className="flex items-center gap-2 text-sm text-silver">
          <input type="checkbox" checked={speak} onChange={(e) => setSpeak(e.target.checked)} className="accent-[#ff2a3d]" />
          जवाब आवाज़ में सुनाएँ
        </label>
        {!supported && <p className="text-xs text-ember">आपके ब्राउज़र में Speech Recognition सपोर्ट नहीं मिला। Android Chrome में HTTPS वेबसाइट खोलें।</p>}
      </div>
      {heard && <div className="panel p-3"><p className="text-xs text-mute">आपने कहा</p><p className="mt-1 text-sm text-white">{heard}</p><button className="mt-2 text-xs text-ember" onClick={() => ask(heard)} disabled={busy}>इस सवाल को भेजें</button></div>}
      <div className="panel min-h-28 p-4">
        <p className="mb-2 text-xs text-mute">ULTRON का जवाब</p>
        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-silver">{answer}</p>
      </div>
      {error && <p role="alert" className="rounded-lg border border-ember/60 bg-ember/10 p-3 text-sm text-red-200">{error}</p>}
      <p className="text-xs leading-relaxed text-mute">ज़रूरी: यह आवाज़ सुविधा तभी काम करती है जब वेबसाइट खुली हो और माइक की अनुमति मिली हो। स्क्रीन बंद होने, Chrome बंद होने या बैकग्राउंड में लगातार “Hey ULTRON” सुनने की गारंटी नहीं है। आवाज़ पहचान की उपलब्धता डिवाइस और ब्राउज़र पर निर्भर करती है।</p>
    </section>
  );
}
