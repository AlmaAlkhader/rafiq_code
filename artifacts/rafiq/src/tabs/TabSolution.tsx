import React, { useCallback, useEffect, useRef, useState } from "react";

const ARABIC_LETTERS = ["ع", "ح", "خ", "غ", "ق", "ص"];

const HOTSPOTS: Array<{
  id: string;
  label: string;
  topPct: number;
  leftPct: number;
  copy: string;
}> = [
  {
    id: "led",
    label: "LED",
    topPct: 3,
    leftPct: 50,
    copy: "Parent sets daily time → Rafiq calls child by name. The LED pulses to signal that it's time for today's Arabic practice session.",
  },
  {
    id: "face",
    label: "Face Screen",
    topPct: 25,
    leftPct: 50,
    copy: "ILI9341 TFT — Animated face. ESP32 reads the AI result and the TFT face reacts happy or sad. The child sees the letter while hearing it.",
  },
  {
    id: "button",
    label: "Button",
    topPct: 54,
    leftPct: 50,
    copy: "Child presses button → session begins. One press, no menus, no logins. Designed for children aged 3–8.",
  },
  {
    id: "mic",
    label: "Microphone",
    topPct: 70,
    leftPct: 22,
    copy: "INMP441 Mic — Captures voice. Child repeats the Arabic letter and the microphone captures the audio for Google Speech Recognition.",
  },
  {
    id: "speaker",
    label: "Speaker",
    topPct: 70,
    leftPct: 78,
    copy: "DFPlayer Mini + 3W Speaker — Outputs sound. Rafiq speaks the Arabic letter clearly from audio files on a micro-SD card. Works offline.",
  },
  {
    id: "cloud",
    label: "Parent Cloud",
    topPct: 90,
    leftPct: 50,
    copy: "Session syncs to Firebase via WiFi → Parent sees progress instantly. All scores, streaks, and letter results update in real time.",
  },
];

const ORBIT_ITEMS = [
  { emoji: "⏰", desc: "Clock — daily alarm" },
  { emoji: "🔘", desc: "Button — child presses to start" },
  { emoji: "🔊", desc: "Speaker — plays Arabic letter" },
  { emoji: "🎙", desc: "Microphone — captures voice" },
  { emoji: "🧠", desc: "AI Brain — classifies pronunciation" },
  { emoji: "☁️", desc: "Firebase cloud — syncs session" },
  { emoji: "📱", desc: "Parent phone — sees progress" },
];

// 7 steps — exact step text from the brief
const STORY_STEPS: Array<{ caption: string; activeHotspot: string; orbitIdx: number }> = [
  { caption: "LED",                                          activeHotspot: "led",     orbitIdx: 0 },
  { caption: "button pulse",                                 activeHotspot: "button",  orbitIdx: 1 },
  { caption: "speaker waves",                                activeHotspot: "speaker", orbitIdx: 2 },
  { caption: "letter on face",                               activeHotspot: "face",    orbitIdx: 2 },
  { caption: "mic pulse",                                    activeHotspot: "mic",     orbitIdx: 3 },
  { caption: "AI sparkle",                                   activeHotspot: "cloud",   orbitIdx: 4 },
  { caption: "happy face → parent phone receives progress",  activeHotspot: "cloud",   orbitIdx: 6 },
];

const CARDS = [
  {
    title: "Physical Companion",
    icon: "🤝",
    copy: "Rafiq sits on the child's desk. The child names it and builds a relationship with it — not another app to forget.",
  },
  {
    title: "Daily Autonomous Practice",
    icon: "📅",
    copy: "Every day at a parent-set time, Rafiq lights up, calls the child by name, and invites them to a pronunciation session.",
  },
  {
    title: "Instant AI Feedback",
    icon: "⚡",
    copy: "Google Speech Recognition classifies pronunciation. ESP32 reads the result — TFT face reacts happy or sad immediately.",
  },
];

const COMPARE_LEFT = [
  "Human teachers — expensive, unavailable daily",
  "Smartphone apps — require setup, screen time, internet",
  "YouTube videos — passive, no feedback",
  "All require parental involvement",
];

const COMPARE_RIGHT = [
  "Physical companion — child names it, forms a daily routine",
  "Autonomous daily session — calls child at scheduled time",
  "Real-time AI feedback — classifies pronunciation instantly",
  "Offline-first — works without internet",
];

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);
  return reduced;
}

function useMouseParallax(reducedMotion: boolean) {
  const [rot, setRot] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  const onMove = useCallback(
    (e: MouseEvent) => {
      if (reducedMotion || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = (e.clientX - cx) / (rect.width / 2);
      const dy = (e.clientY - cy) / (rect.height / 2);
      setRot({ x: -dy * 7, y: dx * 7 });
    },
    [reducedMotion]
  );

  useEffect(() => {
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, [onMove]);

  return { rot, containerRef };
}

function RafiqToy({
  rot,
  activeHotspotId,
  storyStep,
  glowing,
  onHotspotClick,
  reducedMotion,
}: {
  rot: { x: number; y: number };
  activeHotspotId: string | null;
  storyStep: number;
  glowing: boolean;
  onHotspotClick: (id: string) => void;
  reducedMotion: boolean;
}) {
  const storyHotspot = storyStep >= 0 ? STORY_STEPS[storyStep].activeHotspot : null;

  const isActive = (id: string) => (storyHotspot !== null ? storyHotspot === id : activeHotspotId === id);

  const showFaceLetter = storyStep === 3; // "letter on face" step (index 3)
  const showHappyFace = storyStep === 6; // "happy face → parent phone" step (index 6)
  const showPhoneReceive = storyStep === 6;

  const bodyW = 180;
  const bodyH = 280;

  return (
    <div
      style={{
        position: "relative",
        width: bodyW,
        height: bodyH,
        transformStyle: "preserve-3d",
        transform: `rotateX(${rot.x}deg) rotateY(${rot.y}deg)`,
        transition: reducedMotion ? "none" : "transform 0.15s ease-out",
      }}
    >
      {/* Body shell */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 40,
          background: "linear-gradient(160deg, #1a2040 0%, #0d1128 55%, #0a0c1e 100%)",
          border: `2px solid rgba(212,175,55,${glowing ? 0.65 : 0.28})`,
          boxShadow: `0 0 ${glowing ? 50 : 24}px rgba(212,175,55,${glowing ? 0.3 : 0.12}), 0 20px 50px rgba(0,0,0,0.6)`,
          transition: reducedMotion ? "none" : "border-color 0.3s, box-shadow 0.3s",
        }}
      />

      {/* Top LED */}
      <div
        style={{
          position: "absolute",
          top: -10,
          left: "50%",
          transform: "translateX(-50%)",
          width: 18,
          height: 18,
          borderRadius: "50%",
          background: isActive("led") ? "#ffd700" : "#6b4e00",
          boxShadow: `0 0 ${isActive("led") ? 22 : 6}px rgba(212,175,55,${isActive("led") ? 0.95 : 0.3})`,
          animation: reducedMotion ? "none" : isActive("led") ? "ledPulse 0.8s ease-in-out infinite" : undefined,
          transition: "background 0.4s, box-shadow 0.4s",
        }}
      />

      {/* Face screen bezel */}
      <div
        style={{
          position: "absolute",
          top: 36,
          left: "50%",
          transform: "translateX(-50%)",
          width: 120,
          height: 90,
          borderRadius: 14,
          background: "#03040f",
          border: `2px solid rgba(212,175,55,${isActive("face") ? 0.75 : 0.22})`,
          boxShadow: `0 0 ${isActive("face") ? 22 : 8}px rgba(212,175,55,${isActive("face") ? 0.7 : 0.18})`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          transition: "border-color 0.4s, box-shadow 0.4s",
        }}
      >
        {showFaceLetter ? (
          <div
            style={{
              fontFamily: "serif",
              fontSize: 50,
              color: "#ffd700",
              textShadow: "0 0 20px rgba(212,175,55,0.95)",
              animation: reducedMotion ? "none" : "letterPop 0.5s ease",
            }}
          >
            {ARABIC_LETTERS[2]}
          </div>
        ) : showHappyFace ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            <div style={{ display: "flex", gap: 20 }}>
              {[0, 1].map((i) => (
                <div
                  key={i}
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: "50%",
                    background: "#ffd700",
                    boxShadow: "0 0 10px #ffd700",
                    animation: reducedMotion ? "none" : `eyeBlink 3s ease-in-out infinite ${i * 0.1}s`,
                  }}
                />
              ))}
            </div>
            <div
              style={{
                width: 46,
                height: 20,
                borderRadius: "0 0 23px 23px",
                border: "3px solid #ffd700",
                borderTop: "none",
                boxShadow: "0 0 8px rgba(212,175,55,0.7)",
              }}
            />
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
            <div style={{ display: "flex", gap: 20 }}>
              {[0, 1].map((i) => (
                <div
                  key={i}
                  style={{
                    width: 16,
                    height: 16,
                    borderRadius: "50%",
                    background: "rgba(212,175,55,0.75)",
                    boxShadow: "0 0 8px rgba(212,175,55,0.5)",
                    animation: reducedMotion ? "none" : `eyeBlink 4s ease-in-out infinite ${i * 0.15}s`,
                  }}
                />
              ))}
            </div>
            <div style={{ width: 32, height: 4, borderRadius: 2, background: "rgba(212,175,55,0.4)" }} />
          </div>
        )}
      </div>

      {/* Big front button */}
      <div
        style={{
          position: "absolute",
          top: 148,
          left: "50%",
          transform: `translateX(-50%) ${isActive("button") && !reducedMotion ? "scale(1.1)" : "scale(1)"}`,
          width: 66,
          height: 66,
          borderRadius: "50%",
          background: isActive("button")
            ? "radial-gradient(circle, #ffd700 0%, #b8860b 80%)"
            : "radial-gradient(circle, #261c00 0%, #150f00 80%)",
          border: `3px solid rgba(212,175,55,${isActive("button") ? 1 : 0.45})`,
          boxShadow: `0 0 ${isActive("button") ? 28 : 8}px rgba(212,175,55,${isActive("button") ? 0.9 : 0.25}), 0 4px 10px rgba(0,0,0,0.5)`,
          transition: reducedMotion ? "none" : "all 0.35s ease",
        }}
      />

      {/* Microphone holes (left) */}
      <div style={{ position: "absolute", top: 232, left: 22, display: "flex", flexDirection: "column", gap: 5 }}>
        {[0, 1, 2].map((r) => (
          <div key={r} style={{ display: "flex", gap: 5 }}>
            {[0, 1].map((c) => (
              <div
                key={c}
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: "50%",
                  background: `rgba(212,175,55,${isActive("mic") ? 0.85 : 0.22})`,
                  boxShadow: isActive("mic") ? "0 0 6px rgba(212,175,55,0.8)" : "none",
                  transition: reducedMotion ? "none" : "background 0.3s, box-shadow 0.3s",
                }}
              />
            ))}
          </div>
        ))}
      </div>

      {/* Speaker holes (right) */}
      <div style={{ position: "absolute", top: 232, right: 22, display: "flex", flexDirection: "column", gap: 5 }}>
        {[0, 1, 2].map((r) => (
          <div key={r} style={{ display: "flex", gap: 5 }}>
            {[0, 1].map((c) => (
              <div
                key={c}
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: "50%",
                  background: `rgba(212,175,55,${isActive("speaker") ? 0.85 : 0.22})`,
                  boxShadow: isActive("speaker") ? "0 0 6px rgba(212,175,55,0.8)" : "none",
                  transition: reducedMotion ? "none" : "background 0.3s, box-shadow 0.3s",
                }}
              />
            ))}
          </div>
        ))}
      </div>

      {/* Speaker waves */}
      {isActive("speaker") && !reducedMotion && [1, 2, 3].map((i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            top: "50%",
            right: -i * 14 - 8,
            transform: "translateY(-50%)",
            width: 18,
            height: 18,
            borderRadius: "50%",
            border: "2px solid rgba(212,175,55,0.55)",
            animation: `speakerWave 1s ease-out infinite ${i * 0.22}s`,
            pointerEvents: "none",
          }}
        />
      ))}

      {/* Mic pulse rings */}
      {isActive("mic") && !reducedMotion && [1, 2].map((i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            bottom: 40,
            left: 12,
            width: 28,
            height: 28,
            borderRadius: "50%",
            border: "2px solid rgba(212,175,55,0.55)",
            animation: `micPulse 1.2s ease-out infinite ${i * 0.3}s`,
            pointerEvents: "none",
          }}
        />
      ))}

      {/* AI sparkles — step 5: "AI sparkle" (index 5) */}
      {storyStep === 5 && !reducedMotion && [0, 1, 2, 3].map((i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            top: `${18 + i * 17}%`,
            left: i % 2 === 0 ? -16 : "calc(100% + 6px)",
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: "#ffd700",
            boxShadow: "0 0 10px #ffd700",
            animation: `sparkle 0.85s ease-in-out infinite ${i * 0.2}s`,
            pointerEvents: "none",
          }}
        />
      ))}

      {/* Parent phone receives progress */}
      {showPhoneReceive && (
        <div
          style={{
            position: "absolute",
            bottom: -56,
            left: "50%",
            transform: "translateX(-50%)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 4,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              fontSize: 30,
              animation: reducedMotion ? "none" : "phoneReceive 0.7s ease-in-out infinite alternate",
              filter: "drop-shadow(0 0 8px rgba(212,175,55,0.8))",
            }}
          >
            📱
          </div>
          <div
            style={{
              fontSize: 10,
              color: "#d4af37",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              whiteSpace: "nowrap",
            }}
          >
            Progress received ✓
          </div>
        </div>
      )}

      {/* Hotspot dots — glow when clicked OR when current story step targets this hotspot */}
      {HOTSPOTS.map((h) => {
        const clickActive = activeHotspotId === h.id;
        const storyActive = storyHotspot === h.id;
        const active = clickActive || storyActive;
        return (
          <button
            key={h.id}
            onClick={() => onHotspotClick(h.id)}
            title={h.label}
            aria-label={`Learn about ${h.label}`}
            style={{
              position: "absolute",
              top: `${h.topPct}%`,
              left: `${h.leftPct}%`,
              transform: "translate(-50%, -50%)",
              width: 20,
              height: 20,
              borderRadius: "50%",
              background: active ? "rgba(212,175,55,0.9)" : "rgba(212,175,55,0.35)",
              border: "2px solid rgba(212,175,55,0.85)",
              boxShadow: active ? "0 0 14px rgba(212,175,55,0.9)" : "0 0 6px rgba(212,175,55,0.35)",
              cursor: "pointer",
              zIndex: 12,
              padding: 0,
              transition: reducedMotion ? "none" : "all 0.2s ease",
              animation: reducedMotion ? "none" : active ? undefined : "ledPulse 2.2s ease-in-out infinite",
            }}
          />
        );
      })}
    </div>
  );
}

function OrbitRing({
  storyStep,
  reducedMotion,
}: {
  storyStep: number;
  reducedMotion: boolean;
}) {
  const radius = 170;
  const size = radius * 2 + 50;
  const activeOrbitIdx = storyStep >= 0 ? STORY_STEPS[storyStep].orbitIdx : -1;

  return (
    <div
      style={{
        position: "absolute",
        width: size,
        height: size,
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
        pointerEvents: "none",
        zIndex: 1,
      }}
    >
      {/* Dashed track */}
      <div
        style={{
          position: "absolute",
          inset: 12,
          borderRadius: "50%",
          border: "1px dashed rgba(212,175,55,0.12)",
        }}
      />

      {/* Rotating container — all icons orbit together */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          animation: reducedMotion ? "none" : "orbitRing 22s linear infinite",
        }}
      >
        {ORBIT_ITEMS.map((item, i) => {
          const angleDeg = (i / ORBIT_ITEMS.length) * 360;
          const angleRad = (angleDeg * Math.PI) / 180;
          const cx = size / 2 + radius * Math.cos(angleRad - Math.PI / 2);
          const cy = size / 2 + radius * Math.sin(angleRad - Math.PI / 2);
          const isActive = i === activeOrbitIdx;
          return (
            <div
              key={item.emoji}
              title={item.desc}
              style={{
                position: "absolute",
                left: cx - 20,
                top: cy - 20,
                width: 40,
                height: 40,
                borderRadius: "50%",
                background: isActive ? "rgba(212,175,55,0.22)" : "rgba(12,16,38,0.85)",
                border: `2px solid rgba(212,175,55,${isActive ? 0.95 : 0.25})`,
                boxShadow: isActive ? "0 0 18px rgba(212,175,55,0.75)" : "none",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 18,
                transition: reducedMotion ? "none" : "background 0.5s, box-shadow 0.5s, border-color 0.5s",
                /* Counter-rotate so icon emoji stays upright as container orbits */
                animation: reducedMotion ? "none" : "counterOrbit 22s linear infinite",
              }}
            >
              {item.emoji}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function FloatingLetters({ storyStep, reducedMotion }: { storyStep: number; reducedMotion: boolean }) {
  const faceStep = storyStep === 3; // "letter on face" step
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden" }}>
      {ARABIC_LETTERS.map((letter, i) => {
        const isMain = faceStep && i === 2;
        return (
          <div
            key={letter}
            style={{
              position: "absolute",
              top: `${8 + (i * 14) % 72}%`,
              left: `${4 + (i * 15) % 84}%`,
              fontSize: isMain ? 0 : 24 + (i % 3) * 7,
              color: "rgba(212,175,55,0.22)",
              fontFamily: "serif",
              textShadow: "0 0 10px rgba(212,175,55,0.25)",
              animation: reducedMotion ? "none" : `floatLetter${i} ${8 + i * 1.2}s ease-in-out infinite`,
              transition: reducedMotion ? "none" : "font-size 0.5s ease",
              userSelect: "none",
            }}
          >
            {letter}
          </div>
        );
      })}
    </div>
  );
}

export const TabSolution: React.FC = () => {
  const reducedMotion = usePrefersReducedMotion();
  const { rot, containerRef } = useMouseParallax(reducedMotion);

  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(null);
  const [glowing, setGlowing] = useState(false);
  const [storyRunning, setStoryRunning] = useState(false);
  const [storyStep, setStoryStep] = useState(-1);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [rafiqSideVisible, setRafiqSideVisible] = useState(false);
  const comparisonRef = useRef<HTMLDivElement>(null);

  // Story step auto-advance
  useEffect(() => {
    if (!storyRunning || storyStep < 0) return;
    timerRef.current = setTimeout(() => {
      if (storyStep < STORY_STEPS.length - 1) {
        setStoryStep((s) => s + 1);
      } else {
        setStoryRunning(false);
        setStoryStep(-1);
      }
    }, 2600);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [storyRunning, storyStep]);

  // Intersection observer for comparison section
  useEffect(() => {
    const el = comparisonRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setRafiqSideVisible(true); },
      { threshold: 0.25 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const startStory = () => { setStoryRunning(true); setStoryStep(0); };
  const stopStory = () => {
    setStoryRunning(false);
    setStoryStep(-1);
    if (timerRef.current) clearTimeout(timerRef.current);
  };

  const handleHotspotClick = (id: string) => {
    setActiveHotspotId((prev) => (prev === id ? null : id));
  };

  const currentStepData = storyStep >= 0 ? STORY_STEPS[storyStep] : null;
  const panelHotspot = HOTSPOTS.find((h) => h.id === (currentStepData?.activeHotspot ?? activeHotspotId));

  return (
    <div style={{ overflowX: "hidden" }}>
      {/* ── Keyframes ──────────────────────────────────────────────────── */}
      <style>{`
        @keyframes orbitRing {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }
        @keyframes counterOrbit {
          from { transform: rotate(0deg); }
          to   { transform: rotate(-360deg); }
        }
        @keyframes ledPulse {
          0%,100% { opacity:1; }
          50%     { opacity:0.45; }
        }
        @keyframes eyeBlink {
          0%,88%,100% { transform:scaleY(1); }
          93%          { transform:scaleY(0.08); }
        }
        @keyframes speakerWave {
          0%   { transform:translateY(-50%) scale(0.6); opacity:0.75; }
          100% { transform:translateY(-50%) scale(2.6); opacity:0; }
        }
        @keyframes micPulse {
          0%   { transform:scale(1);   opacity:0.75; }
          100% { transform:scale(2.8); opacity:0; }
        }
        @keyframes sparkle {
          0%,100% { transform:scale(1);   opacity:1; }
          50%     { transform:scale(1.9); opacity:0.35; }
        }
        @keyframes letterPop {
          0%  { transform:scale(0.2); opacity:0; }
          65% { transform:scale(1.2); }
          100%{ transform:scale(1);   opacity:1; }
        }
        @keyframes floatToy {
          0%,100% { transform:translateY(0px); }
          50%     { transform:translateY(-13px); }
        }
        @keyframes phoneReceive {
          0%   { transform:translateX(-50%) scale(1)   rotate(-8deg); }
          100% { transform:translateX(-50%) scale(1.2) rotate(8deg); }
        }
        @keyframes floatLetter0 { 0%,100%{transform:translate(0,0)rotate(-3deg);}50%{transform:translate(8px,-15px)rotate(3deg);} }
        @keyframes floatLetter1 { 0%,100%{transform:translate(0,0)rotate(2deg);}50%{transform:translate(-9px,-13px)rotate(-3deg);} }
        @keyframes floatLetter2 { 0%,100%{transform:translate(0,0)rotate(-2deg);}50%{transform:translate(11px,-17px)rotate(4deg);} }
        @keyframes floatLetter3 { 0%,100%{transform:translate(0,0)rotate(4deg);}50%{transform:translate(-7px,-11px)rotate(-2deg);} }
        @keyframes floatLetter4 { 0%,100%{transform:translate(0,0)rotate(-1deg);}50%{transform:translate(9px,-13px)rotate(2deg);} }
        @keyframes floatLetter5 { 0%,100%{transform:translate(0,0)rotate(3deg);}50%{transform:translate(-8px,-18px)rotate(-4deg);} }
        @keyframes cardTilt0 { 0%,100%{transform:perspective(700px) rotateY(-6deg) rotateX(3deg) translateY(0);}  50%{transform:perspective(700px) rotateY(-6deg) rotateX(3deg) translateY(-6px);} }
        @keyframes cardTilt1 { 0%,100%{transform:perspective(700px) rotateY(0deg)  rotateX(3deg) translateY(0);}  50%{transform:perspective(700px) rotateY(0deg)  rotateX(3deg) translateY(-9px);} }
        @keyframes cardTilt2 { 0%,100%{transform:perspective(700px) rotateY(6deg)  rotateX(3deg) translateY(0);}  50%{transform:perspective(700px) rotateY(6deg)  rotateX(3deg) translateY(-6px);} }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after { animation-duration: 0.001ms !important; animation-iteration-count: 1 !important; transition-duration: 0.001ms !important; }
        }
      `}</style>

      {/* ── Hero 3D Scene ─────────────────────────────────────────────── */}
      <section
        ref={containerRef}
        style={{
          position: "relative",
          minHeight: "100vh",
          background: "radial-gradient(ellipse at 50% 55%, #0e1a30 0%, #060810 100%)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "flex-start",
          padding: "36px 20px 56px",
          perspective: 900,
          overflow: "hidden",
          marginLeft: -24,
          marginRight: -24,
        }}
      >
        <FloatingLetters storyStep={storyStep} reducedMotion={reducedMotion} />

        <h2
          style={{
            fontFamily: "serif",
            fontSize: "clamp(1.5rem, 3.5vw, 2.6rem)",
            color: "#d4af37",
            textShadow: "0 0 28px rgba(212,175,55,0.45)",
            textAlign: "center",
            marginBottom: 32,
            position: "relative",
            zIndex: 2,
          }}
        >
          Meet Rafiq — Your Child's Daily Arabic Companion
        </h2>

        {/* Scene row: toy+orbit left, panel right */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 40,
            flexWrap: "wrap",
            position: "relative",
            zIndex: 2,
          }}
        >
          {/* Toy + orbit wrapper */}
          <div
            style={{
              position: "relative",
              width: 420,
              height: 420,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            {/* Orbit ring behind toy */}
            <OrbitRing storyStep={storyStep} reducedMotion={reducedMotion} />

            {/* Pedestal glow */}
            <div
              style={{
                position: "absolute",
                bottom: 60,
                left: "50%",
                transform: "translateX(-50%)",
                width: 200,
                height: 24,
                borderRadius: "50%",
                background: "radial-gradient(ellipse, rgba(212,175,55,0.22) 0%, transparent 70%)",
                filter: "blur(6px)",
                zIndex: 0,
              }}
            />

            {/* Floating + parallax toy */}
            <div
              style={{
                animation: reducedMotion ? "none" : "floatToy 4.2s ease-in-out infinite",
                position: "relative",
                zIndex: 4,
              }}
              onMouseEnter={() => setGlowing(true)}
              onMouseLeave={() => setGlowing(false)}
            >
              <RafiqToy
                rot={rot}
                activeHotspotId={activeHotspotId}
                storyStep={storyStep}
                glowing={glowing}
                onHotspotClick={handleHotspotClick}
                reducedMotion={reducedMotion}
              />
            </div>
          </div>

          {/* Explanation panel */}
          <div
            style={{
              width: 270,
              minHeight: 180,
              background: "rgba(8,10,28,0.88)",
              border: "1px solid rgba(212,175,55,0.28)",
              borderRadius: 18,
              padding: "24px 22px",
              backdropFilter: "blur(14px)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              gap: 10,
            }}
          >
            {currentStepData ? (
              <>
                <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.12em", color: "rgba(212,175,55,0.55)" }}>
                  Step {storyStep + 1} of {STORY_STEPS.length}
                </div>
                <p style={{ color: "#ffd700", lineHeight: 1.5, fontSize: 22, margin: 0, fontFamily: "serif", textShadow: "0 0 16px rgba(212,175,55,0.5)" }}>
                  {currentStepData.caption}
                </p>
                <div style={{ display: "flex", gap: 5, marginTop: 6, flexWrap: "wrap" }}>
                  {STORY_STEPS.map((_, i) => (
                    <div
                      key={i}
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        background: i <= storyStep ? "#d4af37" : "rgba(212,175,55,0.18)",
                        transition: reducedMotion ? "none" : "background 0.35s",
                      }}
                    />
                  ))}
                </div>
              </>
            ) : panelHotspot ? (
              <>
                <div style={{ fontFamily: "serif", fontSize: 17, color: "#d4af37" }}>
                  {panelHotspot.label}
                </div>
                <p style={{ color: "rgba(215,215,228,0.82)", lineHeight: 1.65, fontSize: 14, margin: 0 }}>
                  {panelHotspot.copy}
                </p>
              </>
            ) : (
              <>
                <div style={{ fontFamily: "serif", fontSize: 16, color: "rgba(212,175,55,0.65)" }}>
                  Explore Rafiq
                </div>
                <p style={{ color: "rgba(195,195,210,0.55)", lineHeight: 1.65, fontSize: 13, margin: 0 }}>
                  Tap the glowing dots on the toy to learn about each part, or press Play to see the daily routine.
                </p>
              </>
            )}
          </div>
        </div>

        {/* Story controls */}
        <div style={{ marginTop: 36, display: "flex", gap: 12, position: "relative", zIndex: 2 }}>
          {!storyRunning ? (
            <button
              onClick={startStory}
              style={{
                padding: "12px 30px",
                borderRadius: 40,
                background: "linear-gradient(135deg, #d4af37, #9a7010)",
                color: "#000",
                fontFamily: "serif",
                fontSize: 15,
                fontWeight: 700,
                border: "none",
                cursor: "pointer",
                boxShadow: "0 0 22px rgba(212,175,55,0.38)",
                letterSpacing: "0.04em",
              }}
            >
              ▶ Play Rafiq's Daily Routine
            </button>
          ) : (
            <button
              onClick={stopStory}
              style={{
                padding: "12px 30px",
                borderRadius: 40,
                background: "rgba(212,175,55,0.08)",
                color: "#d4af37",
                fontFamily: "serif",
                fontSize: 15,
                border: "2px solid rgba(212,175,55,0.45)",
                cursor: "pointer",
              }}
            >
              ■ Stop
            </button>
          )}
        </div>
      </section>

      {/* ── Why This Is Different — 3D tilted cards ────────────────────── */}
      <section className="max-w-5xl mx-auto px-4 mt-20 pb-4">
        <h3
          style={{
            fontFamily: "serif",
            fontSize: "clamp(1.3rem, 3vw, 1.9rem)",
            color: "#d4af37",
            textAlign: "center",
            marginBottom: 32,
          }}
        >
          Why This Is Different
        </h3>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
            gap: 22,
          }}
        >
          {CARDS.map((card, i) => (
            <div
              key={card.title}
              style={{
                background: "linear-gradient(145deg, #101828, #0c1020)",
                border: "1px solid rgba(212,175,55,0.28)",
                borderRadius: 20,
                padding: "26px 24px",
                animation: reducedMotion ? "none" : `cardTilt${i} ${5.2 + i * 0.6}s ease-in-out infinite`,
                boxShadow: "0 8px 30px rgba(0,0,0,0.5), inset 0 0 0 1px rgba(212,175,55,0.07)",
                display: "flex",
                flexDirection: "column",
                gap: 12,
              }}
            >
              <div style={{ fontSize: 30 }}>{card.icon}</div>
              <div style={{ fontFamily: "serif", fontSize: 17, color: "#d4af37" }}>{card.title}</div>
              <p style={{ color: "rgba(205,205,218,0.78)", lineHeight: 1.65, fontSize: 14, margin: 0 }}>
                {card.copy}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ── From Lesson to Friendship ─────────────────────────────────── */}
      <section className="max-w-5xl mx-auto px-4 mt-20" ref={comparisonRef}>
        <h3
          style={{
            fontFamily: "serif",
            fontSize: "clamp(1.3rem, 3vw, 1.9rem)",
            color: "#d4af37",
            textAlign: "center",
            marginBottom: 32,
          }}
        >
          From Lesson to Friendship
        </h3>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 16,
          }}
        >
          {/* Traditional */}
          <div
            style={{
              background: "rgba(18,18,28,0.55)",
              border: "1px solid rgba(90,90,110,0.28)",
              borderRadius: 16,
              padding: "22px 24px",
            }}
          >
            <div
              style={{
                fontFamily: "serif",
                fontSize: 14,
                color: "rgba(170,170,190,0.65)",
                marginBottom: 14,
                textTransform: "uppercase",
                letterSpacing: "0.1em",
              }}
            >
              Traditional Learning
            </div>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 12 }}>
              {COMPARE_LEFT.map((item) => (
                <li
                  key={item}
                  style={{
                    color: "rgba(170,170,188,0.6)",
                    fontSize: 13,
                    lineHeight: 1.55,
                    paddingLeft: 14,
                    borderLeft: "2px solid rgba(90,90,110,0.28)",
                  }}
                >
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Rafiq side */}
          <div
            style={{
              background: rafiqSideVisible
                ? "linear-gradient(135deg, rgba(212,175,55,0.07) 0%, rgba(150,110,14,0.05) 100%)"
                : "rgba(18,18,28,0.55)",
              border: `1px solid rgba(212,175,55,${rafiqSideVisible ? 0.48 : 0.18})`,
              borderRadius: 16,
              padding: "22px 24px",
              boxShadow: rafiqSideVisible ? "0 0 28px rgba(212,175,55,0.1)" : "none",
              transition: reducedMotion ? "none" : "all 0.9s ease",
              cursor: "default",
            }}
            onMouseEnter={(e) => {
              const el = e.currentTarget as HTMLDivElement;
              el.style.boxShadow = "0 0 36px rgba(212,175,55,0.2)";
              el.style.borderColor = "rgba(212,175,55,0.65)";
            }}
            onMouseLeave={(e) => {
              const el = e.currentTarget as HTMLDivElement;
              el.style.boxShadow = rafiqSideVisible ? "0 0 28px rgba(212,175,55,0.1)" : "none";
              el.style.borderColor = `rgba(212,175,55,${rafiqSideVisible ? 0.48 : 0.18})`;
            }}
          >
            <div
              style={{
                fontFamily: "serif",
                fontSize: 14,
                color: "#d4af37",
                marginBottom: 14,
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                textShadow: rafiqSideVisible ? "0 0 10px rgba(212,175,55,0.45)" : "none",
                transition: reducedMotion ? "none" : "text-shadow 0.9s ease",
              }}
            >
              Rafiq
            </div>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 12 }}>
              {COMPARE_RIGHT.map((item) => (
                <li
                  key={item}
                  style={{
                    color: rafiqSideVisible ? "rgba(218,218,230,0.88)" : "rgba(170,170,188,0.6)",
                    fontSize: 13,
                    lineHeight: 1.55,
                    paddingLeft: 14,
                    borderLeft: `2px solid rgba(212,175,55,${rafiqSideVisible ? 0.55 : 0.18})`,
                    transition: reducedMotion ? "none" : "all 0.7s ease",
                  }}
                >
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ── Final Statement ───────────────────────────────────────────── */}
      <section
        style={{
          textAlign: "center",
          padding: "56px 24px 16px",
          maxWidth: 680,
          margin: "0 auto",
        }}
      >
        <p
          style={{
            fontFamily: "serif",
            fontSize: "clamp(1.1rem, 2.8vw, 1.65rem)",
            color: "#d4af37",
            textShadow: "0 0 28px rgba(212,175,55,0.38)",
            lineHeight: 1.65,
            fontWeight: 400,
            margin: 0,
          }}
        >
          Rafiq turns Arabic pronunciation practice into a daily friendship.
        </p>
      </section>
    </div>
  );
};
