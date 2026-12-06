import React from "react";
import { motion } from "framer-motion";
import {
  Cpu,
  Monitor,
  Mic,
  Music,
  Volume2,
  Power,
  BatteryCharging,
  Plug,
} from "lucide-react";
import { IframeEmbed } from "../components/IframeEmbed";

const COMPONENTS = [
  { icon: Cpu, name: "ESP32", desc: "Brain + WiFi" },
  { icon: Monitor, name: "ILI9341 TFT", desc: "Animated face" },
  { icon: Mic, name: "INMP441 Mic", desc: "Captures voice" },
  { icon: Music, name: "DFPlayer Mini", desc: "Plays audio" },
  { icon: Volume2, name: "3W Speaker", desc: "Outputs sound" },
  { icon: Power, name: "Push Button", desc: "Starts session" },
  { icon: BatteryCharging, name: "LiPo 2000mAh", desc: "3-5hr battery" },
  { icon: Plug, name: "TP4056", desc: "USB-C charging" },
];

export const TabToy: React.FC = () => {
  return (
    <div className="max-w-6xl mx-auto space-y-12 pb-20">
      <div className="space-y-4">
        <h2 className="text-3xl font-serif text-primary text-center">
          Rafiq — 3D model showing all internal components
        </h2>
        <IframeEmbed
          src="https://arabic-letter-buddy.vercel.app/rafiq-3d/"
          className="h-[550px]"
          title="Rafiq 3D model"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-card border border-border rounded-xl p-8 card-hover-lift">
          <h3 className="text-2xl font-serif text-primary mb-4">The Concept</h3>
          <p className="text-muted-foreground leading-relaxed text-lg">
            Rafiq sits on the child's desk. The child names it and builds a
            relationship with it. Every day at a parent-set time, Rafiq lights
            up, calls the child by name, and invites them to a pronunciation
            session. The child presses the button to begin.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {COMPONENTS.map((c, i) => {
            const Icon = c.icon;
            return (
              <motion.div
                key={c.name}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="bg-card border border-border rounded-lg p-4 card-hover-lift flex flex-col gap-2"
                data-testid={`component-${c.name.toLowerCase().replace(/\s+/g, "-")}`}
              >
                <Icon className="w-5 h-5 text-primary" />
                <div className="font-medium text-foreground text-sm">{c.name}</div>
                <div className="text-xs text-muted-foreground">{c.desc}</div>
              </motion.div>
            );
          })}
        </div>
      </div>

      <div className="flex justify-center pt-4">
        <div className="px-8 py-3 rounded-full bg-primary text-primary-foreground font-serif text-xl tracking-wide shadow-[0_0_30px_rgba(212,175,55,0.4)]">
          Total cost: under ₪250
        </div>
      </div>
    </div>
  );
};
