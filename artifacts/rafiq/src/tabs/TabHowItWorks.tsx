import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Clock, MousePointer, Volume2, Mic, Brain, Smile, Cloud, Smartphone, Power, Keyboard, X } from 'lucide-react';
import { IframeEmbed } from '../components/IframeEmbed';

const TIP_STORAGE_KEY = 'rafiq:howItWorks:keyboardTipDismissed';

const KeyboardTipToast: React.FC = () => {
  const [visible, setVisible] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    try {
      if (typeof window === 'undefined') return;
      if (window.localStorage.getItem(TIP_STORAGE_KEY) !== '1') {
        setVisible(true);
      }
    } catch {
      setVisible(true);
    }
  }, []);

  const dismiss = () => {
    setVisible(false);
    try {
      window.localStorage.setItem(TIP_STORAGE_KEY, '1');
    } catch {
      /* ignore storage errors */
    }
  };

  const motionProps = prefersReducedMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.15 } }
    : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: 16 }, transition: { duration: 0.35, ease: 'easeOut' as const } };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          {...motionProps}
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 max-w-sm bg-card border border-primary/40 rounded-lg shadow-lg p-4 flex items-start gap-3"
        >
          <div className="text-primary mt-0.5">
            <Keyboard className="w-5 h-5" />
          </div>
          <div className="flex-1 text-sm">
            <p className="text-foreground font-medium mb-1">Presenter shortcuts</p>
            <p className="text-muted-foreground">
              Press <kbd className="px-1.5 py-0.5 rounded bg-muted text-foreground font-mono text-xs">Space</kbd> to play/pause story mode,{' '}
              <kbd className="px-1.5 py-0.5 rounded bg-muted text-foreground font-mono text-xs">←</kbd>{' '}
              <kbd className="px-1.5 py-0.5 rounded bg-muted text-foreground font-mono text-xs">→</kbd> to step, and{' '}
              <kbd className="px-1.5 py-0.5 rounded bg-muted text-foreground font-mono text-xs">Esc</kbd> to exit.
            </p>
          </div>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss tip"
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const TabHowItWorks: React.FC = () => {
  const steps = [
    { icon: Clock, label: "Parent sets daily time → Rafiq calls child by name" },
    { icon: Power, label: "Child presses button → session begins" },
    { icon: Volume2, label: "Rafiq speaks Arabic letter" },
    { icon: Mic, label: "Child repeats → microphone captures voice" },
    { icon: Brain, label: "Google Speech Recognition classifies pronunciation" },
    { icon: Smile, label: "ESP32 reads result → TFT face reacts happy or sad" },
    { icon: Cloud, label: "Session syncs to Firebase via WiFi" },
    { icon: Smartphone, label: "Parent sees progress instantly" },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.5 }}
      className="max-w-6xl mx-auto space-y-16 pb-20"
    >
      <KeyboardTipToast />
      <div className="space-y-4">
        <h2 className="text-3xl font-serif text-primary text-center">From daily call to parent dashboard</h2>
        <IframeEmbed 
          src="https://arabic-letter-buddy.replit.app/rafiq-explainer/" 
          className="h-[550px]"
        />
      </div>

      <div className="relative py-12">
        <div className="absolute top-1/2 left-0 w-full h-[1px] bg-primary/30 -translate-y-1/2 hidden md:block"></div>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-6 md:gap-4 relative z-10">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div key={idx} className="flex flex-col items-center text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-card border border-primary flex items-center justify-center text-primary shadow-[0_0_15px_rgba(212,175,55,0.2)]">
                  <span className="font-mono text-sm absolute -top-2 -right-2 w-5 h-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold">{idx + 1}</span>
                  <Icon className="w-5 h-5" />
                </div>
                <p className="text-xs text-muted-foreground max-w-[120px]">{step.label}</p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl p-8 card-hover-lift max-w-4xl mx-auto">
        <h3 className="text-2xl font-serif text-primary mb-6">5 AIO AI Concepts in Rafiq</h3>
        <ul className="space-y-4">
          <li className="flex items-start gap-4">
            <span className="text-primary mt-1 text-lg">•</span>
            <div>
              <strong className="text-foreground">Machine Learning</strong>
              <span className="text-muted-foreground ml-2">— Phoneme classification using Google Speech Recognition</span>
            </div>
          </li>
          <li className="flex items-start gap-4">
            <span className="text-primary mt-1 text-lg">•</span>
            <div>
              <strong className="text-foreground">Perception</strong>
              <span className="text-muted-foreground ml-2">— INMP441 microphone captures real voice in real time</span>
            </div>
          </li>
          <li className="flex items-start gap-4">
            <span className="text-primary mt-1 text-lg">•</span>
            <div>
              <strong className="text-foreground">Representation & Reasoning</strong>
              <span className="text-muted-foreground ml-2">— ESP32 decides correct/incorrect and reacts</span>
            </div>
          </li>
          <li className="flex items-start gap-4">
            <span className="text-primary mt-1 text-lg">•</span>
            <div>
              <strong className="text-foreground">Natural Interaction</strong>
              <span className="text-muted-foreground ml-2">— Child speaks naturally, no special commands needed</span>
            </div>
          </li>
          <li className="flex items-start gap-4">
            <span className="text-primary mt-1 text-lg">•</span>
            <div>
              <strong className="text-foreground">Societal Impact</strong>
              <span className="text-muted-foreground ml-2">— Improving Arabic literacy from early childhood</span>
            </div>
          </li>
        </ul>
      </div>
    </motion.div>
  );
};
