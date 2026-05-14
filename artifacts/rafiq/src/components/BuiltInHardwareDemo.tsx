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
  {
    key: "ayn",
    arabic: "ع",
    label: "AYN",
    displayName: "Ayn - ع",
    accepted: ["عين", "ع", "العين", "حرف عين", "عينه", "عين ا"],
  },
  {
    key: "ha",
    arabic: "ح",
    label: "HA",
    displayName: "Ha - ح",
    accepted: ["حاء", "ح", "حا", "ها", "حرف حاء", "حرف ح"],
  },
  {
    key: "kha",
    arabic: "خ",
    label: "KHA",
    displayName: "Kha - خ",
    accepted: ["خاء", "خ", "خا", "حرف خاء", "حرف خ"],
  },
  {
    key: "ghayn",
    arabic: "غ",
    label: "GHAYN",
    displayName: "Ghayn - غ",
    accepted: ["غين", "غ", "الغين", "حرف غين", "غينه"],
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
    .replace(/[^\u0600-\u06FFa-zA-Z\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function checkPronunciation(letterKey: string, transcript: string): boolean {
  const def =
    RAFIQ_LETTERS.find((l) => l.key === letterKey) ||
    RAFIQ_LETTERS.find((l) => l.arabic === letterKey) ||
    RAFIQ_LETTERS.find((l) => l.label === letterKey);
  if (!def) return false;

  const normalizedTranscript = normalizeArabic(transcript);
  const compactTranscript = normalizedTranscript.replace(/\s+/g, "");

  return def.accepted.some((value) => {
    const normalizedAccepted = normalizeArabic(value);
    const compactAccepted = normalizedAccepted.replace(/\s+/g, "");
    return (
      compactTranscript === compactAccepted ||
      normalizedTranscript.includes(normalizedAccepted) ||
      compactTranscript.includes(compactAccepted)
    );
  });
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
  abort?: () => void;
  onresult:
    | ((e: {
        resultIndex: number;
        results: ArrayLike<
          ArrayLike<{ transcript: string }> & { isFinal: boolean }
        >;
      }) => void)
    | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
  onspeechend: (() => void) | null;
};

type FaceProps = {
  state: EspState;
  letter: LetterDef | null;
  letterIndex: number;
  total: number;
  score: number;
  retryCount: number;
};

// ---------- ESP32 firmware palette (matches main.cpp) ----------
const TFT = {
  BG: "#FFFF84",
  WHITE: "#FFFFFF",
  BLACK: "#000000",
  BLUE: "#0069FF",
  RED: "#FF0000",
  GREEN: "#00FF00",
  PINK: "#FF7152",
  BROWN: "#844100",
  YELLOW: "#FFFF00",
};

function EyesPair({
  cxLeft,
  cxRight,
  cy,
  rOuter,
  rBlue,
  rPupil,
  shineDx,
  shineDy,
  rShine,
}: {
  cxLeft: number;
  cxRight: number;
  cy: number;
  rOuter: number;
  rBlue: number;
  rPupil: number;
  shineDx: number;
  shineDy: number;
  rShine: number;
}) {
  return (
    <>
      <circle cx={cxLeft} cy={cy} r={rOuter} fill={TFT.BLACK} />
      <circle cx={cxLeft} cy={cy} r={rBlue} fill={TFT.BLUE} />
      <circle cx={cxLeft} cy={cy} r={rPupil} fill={TFT.BLACK} />
      <circle cx={cxLeft - shineDx} cy={cy - shineDy} r={rShine} fill={TFT.WHITE} />
      <circle cx={cxRight} cy={cy} r={rOuter} fill={TFT.BLACK} />
      <circle cx={cxRight} cy={cy} r={rBlue} fill={TFT.BLUE} />
      <circle cx={cxRight} cy={cy} r={rPupil} fill={TFT.BLACK} />
      <circle cx={cxRight - shineDx} cy={cy - shineDy} r={rShine} fill={TFT.WHITE} />
    </>
  );
}

/**
 * SVG TFT face using the ESP32 firmware's 320x240 (setRotation(1))
 * coordinate system. preserveAspectRatio="none" lets it stretch to whatever
 * box the overlay sits in, so the same shape coordinates work even when the
 * black ILI9341 area on the photo is portrait-shaped.
 */
function TftOverlay({ state, letter, letterIndex, total, score, retryCount }: FaceProps) {
  return (
    <svg
      viewBox="0 0 320 240"
      preserveAspectRatio="none"
      className="w-full h-full block"
      style={{
        fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
      }}
      data-testid="tft-screen"
    >
      <rect x="0" y="0" width="320" height="240" fill={TFT.BG} />

      {state === "waiting" && (
        <>
          <EyesPair
            cxLeft={100}
            cxRight={220}
            cy={120}
            rOuter={35}
            rBlue={20}
            rPupil={9}
            shineDx={10}
            shineDy={10}
            rShine={6}
          />
          <rect x="65" y="75" width="70" height="8" rx="4" fill={TFT.BROWN} />
          <rect x="185" y="75" width="70" height="8" rx="4" fill={TFT.BROWN} />
          <circle cx="45" cy="145" r="18" fill={TFT.PINK} />
          <circle cx="275" cy="145" r="18" fill={TFT.PINK} />
          <rect x="120" y="175" width="80" height="10" rx="5" fill={TFT.RED} />
          <text x="60" y="25" fill={TFT.BLACK} fontSize="16" fontWeight="bold">
            Press to Start!
          </text>
          <text x="68" y="225" fill={TFT.BLACK} fontSize="12">
            Rafiq - Arabic Coach
          </text>
        </>
      )}

      {state === "listening" && letter && (
        <>
          <EyesPair
            cxLeft={85}
            cxRight={235}
            cy={105}
            rOuter={42}
            rBlue={24}
            rPupil={10}
            shineDx={13}
            shineDy={13}
            rShine={7}
          />
          <circle cx="160" cy="198" r="26" fill={TFT.BLACK} />
          <circle cx="160" cy="198" r="14" fill={TFT.RED} />
          <text x="60" y="25" fill={TFT.BLACK} fontSize="16" fontWeight="bold">
            Letter {letterIndex + 1} of {total}
          </text>
          <text
            x="160"
            y="170"
            fill={TFT.BROWN}
            fontSize="22"
            fontWeight="bold"
            textAnchor="middle"
          >
            {letter.label}
          </text>
          {retryCount > 0 && (
            <g data-testid="retry-badge">
              <rect
                x="220"
                y="32"
                width="90"
                height="22"
                rx="6"
                fill={TFT.RED}
                stroke={TFT.BLACK}
                strokeWidth="2"
              />
              <text
                x="265"
                y="48"
                fill={TFT.WHITE}
                fontSize="14"
                fontWeight="bold"
                textAnchor="middle"
              >
                Try {retryCount + 1}
              </text>
            </g>
          )}
        </>
      )}

      {state === "correct" && (
        <>
          <EyesPair
            cxLeft={100}
            cxRight={220}
            cy={120}
            rOuter={35}
            rBlue={20}
            rPupil={9}
            shineDx={10}
            shineDy={10}
            rShine={6}
          />
          <rect x="48" y="48" width="70" height="8" rx="4" fill={TFT.BROWN} />
          <rect x="202" y="48" width="70" height="8" rx="4" fill={TFT.BROWN} />
          <circle cx="42" cy="155" r="18" fill={TFT.PINK} />
          <circle cx="278" cy="155" r="18" fill={TFT.PINK} />
          {/* Smile: green disc with BG mask on top to leave a half-moon */}
          <circle cx="160" cy="195" r="34" fill={TFT.GREEN} />
          <circle cx="160" cy="178" r="32" fill={TFT.BG} />
          <rect x="93" y="155" width="134" height="44" fill={TFT.BG} />
          <text x="10" y="25" fill={TFT.BLACK} fontSize="18" fontWeight="bold">
            Correct!
          </text>
          <text x="260" y="20" fill={TFT.BLACK} fontSize="14" fontWeight="bold">
            {score}/{total}
          </text>
        </>
      )}

      {state === "wrong" && (
        <>
          <EyesPair
            cxLeft={90}
            cxRight={230}
            cy={120}
            rOuter={35}
            rBlue={20}
            rPupil={9}
            shineDx={10}
            shineDy={10}
            rShine={6}
          />
          <rect x="48" y="60" width="70" height="8" rx="4" fill={TFT.BROWN} />
          <rect x="202" y="60" width="70" height="8" rx="4" fill={TFT.BROWN} />
          {/* Frown: red disc with BG mask below to leave an upside-down half-moon */}
          <circle cx="160" cy="210" r="35" fill={TFT.RED} />
          <circle cx="160" cy="195" r="33" fill={TFT.BG} />
          <rect x="95" y="175" width="130" height="38" fill={TFT.BG} />
          <text x="75" y="25" fill={TFT.BLACK} fontSize="18" fontWeight="bold">
            Try again!
          </text>
          <text x="260" y="20" fill={TFT.BLACK} fontSize="14" fontWeight="bold">
            {score}/{total}
          </text>
        </>
      )}

      {state === "score" && (
        <>
          <text x="50" y="65" fill={TFT.BLACK} fontSize="28" fontWeight="bold">
            Well done!
          </text>
          <text x="88" y="135" fill={TFT.BROWN} fontSize="24" fontWeight="bold">
            Score: {score} / {total}
          </text>
          <text x="80" y="175" fill={TFT.BLACK} fontSize="16">
            {tierFor(score)}
          </text>
          {[80, 130, 180].map((x, i) => (
            <text
              key={x}
              x={x}
              y={215}
              fill={i < score ? TFT.YELLOW : TFT.BROWN}
              fontSize="34"
              fontWeight="bold"
            >
              ★
            </text>
          ))}
        </>
      )}
    </svg>
  );
}

// ---------- Overlay positions on circuit_image.png (% of image container) ----------
// The container preserves the image aspect ratio (3000 x 2491). These
// percentages sit over the actual hardware in the photo: the black ILI9341
// area, the breadboard push button, and the INMP441 mic module. Adjust here
// only if the image changes.
const MAX_WRONG_ATTEMPTS_PER_LETTER = 3;

const OVERLAYS = {
  tft: { left: 10.7, top: 29.0, width: 16.4, height: 42.0 },
  button: { left: 32.4, top: 51.4, width: 8.8, height: 10.4 },
  mic: { left: 82.0, top: 77.8, width: 11.5, height: 12.5 },
};

export const BuiltInHardwareDemo: React.FC = () => {
  const [espState, setEspState] = useState<EspState>("waiting");
  const [sessionLetters, setSessionLetters] = useState<LetterDef[]>([]);
  const [letterIndex, setLetterIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [retryCount, setRetryCount] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);
  const [pressed, setPressed] = useState(false);
  const [recognizedText, setRecognizedText] = useState("");
  const [fbResult, setFbResult] = useState<string>("idle");
  const [micListening, setMicListening] = useState(false);
  const [micHint, setMicHint] = useState<string>("");
  const [lastFbPath, setLastFbPath] = useState<string>("—");
  const [voiceMode, setVoiceMode] = useState<VoiceMode>("en");
  const [debug, setDebug] = useState<{
    lockedKey: string;
    lockedIndex: number;
    accepted: string[];
    rawTranscript: string;
    normalizedTranscript: string;
    result: boolean;
  } | null>(null);
  const voiceModeRef = useRef<VoiceMode>("en");
  useEffect(() => {
    voiceModeRef.current = voiceMode;
  }, [voiceMode]);

  const stateRef = useRef<EspState>("waiting");
  const lettersRef = useRef<LetterDef[]>([]);
  const indexRef = useRef(0);
  const scoreRef = useRef(0);
  const processedIndexRef = useRef<number>(-1);
  const wrongAttemptsRef = useRef<number>(0);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const liveMicTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const liveMicRunIdRef = useRef<number>(0);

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
      if (liveMicTimeoutRef.current) clearTimeout(liveMicTimeoutRef.current);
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

  const handleResult = (correct: boolean, transcript: string, lockedIndex: number) => {
    const idx = lockedIndex;
    if (processedIndexRef.current === idx) return;
    processedIndexRef.current = idx;

    const letters = lettersRef.current;
    const def = letters[idx];
    if (!def) return;

    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    if (resetTimer.current) clearTimeout(resetTimer.current);

    if (!correct) {
      // Wrong answer — show feedback, then return the SAME letter to listening,
      // unless we've hit the per-letter retry cap, in which case skip ahead.
      wrongAttemptsRef.current += 1;
      const reachedCap =
        wrongAttemptsRef.current >= MAX_WRONG_ATTEMPTS_PER_LETTER;

      update(ref(db, "/session/current"), {
        recognizedText: transcript,
        result: "wrong",
        isCorrect: false,
        status: reachedCap ? "skipped" : "wrong_try_again",
        attempts: wrongAttemptsRef.current,
        maxAttempts: MAX_WRONG_ATTEMPTS_PER_LETTER,
      });
      setLastFbPath("/session/current");

      setEspState("wrong");
      speakFeedback("wrong", voiceModeRef.current);

      if (reachedCap) {
        // Record the skipped letter and advance to the next one.
        set(ref(db, `/session/results/${idx}`), {
          letter: def.key,
          letterArabic: def.arabic,
          expected: def.accepted[0],
          recognizedText: transcript,
          correct: false,
          skipped: true,
          attempts: wrongAttemptsRef.current,
        });
        setLastFbPath(`/session/results/${idx}`);

        advanceTimer.current = setTimeout(() => {
          wrongAttemptsRef.current = 0;
          const nextIdx = idx + 1;
          if (nextIdx >= letters.length) {
            set(ref(db, "/session/summary"), {
              complete: true,
              score: scoreRef.current,
              total: letters.length,
            });
            setLastFbPath("/session/summary");
            setEspState("score");
            resetTimer.current = setTimeout(() => {
              setEspState("waiting");
              setSessionLetters([]);
              setLetterIndex(0);
              processedIndexRef.current = -1;
            }, 3500);
          } else {
            processedIndexRef.current = -1;
            setLetterIndex(nextIdx);
            writeCurrentLetter(letters[nextIdx], nextIdx, letters.length);
            setEspState("listening");
            setRecognizedText("");
          }
        }, 1500);
        return;
      }

      advanceTimer.current = setTimeout(() => {
        // Reset the per-attempt guard so the same index can be scored again.
        processedIndexRef.current = -1;
        // Re-write the same letter as a fresh listening node.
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
          attempts: wrongAttemptsRef.current,
          maxAttempts: MAX_WRONG_ATTEMPTS_PER_LETTER,
        });
        setLastFbPath("/session/current");
        setEspState("listening");
        setRecognizedText("");
        // Bump retry counter for this same letter and trigger the shake.
        setRetryCount((c) => c + 1);
        setShakeKey((k) => k + 1);
        // letterIndex stays unchanged — same letter stays active.
      }, 1500);
      return;
    }

    // Correct answer — record result, bump score, advance.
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
    });
    set(ref(db, "/session/score"), newScore);
    setLastFbPath(`/session/results/${idx}`);

    setEspState("correct");

    // Voice feedback runs only after result is decided and after the mic is
    // no longer listening, so it cannot interfere with recognition.
    speakFeedback("correct", voiceModeRef.current);

    advanceTimer.current = setTimeout(() => {
      wrongAttemptsRef.current = 0;
      const nextIdx = idx + 1;
      if (nextIdx >= letters.length) {
        set(ref(db, "/session/summary"), {
          complete: true,
          score: newScore,
          total: letters.length,
        });
        setLastFbPath("/session/summary");
        setEspState("score");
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
        // New letter — clear any retry indicator from the previous one.
        setRetryCount(0);
      }
    }, 1500);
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
    setRetryCount(0);
    processedIndexRef.current = -1;
    wrongAttemptsRef.current = 0;
    writeCurrentLetter(letters[0], 0, letters.length);
    setEspState("listening");
  };

  const handleMicClick = async () => {
    // Safety guard: only the live demo mic can drive a session, and only while
    // the toy is in the listening state.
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

    // Lock the target letter at the moment the mic starts. The recognition
    // callback below uses this captured value, NOT React state or Firebase,
    // so a late-arriving transcript will always be compared to the correct
    // letter even if state has advanced.
    const lockedLetter = lettersRef.current[indexRef.current];
    const lockedIndex = indexRef.current;
    if (!lockedLetter) return;

    // Cancel any in-flight Rafiq voice feedback so the mic does not pick up
    // the toy's own voice and so there's no chance of an "aborted" race.
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    // Abort any previous recognition session safely before opening a new one.
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort?.();
      } catch {
        // ignore
      }
    }
    if (liveMicTimeoutRef.current) {
      clearTimeout(liveMicTimeoutRef.current);
      liveMicTimeoutRef.current = null;
    }

    // Bump run id — every previous callback will see a stale id and bail.
    const runId = liveMicRunIdRef.current + 1;
    liveMicRunIdRef.current = runId;

    // Clear the previous letter's result fields (without disturbing the rest
    // of the current node).
    update(ref(db, "/session/current"), {
      result: "pending",
      recognizedText: "",
      isCorrect: null,
    });

    // Small delay so the speechSynthesis cancel and any prior recognizer
    // teardown actually settle before we open the mic.
    await new Promise((resolve) => setTimeout(resolve, 250));
    if (liveMicRunIdRef.current !== runId) return;

    const rec = new Ctor();
    rec.lang = "ar-SA";
    rec.continuous = false;
    // Capture interim text too — if the browser fails to deliver a final
    // result we can still use the latest interim transcript on onend.
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    let gotFinalTranscript = false;
    let latestTranscript = "";
    let alreadyProcessed = false;

    const clearLiveTimeout = () => {
      if (liveMicTimeoutRef.current) {
        clearTimeout(liveMicTimeoutRef.current);
        liveMicTimeoutRef.current = null;
      }
    };

    const cleanup = () => {
      clearLiveTimeout();
      if (liveMicRunIdRef.current === runId) {
        setMicListening(false);
      }
    };

    const showSilenceHint = (msg: string) => {
      setMicHint(msg);
      // Keep the same letter active. Do NOT mark wrong, do NOT advance.
      update(ref(db, "/session/current"), {
        status: "listening",
        result: "pending",
        recognizedText: "",
        isCorrect: null,
      });
    };

    const processTranscript = (transcript: string) => {
      if (alreadyProcessed) return;
      if (liveMicRunIdRef.current !== runId) return;

      const clean = String(transcript || "").trim();

      if (!clean) {
        // Silence path — never score as wrong.
        cleanup();
        try {
          rec.stop();
        } catch {
          // ignore
        }
        showSilenceHint("I did not hear clearly. Try again.");
        return;
    }

      alreadyProcessed = true;
      cleanup();

      try {
        rec.stop();
      } catch {
        // ignore
      }

      setRecognizedText(clean);

      const normalized = normalizeArabic(clean);
      const isCorrect = checkPronunciation(lockedLetter.key, clean);
      setDebug({
        lockedKey: lockedLetter.key,
        lockedIndex,
        accepted: lockedLetter.accepted,
        rawTranscript: clean,
        normalizedTranscript: normalized,
        result: isCorrect,
      });
      handleResult(isCorrect, clean, lockedIndex);
    };

    rec.onstart = () => {
      if (liveMicRunIdRef.current !== runId) return;
      setMicHint("Listening… speak the letter name.");
    };

    rec.onresult = (event) => {
      if (liveMicRunIdRef.current !== runId) return;
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result?.[0]?.transcript ?? "";
        if (transcript.trim()) {
          latestTranscript = transcript;
        }
        if (result.isFinal && transcript.trim()) {
          gotFinalTranscript = true;
          processTranscript(transcript);
          return;
        }
      }
    };

    rec.onspeechend = () => {
      // Give the browser a brief moment to deliver a final result.
      setTimeout(() => {
        try {
          rec.stop();
        } catch {
          // ignore
        }
      }, 250);
    };

    rec.onerror = (e) => {
      if (liveMicRunIdRef.current !== runId) return;
      cleanup();
      if (e.error === "no-speech") {
        showSilenceHint("I did not hear clearly. Try again.");
        return;
      }
      if (e.error === "aborted") {
        return;
      }
      setMicHint(`Mic error: ${e.error}. Tap again.`);
    };

    rec.onend = () => {
      if (liveMicRunIdRef.current !== runId) return;
      cleanup();
      // If onend arrived without a final result but we captured interim
      // text along the way, use that.
      if (!alreadyProcessed && !gotFinalTranscript && latestTranscript.trim()) {
        processTranscript(latestTranscript);
        return;
      }
      // Truly nothing was captured — silence path, never wrong.
      if (!alreadyProcessed && !latestTranscript.trim()) {
        showSilenceHint("I did not hear clearly. Click the mic and try again.");
      }
    };

    recognitionRef.current = rec;
    setMicListening(true);
    setMicHint("Listening… speak the letter name.");

    try {
      rec.start();
    } catch (err) {
      cleanup();
      setMicHint(`Mic could not start: ${(err as Error).message}. Click again.`);
      return;
    }

    // Safety timeout — never scores wrong. If we have interim text we use
    // it; otherwise we just prompt for a retry.
    liveMicTimeoutRef.current = setTimeout(() => {
      if (liveMicRunIdRef.current !== runId) return;
      if (alreadyProcessed) return;
      if (latestTranscript.trim()) {
        processTranscript(latestTranscript);
        return;
      }
      cleanup();
      try {
        rec.stop();
      } catch {
        // ignore
      }
      showSilenceHint("I did not hear clearly. Try again.");
    }, 7000);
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

            {/* TFT overlay (live screen content) — clipped strictly to the black ILI9341 area */}
            <div
              key={`tft-shake-${shakeKey}`}
              className="absolute pointer-events-none"
              style={{
                left: `${OVERLAYS.tft.left}%`,
                top: `${OVERLAYS.tft.top}%`,
                width: `${OVERLAYS.tft.width}%`,
                height: `${OVERLAYS.tft.height}%`,
                overflow: "hidden",
                animation:
                  shakeKey > 0 ? "rafiqRetryShake 520ms ease-in-out" : undefined,
              }}
              data-testid="tft-overlay"
              data-retry-count={retryCount}
            >
              <TftOverlay
                state={espState}
                letter={currentLetter}
                letterIndex={letterIndex}
                total={sessionLetters.length || 3}
                score={score}
                retryCount={retryCount}
              />
            </div>

            {/* Push button hotspot */}
            <button
              onClick={startSession}
              title="GPIO12 Start Button"
              aria-label="GPIO12 Start Button"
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
                GPIO12 Start Button
              </span>
            </button>

            {/* Mic hotspot */}
            <button
              onClick={handleMicClick}
              disabled={micListening}
              title="AI Mic Bridge"
              aria-label="AI Mic Bridge"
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
                animation: micListening
                  ? "rafiqMicPulse 1.2s ease-in-out infinite"
                  : "none",
              }}
            >
              <Mic
                className="absolute inset-0 m-auto"
                style={{ color: micListening ? "#2a1f00" : "#d4af37" }}
                size={20}
              />
              <span className="absolute -bottom-7 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-[#05050f] border border-primary/60 text-[10px] text-primary font-mono whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                AI Mic Bridge
              </span>
            </button>
          </div>

          <div
            className="mt-4 text-center text-xs text-muted-foreground"
            data-testid="mic-instruction"
          >
            Speak the full letter name, like{" "}
            <span className="text-primary font-medium">عين، خاء، قاف، صاد</span>.
          </div>

          {micHint && (
            <div
              className="mt-2 text-center text-sm text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg py-2"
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

        {debug && (
          <div
            className="bg-[#05050f] border border-border rounded-xl p-4 text-xs font-mono space-y-1"
            data-testid="comparison-debug"
          >
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">
              Comparison Debug (last mic attempt)
            </div>
            <div>
              <span className="text-muted-foreground">locked letter key: </span>
              <span className="text-primary">{debug.lockedKey}</span>
              <span className="text-muted-foreground"> (index {debug.lockedIndex})</span>
            </div>
            <div>
              <span className="text-muted-foreground">expected accepted: </span>
              <span className="arabic-font" dir="rtl">{debug.accepted.join(" · ")}</span>
            </div>
            <div>
              <span className="text-muted-foreground">raw transcript: </span>
              <span className="arabic-font" dir="rtl">{debug.rawTranscript || "—"}</span>
            </div>
            <div>
              <span className="text-muted-foreground">normalized transcript: </span>
              <span className="arabic-font" dir="rtl">{debug.normalizedTranscript || "—"}</span>
            </div>
            <div>
              <span className="text-muted-foreground">result: </span>
              <span className={debug.result ? "text-emerald-400" : "text-rose-400"}>
                {debug.result ? "true" : "false"}
              </span>
            </div>
          </div>
        )}
      </section>

      <style>{`
        @keyframes rafiqMicPulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.08); }
        }
        @keyframes rafiqRetryShake {
          0%, 100% { transform: translateX(0); }
          15% { transform: translateX(-6px) rotate(-0.6deg); }
          30% { transform: translateX(6px) rotate(0.6deg); }
          45% { transform: translateX(-5px) rotate(-0.5deg); }
          60% { transform: translateX(5px) rotate(0.5deg); }
          75% { transform: translateX(-3px); }
          90% { transform: translateX(3px); }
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
