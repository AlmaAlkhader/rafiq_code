import React, { useEffect, useState } from "react";
import { onValue, ref, set, update } from "firebase/database";
import { Loader2, Mic } from "lucide-react";
import { db } from "../lib/firebase";
import { IframeEmbed } from "../components/IframeEmbed";
import { BuiltInHardwareDemo } from "../components/BuiltInHardwareDemo";

const PYTHON_CODE = `# Rafiq — Arabic Pronunciation Bridge (real laptop/hardware version)
# Watches Firebase for the current letter
# Listens via INMP441 mic (device_index=3, sample_rate=48000)
# Sends audio to Google Speech Recognition (ar-SA + en-US)
# Writes "correct" or "wrong" back to Firebase
# ESP32 face reacts in real time
# Keyboard override: C = correct, W = wrong, Q = quit

FIREBASE_URL = "https://rafiq-2026-default-rtdb.firebaseio.com"`;

function PythonBlock({ code }: { code: string }) {
  const lines = code.split("\n");
  return (
    <pre className="bg-[#05050f] border border-border rounded-xl p-6 overflow-x-auto font-mono text-sm leading-relaxed">
      <code>
        {lines.map((line, i) => {
          const isComment = line.trim().startsWith("#");
          if (!isComment && /"([^"]*)"/.test(line)) {
            const parts = line.split(/("[^"]*")/g);
            return (
              <div key={i} className="text-foreground">
                {parts.map((p, j) =>
                  p.startsWith('"') && p.endsWith('"') ? (
                    <span key={j} className="text-primary">
                      {p}
                    </span>
                  ) : (
                    <span key={j}>{p}</span>
                  ),
                )}
              </div>
            );
          }
          return (
            <div
              key={i}
              className={isComment ? "text-muted-foreground italic" : "text-foreground"}
            >
              {line || "\u00A0"}
            </div>
          );
        })}
      </code>
    </pre>
  );
}

type Score = { correct?: number; wrong?: number } | number | null;

function ScoreDisplay({ score }: { score: Score }) {
  if (score === null || score === undefined) {
    return <span className="text-muted-foreground text-2xl">—</span>;
  }
  if (typeof score === "number") {
    return (
      <span className="text-primary text-4xl font-serif gold-glow">{score}</span>
    );
  }
  const c = score.correct ?? 0;
  const w = score.wrong ?? 0;
  return (
    <div className="flex items-baseline gap-3">
      <span className="text-emerald-400 text-3xl font-serif">{c}</span>
      <span className="text-muted-foreground text-xs">/</span>
      <span className="text-rose-400 text-3xl font-serif">{w}</span>
      <span className="text-muted-foreground text-xs uppercase tracking-wider ml-2">
        ✓ / ✗
      </span>
    </div>
  );
}

function Collapsible({
  title,
  subtitle,
  children,
  defaultOpen = false,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details
      className="bg-card border border-border rounded-xl overflow-hidden group"
      open={defaultOpen}
    >
      <summary className="cursor-pointer px-6 py-4 list-none flex items-center justify-between gap-4 hover:bg-secondary/40 transition-colors">
        <div>
          <div className="text-lg font-serif text-primary">{title}</div>
          {subtitle && (
            <div className="text-xs text-muted-foreground mt-1">{subtitle}</div>
          )}
        </div>
        <div className="text-primary/60 text-xl group-open:rotate-90 transition-transform">
          ›
        </div>
      </summary>
      <div className="px-6 pb-6 pt-2 space-y-4">{children}</div>
    </details>
  );
}

// ---------- Firebase debug panel (cards + simulate buttons) ----------

function FirebaseDebugPanel() {
  const [letter, setLetter] = useState<string>("");
  const [status, setStatus] = useState<string>("idle");
  const [result, setResult] = useState<string>("idle");
  const [score, setScore] = useState<Score>(null);

  useEffect(() => {
    const unsubs = [
      onValue(ref(db, "/session/current/letter"), (s) =>
        setLetter(s.val() ?? ""),
      ),
      onValue(ref(db, "/session/current/status"), (s) =>
        setStatus(s.val() ?? "idle"),
      ),
      onValue(ref(db, "/session/current/result"), (s) =>
        setResult(s.val() ?? "idle"),
      ),
      onValue(ref(db, "/session/score"), (s) => setScore(s.val())),
    ];
    return () => unsubs.forEach((u) => u());
  }, []);

  const simulateCorrect = () =>
    update(ref(db, "/session/current"), { result: "correct" });
  const simulateWrong = () =>
    update(ref(db, "/session/current"), { result: "wrong" });
  const reset = () => {
    set(ref(db, "/session/current"), null);
    set(ref(db, "/session/results"), null);
    set(ref(db, "/session/summary"), null);
    set(ref(db, "/session/score"), 0);
  };

  const statusColor =
    status === "listening"
      ? "text-amber-400"
      : status === "done" || status === "completed"
        ? "text-emerald-400"
        : "text-muted-foreground";

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-[#05050f] border border-border rounded-xl p-4">
          <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">
            Current letter
          </div>
          <div
            className="arabic-font text-5xl text-primary gold-glow text-center"
            dir="rtl"
            data-testid="firebase-letter"
          >
            {letter || "—"}
          </div>
        </div>
        <div className="bg-[#05050f] border border-border rounded-xl p-4">
          <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">
            Status
          </div>
          <div className={`text-xl font-serif ${statusColor}`} data-testid="firebase-status">
            {status}
          </div>
        </div>
        <div className="bg-[#05050f] border border-border rounded-xl p-4">
          <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">
            Result
          </div>
          <div className="text-2xl font-serif" data-testid="firebase-result">
            {result === "correct" && <span className="text-emerald-400">✅ correct</span>}
            {result === "wrong" && <span className="text-rose-400">❌ wrong</span>}
            {result === "pending" && (
              <span className="flex items-center gap-2 text-amber-400 text-base">
                <Loader2 className="w-4 h-4 animate-spin" /> pending
              </span>
            )}
            {result !== "correct" && result !== "wrong" && result !== "pending" && (
              <span className="text-muted-foreground text-base">{result}</span>
            )}
          </div>
        </div>
        <div className="bg-[#05050f] border border-border rounded-xl p-4">
          <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">
            Score
          </div>
          <div data-testid="firebase-score">
            <ScoreDisplay score={score} />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 justify-center">
        <button
          onClick={simulateCorrect}
          className="px-4 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25 transition-colors text-sm"
          data-testid="button-simulate-correct"
        >
          Simulate Correct ✅
        </button>
        <button
          onClick={simulateWrong}
          className="px-4 py-2 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 hover:bg-rose-500/25 transition-colors text-sm"
          data-testid="button-simulate-wrong"
        >
          Simulate Wrong ❌
        </button>
        <button
          onClick={reset}
          className="px-4 py-2 rounded-lg bg-secondary border border-border text-foreground hover:bg-secondary/70 transition-colors text-sm"
          data-testid="button-reset"
        >
          Reset
        </button>
      </div>
    </div>
  );
}

// ---------- Mic Debug Test (Arabic + English bare transcription) ----------

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives?: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

type MicAttempt = {
  n: number;
  lang: "ar-SA" | "en-US";
  text: string;
  status: "listening" | "success" | "error";
  errorMsg?: string;
  at: number;
};

const MIC_ERROR_MESSAGES: Record<string, string> = {
  "no-speech": "No speech detected. Try speaking closer to the microphone.",
  "audio-capture": "No microphone found. Check your device.",
  "not-allowed": "Microphone access blocked. Allow it in your browser settings.",
  network: "Network error reaching the speech service.",
};

function MicDebugTest() {
  const [attempts, setAttempts] = useState<MicAttempt[]>([]);
  const [activeLang, setActiveLang] = useState<"ar-SA" | "en-US" | null>(null);

  const supported =
    typeof window !== "undefined" &&
    !!(
      (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition
    );

  const start = (lang: "ar-SA" | "en-US") => {
    if (!supported) {
      const n = attempts.length + 1;
      setAttempts((a) => [
        {
          n,
          lang,
          text: "",
          status: "error",
          errorMsg: "Browser does not support speech recognition. Use Chrome or Edge.",
          at: Date.now(),
        },
        ...a,
      ]);
      update(ref(db, "/session/micTest"), {
        status: "unsupported",
        lastUpdated: Date.now(),
      });
      return;
    }
    if (activeLang) return;

    const Ctor =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike })
        .webkitSpeechRecognition;
    if (!Ctor) return;

    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = false;
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    const n = attempts.length + 1;
    const at = Date.now();
    setAttempts((a) => [{ n, lang, text: "", status: "listening", at }, ...a]);
    setActiveLang(lang);
    update(ref(db, "/session/micTest"), {
      status: "listening",
      lastLanguage: lang,
      lastUpdated: at,
    });

    rec.onresult = (e) => {
      const transcript = e.results[0]?.[0]?.transcript ?? "";
      setAttempts((a) =>
        a.map((x) =>
          x.n === n && x.at === at ? { ...x, text: transcript, status: "success" } : x,
        ),
      );
      const updates: Record<string, unknown> = {
        status: "success",
        lastLanguage: lang,
        lastUpdated: Date.now(),
      };
      if (lang === "ar-SA") updates.arabicResult = transcript;
      else updates.englishResult = transcript;
      update(ref(db, "/session/micTest"), updates);
    };
    rec.onerror = (e) => {
      const msg = MIC_ERROR_MESSAGES[e.error] ?? `Error: ${e.error}`;
      setAttempts((a) =>
        a.map((x) =>
          x.n === n && x.at === at ? { ...x, status: "error", errorMsg: msg } : x,
        ),
      );
      update(ref(db, "/session/micTest"), {
        status: `error:${e.error}`,
        lastUpdated: Date.now(),
      });
    };
    rec.onend = () => {
      setActiveLang(null);
      setAttempts((a) =>
        a.map((x) =>
          x.n === n && x.at === at && x.status === "listening"
            ? {
                ...x,
                status: "error",
                errorMsg: "No speech detected. Try again.",
              }
            : x,
        ),
      );
    };

    try {
      rec.start();
    } catch (err) {
      setAttempts((a) =>
        a.map((x) =>
          x.n === n && x.at === at
            ? { ...x, status: "error", errorMsg: (err as Error).message }
            : x,
        ),
      );
      setActiveLang(null);
    }
  };

  const clearResults = () => setAttempts([]);

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Raw browser speech recognition transcripts (no scoring) — useful for
        debugging what Google hears. The unified Live Toy Demo above uses this same
        Web Speech API but adds pronunciation matching.
      </p>
      <div className="flex flex-wrap gap-2 items-center">
        <span className="text-xs uppercase tracking-wider text-muted-foreground">
          Try saying:
        </span>
        {["عين", "حاء", "خاء", "غين", "قاف", "صاد"].map((w) => (
          <span
            key={w}
            className="arabic-font text-xl text-primary px-3 py-1 rounded-md bg-[#05050f] border border-primary/20"
            dir="rtl"
          >
            {w}
          </span>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => start("ar-SA")}
          disabled={activeLang !== null}
          className="px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:brightness-110 transition-all text-sm disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center gap-2"
          data-testid="button-mictest-arabic"
        >
          {activeLang === "ar-SA" ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Listening (Arabic)…
            </>
          ) : (
            <>
              <Mic className="w-4 h-4" /> Start Arabic Test
            </>
          )}
        </button>
        <button
          onClick={() => start("en-US")}
          disabled={activeLang !== null}
          className="px-4 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25 transition-colors text-sm disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center gap-2"
          data-testid="button-mictest-english"
        >
          {activeLang === "en-US" ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Listening (English)…
            </>
          ) : (
            <>
              <Mic className="w-4 h-4" /> Start English Test
            </>
          )}
        </button>
        <button
          onClick={clearResults}
          className="px-4 py-2 rounded-lg bg-secondary border border-border text-foreground hover:bg-secondary/70 transition-colors text-sm"
          data-testid="button-mictest-clear"
        >
          Clear Results
        </button>
      </div>

      {attempts.length === 0 ? (
        <div className="text-sm text-muted-foreground italic py-4 text-center bg-[#05050f] rounded-lg border border-border">
          No attempts yet.
        </div>
      ) : (
        <ul className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {attempts.map((a) => (
            <li
              key={`${a.n}-${a.at}`}
              className="bg-[#05050f] border border-border rounded-lg p-3 flex items-center gap-3 text-sm"
              data-testid={`mictest-attempt-${a.n}`}
            >
              <span className="text-muted-foreground font-mono w-8 text-right">
                #{a.n}
              </span>
              <span
                className={`px-2 py-0.5 rounded text-xs font-medium ${
                  a.lang === "ar-SA"
                    ? "bg-primary/15 text-primary border border-primary/30"
                    : "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                }`}
              >
                {a.lang === "ar-SA" ? "Arabic ar-SA" : "English en-US"}
              </span>
              <span
                className={`flex-1 ${a.lang === "ar-SA" ? "arabic-font text-lg" : ""}`}
                dir={a.lang === "ar-SA" ? "rtl" : "ltr"}
              >
                {a.text || (
                  <span className="text-muted-foreground italic">
                    {a.errorMsg ?? "(no text yet)"}
                  </span>
                )}
              </span>
              <span
                className={`text-xs uppercase tracking-wider px-2 py-0.5 rounded ${
                  a.status === "success"
                    ? "text-emerald-400"
                    : a.status === "error"
                      ? "text-rose-400"
                      : "text-amber-400"
                }`}
              >
                {a.status}
              </span>
            </li>
          ))}
        </ul>
      )}

      <p className="text-xs text-muted-foreground italic">
        Use Chrome or Edge for best speech recognition support.
      </p>
    </div>
  );
}

// ---------- Main tab ----------

export const TabLiveDemo: React.FC = () => {
  return (
    <div className="max-w-7xl mx-auto space-y-10 pb-20">
      <header className="space-y-2">
        <h2 className="text-3xl md:text-4xl font-serif text-primary gold-glow">
          Embedded Toy Live Demo
        </h2>
        <p className="text-sm text-muted-foreground max-w-3xl">
          Wokwi simulates the ESP32 hardware. The Replit AI Bridge runs the speech
          recognition flow. Firebase connects both sides — the system is an embedded
          AI toy, not just a web app.
        </p>
      </header>

      {/* 1. Wokwi (visible, near the top) */}
      <section className="space-y-3">
        <h3 className="text-2xl font-serif text-primary">
          Live ESP32 Simulation — Wokwi
        </h3>
        <p className="text-sm text-muted-foreground">
          This is the ESP32 hardware simulation. If Wokwi takes time to build, use
          the integrated Replit demo below.
        </p>
        <IframeEmbed
          src="https://wokwi.com/projects/463626809744230401"
          className="h-[500px]"
          title="Wokwi ESP32 simulation"
        />
      </section>

      {/* 2 + 3. Integrated Replit demo + Live Session State */}
      <BuiltInHardwareDemo />

      {/* Developer / Backup Tools */}
      <section className="space-y-3">
        <h3 className="text-xl font-serif text-primary/80">
          Developer / Backup Tools
        </h3>
        <p className="text-sm text-muted-foreground">
          Manual overrides and debug helpers — not needed during the live demo.
        </p>
        <div className="space-y-3">
          <Collapsible
            title="Manual Firebase Controls"
            subtitle="Simulate Correct / Wrong / Start / Reset and raw Firebase debug cards."
          >
            <FirebaseDebugPanel />
          </Collapsible>

          <Collapsible
            title="Standalone Microphone Test"
            subtitle="Raw Web Speech API transcripts in Arabic and English."
          >
            <MicDebugTest />
          </Collapsible>

          <Collapsible
            title="Python Bridge Script — real hardware/laptop version"
            subtitle="Reference: how the on-stage hardware listens via INMP441 and Google STT."
          >
            <PythonBlock code={PYTHON_CODE} />
          </Collapsible>
        </div>
      </section>
    </div>
  );
};
