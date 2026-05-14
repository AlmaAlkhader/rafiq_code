import React from 'react';
import { motion } from 'framer-motion';
import { Clock, MousePointer, Volume2, Mic, Brain, Smile, Cloud, Smartphone, Power } from 'lucide-react';
import { IframeEmbed } from '../components/IframeEmbed';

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
