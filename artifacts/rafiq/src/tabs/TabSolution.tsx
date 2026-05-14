import React, { useState, useEffect, useRef, useCallback } from 'react';

const ROUTINE_STEPS = [
  { emoji: '🌅', title: 'Wakes Up', desc: 'Rafiq lights up and calls the child by name at the scheduled time.' },
  { emoji: '🔘', title: 'Press the Button', desc: 'Child presses the big friendly button to start the session.' },
  { emoji: '🔊', title: 'Listen', desc: 'Rafiq speaks an Arabic letter clearly through its speaker.' },
  { emoji: '🎤', title: 'Repeat', desc: 'Child repeats the letter into the microphone.' },
  { emoji: '✨', title: 'AI Feedback', desc: 'Google Speech AI instantly classifies pronunciation and Rafiq reacts.' },
];

const STORY_STEPS = [
  { caption: 'LED glows — Rafiq wakes up and greets the child', expr: 'led' },
  { caption: 'Child presses the big button — session begins!', expr: 'button' },
  { caption: 'Speaker plays Arabic letter sound clearly', expr: 'speak' },
  { caption: 'Letter appears on Rafiq\'s screen face', expr: 'letter' },
  { caption: 'Microphone lights up — child repeats the letter', expr: 'mic' },
  { caption: 'AI sparkles — processing pronunciation in the cloud', expr: 'ai' },
  { caption: 'Happy face! Great pronunciation — Rafiq celebrates', expr: 'happy' },
  { caption: 'Session syncs to parent dashboard instantly', expr: 'done' },
];

type Expression = 'idle' | 'led' | 'button' | 'speak' | 'letter' | 'mic' | 'ai' | 'happy' | 'done';

function RafiqToy({ expression, tiltX, tiltY }: { expression: Expression; tiltX: number; tiltY: number }) {
  const isHappy = expression === 'happy' || expression === 'done';
  const isAI = expression === 'ai';
  const isMic = expression === 'mic';
  const isSpeak = expression === 'speak';
  const isButton = expression === 'button';
  const isLED = expression === 'led';
  const isLetter = expression === 'letter';

  return (
    <div
      className="rafiq-toy-wrap"
      style={{ transform: `perspective(600px) rotateX(${tiltY}deg) rotateY(${tiltX}deg)` }}
    >
      <svg width="180" height="220" viewBox="0 0 180 220" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Shadow */}
        <ellipse cx="90" cy="215" rx="52" ry="8" fill="rgba(0,0,0,0.15)" />

        {/* Body */}
        <rect x="30" y="70" width="120" height="130" rx="28" fill="#FFF8E7" stroke="#F4D03F" strokeWidth="2.5" />

        {/* LED on top */}
        <rect x="83" y="48" width="14" height="28" rx="5" fill="#E8E0D0" stroke="#D4B896" strokeWidth="1.5" />
        <circle cx="90" cy="44" r="9" fill={isLED ? '#FFD700' : '#C8C0B0'} className={isLED ? 'led-glow' : ''} />

        {/* Screen face */}
        <rect x="42" y="82" width="96" height="72" rx="12" fill={isHappy ? '#E8F5E9' : isAI ? '#EDE7F6' : '#E3F2FD'} stroke={isHappy ? '#66BB6A' : isAI ? '#9575CD' : '#90CAF9'} strokeWidth="2" />

        {/* Eyes */}
        {isHappy ? (
          <>
            <path d="M60 112 Q67 104 74 112" stroke="#4CAF50" strokeWidth="3" strokeLinecap="round" fill="none" />
            <path d="M106 112 Q113 104 120 112" stroke="#4CAF50" strokeWidth="3" strokeLinecap="round" fill="none" />
          </>
        ) : isAI ? (
          <>
            <circle cx="67" cy="112" r="7" fill="#9575CD" className="ai-pulse" />
            <circle cx="113" cy="112" r="7" fill="#9575CD" className="ai-pulse" />
            <circle cx="67" cy="112" r="3" fill="#fff" />
            <circle cx="113" cy="112" r="3" fill="#fff" />
          </>
        ) : (
          <>
            <ellipse cx="67" cy="112" rx="8" ry="8" fill={isMic ? '#F06292' : '#42A5F5'} className={isMic ? 'mic-glow' : ''} />
            <ellipse cx="113" cy="112" rx="8" ry="8" fill={isMic ? '#F06292' : '#42A5F5'} className={isMic ? 'mic-glow' : ''} />
            <circle cx="69" cy="110" r="2.5" fill="white" />
            <circle cx="115" cy="110" r="2.5" fill="white" />
          </>
        )}

        {/* Letter on screen or mouth */}
        {isLetter ? (
          <text x="90" y="148" textAnchor="middle" fontSize="24" fontFamily="serif" fill="#1565C0" fontWeight="bold">ع</text>
        ) : isHappy ? (
          <path d="M72 138 Q90 152 108 138" stroke="#4CAF50" strokeWidth="3" strokeLinecap="round" fill="none" />
        ) : (
          <rect x="72" y="138" width="36" height="5" rx="2.5" fill="#B0BEC5" />
        )}

        {/* Speaker holes left side */}
        {[0, 1, 2].map(i => (
          <rect key={i} x="36" y={100 + i * 14} width="4" height="8" rx="2" fill={isSpeak ? '#FF8A65' : '#D0C8B8'} className={isSpeak ? 'speaker-pulse' : ''} />
        ))}

        {/* Speaker holes right side */}
        {[0, 1, 2].map(i => (
          <rect key={i} x="140" y={100 + i * 14} width="4" height="8" rx="2" fill={isSpeak ? '#FF8A65' : '#D0C8B8'} className={isSpeak ? 'speaker-pulse' : ''} />
        ))}

        {/* Big button */}
        <circle cx="90" cy="173" r="16" fill={isButton ? '#FF7043' : '#FFAB91'} stroke={isButton ? '#E64A19' : '#FF8A65'} strokeWidth="2.5" className={isButton ? 'button-pulse' : ''} />
        <circle cx="90" cy="173" r="10" fill={isButton ? '#FF5722' : '#FF7043'} />

        {/* Mic dot */}
        <circle cx="62" cy="173" r="6" fill={isMic ? '#F06292' : '#E0D8C8'} className={isMic ? 'mic-glow' : ''} />

        {/* AI sparkles */}
        {isAI && (
          <>
            <text x="22" y="95" fontSize="14" className="sparkle-float">✨</text>
            <text x="148" y="85" fontSize="12" className="sparkle-float2">⭐</text>
            <text x="30" y="170" fontSize="10" className="sparkle-float">✦</text>
          </>
        )}

        {/* Happy particles */}
        {isHappy && (
          <>
            <text x="15" y="90" fontSize="13" className="sparkle-float">🎉</text>
            <text x="148" y="90" fontSize="13" className="sparkle-float2">⭐</text>
            <text x="25" y="165" fontSize="11" className="sparkle-float">💫</text>
          </>
        )}
      </svg>
    </div>
  );
}

export const TabSolution: React.FC = () => {
  const [name, setName] = useState('رفيق');
  const [nameTouched, setNameTouched] = useState(false);
  const [activeStep, setActiveStep] = useState<number | null>(null);
  const [expression, setExpression] = useState<Expression>('idle');
  const [storyRunning, setStoryRunning] = useState(false);
  const [storyStep, setStoryStep] = useState(-1);
  const [tiltX, setTiltX] = useState(0);
  const [tiltY, setTiltY] = useState(0);
  const toyRef = useRef<HTMLDivElement>(null);
  const storyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const storyRunningRef = useRef(false);

  const stepExpressions: Expression[] = ['led', 'button', 'speak', 'letter', 'mic', 'ai', 'happy', 'done'];
  const routineExpressions: Expression[] = ['led', 'button', 'speak', 'mic', 'ai'];

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!toyRef.current) return;
    const rect = toyRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = (e.clientX - cx) / (rect.width / 2);
    const dy = (e.clientY - cy) / (rect.height / 2);
    setTiltX(dx * 10);
    setTiltY(-dy * 8);
  }, []);

  const handleMouseLeave = useCallback(() => {
    setTiltX(0);
    setTiltY(0);
  }, []);

  const stopStory = useCallback(() => {
    if (storyTimerRef.current) clearTimeout(storyTimerRef.current);
    storyRunningRef.current = false;
    setStoryRunning(false);
    setStoryStep(-1);
    setExpression('idle');
  }, []);

  const runStory = useCallback(() => {
    if (storyRunningRef.current) {
      stopStory();
      return;
    }
    storyRunningRef.current = true;
    setStoryRunning(true);
    setStoryStep(0);
    setExpression(stepExpressions[0]);

    let step = 0;
    const advance = () => {
      step += 1;
      if (step >= STORY_STEPS.length || !storyRunningRef.current) {
        storyRunningRef.current = false;
        setStoryRunning(false);
        setStoryStep(-1);
        setExpression('idle');
        return;
      }
      setStoryStep(step);
      setExpression(stepExpressions[step]);
      storyTimerRef.current = setTimeout(advance, 1800);
    };
    storyTimerRef.current = setTimeout(advance, 1800);
  }, [stopStory]);

  useEffect(() => {
    return () => {
      if (storyTimerRef.current) clearTimeout(storyTimerRef.current);
      storyRunningRef.current = false;
    };
  }, []);

  const speechBubble = activeStep !== null
    ? `${ROUTINE_STEPS[activeStep].title}!`
    : storyRunning && storyStep >= 0
      ? STORY_STEPS[storyStep].caption.split('—')[0].trim()
      : nameTouched && name.trim()
        ? `Hi, I'm ${name}!`
        : 'Ready to practice?';

  return (
    <div className="sol-root">
      <style>{`
        .sol-root {
          --solution-bg: #0a0a1a;
          --solution-bg-2: #131327;
          --card-bg: rgba(18, 18, 40, 0.82);
          --card-border: rgba(224, 183, 48, 0.35);
          --gold: #e0b730;
          --cream: #fff7df;
          --coral: #ff8a65;
          --mint: #5ee6c5;
          --pink: #ff9ac7;
          --soft-blue: #7ec8ff;

          max-width: 980px;
          margin: 0 auto;
          padding: 1.5rem 1rem 5rem;
          color: var(--cream);
          font-family: 'Inter', system-ui, sans-serif;
          background:
            radial-gradient(1200px 600px at 50% -10%, rgba(224,183,48,0.10), transparent 60%),
            radial-gradient(800px 500px at 100% 100%, rgba(126,200,255,0.07), transparent 60%),
            linear-gradient(180deg, var(--solution-bg) 0%, var(--solution-bg-2) 100%);
          border-radius: 28px;
        }

        /* ── Hero ── */
        .sol-hero {
          text-align: center;
          padding: 2rem 1rem 1rem;
        }
        .sol-hero h2,
        .sol-hero p,
        .sol-hero .sol-stage {
          animation: solHeroIn 600ms cubic-bezier(.22,.9,.32,1) both;
        }
        .sol-hero h2 { animation-delay: 0ms; }
        .sol-hero p  { animation-delay: 120ms; }
        .sol-hero .sol-stage { animation-delay: 240ms; }
        @keyframes solHeroIn {
          from { opacity: 0; transform: translateY(8px) scale(.96); }
          to   { opacity: 1; transform: translateY(0)   scale(1); }
        }
        @media (prefers-reduced-motion: reduce) {
          .sol-hero h2,
          .sol-hero p,
          .sol-hero .sol-stage {
            animation: none;
          }
        }
        .sol-hero h2 {
          font-size: clamp(2rem, 5vw, 3.2rem);
          font-weight: 800;
          color: var(--gold);
          margin-bottom: .5rem;
          letter-spacing: -0.5px;
          text-shadow: 0 2px 24px rgba(224,183,48,0.25);
        }
        .sol-hero p {
          font-size: clamp(1rem, 2.5vw, 1.25rem);
          color: var(--cream);
          opacity: .85;
          max-width: 560px;
          margin: 0 auto 1.5rem;
          line-height: 1.6;
        }

        .sol-stage {
          position: relative;
          display: flex;
          justify-content: center;
          align-items: center;
          min-height: 280px;
          margin: 0 auto;
          max-width: 420px;
          user-select: none;
        }

        /* Floating letters */
        .floating-letter {
          position: absolute;
          font-family: 'Noto Naskh Arabic', serif;
          font-size: 2.2rem;
          opacity: .85;
          animation: floatBubble 6s ease-in-out infinite;
          pointer-events: none;
          text-shadow: 0 0 18px currentColor;
        }
        .fl-1 { top: 8%; left: 4%;  animation-delay: 0s;   color: var(--gold); }
        .fl-2 { top: 15%; right: 8%; animation-delay: 1.4s; color: var(--soft-blue); }
        .fl-3 { bottom: 18%; left: 10%; animation-delay: 0.7s; color: var(--mint); }
        .fl-4 { bottom: 12%; right: 5%; animation-delay: 2.1s; color: var(--coral); }

        @keyframes floatBubble {
          0%, 100% { transform: translateY(0) rotate(-5deg); }
          50%       { transform: translateY(-18px) rotate(5deg); }
        }

        /* Toy */
        .rafiq-toy-wrap {
          transition: transform 0.12s ease;
          filter: drop-shadow(0 12px 28px rgba(30,58,95,0.18));
          cursor: pointer;
          animation: toyFloat 3.5s ease-in-out infinite;
        }
        @keyframes toyFloat {
          0%, 100% { transform: perspective(600px) translateY(0); }
          50%       { transform: perspective(600px) translateY(-10px); }
        }
        .rafiq-toy-wrap:hover { animation-play-state: paused; }

        /* Speech bubble */
        .speech-bubble {
          position: absolute;
          top: 0;
          right: -10px;
          background: linear-gradient(135deg, rgba(255,247,223,0.96), rgba(255,226,140,0.92));
          border: 1px solid rgba(224,183,48,0.7);
          border-radius: 16px 16px 16px 4px;
          padding: .5rem .9rem;
          font-size: .85rem;
          font-weight: 600;
          color: #181225;
          max-width: 200px;
          text-align: left;
          box-shadow: 0 6px 18px rgba(0,0,0,.35), 0 0 18px rgba(224,183,48,0.25);
          transition: all .3s ease;
          z-index: 2;
        }
        .speech-bubble::after {
          content: '';
          position: absolute;
          bottom: -10px;
          left: 12px;
          border: 5px solid transparent;
          border-top-color: rgba(224,183,48,0.7);
        }

        /* LED glow */
        .led-glow { filter: drop-shadow(0 0 8px #FFD700); animation: ledPulse 1s ease-in-out infinite; }
        @keyframes ledPulse { 0%,100% { opacity: 1; } 50% { opacity: .5; } }

        /* AI pulse */
        .ai-pulse { animation: aiPulse 0.7s ease-in-out infinite alternate; }
        @keyframes aiPulse { from { r: 7; } to { r: 9; } }

        /* Mic glow */
        .mic-glow { filter: drop-shadow(0 0 6px #F06292); animation: micPulse 0.6s ease-in-out infinite alternate; }
        @keyframes micPulse { from { opacity: 1; } to { opacity: .5; } }

        /* Speaker */
        .speaker-pulse { animation: speakerPulse 0.5s ease-in-out infinite alternate; }
        @keyframes speakerPulse { from { opacity: 1; } to { opacity: .3; } }

        /* Button pulse */
        .button-pulse { animation: btnPulse 0.5s ease-in-out infinite alternate; }
        @keyframes btnPulse { from { transform: scale(1); } to { transform: scale(1.08); } }

        /* Sparkles */
        .sparkle-float  { animation: floatBubble 1.2s ease-in-out infinite; display: inline; }
        .sparkle-float2 { animation: floatBubble 1.5s ease-in-out infinite reverse; display: inline; }

        /* ── Name section ── */
        .sol-name-section {
          background: linear-gradient(145deg, rgba(18,18,40,0.95), rgba(31,27,57,0.9));
          border: 1px solid var(--card-border);
          border-radius: 24px;
          padding: 2rem;
          text-align: center;
          margin: 2rem 0;
          position: relative;
          overflow: hidden;
          box-shadow: 0 18px 45px rgba(0,0,0,0.35), 0 0 25px rgba(224,183,48,0.08);
        }
        .sol-name-section h3 {
          font-size: 1.4rem;
          font-weight: 700;
          color: var(--gold);
          margin-bottom: .75rem;
        }
        .sol-name-input {
          border: 1px solid rgba(224,183,48,0.45);
          border-radius: 12px;
          padding: .6rem 1.1rem;
          font-size: 1.15rem;
          font-family: 'Noto Naskh Arabic', serif;
          direction: rtl;
          outline: none;
          background: rgba(5, 5, 18, 0.85);
          color: var(--cream);
          transition: border-color .2s, box-shadow .2s;
          text-align: center;
          width: 240px;
        }
        .sol-name-input:focus {
          border-color: var(--gold);
          box-shadow: 0 0 0 3px rgba(224,183,48,0.18), 0 0 20px rgba(224,183,48,0.35);
        }
        .sol-name-label {
          display: block;
          font-size: .9rem;
          color: var(--cream);
          opacity: .75;
          margin-bottom: .5rem;
        }
        .heart-accent {
          font-size: 1.4rem;
          display: inline-block;
          animation: heartBeat 1.2s ease-in-out infinite;
          margin-left: .5rem;
        }
        @keyframes heartBeat {
          0%, 100% { transform: scale(1); }
          50%       { transform: scale(1.3); }
        }

        /* ── Routine cards ── */
        .sol-routine {
          margin: 2.5rem 0;
        }
        .sol-routine h3 {
          font-size: 1.4rem;
          font-weight: 700;
          color: var(--gold);
          text-align: center;
          margin-bottom: 1.25rem;
        }
        .routine-cards {
          display: flex;
          gap: 1rem;
          flex-wrap: wrap;
          justify-content: center;
          align-items: flex-end;
          padding-bottom: .75rem;
        }
        .routine-cards .routine-card:nth-child(1) { --arc-y: 14px; }
        .routine-cards .routine-card:nth-child(2) { --arc-y: 6px; }
        .routine-cards .routine-card:nth-child(3) { --arc-y: 0px; }
        .routine-cards .routine-card:nth-child(4) { --arc-y: 6px; }
        .routine-cards .routine-card:nth-child(5) { --arc-y: 14px; }
        .routine-card {
          --arc-y: 0px;
          background: linear-gradient(145deg, rgba(18,18,40,0.95), rgba(31,27,57,0.9));
          border-radius: 18px;
          padding: 1.25rem .9rem 1rem;
          width: 140px;
          text-align: center;
          cursor: pointer;
          border: 1px solid var(--card-border);
          color: var(--cream);
          box-shadow: 0 14px 32px rgba(0,0,0,0.35), 0 0 18px rgba(224,183,48,0.06);
          transition: transform .2s, box-shadow .2s, border-color .2s;
          position: relative;
          transform: translateY(var(--arc-y));
        }
        .routine-card:hover, .routine-card.active {
          transform: translateY(calc(var(--arc-y) - 6px)) scale(1.04);
          border-color: rgba(224,183,48,0.7);
          box-shadow: 0 22px 48px rgba(0,0,0,0.45), 0 0 26px rgba(224,183,48,0.22);
        }
        .routine-card.active { border-color: var(--gold); }
        .routine-card .emoji { font-size: 2rem; margin-bottom: .4rem; filter: drop-shadow(0 2px 6px rgba(0,0,0,0.4)); }
        .routine-card .card-title { font-weight: 700; font-size: .9rem; color: var(--gold); margin-bottom: .3rem; }
        .routine-card .card-desc  { font-size: .72rem; color: var(--cream); opacity: .8; line-height: 1.45; }
        .step-num {
          position: absolute;
          top: -10px;
          left: 50%;
          transform: translateX(-50%);
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: linear-gradient(135deg, var(--gold), var(--coral));
          color: #181225;
          font-size: .72rem;
          font-weight: 800;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 2px 10px rgba(224,183,48,0.45);
        }

        /* ── Story button ── */
        .sol-story-section {
          text-align: center;
          margin: 1rem 0 2rem;
        }
        .story-btn {
          background: linear-gradient(135deg, var(--gold), var(--coral));
          color: #181225;
          border: 1px solid rgba(255,247,223,0.35);
          border-radius: 50px;
          padding: .85rem 2.2rem;
          font-size: 1rem;
          font-weight: 800;
          cursor: pointer;
          box-shadow: 0 8px 26px rgba(224,183,48,0.35), 0 0 24px rgba(255,138,101,0.18);
          transition: transform .15s, box-shadow .15s;
          letter-spacing: .3px;
        }
        .story-btn:hover { transform: translateY(-2px); box-shadow: 0 12px 34px rgba(224,183,48,0.5), 0 0 30px rgba(255,138,101,0.3); }
        .story-caption {
          margin-top: 1rem;
          font-size: .95rem;
          color: var(--cream);
          opacity: .85;
          font-style: italic;
          min-height: 1.5rem;
          transition: opacity .3s;
        }
        .story-steps-dots {
          display: flex;
          gap: .4rem;
          justify-content: center;
          margin-top: .75rem;
        }
        .story-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: rgba(255,247,223,0.25);
          transition: background .3s, transform .3s;
        }
        .story-dot.active { background: var(--gold); transform: scale(1.4); box-shadow: 0 0 8px var(--gold); }
        .story-dot.done   { background: var(--mint); }

        /* ── Feature cards ── */
        .sol-features {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: 1.25rem;
          margin: 2.5rem 0;
        }
        .feature-card {
          background: linear-gradient(145deg, rgba(18,18,40,0.95), rgba(31,27,57,0.9));
          border: 1px solid var(--card-border);
          border-radius: 24px;
          padding: 1.75rem 1.4rem;
          box-shadow: 0 18px 45px rgba(0,0,0,0.35), 0 0 25px rgba(224,183,48,0.08);
          border-top: 3px solid;
          transition: transform .2s, box-shadow .2s, border-color .2s;
          position: relative;
          overflow: hidden;
          color: var(--cream);
        }
        .feature-card:hover {
          transform: translateY(-6px) rotateX(3deg);
          border-color: rgba(224,183,48,0.65);
          box-shadow: 0 24px 60px rgba(0,0,0,0.45), 0 0 30px rgba(224,183,48,0.22);
        }
        .feature-card:nth-child(1) { border-top-color: var(--coral); }
        .feature-card:nth-child(2) { border-top-color: var(--soft-blue); }
        .feature-card:nth-child(3) { border-top-color: var(--mint); }
        .feature-card .card-icon  {
          font-size: 1.8rem;
          margin-bottom: .85rem;
          width: 56px;
          height: 56px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          background: linear-gradient(135deg, rgba(255,138,101,0.22), rgba(224,183,48,0.22));
          border: 1px solid rgba(224,183,48,0.35);
          box-shadow: 0 0 18px rgba(224,183,48,0.18);
        }
        .feature-card:nth-child(2) .card-icon {
          background: linear-gradient(135deg, rgba(126,200,255,0.22), rgba(94,230,197,0.22));
        }
        .feature-card:nth-child(3) .card-icon {
          background: linear-gradient(135deg, rgba(94,230,197,0.22), rgba(255,154,199,0.22));
        }
        .feature-card .card-title { font-size: 1.05rem; font-weight: 700; color: var(--gold); margin-bottom: .5rem; }
        .feature-card .card-body  { font-size: .875rem; color: var(--cream); opacity: .82; line-height: 1.6; }
        .feature-card::after {
          content: '';
          position: absolute;
          bottom: -30px; right: -30px;
          width: 110px; height: 110px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(224,183,48,0.12), transparent 70%);
        }

        /* ── Comparison ── */
        .sol-compare {
          background: linear-gradient(145deg, rgba(18,18,40,0.7), rgba(31,27,57,0.6));
          border: 1px solid var(--card-border);
          border-radius: 24px;
          padding: 2rem;
          margin: 2.5rem 0;
        }
        .sol-compare h3 {
          font-size: 1.4rem;
          font-weight: 700;
          color: var(--gold);
          text-align: center;
          margin-bottom: 1.5rem;
        }
        .compare-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1.25rem;
        }
        .compare-col {
          border-radius: 18px;
          padding: 1.25rem;
        }
        .compare-col.traditional {
          background: linear-gradient(145deg, rgba(20,20,32,0.85), rgba(30,30,46,0.75));
          border: 1px solid rgba(255,247,223,0.12);
          opacity: .9;
        }
        .compare-col.rafiq-col {
          border: 1px solid rgba(224,183,48,0.55);
          background: linear-gradient(145deg, rgba(45,33,12,0.85), rgba(31,27,57,0.9));
          animation: rafiqShimmer 3s ease-in-out infinite alternate;
        }
        @keyframes rafiqShimmer {
          from { box-shadow: 0 0 0 rgba(224,183,48,0); }
          to   { box-shadow: 0 0 28px rgba(224,183,48,0.35), 0 0 12px rgba(255,138,101,0.18); }
        }
        .compare-col h4 {
          font-size: 1rem;
          font-weight: 700;
          margin-bottom: .75rem;
        }
        .compare-col.traditional h4 { color: rgba(255,247,223,0.55); }
        .compare-col.rafiq-col h4  { color: var(--gold); }
        .compare-col ul { list-style: none; padding: 0; margin: 0; }
        .compare-col li {
          font-size: .85rem;
          color: var(--cream);
          opacity: .75;
          padding: .4rem 0;
          border-bottom: 1px solid rgba(255,247,223,0.08);
          display: flex;
          gap: .5rem;
          align-items: flex-start;
        }
        .compare-col.rafiq-col li { color: var(--cream); opacity: 1; font-weight: 500; }
        .compare-col li:last-child { border-bottom: none; }
        .compare-icon { flex-shrink: 0; }

        .sol-tagline {
          text-align: center;
          font-size: clamp(1.1rem, 3vw, 1.5rem);
          font-weight: 800;
          color: var(--cream);
          margin-top: 2rem;
          line-height: 1.45;
          padding: 1.75rem;
          background: linear-gradient(135deg, rgba(224,183,48,0.18), rgba(255,138,101,0.12));
          border-radius: 18px;
          border-left: 4px solid var(--gold);
          box-shadow: inset 0 0 30px rgba(224,183,48,0.08);
        }

        @media (max-width: 600px) {
          .compare-grid { grid-template-columns: 1fr; }
          .routine-cards { gap: .6rem; }
          .routine-card { width: 110px; }
          .sol-stage { min-height: 240px; }
        }
      `}</style>

      {/* ── Section 1: Hero ── */}
      <section className="sol-hero">
        <h2>Meet Rafiq — <span dir="rtl" style={{ fontFamily: "'Noto Naskh Arabic', serif" }}>رفيق</span></h2>
        <p>A friendly AI-powered toy companion that makes Arabic pronunciation practice feel like play — every single day.</p>

        <div
          className="sol-stage"
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          ref={toyRef}
        >
          <span className="floating-letter fl-1" aria-hidden>ع</span>
          <span className="floating-letter fl-2" aria-hidden>خ</span>
          <span className="floating-letter fl-3" aria-hidden>ق</span>
          <span className="floating-letter fl-4" aria-hidden>ص</span>

          <div style={{ position: 'relative' }}>
            <RafiqToy expression={expression} tiltX={tiltX} tiltY={tiltY} />
            <div className="speech-bubble" aria-live="polite">{speechBubble}</div>
          </div>
        </div>
      </section>

      {/* ── Section 2: Name Your Rafiq ── */}
      <section className="sol-name-section">
        <h3>Name Your Rafiq <span className="heart-accent">💛</span></h3>
        <label className="sol-name-label" htmlFor="rafiq-name">What would you name your Rafiq?</label>
        <input
          id="rafiq-name"
          type="text"
          className="sol-name-input"
          value={name}
          onChange={e => { setName(e.target.value); setNameTouched(true); }}
          placeholder="رفيق"
          dir="rtl"
          maxLength={20}
        />
        <p style={{ marginTop: '.75rem', fontSize: '.9rem', color: '#fff7df', opacity: .7 }}>
          Watch the speech bubble update above as you type ↑
        </p>
      </section>

      {/* ── Section 3: Daily Routine Cards ── */}
      <section className="sol-routine">
        <h3>Rafiq's Daily Routine</h3>
        <div className="routine-cards">
          {ROUTINE_STEPS.map((step, i) => (
            <div
              key={i}
              className={`routine-card${activeStep === i ? ' active' : ''}`}
              onClick={() => {
                if (!storyRunning) {
                  setActiveStep(activeStep === i ? null : i);
                  setExpression(activeStep === i ? 'idle' : routineExpressions[i]);
                }
              }}
              role="button"
              tabIndex={0}
              onKeyDown={e => {
                if (e.key === 'Enter' && !storyRunning) {
                  const next = activeStep === i ? null : i;
                  setActiveStep(next);
                  setExpression(next === null ? 'idle' : routineExpressions[i]);
                }
              }}
              aria-label={step.title}
            >
              <span className="step-num">{i + 1}</span>
              <div className="emoji">{step.emoji}</div>
              <div className="card-title">{step.title}</div>
              <div className="card-desc">{step.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Section 4: Animated Story ── */}
      <section className="sol-story-section">
        <button
          className="story-btn"
          onClick={() => {
            setActiveStep(null);
            runStory();
          }}
          aria-label={storyRunning ? 'Stop story' : "Play Rafiq's daily routine"}
        >
          {storyRunning ? '⏹ Stop Story' : "▶ Play Rafiq's Daily Routine"}
        </button>

        <div className="story-steps-dots" aria-hidden>
          {STORY_STEPS.map((_, i) => (
            <div
              key={i}
              className={`story-dot${storyStep === i ? ' active' : storyStep > i ? ' done' : ''}`}
            />
          ))}
        </div>

        <p className="story-caption" aria-live="polite">
          {storyRunning && storyStep >= 0 ? STORY_STEPS[storyStep].caption : ' '}
        </p>
      </section>

      {/* ── Section 5: Feature Cards ── */}
      <section className="sol-features">
        <div className="feature-card">
          <div className="card-icon">🧸</div>
          <div className="card-title">A Real Companion</div>
          <div className="card-body">Children name their Rafiq, build a daily bond, and look forward to practice — no screen needed, no parental setup required.</div>
        </div>
        <div className="feature-card">
          <div className="card-icon">📅</div>
          <div className="card-title">Daily Routine</div>
          <div className="card-body">Rafiq calls at a parent-set time every day — consistent practice is built in automatically, like brushing teeth.</div>
        </div>
        <div className="feature-card">
          <div className="card-icon">🧠</div>
          <div className="card-title">Instant AI Feedback</div>
          <div className="card-body">Google Speech Recognition classifies pronunciation in real time. Rafiq's face reacts instantly — happy glow for correct, gentle retry for wrong.</div>
        </div>
      </section>

      {/* ── Section 6: Comparison + Tagline ── */}
      <section className="sol-compare">
        <h3>Traditional vs Rafiq</h3>
        <div className="compare-grid">
          <div className="compare-col traditional">
            <h4>Traditional Methods</h4>
            <ul>
              <li><span className="compare-icon">❌</span> Expensive human tutors — not daily</li>
              <li><span className="compare-icon">❌</span> Apps require screen time & setup</li>
              <li><span className="compare-icon">❌</span> Passive YouTube — zero feedback</li>
              <li><span className="compare-icon">❌</span> Always needs a parent present</li>
              <li><span className="compare-icon">❌</span> Children disengage quickly</li>
            </ul>
          </div>
          <div className="compare-col rafiq-col">
            <h4>With Rafiq ✨</h4>
            <ul>
              <li><span className="compare-icon">✅</span> Physical companion — bonds daily</li>
              <li><span className="compare-icon">✅</span> No screen, no app, no setup</li>
              <li><span className="compare-icon">✅</span> Real-time AI pronunciation feedback</li>
              <li><span className="compare-icon">✅</span> Fully autonomous daily sessions</li>
              <li><span className="compare-icon">✅</span> Children love & name their Rafiq</li>
            </ul>
          </div>
        </div>

        <p className="sol-tagline">
          Rafiq turns Arabic pronunciation practice into a daily friendship.
        </p>
      </section>
    </div>
  );
};
