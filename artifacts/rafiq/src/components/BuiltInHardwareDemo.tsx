import React, { useEffect, useRef, useState } from "react";
import { onValue, ref, set, update } from "firebase/database";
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
  { key: "ayn", arabic: "ع", label: "AYN", displayName: "Ayn", accepted: ["عين", "ع"] },
  { key: "ha", arabic: "ح", label: "HA", displayName: "Ha", accepted: ["حاء", "ح"] },
  { key: "kha", arabic: "خ", label: "KHA", displayName: "Kha", accepted: ["خاء", "خ"] },
  { key: "ghayn", arabic: "غ", label: "GHAYN", displayName: "Ghayn", accepted: ["غين", "غ"] },
  { key: "qaf", arabic: "ق", label: "QAF", displayName: "Qaf", accepted: ["قاف", "ق"] },
  { key: "sad", arabic: "ص", label: "SAD", displayName: "Sad", accepted: ["صاد", "ص"] },
];

export function normalizeArabic(text: unknown): string {
  return String(text || "")
    .trim()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/ـ/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/\s+/g, " ");
}

export function checkPronunciation(letterKey: string, recognizedText: string): boolean {
  const def = RAFIQ_LETTERS.find((l) => l.key === letterKey || l.arabic === letterKey);
  if (!def) return false;
  const norm = normalizeArabic(recognizedText);
  return def.accepted.map(normalizeArabic).some((w) => w === norm);
}

type EspState = "waiting" | "listening" | "correct" | "wrong" | "score";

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

type FaceProps = {
  state: EspState;
  letter: LetterDef | null;
  letterIndex: number;
  total: number;
  score: number;
};

const TFT_W = 320;
const TFT_H = 240;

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
          <div className="text-[12px] tracking-wider">Rafiq - Arabic Coach</div>
        </div>
      )}

      {state === "listening" && letter && (
        <div className="w-full h-full flex flex-col items-center justify-between py-3">
          <div className="text-[13px] font-bold tracking-wider">
            Letter {letterIndex + 1} of {total}
          </div>
          <ListeningFace />
          <div
            className="text-[36px] font-extrabold tracking-widest"
            style={{ color: "#a0791a" }}
          >
            {letter.label}
          </div>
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
    <svg width="140" height="90" viewBox="0 0 140 90">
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

type Props = {
  wifiConnected?: boolean;
};

export const BuiltInHardwareDemo: React.FC<Props> = () => {
  const [espState, setEspState] = useState<EspState>("waiting");
  const [sessionLetters, setSessionLetters] = useState<LetterDef[]>([]);
  const [letterIndex, setLetterIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [pressed, setPressed] = useState(false);
  const [recognizedText, setRecognizedText] = useState("");
  const [fbResult, setFbResult] = useState<string>("idle");

  const stateRef = useRef<EspState>("waiting");
  const lettersRef = useRef<LetterDef[]>([]);
  const indexRef = useRef(0);
  const scoreRef = useRef(0);
  const recognizedRef = useRef<string>("");
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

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
    const u1 = onValue(ref(db, "/session/current/result"), (snap) => {
      const r = snap.val();
      if (r === null || r === undefined) {
        setFbResult("idle");
        return;
      }
      setFbResult(String(r));
      if (stateRef.current !== "listening") return;
      if (r === "correct") {
        handleResult(true);
      } else if (r === "wrong") {
        handleResult(false);
      }
    });
    const u2 = onValue(ref(db, "/session/current/recognizedText"), (snap) => {
      const v = snap.val() ?? "";
      recognizedRef.current = String(v);
      setRecognizedText(String(v));
    });
    return () => {
      u1();
      u2();
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
      if (resetTimer.current) clearTimeout(resetTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const writeCurrentLetter = (def: LetterDef) => {
    recognizedRef.current = "";
    set(ref(db, "/session/current"), {
      letter: def.key,
      letterArabic: def.arabic,
      letterLabel: def.label,
      status: "listening",
      result: "pending",
      recognizedText: "",
    });
  };

  const handleResult = (correct: boolean) => {
    const idx = indexRef.current;
    const letters = lettersRef.current;
    const def = letters[idx];
    if (!def) return;

    const newScore = correct ? scoreRef.current + 1 : scoreRef.current;
    if (correct) setScore(newScore);

    update(ref(db, `/session/results/${idx}`), {
      letter: def.key,
      correct,
      recognizedText: recognizedRef.current || "",
    });
    set(ref(db, "/session/score"), newScore);

    setEspState(correct ? "correct" : "wrong");

    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    advanceTimer.current = setTimeout(() => {
      const nextIdx = idx + 1;
      if (nextIdx >= letters.length) {
        set(ref(db, "/session/summary"), {
          complete: true,
          score: newScore,
          total: letters.length,
        });
        setEspState("score");
        if (resetTimer.current) clearTimeout(resetTimer.current);
        resetTimer.current = setTimeout(() => {
          setEspState("waiting");
          setSessionLetters([]);
          setLetterIndex(0);
        }, 3000);
      } else {
        setLetterIndex(nextIdx);
        writeCurrentLetter(letters[nextIdx]);
        setEspState("listening");
      }
    }, 1500);
  };

  const startSession = () => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    if (resetTimer.current) clearTimeout(resetTimer.current);
    setPressed(true);
    setTimeout(() => setPressed(false), 180);

    const letters = pickThreeLetters();
    setSessionLetters(letters);
    setLetterIndex(0);
    setScore(0);
    set(ref(db, "/session/score"), 0);
    set(ref(db, "/session/results"), null);
    set(ref(db, "/session/summary"), null);
    writeCurrentLetter(letters[0]);
    setEspState("listening");
  };

  const currentLetter = sessionLetters[letterIndex] ?? null;
  const espStateLabel =
    espState === "waiting"
      ? "Waiting"
      : espState === "listening"
        ? "Listening"
        : espState === "score"
          ? "Score"
          : "Result";

  return (
    <section className="space-y-4">
      <h3 className="text-2xl font-serif text-primary">Built-in Hardware Demo</h3>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Hardware Scene */}
        <div className="lg:col-span-2 bg-card border border-border rounded-xl p-6 relative overflow-hidden">
          <div
            className="relative mx-auto"
            style={{ width: 640, maxWidth: "100%", height: 460 }}
          >
            {/* Wires SVG layer */}
            <svg
              className="absolute inset-0 pointer-events-none"
              viewBox="0 0 640 460"
              width="100%"
              height="100%"
            >
              {/* TFT wires from board to screen */}
              <path d="M 200 220 C 240 200, 280 160, 320 130" stroke="#3a8fd6" strokeWidth="3" fill="none" />
              <path d="M 200 240 C 250 230, 290 200, 330 170" stroke="#d44a4a" strokeWidth="3" fill="none" />
              <path d="M 200 260 C 240 280, 280 290, 310 280" stroke="#e8c14a" strokeWidth="3" fill="none" />
              <path d="M 200 280 C 230 300, 260 310, 290 310" stroke="#2a2a2a" strokeWidth="3" fill="none" />
              {/* Button wire */}
              <path d="M 200 320 C 180 360, 220 400, 280 410" stroke="#7ad67a" strokeWidth="3" fill="none" />

              {/* Pin labels */}
              <g fontSize="9" fill="#d4af37" fontFamily="monospace">
                <text x="216" y="215">GPIO2 TFT DC</text>
                <text x="216" y="237">GPIO15 TFT CS</text>
                <text x="218" y="263">3.3V</text>
                <text x="218" y="285">GND</text>
                <text x="160" y="350">GPIO12</text>
              </g>
            </svg>

            {/* WiFi/Firebase cloud */}
            <div className="absolute" style={{ left: 20, top: 12 }}>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#05050f] border border-primary/40">
                <svg width="16" height="16" viewBox="0 0 16 16">
                  <path d="M8 12 L 5 9 Q 8 6 11 9 Z" fill="#7ad67a" />
                  <path d="M3 7 Q 8 2 13 7" stroke="#7ad67a" strokeWidth="1.5" fill="none" />
                </svg>
                <span className="text-[11px] text-primary font-mono">Firebase · WiFi</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              </div>
            </div>

            {/* ESP32 board */}
            <div
              className="absolute"
              style={{
                left: 20,
                top: 180,
                width: 180,
                height: 160,
                background: "linear-gradient(180deg,#0a3a1a,#062812)",
                borderRadius: 8,
                boxShadow: "0 6px 18px rgba(0,0,0,0.45), inset 0 0 0 1px #1a5a32",
              }}
            >
              {/* USB port */}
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
              {/* ESP32 chip */}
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
              {/* Pin rows */}
              <div className="absolute left-2 top-2 right-2 flex justify-between">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div
                    key={i}
                    style={{
                      width: 6,
                      height: 6,
                      background: "#d4af37",
                      borderRadius: 1,
                    }}
                  />
                ))}
              </div>
              <div className="absolute left-2 bottom-2 right-2 flex justify-between">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div
                    key={i}
                    style={{
                      width: 6,
                      height: 6,
                      background: "#d4af37",
                      borderRadius: 1,
                    }}
                  />
                ))}
              </div>
              {/* Status LED */}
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
              {/* WiFi icon on board */}
              <div className="absolute" style={{ right: 8, bottom: 8 }}>
                <svg width="18" height="14" viewBox="0 0 18 14">
                  <path d="M9 11 L 6.5 8.5 Q 9 6.5 11.5 8.5 Z" fill="#7ad67a" />
                  <path d="M3 6 Q 9 0 15 6" stroke="#7ad67a" strokeWidth="1.5" fill="none" />
                </svg>
              </div>
            </div>

            {/* TFT module */}
            <div
              className="absolute"
              style={{
                right: 10,
                top: 60,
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

            {/* Push button */}
            <div className="absolute" style={{ left: 240, top: 380, width: 120 }}>
              <button
                onClick={startSession}
                className="relative block mx-auto group"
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
                aria-label="GPIO12 button"
              />
              <div className="text-center mt-3 text-[11px] text-primary font-mono">
                GPIO12 Button
              </div>
            </div>
          </div>
        </div>

        {/* Live Hardware State Panel */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-4">
          <div>
            <h4 className="text-lg font-serif text-primary">Live Hardware State</h4>
            <p className="text-xs text-muted-foreground">
              Mirrors what the ESP32 firmware is doing.
            </p>
          </div>

          <Stat label="ESP State" value={espStateLabel} testId="hw-esp-state" />
          <Stat
            label="Current Letter Key"
            value={currentLetter ? currentLetter.key : "—"}
            testId="hw-letter-key"
          />
          <div className="bg-[#05050f] border border-border rounded-lg p-3">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
              Arabic Letter
            </div>
            <div
              className="arabic-font text-3xl text-primary text-center"
              dir="rtl"
              data-testid="hw-arabic"
            >
              {currentLetter ? currentLetter.arabic : "—"}
            </div>
          </div>
          <Stat
            label="Recognized Speech"
            value={recognizedText || "—"}
            testId="hw-recognized"
            arabic
          />
          <Stat
            label="Firebase Result"
            value={fbResult}
            testId="hw-fb-result"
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
            testId="hw-score"
            color="text-primary"
          />
        </div>
      </div>

      <p className="text-sm text-muted-foreground italic">
        This built-in simulator follows the same Firebase state machine as the ESP32
        code. If Wokwi is unavailable, this still demonstrates the full AI-to-toy
        reaction flow.
      </p>
    </section>
  );
};

function Stat({
  label,
  value,
  testId,
  color = "text-foreground",
  arabic = false,
}: {
  label: string;
  value: string;
  testId?: string;
  color?: string;
  arabic?: boolean;
}) {
  return (
    <div className="bg-[#05050f] border border-border rounded-lg p-3">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
        {label}
      </div>
      <div
        className={`text-base ${color} ${arabic ? "arabic-font text-xl" : ""} break-words`}
        dir={arabic ? "rtl" : "ltr"}
        data-testid={testId}
      >
        {value}
      </div>
    </div>
  );
}
