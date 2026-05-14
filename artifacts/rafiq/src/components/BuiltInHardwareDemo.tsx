import React, { useEffect, useRef, useState } from "react";
import { onValue, ref, set, update } from "firebase/database";
import { Mic } from "lucide-react";
import { db } from "../lib/firebase";

type LetterKey = "ayn" | "ha" | "kha" | "ghayn" | "qaf" | "sad";

type LetterDef = {
  key: LetterKey;
  arabic: string;
  label: string;
  displayName: string;
  accepted: string[];
};

export const RAFIQ_LETTERS: LetterDef[] = [
  { key: "ayn", arabic: "ع", label: "AYN", displayName: "Ayn - ع", accepted: ["عين", "ع"] },
  { key: "ha", arabic: "ح", label: "HA", displayName: "Ha - ح", accepted: ["حاء", "ح"] },
  { key: "kha", arabic: "خ", label: "KHA", displayName: "Kha - خ", accepted: ["خاء", "خ"] },
  { key: "ghayn", arabic: "غ", label: "GHAYN", displayName: "Ghayn - غ", accepted: ["غين", "غ"] },
  { key: "qaf", arabic: "ق", label: "QAF", displayName: "Qaf - ق", accepted: ["قاف", "ق"] },
  { key: "sad", arabic: "ص", label: "SAD", displayName: "Sad - ص", accepted: ["صاد", "ص"] },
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

const TFT_W = 320;
const TFT_H = 240;

type FaceProps = {
  state: EspState;
  letter: LetterDef | null;
  letterIndex: number;
  total: number;
  score: number;
};

function TftScreen({ state, letter, letterIndex, total, score }: FaceProps) {
  return (
    <div
      className="relative overflow-hidden rounded-[6px]"
      style={{
        width: TFT_W,
        height: TFT_H,
        background: "#fff8ec",
        boxShadow:
          "inset 0 0 24px rgba(212,175,55,0.18), 0 0 30px rgba(212,175,55,0.25)",
        fontFamily: "monospace",
        color: "#2a1f00",
      }}
      data-testid="tft-screen"
    >
      {state === "waiting" && (
        <div className="w-full h-full flex flex-col items-center justify-between py-4">
          <div className="text-[14px] font-bold tracking-wider">Press to Start!</div>
          <NeutralFace />
          <div className="text-[12px] tracking-wider">Rafiq · Arabic Coach</div>
        </div>
      )}

      {state === "listening" && letter && (
        <div className="w-full h-full flex flex-col items-center justify-between py-3 px-3">
          <div className="text-[13px] font-bold tracking-wider">
            Letter {letterIndex + 1} of {total}
          </div>
          <ListeningFace />
          <div className="flex items-center gap-3">
            <div
              className="text-[28px] font-extrabold tracking-widest"
              style={{ color: "#a0791a" }}
            >
              {letter.label}
            </div>
            <div
              className="text-[44px] font-black"
              dir="rtl"
              style={{ color: "#a0791a", lineHeight: 1 }}
            >
              {letter.arabic}
            </div>
          </div>
          <div className="text-[10px] opacity-70">Press mic and speak</div>
        </div>
      )}

      {state === "correct" && (
        <div className="w-full h-full flex flex-col items-center justify-between py-4 relative">
          <div className="absolute top-2 right-3 text-[12px] font-bold">
            {score}/{total}
          </div>
          <div className="text-[18px] font-extrabold" style={{ color: "#0a7a3a" }}>
            Correct!
          </div>
          <HappyFace />
          <div className="text-[11px] opacity-70">Great pronunciation</div>
        </div>
      )}

      {state === "wrong" && (
        <div className="w-full h-full flex flex-col items-center justify-between py-4 relative">
          <div className="absolute top-2 right-3 text-[12px] font-bold">
            {score}/{total}
          </div>
          <div className="text-[18px] font-extrabold" style={{ color: "#a01a1a" }}>
            Try again!
          </div>
          <SadFace />
          <div className="text-[11px] opacity-70">Listen and repeat</div>
        </div>
      )}

      {state === "score" && (
        <div className="w-full h-full flex flex-col items-center justify-between py-3">
          <div className="text-[16px] font-extrabold">Well done!</div>
          <div className="flex flex-col items-center gap-1">
            <div className="text-[26px] font-black" style={{ color: "#a0791a" }}>
              Score: {score} / {total}
            </div>
            <div className="text-[14px]">{tierFor(score)}</div>
          </div>
          <div className="text-[26px] tracking-widest" style={{ color: "#d4af37" }}>
            {Array.from({ length: total }).map((_, i) => (i < score ? "★" : "☆")).join(" ")}
          </div>
        </div>
      )}
    </div>
  );
}

function NeutralFace() {
  return (
    <svg width="120" height="90" viewBox="0 0 120 90">
      <circle cx="40" cy="35" r="6" fill="#2a1f00" />
      <circle cx="80" cy="35" r="6" fill="#2a1f00" />
      <line x1="45" y1="65" x2="75" y2="65" stroke="#2a1f00" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
function ListeningFace() {
  return (
    <svg width="140" height="80" viewBox="0 0 140 90">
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
    <svg width="140" height="90" viewBox="0 0 140 90">
      <path d="M 38 32 Q 48 22 58 32" stroke="#2a1f00" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M 82 32 Q 92 22 102 32" stroke="#2a1f00" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M 42 58 Q 70 82 98 58" stroke="#0a7a3a" strokeWidth="4" fill="none" strokeLinecap="round" />
    </svg>
  );
}
function SadFace() {
  return (
    <svg width="140" height="90" viewBox="0 0 140 90">
      <path d="M 38 38 Q 48 28 58 38" stroke="#2a1f00" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M 82 38 Q 92 28 102 38" stroke="#2a1f00" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="55" cy="45" r="2" fill="#3a8fd6" />
      <circle cx="85" cy="45" r="2" fill="#3a8fd6" />
      <path d="M 42 78 Q 70 56 98 78" stroke="#a01a1a" strokeWidth="4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export const BuiltInHardwareDemo: React.FC = () => {
  const [espState, setEspState] = useState<EspState>("waiting");
  const [sessionLetters, setSessionLetters] = useState<LetterDef[]>([]);
  const [letterIndex, setLetterIndex] = useState(0);
  const [score, setScore] = useState(0);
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

  const stateRef = useRef<EspState>("waiting");
  const lettersRef = useRef<LetterDef[]>([]);
  const indexRef = useRef(0);
  const scoreRef = useRef(0);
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
    });
  };

  const handleResult = (correct: boolean, transcript: string) => {
    const idx = indexRef.current;
    if (processedIndexRef.current === idx) return;
    processedIndexRef.current = idx;

    const letters = lettersRef.current;
    const def = letters[idx];
    if (!def) return;

    const newScore = correct ? scoreRef.current + 1 : scoreRef.current;
    if (correct) setScore(newScore);

    update(ref(db, "/session/current"), {
      recognizedText: transcript,
      result: correct ? "correct" : "wrong",
      isCorrect: correct,
      status: "completed",
    });
    set(ref(db, `/session/results/${idx}`), {
      letter: def.key,
      letterArabic: def.arabic,
      expected: def.accepted[0],
      recognizedText: transcript,
      correct,
    });
    set(ref(db, "/session/score"), newScore);
    setLastFbPath(`/session/results/${idx}`);

    setEspState(correct ? "correct" : "wrong");

    // Voice feedback runs only after result is decided and after the mic is
    // no longer listening, so it cannot interfere with recognition.
    speakFeedback(correct ? "correct" : "wrong", voiceModeRef.current);

    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    advanceTimer.current = setTimeout(() => {
      const nextIdx = idx + 1;
      if (nextIdx >= letters.length) {
        set(ref(db, "/session/summary"), {
          complete: true,
          score: newScore,
          total: letters.length,
        });
        setLastFbPath("/session/summary");
        setEspState("score");
        if (resetTimer.current) clearTimeout(resetTimer.current);
        resetTimer.current = setTimeout(() => {
          setEspState("waiting");
          setSessionLetters([]);
          setLetterIndex(0);
          processedIndexRef.current = -1;
        }, 3500);
      } else {
        setLetterIndex(nextIdx);
        writeCurrentLetter(letters[nextIdx], nextIdx, letters.length);
        setEspState("listening");
      }
    }, 1500);
  };

  const startSession = () => {
    // Don't allow restart while a session is mid-flight; only "waiting" or
    // post-game "score" screens may begin a new session.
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

    // Clear previous Firebase session values
    set(ref(db, "/session/current"), null);
    set(ref(db, "/session/results"), null);
    set(ref(db, "/session/summary"), null);
    set(ref(db, "/session/score"), 0);

    const letters = pickThreeLetters();
    setSessionLetters(letters);
    setLetterIndex(0);
    setScore(0);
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
    <section className="space-y-4">
      <div className="flex items-baseline justify-between gap-4 flex-wrap">
        <h3 className="text-2xl font-serif text-primary gold-glow">
          Rafiq Live Toy Demo
        </h3>
        <p className="text-sm text-muted-foreground flex-1 min-w-[200px]">
          Press the toy button → letter appears → speak into the mic → AI checks → face reacts.
        </p>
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
                if (m === "off" && typeof window !== "undefined" && "speechSynthesis" in window) {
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Hardware Scene */}
        <div className="lg:col-span-2 bg-card border border-border rounded-xl p-6 relative overflow-hidden">
          <div
            className="relative mx-auto"
            style={{ width: 720, maxWidth: "100%", height: 540 }}
          >
            {/* Wires layer */}
            <svg
              className="absolute inset-0 pointer-events-none"
              viewBox="0 0 720 540"
              width="100%"
              height="100%"
            >
              {/* TFT wires */}
              <path d="M 220 220 C 280 200, 340 160, 400 130" stroke="#3a8fd6" strokeWidth="3" fill="none" />
              <path d="M 220 240 C 290 230, 360 200, 410 170" stroke="#d44a4a" strokeWidth="3" fill="none" />
              <path d="M 220 260 C 280 280, 340 290, 380 280" stroke="#e8c14a" strokeWidth="3" fill="none" />
              <path d="M 220 280 C 260 300, 300 310, 340 310" stroke="#9aa0a6" strokeWidth="3" fill="none" />
              {/* Button wire */}
              <path d="M 220 320 C 200 360, 240 400, 300 410" stroke="#7ad67a" strokeWidth="3" fill="none" />
              {/* Mic wire */}
              <path d="M 220 200 C 180 160, 160 110, 130 80" stroke="#c884f0" strokeWidth="3" fill="none" />
              {/* DFPlayer wires */}
              <path d="M 220 300 C 350 360, 470 400, 560 380" stroke="#f08a3a" strokeWidth="3" fill="none" />
              <path d="M 220 320 C 360 380, 480 420, 560 410" stroke="#3ad6c4" strokeWidth="3" fill="none" />
              {/* Speaker wires */}
              <path d="M 600 410 C 640 420, 660 440, 660 460" stroke="#9aa0a6" strokeWidth="3" fill="none" />
              <path d="M 620 410 C 660 415, 680 430, 680 460" stroke="#9aa0a6" strokeWidth="3" fill="none" />
              {/* TP4056 → battery */}
              <path d="M 460 70 C 500 60, 540 50, 580 50" stroke="#d44a4a" strokeWidth="3" fill="none" />
              <path d="M 460 90 C 500 100, 540 110, 580 90" stroke="#2a2a2a" strokeWidth="3" fill="none" />
              {/* TP4056 → ESP32 power */}
              <path d="M 410 100 C 320 130, 260 160, 220 200" stroke="#d44a4a" strokeWidth="3" fill="none" />

              <g fontSize="9" fill="#d4af37" fontFamily="monospace">
                <text x="226" y="215">GPIO2 TFT DC</text>
                <text x="226" y="237">GPIO15 TFT CS</text>
                <text x="228" y="263">3.3V</text>
                <text x="228" y="285">GND</text>
                <text x="180" y="350">GPIO12</text>
                <text x="160" y="160">GPIO34 INMP441</text>
                <text x="380" y="360">GPIO16 TX</text>
                <text x="400" y="380">GPIO17 RX</text>
              </g>
            </svg>

            {/* Firebase / WiFi indicator */}
            <div className="absolute" style={{ left: 280, top: 12 }}>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#05050f] border border-primary/40">
                <svg width="16" height="16" viewBox="0 0 16 16">
                  <path d="M8 12 L 5 9 Q 8 6 11 9 Z" fill="#7ad67a" />
                  <path d="M3 7 Q 8 2 13 7" stroke="#7ad67a" strokeWidth="1.5" fill="none" />
                </svg>
                <span className="text-[11px] text-primary font-mono">Firebase · WiFi</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              </div>
            </div>

            {/* INMP441 microphone */}
            <div className="absolute" style={{ left: 60, top: 30, width: 130 }}>
              <button
                onClick={handleMicClick}
                disabled={micListening}
                className="block mx-auto relative"
                style={{
                  width: 80,
                  height: 80,
                  borderRadius: "50%",
                  background: micListening
                    ? "radial-gradient(circle at 30% 30%, #ffd97a, #d4af37 70%, #6e5b1a)"
                    : "radial-gradient(circle at 30% 30%, #4a4a4a, #1a1a1a 70%, #000)",
                  border: "3px solid #d4af37",
                  boxShadow: micListening
                    ? "0 0 24px rgba(212,175,55,0.7), 0 0 40px rgba(212,175,55,0.3)"
                    : "0 4px 12px rgba(0,0,0,0.5), inset 0 0 0 2px #333",
                  cursor: micListening ? "default" : "pointer",
                  transition: "all 200ms ease",
                  animation: micListening ? "pulse 1.2s ease-in-out infinite" : "none",
                }}
                data-testid="button-builtin-mic"
                aria-label="INMP441 microphone"
              >
                <Mic
                  className="absolute inset-0 m-auto"
                  style={{ color: micListening ? "#2a1f00" : "#d4af37" }}
                  size={28}
                />
              </button>
              <div className="text-center mt-2 text-[11px] text-primary font-mono">
                INMP441 Mic
              </div>
              <div className="text-center text-[9px] text-muted-foreground">
                {micListening ? "Listening…" : "Tap to speak"}
              </div>
            </div>

            {/* TP4056 charging module */}
            <div
              className="absolute"
              style={{
                left: 380,
                top: 60,
                width: 90,
                height: 50,
                background: "linear-gradient(180deg,#0a3a52,#062430)",
                borderRadius: 4,
                boxShadow: "0 4px 12px rgba(0,0,0,0.5)",
                border: "1px solid #1a5a78",
              }}
            >
              <div className="text-center text-[9px] text-primary font-mono pt-1">TP4056</div>
              <div
                className="absolute"
                style={{
                  right: 6,
                  top: 22,
                  width: 8,
                  height: 8,
                  borderRadius: 999,
                  background: "#d44a4a",
                  boxShadow: "0 0 6px #d44a4a",
                }}
              />
              <div className="text-center text-[8px] text-muted-foreground mt-0.5">
                charging
              </div>
            </div>

            {/* LiPo battery */}
            <div
              className="absolute"
              style={{
                left: 580,
                top: 30,
                width: 110,
                height: 70,
                background: "linear-gradient(180deg,#9a6a2a,#5a3a1a)",
                borderRadius: 4,
                boxShadow: "0 6px 14px rgba(0,0,0,0.5)",
                border: "1px solid #d4af37",
              }}
            >
              <div className="text-center text-[10px] text-primary font-mono pt-1">
                LiPo 3.7V
              </div>
              <div className="text-center text-[9px] text-foreground mt-1">150mAh</div>
              <div className="flex justify-center gap-0.5 mt-1">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    style={{
                      width: 12,
                      height: 8,
                      background: i < 3 ? "#7ad67a" : "#3a3a3a",
                      borderRadius: 1,
                    }}
                  />
                ))}
              </div>
            </div>

            {/* ESP32 board */}
            <div
              className="absolute"
              style={{
                left: 40,
                top: 180,
                width: 180,
                height: 160,
                background: "linear-gradient(180deg,#0a3a1a,#062812)",
                borderRadius: 8,
                boxShadow: "0 6px 18px rgba(0,0,0,0.45), inset 0 0 0 1px #1a5a32",
              }}
            >
              <div
                className="absolute"
                style={{
                  left: -10,
                  top: 60,
                  width: 22,
                  height: 30,
                  background: "#888",
                  borderRadius: 3,
                  boxShadow: "inset 0 0 0 2px #555",
                }}
              />
              <div
                className="absolute flex items-center justify-center"
                style={{
                  left: 50,
                  top: 50,
                  width: 80,
                  height: 60,
                  background: "#1a1a1a",
                  borderRadius: 4,
                  color: "#d4af37",
                  fontFamily: "monospace",
                  fontSize: 12,
                  fontWeight: "bold",
                  boxShadow: "inset 0 0 0 1px #333",
                }}
              >
                ESP32
              </div>
              <div className="absolute left-2 top-2 right-2 flex justify-between">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div
                    key={i}
                    style={{ width: 6, height: 6, background: "#d4af37", borderRadius: 1 }}
                  />
                ))}
              </div>
              <div className="absolute left-2 bottom-2 right-2 flex justify-between">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div
                    key={i}
                    style={{ width: 6, height: 6, background: "#d4af37", borderRadius: 1 }}
                  />
                ))}
              </div>
              <div
                className="absolute"
                style={{
                  right: 10,
                  top: 18,
                  width: 8,
                  height: 8,
                  borderRadius: 999,
                  background: espState === "waiting" ? "#7ad67a" : "#d4af37",
                  boxShadow: `0 0 8px ${espState === "waiting" ? "#7ad67a" : "#d4af37"}`,
                }}
              />
            </div>

            {/* TFT module */}
            <div
              className="absolute"
              style={{
                right: 10,
                top: 50,
                padding: 14,
                background: "#0a0a0a",
                borderRadius: 10,
                boxShadow: "0 8px 22px rgba(0,0,0,0.5)",
              }}
            >
              <TftScreen
                state={espState}
                letter={currentLetter}
                letterIndex={letterIndex}
                total={sessionLetters.length || 3}
                score={score}
              />
              <div className="mt-2 text-center text-[10px] text-primary/70 font-mono">
                ILI9341 · 320×240
              </div>
            </div>

            {/* DFPlayer Mini */}
            <div
              className="absolute"
              style={{
                left: 460,
                top: 360,
                width: 110,
                height: 60,
                background: "linear-gradient(180deg,#1a1a3a,#0a0a20)",
                borderRadius: 4,
                boxShadow: "0 4px 12px rgba(0,0,0,0.5)",
                border: "1px solid #2a2a5a",
              }}
            >
              <div className="text-center text-[10px] text-primary font-mono pt-1">
                DFPlayer Mini
              </div>
              <div
                className="mx-auto mt-1"
                style={{
                  width: 30,
                  height: 30,
                  background: "#0a0a0a",
                  borderRadius: 4,
                  boxShadow: "inset 0 0 0 1px #333",
                }}
              >
                <div className="text-center text-[8px] text-muted-foreground pt-2">SD</div>
              </div>
            </div>

            {/* Speaker */}
            <div className="absolute" style={{ left: 600, top: 420, width: 90 }}>
              <div
                className="mx-auto"
                style={{
                  width: 70,
                  height: 70,
                  borderRadius: "50%",
                  background:
                    "radial-gradient(circle at 50% 50%, #1a1a1a 0%, #1a1a1a 35%, #4a4a4a 36%, #4a4a4a 50%, #1a1a1a 51%, #1a1a1a 70%, #4a4a4a 71%)",
                  border: "3px solid #d4af37",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.6)",
                }}
              />
              <div className="text-center mt-1 text-[10px] text-primary font-mono">
                Speaker
              </div>
            </div>

            {/* Push button */}
            <div className="absolute" style={{ left: 250, top: 380, width: 120 }}>
              <button
                onClick={startSession}
                className="relative block mx-auto"
                style={{
                  width: 90,
                  height: 90,
                  borderRadius: "50%",
                  background:
                    "radial-gradient(circle at 30% 30%, #ff7878, #b71c1c 70%, #5a0000)",
                  border: "4px solid #d4af37",
                  boxShadow: pressed
                    ? "0 2px 0 rgba(0,0,0,0.5), inset 0 4px 8px rgba(0,0,0,0.4)"
                    : "0 8px 0 rgba(120,0,0,0.6), 0 10px 20px rgba(0,0,0,0.5)",
                  transform: pressed ? "translateY(6px)" : "translateY(0)",
                  transition: "all 120ms ease",
                  cursor: "pointer",
                }}
                data-testid="button-builtin-gpio12"
                aria-label="Press to Start"
              />
              <div className="text-center mt-3 text-[12px] text-primary font-mono font-bold">
                Press to Start
              </div>
              <div className="text-center text-[9px] text-muted-foreground">
                GPIO12
              </div>
            </div>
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

        {/* Live Session State Panel */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-3">
          <div>
            <h4 className="text-lg font-serif text-primary">Live Session State</h4>
            <p className="text-xs text-muted-foreground">
              Mirrors what is being written to Firebase.
            </p>
          </div>

          <Stat label="Session" value={sessionLabel} testId="ls-session" />
          <Stat
            label="Current Letter"
            value={currentLetter ? currentLetter.displayName : "—"}
            testId="ls-current"
          />
          <Stat
            label="Expected Pronunciation"
            value={currentLetter ? currentLetter.accepted[0] : "—"}
            testId="ls-expected"
            arabic
          />
          <Stat
            label="Recognized Speech"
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
          <Stat label="Firebase Path" value={lastFbPath} testId="ls-path" mono />
        </div>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.06); }
        }
      `}</style>
    </section>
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
        className={`text-base ${color} ${arabic ? "arabic-font text-xl" : ""} ${mono ? "font-mono text-xs" : ""} break-words`}
        dir={arabic ? "rtl" : "ltr"}
        data-testid={testId}
      >
        {value}
      </div>
    </div>
  );
}
