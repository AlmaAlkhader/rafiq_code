import React, { useEffect, useState } from "react";
import { onValue, ref, set, update } from "firebase/database";
import { Loader2 } from "lucide-react";
import { db } from "../lib/firebase";
import { IframeEmbed } from "../components/IframeEmbed";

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

      {/* Section B — Python */}
      <section className="space-y-4">
        <h3 className="text-2xl font-serif text-primary">
          Python Bridge Script — runs on laptop during demo
        </h3>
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
