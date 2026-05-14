import React, { useEffect, useRef, useState } from "react";
import { onValue, ref, runTransaction, set, update } from "firebase/database";
import { Loader2, Mic } from "lucide-react";
import { db } from "../lib/firebase";
import { IframeEmbed } from "../components/IframeEmbed";

const ACCEPTED: Record<string, string[]> = {
  ع: ["عين", "ع"],
  ح: ["حاء", "ح"],
  خ: ["خاء", "خ"],
  غ: ["غين", "غ"],
  ق: ["قاف", "ق"],
  ص: ["صاد", "ص"],
};

function normalizeArabic(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[إأآا]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .trim()
    .toLowerCase();
}

function matches(recognized: string, target: string): boolean {
  const norm = normalizeArabic(recognized);
  const accepted = ACCEPTED[target] ?? [target];
  return accepted.some((a) => {
    const na = normalizeArabic(a);
    return norm === na || norm.includes(na);
  });
}

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

const PYTHON_CODE = `# Rafiq — Arabic Pronunciation Bridge
# Runs on laptop during the live demo
# Watches Firebase for current letter
# Listens via Google Speech Recognition (ar-SA + en-US)
# Sends "correct" or "wrong" back to Firebase
# ESP32 face reacts in real time
# Keyboard override: C = correct, W = wrong, Q = quit

FIREBASE_URL = "https://rafiq-2026-default-rtdb.firebaseio.com"

# Flow:
# 1. Poll /session/current for new letter
# 2. Speak letter name using pyttsx3
# 3. Listen via INMP441 mic (device_index=3, sample_rate=48000)
# 4. Send audio to Google Speech Recognition
# 5. Match against Arabic phoneme keywords
# 6. Write "correct" or "wrong" to /session/current/result
# 7. ESP32 reads result and animates face`;

function PythonBlock({ code }: { code: string }) {
  const lines = code.split("\n");
  return (
    <pre className="bg-[#05050f] border border-border rounded-xl p-6 overflow-x-auto font-mono text-sm leading-relaxed">
      <code>
        {lines.map((line, i) => {
          let className = "text-foreground";
          if (line.trim().startsWith("#")) {
            className = "text-muted-foreground italic";
          }
          // Highlight strings in gold
          const stringRegex = /"([^"]*)"/g;
          if (stringRegex.test(line) && !line.trim().startsWith("#")) {
            const parts = line.split(/("[^"]*")/g);
            return (
              <div key={i} className={className}>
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
            <div key={i} className={className}>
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
      <span className="text-primary text-4xl font-serif gold-glow">
        {score}
      </span>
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

export const TabLiveDemo: React.FC = () => {
  const [letter, setLetter] = useState<string>("");
  const [status, setStatus] = useState<string>("idle");
  const [result, setResult] = useState<string>("idle");
  const [score, setScore] = useState<Score>(null);

  useEffect(() => {
    const unsubs = [
      onValue(ref(db, "/session/current/letter"), (snap) =>
        setLetter(snap.val() ?? ""),
      ),
      onValue(ref(db, "/session/current/status"), (snap) =>
        setStatus(snap.val() ?? "idle"),
      ),
      onValue(ref(db, "/session/current/result"), (snap) =>
        setResult(snap.val() ?? "idle"),
      ),
      onValue(ref(db, "/session/score"), (snap) => setScore(snap.val())),
    ];
    return () => unsubs.forEach((u) => u());
  }, []);

  const simulateCorrect = () =>
    update(ref(db, "/session/current"), { result: "correct" });
  const simulateWrong = () =>
    update(ref(db, "/session/current"), { result: "wrong" });
  const startSession = () =>
    set(ref(db, "/session/current"), {
      letter: "ع",
      status: "listening",
      result: "pending",
    });
  const reset = () =>
    set(ref(db, "/session/current"), {
      letter: "",
      status: "idle",
      result: "idle",
    });

  // Browser speech recognition state
  const [listening, setListening] = useState(false);
  const [recognized, setRecognized] = useState<string>("");
  const [speechResult, setSpeechResult] = useState<"idle" | "pending" | "correct" | "wrong">("idle");
  const [speechError, setSpeechError] = useState<string>("");
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const supported =
    typeof window !== "undefined" &&
    !!(
      (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition
    );

  const startListening = () => {
    if (!supported) {
      setSpeechError("Browser does not support speech recognition. Use Chrome or Edge.");
      return;
    }
    setSpeechError("");
    setRecognized("");
    setSpeechResult("pending");

    const target = letter || "ع";
    update(ref(db, "/session/current"), {
      letter: target,
      status: "listening",
      result: "pending",
    });

    const Ctor =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike })
        .webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = "ar-SA";
    rec.continuous = false;
    rec.interimResults = false;

    rec.onresult = (e) => {
      const transcript = e.results[0]?.[0]?.transcript ?? "";
      setRecognized(transcript);
      const ok = matches(transcript, target);
      const newResult: "correct" | "wrong" = ok ? "correct" : "wrong";
      setSpeechResult(newResult);
      update(ref(db, "/session/current"), { result: newResult, status: "done" });
      if (ok) {
        runTransaction(ref(db, "/session/score"), (curr) => {
          if (curr === null || curr === undefined) return 1;
          if (typeof curr === "number") return curr + 1;
          if (typeof curr === "object") {
            return { ...curr, correct: (curr.correct ?? 0) + 1 };
          }
          return 1;
        });
      }
    };
    rec.onerror = (e) => {
      setSpeechError(`Speech recognition error: ${e.error}`);
      setSpeechResult("wrong");
      update(ref(db, "/session/current"), { result: "wrong", status: "done" });
    };
    rec.onend = () => {
      setListening(false);
    };

    recognitionRef.current = rec;
    setListening(true);
    try {
      rec.start();
    } catch (err) {
      setSpeechError(`Could not start: ${(err as Error).message}`);
      setListening(false);
    }
  };

  const statusColor =
    status === "listening"
      ? "text-amber-400"
      : status === "done"
        ? "text-emerald-400"
        : "text-muted-foreground";

  return (
    <div className="max-w-6xl mx-auto space-y-16 pb-20">
      {/* Section A — Wokwi */}
      <section className="space-y-4">
        <h3 className="text-2xl font-serif text-primary">
          ESP32 Simulation — running live on Wokwi
        </h3>
        <IframeEmbed
          src="https://wokwi.com/projects/463626809744230401"
          className="h-[500px]"
          title="Wokwi ESP32 simulation"
        />
        <p className="text-sm text-muted-foreground italic">
          Press the button to start a session. The face reacts based on Firebase
          results.
        </p>
      </section>

      {/* Section B — Browser Speech Recognition */}
      <section className="space-y-4">
        <h3 className="text-2xl font-serif text-primary">
          Browser Speech Recognition Demo
        </h3>
        <div className="bg-card border border-border rounded-xl p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-[#05050f] border border-border rounded-lg p-5">
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-3">
                Target letter
              </div>
              <div
                className="arabic-font text-6xl text-primary gold-glow text-center"
                dir="rtl"
                data-testid="speech-target"
              >
                {letter || "ع"}
              </div>
            </div>
            <div className="bg-[#05050f] border border-border rounded-lg p-5">
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-3">
                Recognized
              </div>
              <div
                className="arabic-font text-3xl text-foreground text-center min-h-[3rem]"
                dir="rtl"
                data-testid="speech-recognized"
              >
                {recognized || <span className="text-muted-foreground text-xl">—</span>}
              </div>
            </div>
            <div className="bg-[#05050f] border border-border rounded-lg p-5">
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-3">
                Result
              </div>
              <div className="text-3xl font-serif text-center" data-testid="speech-result">
                {speechResult === "correct" && (
                  <span className="text-emerald-400">✅ correct</span>
                )}
                {speechResult === "wrong" && (
                  <span className="text-rose-400">❌ wrong</span>
                )}
                {speechResult === "pending" && (
                  <span className="inline-flex items-center gap-2 text-amber-400 text-xl">
                    <Loader2 className="w-5 h-5 animate-spin" /> pending
                  </span>
                )}
                {speechResult === "idle" && (
                  <span className="text-muted-foreground text-xl">idle</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center gap-3">
            <button
              onClick={startListening}
              disabled={listening}
              className="px-8 py-3 rounded-lg bg-primary text-primary-foreground hover:brightness-110 transition-all font-medium shadow-[0_0_20px_rgba(212,175,55,0.3)] disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center gap-2"
              data-testid="button-start-listening"
            >
              {listening ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" /> Listening…
                </>
              ) : (
                <>
                  <Mic className="w-5 h-5" /> Start Listening
                </>
              )}
            </button>
            {speechError && (
              <div
                className="text-sm text-rose-400 text-center max-w-xl"
                data-testid="speech-error"
              >
                {speechError}
              </div>
            )}
            <p className="text-xs text-muted-foreground italic">
              Use Chrome or Edge for best speech recognition support.
            </p>
          </div>
        </div>
      </section>

      {/* Section C — Python (real hardware bridge reference) */}
      <section className="space-y-4">
        <h3 className="text-2xl font-serif text-primary">
          Python Bridge Script — real hardware/laptop version
        </h3>
        <p className="text-sm text-muted-foreground">
          On the live device, a Python script on the presenter's laptop captures audio
          from the INMP441 microphone and sends it to Google Speech Recognition. The
          browser demo above is the equivalent flow for in-app audiences.
        </p>
        <PythonBlock code={PYTHON_CODE} />
      </section>

      {/* Section C — Firebase */}
      <section className="space-y-6">
        <h3 className="text-2xl font-serif text-primary">
          Firebase Realtime Database — live session data
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-card border border-border rounded-xl p-6 card-hover-lift">
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-3">
              Current letter
            </div>
            <div
              className="arabic-font text-6xl text-primary gold-glow text-center"
              dir="rtl"
              data-testid="firebase-letter"
            >
              {letter || "—"}
            </div>
          </div>

          <div className="bg-card border border-border rounded-xl p-6 card-hover-lift">
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-3">
              Status
            </div>
            <div
              className={`text-2xl font-serif ${statusColor}`}
              data-testid="firebase-status"
            >
              {status}
            </div>
          </div>

          <div className="bg-card border border-border rounded-xl p-6 card-hover-lift">
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-3">
              Result
            </div>
            <div
              className="text-3xl font-serif"
              data-testid="firebase-result"
            >
              {result === "correct" && (
                <span className="text-emerald-400">✅ correct</span>
              )}
              {result === "wrong" && (
                <span className="text-rose-400">❌ wrong</span>
              )}
              {result === "pending" && (
                <span className="flex items-center gap-2 text-amber-400 text-xl">
                  <Loader2 className="w-5 h-5 animate-spin" /> pending
                </span>
              )}
              {result !== "correct" &&
                result !== "wrong" &&
                result !== "pending" && (
                  <span className="text-muted-foreground text-xl">{result}</span>
                )}
            </div>
          </div>

          <div className="bg-card border border-border rounded-xl p-6 card-hover-lift">
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-3">
              Score
            </div>
            <div data-testid="firebase-score">
              <ScoreDisplay score={score} />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 justify-center pt-4">
          <button
            onClick={simulateCorrect}
            className="px-6 py-3 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25 transition-colors font-medium"
            data-testid="button-simulate-correct"
          >
            Simulate Correct ✅
          </button>
          <button
            onClick={simulateWrong}
            className="px-6 py-3 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 hover:bg-rose-500/25 transition-colors font-medium"
            data-testid="button-simulate-wrong"
          >
            Simulate Wrong ❌
          </button>
          <button
            onClick={startSession}
            className="px-6 py-3 rounded-lg bg-primary text-primary-foreground hover:brightness-110 transition-all font-medium shadow-[0_0_20px_rgba(212,175,55,0.3)]"
            data-testid="button-start-session"
          >
            Start Session
          </button>
          <button
            onClick={reset}
            className="px-6 py-3 rounded-lg bg-secondary border border-border text-foreground hover:bg-secondary/70 transition-colors font-medium"
            data-testid="button-reset"
          >
            Reset
          </button>
        </div>
      </section>
    </div>
  );
};
