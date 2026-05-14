import React, { useEffect, useRef, useState } from "react";
import { onValue, ref, set, update } from "firebase/database";
import { Mic } from "lucide-react";
import { db } from "../lib/firebase";

type LetterKey = "ayn" | "kha" | "qaf" | "sad";

type LetterDef = {
  key: LetterKey;
  arabic: string;
  label: string;
  displayName: string;
  accepted: string[];
};

export const RAFIQ_LETTERS: LetterDef[] = [
  {
    key: "ayn",
    arabic: "ع",
    label: "AYN",
    displayName: "Ayn - ع",
    accepted: ["عين", "ع", "العين", "حرف عين", "عينه", "عين ا"],
  },
  {
    key: "kha",
    arabic: "خ",
    label: "KHA",
    displayName: "Kha - خ",
    accepted: ["خاء", "خ", "خا", "حرف خاء", "حرف خ"],
  },
  {
    key: "qaf",
    arabic: "ق",
    label: "QAF",
    displayName: "Qaf - ق",
    accepted: ["قاف", "ق", "القاف", "حرف قاف", "حرف ق"],
  },
  {
    key: "sad",
    arabic: "ص",
    label: "SAD",
    displayName: "Sad - ص",
    accepted: ["صاد", "ص", "الصاد", "حرف صاد", "حرف ص"],
  },
];

export function normalizeArabic(text: unknown): string {
  return String(text || "")
    .trim()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/ـ/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[^\u0600-\u06FFa-zA-Z]/g, "")
    .replace(/\s+/g, "");
}

export function checkPronunciation(letterKey: string, transcript: string): boolean {
  const def =
    RAFIQ_LETTERS.find((l) => l.key === letterKey) ||
    RAFIQ_LETTERS.find((l) => l.arabic === letterKey) ||
    RAFIQ_LETTERS.find((l) => l.label === letterKey);
  if (!def) return false;
  const normalized = normalizeArabic(transcript);
  return def.accepted.map(normalizeArabic).some((v) => v === normalized);
}

type EspState = "waiting" | "listening" | "correct" | "wrong" | "score";

type VoiceMode = "en" | "ar" | "off";

const MAX_ATTEMPTS_STORAGE_KEY = "rafiq:maxAttemptsPerLetter";
const MIN_MAX_ATTEMPTS = 1;
const MAX_MAX_ATTEMPTS = 5;
const DEFAULT_MAX_ATTEMPTS = 2;

function clampMaxAttempts(n: number): number {
  if (!Number.isFinite(n)) return DEFAULT_MAX_ATTEMPTS;
  return Math.min(MAX_MAX_ATTEMPTS, Math.max(MIN_MAX_ATTEMPTS, Math.round(n)));
}

function loadStoredMaxAttempts(): number {
  if (typeof window === "undefined") return DEFAULT_MAX_ATTEMPTS;
  try {
    const raw = window.localStorage.getItem(MAX_ATTEMPTS_STORAGE_KEY);
    if (raw === null) return DEFAULT_MAX_ATTEMPTS;
    const parsed = Number.parseInt(raw, 10);
    return clampMaxAttempts(parsed);
  } catch {
    return DEFAULT_MAX_ATTEMPTS;
  }
}

function speakFeedback(type: "correct" | "wrong", language: VoiceMode = "en") {
  if (language === "off") return;
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    console.warn("Speech synthesis is not supported in this browser.");
    return;
  }
  window.speechSynthesis.cancel();
  let lang = "en-US";
  let text = "";
  if (language === "ar") {
    lang = "ar-SA";
    text = type === "correct" ? "أحسنت" : "حاول مرة أخرى";
  } else {
    lang = "en-US";
    text = type === "correct" ? "Correct!" : "Try again!";
  }
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  utterance.rate = 0.9;
  utterance.pitch = 1.1;
  utterance.volume = 1;
  window.speechSynthesis.speak(utterance);
}

function pickThreeLetters(): LetterDef[] {
  const pool = [...RAFIQ_LETTERS];
  const out: LetterDef[] = [];
  for (let i = 0; i < 3; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}

function tierFor(score: number): string {
  if (score === 3) return "Amazing!";
  if (score === 2) return "Great job!";
  return "Keep going!";
}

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

type LetterOutcome = "correct" | "wrong" | "skipped";

type LetterResult = {
  letter: LetterDef;
  outcome: LetterOutcome;
};

type FaceProps = {
  state: EspState;
  letter: LetterDef | null;
  letterIndex: number;
  total: number;
  score: number;
  results: LetterResult[];
  skippedCount: number;
};

/**
 * The TFT overlay fits whatever box it's placed in (the black ILI9341 area
 * on the circuit image). Content is sized in % so it scales with the image.
 */
function TftOverlay({
  state,
  letter,
  letterIndex,
  total,
  score,
  results,
  skippedCount,
}: FaceProps) {
  return (
    <div
      className="w-full h-full flex flex-col items-center justify-between overflow-hidden"
      style={{
        background: "#fff8ec",
        color: "#2a1f00",
        fontFamily: "monospace",
        padding: "6%",
        boxShadow: "inset 0 0 12px rgba(212,175,55,0.18)",
      }}
      data-testid="tft-screen"
    >
      {state === "waiting" && (
        <>
          <div className="text-[11px] font-bold tracking-wider">Press to Start!</div>
          <NeutralFace />
          <div className="text-[10px] tracking-wider">Rafiq · Arabic Coach</div>
        </>
      )}

      {state === "listening" && letter && (
        <>
          <div className="text-[10px] font-bold tracking-wider">
            Letter {letterIndex + 1} / {total}
          </div>
          <ListeningFace />
          <div
            className="text-[34px] font-black leading-none"
            dir="rtl"
            style={{ color: "#a0791a" }}
          >
            {letter.arabic}
          </div>
          <div
            className="text-[14px] font-extrabold tracking-widest"
            style={{ color: "#a0791a" }}
          >
            {letter.label}
          </div>
          <div className="text-[8px] opacity-70">Press mic and speak</div>
        </>
      )}

      {state === "correct" && (
        <>
          <div className="text-[12px] font-extrabold" style={{ color: "#0a7a3a" }}>
            Correct!
          </div>
          <HappyFace />
          <div className="text-[10px] font-bold">
            {score}/{total}
          </div>
        </>
      )}

      {state === "wrong" && (
        <>
          <div className="text-[12px] font-extrabold" style={{ color: "#a01a1a" }}>
            Try again!
          </div>
          <SadFace />
          <div className="text-[10px] font-bold">
            {score}/{total}
          </div>
        </>
      )}

      {state === "score" && (
        <>
          <div className="text-[11px] font-extrabold">Well done!</div>
          <div
            className="text-[16px] font-black text-center leading-tight"
            style={{ color: "#a0791a" }}
          >
            Score
            <br />
            {score} / {total}
          </div>
          <div className="text-[9px]">{tierFor(score)}</div>
          <div className="flex gap-[4%] justify-center w-full" data-testid="tft-results">
            {results.map((r, i) => {
              const bg =
                r.outcome === "correct"
                  ? "#0a7a3a"
                  : r.outcome === "skipped"
                    ? "#8a7a4a"
                    : "#a01a1a";
              const icon =
                r.outcome === "correct" ? "★" : r.outcome === "skipped" ? "⊘" : "✗";
              return (
                <div
                  key={i}
                  className="flex flex-col items-center"
                  data-testid={`tft-result-${i}-${r.outcome}`}
                  style={{ opacity: r.outcome === "skipped" ? 0.7 : 1 }}
                >
                  <div
                    className="text-[12px] font-black leading-none"
                    dir="rtl"
                    style={{ color: bg }}
                  >
                    {r.letter.arabic}
                  </div>
                  <div
                    className="text-[10px] font-bold leading-none mt-[2px]"
                    style={{ color: bg }}
                  >
                    {icon}
                  </div>
                </div>
              );
            })}
          </div>
          {skippedCount > 0 && (
            <div
              className="text-[8px] font-bold"
              style={{ color: "#8a6a1a" }}
              data-testid="tft-skipped-note"
            >
              {skippedCount} skipped
            </div>
          )}
        </>
      )}
    </div>
  );
}

function NeutralFace() {
  return (
    <svg width="60%" viewBox="0 0 120 90">
      <circle cx="40" cy="35" r="6" fill="#2a1f00" />
      <circle cx="80" cy="35" r="6" fill="#2a1f00" />
      <line x1="45" y1="65" x2="75" y2="65" stroke="#2a1f00" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
function ListeningFace() {
  return (
    <svg width="55%" viewBox="0 0 140 90">
      <circle cx="48" cy="35" r="9" fill="#fff" stroke="#2a1f00" strokeWidth="2.5" />
      <circle cx="48" cy="35" r="4" fill="#2a1f00" />
      <circle cx="92" cy="35" r="9" fill="#fff" stroke="#2a1f00" strokeWidth="2.5" />
      <circle cx="92" cy="35" r="4" fill="#2a1f00" />
      <ellipse cx="70" cy="68" rx="14" ry="10" fill="#2a1f00" />
      <ellipse cx="70" cy="70" rx="9" ry="5" fill="#a01a1a" />
    </svg>
  );
}
function HappyFace() {
  return (
    <svg width="60%" viewBox="0 0 140 90">
      <path d="M 38 32 Q 48 22 58 32" stroke="#2a1f00" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M 82 32 Q 92 22 102 32" stroke="#2a1f00" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M 42 58 Q 70 82 98 58" stroke="#0a7a3a" strokeWidth="4" fill="none" strokeLinecap="round" />
    </svg>
  );
}
function SadFace() {
  return (
    <svg width="60%" viewBox="0 0 140 90">
      <path d="M 38 38 Q 48 28 58 38" stroke="#2a1f00" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M 82 38 Q 92 28 102 38" stroke="#2a1f00" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="55" cy="45" r="2" fill="#3a8fd6" />
      <circle cx="85" cy="45" r="2" fill="#3a8fd6" />
      <path d="M 42 78 Q 70 56 98 78" stroke="#a01a1a" strokeWidth="4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

// ---------- Overlay positions on circuit_image.png (% of image box) ----------
// These are tuned to the uploaded Cirkit Designer schematic. If the image is
// swapped, re-tune by inspecting it with the browser inspector.
const OVERLAYS = {
  // Black ILI9341 screen area inside the red bezel
  tft: { left: 10.7, top: 28.8, width: 17.5, height: 43 },
  // Push button on breadboard (gray square + brown plunger)
  button: { left: 32.2, top: 51.0, width: 9.5, height: 11 },
  // INMP441 microphone module bottom-right
  mic: { left: 81.0, top: 77.5, width: 13, height: 13.5 },
};

export const BuiltInHardwareDemo: React.FC = () => {
  const [espState, setEspState] = useState<EspState>("waiting");
  const [sessionLetters, setSessionLetters] = useState<LetterDef[]>([]);
  const [letterIndex, setLetterIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [attemptsForCurrentLetter, setAttemptsForCurrentLetter] = useState(0);
  const [letterResults, setLetterResults] = useState<LetterResult[]>([]);
  const letterResultsRef = useRef<LetterResult[]>([]);
  const [pressed, setPressed] = useState(false);
  const [recognizedText, setRecognizedText] = useState("");
  const [fbResult, setFbResult] = useState<string>("idle");
  const [micListening, setMicListening] = useState(false);
  const [micHint, setMicHint] = useState<string>("");
  const [lastFbPath, setLastFbPath] = useState<string>("—");
  const [voiceMode, setVoiceMode] = useState<VoiceMode>("en");
  const voiceModeRef = useRef<VoiceMode>("en");
  useEffect(() => {
    voiceModeRef.current = voiceMode;
  }, [voiceMode]);

  const [maxAttempts, setMaxAttempts] = useState<number>(() => loadStoredMaxAttempts());
  const maxAttemptsRef = useRef<number>(maxAttempts);
  useEffect(() => {
    const previous = maxAttemptsRef.current;
    maxAttemptsRef.current = maxAttempts;
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(MAX_ATTEMPTS_STORAGE_KEY, String(maxAttempts));
      } catch {
        // ignore quota / privacy errors
      }
    }
    // If a session is currently in flight, push the new cap to Firebase
    // immediately so downstream consumers stay in sync without waiting for
    // the next state transition.
    if (
      previous !== maxAttempts &&
      stateRef.current !== "waiting" &&
      stateRef.current !== "score"
    ) {
      update(ref(db, "/session/current"), { maxAttempts });
    }
  }, [maxAttempts]);

  const stateRef = useRef<EspState>("waiting");
  const lettersRef = useRef<LetterDef[]>([]);
  const indexRef = useRef(0);
  const scoreRef = useRef(0);
  const attemptsRef = useRef(0);
  const processedIndexRef = useRef<number>(-1);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    stateRef.current = espState;
  }, [espState]);
  useEffect(() => {
    lettersRef.current = sessionLetters;
  }, [sessionLetters]);
  useEffect(() => {
    indexRef.current = letterIndex;
  }, [letterIndex]);
  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  useEffect(() => {
    const u = onValue(ref(db, "/session/current/result"), (snap) => {
      const r = snap.val();
      setFbResult(r === null || r === undefined ? "idle" : String(r));
    });
    return () => {
      u();
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
      if (resetTimer.current) clearTimeout(resetTimer.current);
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  const writeCurrentLetter = (def: LetterDef, indexZeroBased: number, total: number) => {
    const path = "/session/current";
    setLastFbPath(path);
    set(ref(db, path), {
      letter: def.key,
      letterArabic: def.arabic,
      letterLabel: def.label,
      expected: def.accepted[0],
      status: "listening",
      result: "pending",
      recognizedText: "",
      index: indexZeroBased + 1,
      total,
      maxAttempts: maxAttemptsRef.current,
    });
  };

  const advanceToNextLetter = (idx: number, letters: LetterDef[], currentScore: number) => {
    setAttemptsForCurrentLetter(0);
    attemptsRef.current = 0;
    const nextIdx = idx + 1;
    if (nextIdx >= letters.length) {
      const skippedCount = letterResultsRef.current.filter(
        (r) => r.outcome === "skipped",
      ).length;
      set(ref(db, "/session/summary"), {
        complete: true,
        score: currentScore,
        total: letters.length,
        skipped: skippedCount,
      });
      setLastFbPath("/session/summary");
      setEspState("score");
      if (resetTimer.current) clearTimeout(resetTimer.current);
      resetTimer.current = setTimeout(() => {
        setEspState("waiting");
        setSessionLetters([]);
        setLetterIndex(0);
        setLetterResults([]);
        letterResultsRef.current = [];
        processedIndexRef.current = -1;
      }, 5000);
    } else {
      setLetterIndex(nextIdx);
      writeCurrentLetter(letters[nextIdx], nextIdx, letters.length);
      setEspState("listening");
    }
  };

  const handleResult = (correct: boolean, transcript: string) => {
    const idx = indexRef.current;
    if (processedIndexRef.current === idx) return;
    processedIndexRef.current = idx;

    const letters = lettersRef.current;
    const def = letters[idx];
    if (!def) return;

    // Voice feedback runs only after result is decided and after the mic is
    // no longer listening, so it cannot interfere with recognition.
    speakFeedback(correct ? "correct" : "wrong", voiceModeRef.current);

    if (correct) {
      const newScore = scoreRef.current + 1;
      setScore(newScore);
      update(ref(db, "/session/current"), {
        recognizedText: transcript,
        result: "correct",
        isCorrect: true,
        status: "completed",
      });
      set(ref(db, `/session/results/${idx}`), {
        letter: def.key,
        letterArabic: def.arabic,
        expected: def.accepted[0],
        recognizedText: transcript,
        correct: true,
        skipped: false,
        attempts: attemptsRef.current + 1,
      });
      const nextResults = [
        ...letterResultsRef.current,
        { letter: def, outcome: "correct" as LetterOutcome },
      ];
      letterResultsRef.current = nextResults;
      setLetterResults(nextResults);
      set(ref(db, "/session/score"), newScore);
      setLastFbPath(`/session/results/${idx}`);
      setEspState("correct");

      if (advanceTimer.current) clearTimeout(advanceTimer.current);
      advanceTimer.current = setTimeout(() => {
        advanceToNextLetter(idx, letters, newScore);
      }, 1500);
    } else {
      const nextAttempts = attemptsRef.current + 1;
      setAttemptsForCurrentLetter(nextAttempts);
      attemptsRef.current = nextAttempts;

      update(ref(db, "/session/current"), {
        recognizedText: transcript,
        result: "wrong",
        isCorrect: false,
        status: "try_again",
        attempt: nextAttempts,
      });
      setLastFbPath("/session/current");
      setEspState("wrong");

      if (advanceTimer.current) clearTimeout(advanceTimer.current);
      advanceTimer.current = setTimeout(() => {
        if (nextAttempts < maxAttemptsRef.current) {
          // Still under the cap — give the child another try on the same letter
          processedIndexRef.current = -1;
          set(ref(db, "/session/current"), {
            letter: def.key,
            letterArabic: def.arabic,
            letterLabel: def.label,
            expected: def.accepted[0],
            status: "listening",
            result: "pending",
            recognizedText: "",
            isCorrect: null,
            index: idx + 1,
            total: letters.length,
            attempt: nextAttempts + 1,
            maxAttempts: maxAttemptsRef.current,
          });
          setLastFbPath("/session/current");
          setEspState("listening");
        } else {
          // Reached the retry cap — auto-skip the letter and move on
          set(ref(db, `/session/results/${idx}`), {
            letter: def.key,
            letterArabic: def.arabic,
            expected: def.accepted[0],
            recognizedText: transcript,
            correct: false,
            skipped: true,
            attempts: nextAttempts,
          });
          const nextResults = [
            ...letterResultsRef.current,
            { letter: def, outcome: "skipped" as LetterOutcome },
          ];
          letterResultsRef.current = nextResults;
          setLetterResults(nextResults);
          set(ref(db, "/session/score"), scoreRef.current);
          setLastFbPath(`/session/results/${idx}`);
          advanceToNextLetter(idx, letters, scoreRef.current);
        }
      }, 1500);
    }
  };

  const startSession = () => {
    if (stateRef.current !== "waiting" && stateRef.current !== "score") {
      setMicHint("Session in progress — finish the current letters first.");
      setTimeout(() => setMicHint(""), 2200);
      return;
    }
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    if (resetTimer.current) clearTimeout(resetTimer.current);
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    setMicListening(false);
    setMicHint("");
    setRecognizedText("");
    setPressed(true);
    setTimeout(() => setPressed(false), 180);

    set(ref(db, "/session/current"), null);
    set(ref(db, "/session/results"), null);
    set(ref(db, "/session/summary"), null);
    set(ref(db, "/session/score"), 0);

    const letters = pickThreeLetters();
    setSessionLetters(letters);
    setLetterIndex(0);
    setScore(0);
    setAttemptsForCurrentLetter(0);
    attemptsRef.current = 0;
    setLetterResults([]);
    letterResultsRef.current = [];
    processedIndexRef.current = -1;
    writeCurrentLetter(letters[0], 0, letters.length);
    setEspState("listening");
  };

  const handleMicClick = () => {
    if (stateRef.current !== "listening") {
      setMicHint("Press the toy button first.");
      setTimeout(() => setMicHint(""), 2200);
      return;
    }
    const Ctor =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike })
        .webkitSpeechRecognition;
    if (!Ctor) {
      setMicHint("Browser does not support speech recognition. Use Chrome or Edge.");
      return;
    }
    if (micListening) return;

    const def = lettersRef.current[indexRef.current];
    if (!def) return;

    const rec = new Ctor();
    rec.lang = "ar-SA";
    rec.continuous = false;
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? "";
      setRecognizedText(transcript);
      const isCorrect = checkPronunciation(def.key, transcript);
      handleResult(isCorrect, transcript);
    };
    rec.onerror = (e) => {
      setMicHint(`Mic error: ${e.error}. Tap again.`);
      setMicListening(false);
    };
    rec.onend = () => {
      setMicListening(false);
    };

    recognitionRef.current = rec;
    setMicListening(true);
    setMicHint("");
    try {
      rec.start();
    } catch (err) {
      setMicHint(`Could not start mic: ${(err as Error).message}`);
      setMicListening(false);
    }
  };

  const currentLetter = sessionLetters[letterIndex] ?? null;
  const sessionLabel =
    espState === "waiting"
      ? "idle"
      : espState === "listening"
        ? "listening"
        : espState === "score"
          ? "complete"
          : "result";

  return (
    <div className="space-y-8">
      {/* Section: Integrated demo (image + overlays) */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4 flex-wrap">
          <h3 className="text-2xl font-serif text-primary gold-glow">
            Integrated Rafiq Demo — Replit AI Bridge
          </h3>
          <div className="flex items-center gap-2 flex-wrap">
            <div
              className="inline-flex items-center gap-2 bg-[#05050f] border border-border rounded-lg px-3 py-1.5"
              data-testid="max-attempts-control"
            >
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                Retries
              </span>
              <button
                onClick={() => setMaxAttempts((v) => clampMaxAttempts(v - 1))}
                disabled={maxAttempts <= MIN_MAX_ATTEMPTS}
                className="text-xs w-6 h-6 rounded font-mono text-primary hover:bg-primary/10 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                aria-label="Decrease retry cap"
                data-testid="button-max-attempts-dec"
              >
                −
              </button>
              <span
                className="text-xs font-mono text-primary tabular-nums w-4 text-center"
                data-testid="text-max-attempts-value"
              >
                {maxAttempts}
              </span>
              <button
                onClick={() => setMaxAttempts((v) => clampMaxAttempts(v + 1))}
                disabled={maxAttempts >= MAX_MAX_ATTEMPTS}
                className="text-xs w-6 h-6 rounded font-mono text-primary hover:bg-primary/10 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                aria-label="Increase retry cap"
                data-testid="button-max-attempts-inc"
              >
                +
              </button>
            </div>
            <div
              className="inline-flex items-center gap-2 bg-[#05050f] border border-border rounded-lg px-3 py-1.5"
              data-testid="voice-toggle"
            >
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Voice
            </span>
            {(["en", "ar", "off"] as VoiceMode[]).map((m) => (
              <button
                key={m}
                onClick={() => {
                  setVoiceMode(m);
                  if (
                    m === "off" &&
                    typeof window !== "undefined" &&
                    "speechSynthesis" in window
                  ) {
                    window.speechSynthesis.cancel();
                  }
                }}
                className={`text-xs px-2 py-1 rounded font-mono transition-colors ${
                  voiceMode === m
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-primary"
                }`}
                data-testid={`button-voice-${m}`}
              >
                {m === "en" ? "English" : m === "ar" ? "العربية" : "Off"}
              </button>
            ))}
            </div>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          Click the highlighted hotspots on the real circuit:{" "}
          <span className="text-primary font-medium">push button</span> to start a
          session, then <span className="text-primary font-medium">microphone</span>{" "}
          to speak. The TFT overlay shows the live Rafiq face. Firebase carries the
          state to the ESP32 in parallel.
        </p>

        <div className="bg-card border border-border rounded-xl p-4 relative">
          <div
            className="relative mx-auto w-full"
            style={{ maxWidth: 980, aspectRatio: "3000 / 2491" }}
          >
            <img
              src="/circuit_image.png"
              alt="Rafiq toy circuit schematic"
              className="absolute inset-0 w-full h-full object-contain rounded-lg"
              draggable={false}
            />

            {/* TFT overlay (live screen content) */}
            <div
              className="absolute pointer-events-none"
              style={{
                left: `${OVERLAYS.tft.left}%`,
                top: `${OVERLAYS.tft.top}%`,
                width: `${OVERLAYS.tft.width}%`,
                height: `${OVERLAYS.tft.height}%`,
                boxShadow:
                  "0 0 0 1px rgba(212,175,55,0.45), 0 0 14px rgba(212,175,55,0.35)",
              }}
              data-testid="tft-overlay"
            >
              <TftOverlay
                state={espState}
                letter={currentLetter}
                letterIndex={letterIndex}
                total={sessionLetters.length || 3}
                score={score}
                results={letterResults}
                skippedCount={
                  letterResults.filter((r) => r.outcome === "skipped").length
                }
              />
            </div>

            {/* Push button hotspot */}
            <button
              onClick={startSession}
              title="Press to Start"
              aria-label="Press to Start"
              data-testid="button-builtin-gpio12"
              className="absolute group cursor-pointer"
              style={{
                left: `${OVERLAYS.button.left}%`,
                top: `${OVERLAYS.button.top}%`,
                width: `${OVERLAYS.button.width}%`,
                height: `${OVERLAYS.button.height}%`,
                background: pressed
                  ? "rgba(212,175,55,0.45)"
                  : "rgba(212,175,55,0.18)",
                border: "2px solid rgba(212,175,55,0.85)",
                borderRadius: 8,
                boxShadow: pressed
                  ? "inset 0 4px 8px rgba(0,0,0,0.4)"
                  : "0 0 14px rgba(212,175,55,0.45)",
                transform: pressed ? "scale(0.95)" : "scale(1)",
                transition: "all 120ms ease",
              }}
            >
              <span className="absolute -bottom-7 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-[#05050f] border border-primary/60 text-[10px] text-primary font-mono whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                Press to Start
              </span>
            </button>

            {/* Mic hotspot */}
            <button
              onClick={handleMicClick}
              disabled={micListening}
              title="Click to speak"
              aria-label="INMP441 microphone — click to speak"
              data-testid="button-builtin-mic"
              className="absolute group"
              style={{
                left: `${OVERLAYS.mic.left}%`,
                top: `${OVERLAYS.mic.top}%`,
                width: `${OVERLAYS.mic.width}%`,
                height: `${OVERLAYS.mic.height}%`,
                background: micListening
                  ? "rgba(212,175,55,0.55)"
                  : "rgba(200,132,240,0.18)",
                border: micListening
                  ? "2px solid rgba(212,175,55,0.95)"
                  : "2px solid rgba(200,132,240,0.85)",
                borderRadius: "50%",
                boxShadow: micListening
                  ? "0 0 22px rgba(212,175,55,0.65)"
                  : "0 0 14px rgba(200,132,240,0.45)",
                cursor: micListening ? "default" : "pointer",
                animation: micListening ? "rafiqMicPulse 1.2s ease-in-out infinite" : "none",
              }}
            >
              <Mic
                className="absolute inset-0 m-auto"
                style={{ color: micListening ? "#2a1f00" : "#d4af37" }}
                size={20}
              />
              <span className="absolute -bottom-7 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-[#05050f] border border-primary/60 text-[10px] text-primary font-mono whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                {micListening ? "Listening…" : "Click to speak"}
              </span>
            </button>
          </div>

          {micHint && (
            <div
              className="mt-4 text-center text-sm text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg py-2"
              data-testid="mic-hint"
            >
              {micHint}
            </div>
          )}
        </div>
      </section>

      {/* Section: Live Session State */}
      <section className="space-y-4">
        <h3 className="text-2xl font-serif text-primary">Live Session State</h3>
        <p className="text-sm text-muted-foreground">
          Mirrors what is being written to Firebase — the same paths the ESP32
          reads.
        </p>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 bg-card border border-border rounded-xl p-4">
          <Stat label="Session" value={sessionLabel} testId="ls-session" />
          <Stat
            label="Current Letter"
            value={currentLetter ? currentLetter.displayName : "—"}
            testId="ls-current"
          />
          <Stat
            label="Expected"
            value={currentLetter ? currentLetter.accepted[0] : "—"}
            testId="ls-expected"
            arabic
          />
          <Stat
            label="Recognized"
            value={recognizedText || "—"}
            testId="ls-recognized"
            arabic
          />
          <Stat
            label="Result"
            value={fbResult}
            testId="ls-result"
            color={
              fbResult === "correct"
                ? "text-emerald-400"
                : fbResult === "wrong"
                  ? "text-rose-400"
                  : fbResult === "pending"
                    ? "text-amber-400"
                    : "text-foreground"
            }
          />
          <Stat
            label="Score"
            value={`${score} / ${sessionLetters.length || 3}`}
            testId="ls-score"
            color="text-primary"
          />
          <div className="col-span-2 md:col-span-3 lg:col-span-6">
            <Stat label="Firebase Path" value={lastFbPath} testId="ls-path" mono />
          </div>
        </div>
      </section>

      <style>{`
        @keyframes rafiqMicPulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.08); }
        }
      `}</style>
    </div>
  );
};

function Stat({
  label,
  value,
  testId,
  color = "text-foreground",
  arabic = false,
  mono = false,
}: {
  label: string;
  value: string;
  testId?: string;
  color?: string;
  arabic?: boolean;
  mono?: boolean;
}) {
  return (
    <div className="bg-[#05050f] border border-border rounded-lg p-3">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
        {label}
      </div>
      <div
        className={`text-sm ${color} ${arabic ? "arabic-font text-lg" : ""} ${mono ? "font-mono text-xs" : ""} break-words`}
        dir={arabic ? "rtl" : "ltr"}
        data-testid={testId}
      >
        {value}
      </div>
    </div>
  );
}
