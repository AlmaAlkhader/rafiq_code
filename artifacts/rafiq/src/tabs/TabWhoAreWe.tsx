import React from "react";
import { motion } from "framer-motion";

const TEAM = [
  {
    name: "Alma Al Khader",
    year: "2nd-year",
    dept: "Computer Engineering",
    uni: "Birzeit University",
    bio: "Alma leads the hardware and embedded systems side of Rafiq — from ESP32 firmware to the physical toy design — and also built the parent dashboard and this showcase presentation website. She is passionate about making technology accessible and tangible for young children.",
  },
  {
    name: "Joud Thaher",
    year: "4th-year",
    dept: "Computer Engineering",
    uni: "Birzeit University",
    bio: "Joud drives the AI and software layer — the speech recognition bridge and Firebase integration. She believes AI should serve real community needs, starting with Arabic literacy.",
  },
];

const BADGES = [
  "Arab AI Olympiad 2026",
  "Theme: Intelligent Education",
  "Track: Embedded System / Mobile Application",
  "Project: AI Arabic Pronunciation Companion",
];

export const TabWhoAreWe: React.FC = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.5 }}
      className="max-w-5xl mx-auto space-y-16 pb-20"
    >
      <div className="text-center space-y-4">
        <h2 className="text-5xl font-serif text-primary gold-glow">Who Are We?</h2>
        <p className="text-xl text-muted-foreground font-light">
          Meet the team behind Rafiq —{" "}
          <span className="arabic-font text-primary" dir="rtl">
            رفيق
          </span>
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {TEAM.map((member, i) => (
          <motion.div
            key={member.name}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.15 + 0.2, duration: 0.6 }}
            className="relative bg-card border border-primary/30 rounded-2xl p-8 card-hover-lift overflow-hidden"
            style={{
              boxShadow:
                "0 0 40px rgba(212,175,55,0.08), inset 0 0 40px rgba(212,175,55,0.03)",
            }}
          >
            <div
              className="absolute inset-0 rounded-2xl pointer-events-none"
              style={{
                background:
                  "radial-gradient(ellipse at 50% 0%, rgba(212,175,55,0.12) 0%, transparent 70%)",
              }}
            />

            <div className="relative space-y-4">
              <div className="space-y-1">
                <h3 className="text-2xl font-serif text-primary gold-glow">
                  {member.name}
                </h3>
                <p className="text-sm text-muted-foreground uppercase tracking-widest">
                  {member.uni} · {member.dept}
                </p>
                <span className="inline-block px-3 py-0.5 rounded-full bg-primary/10 border border-primary/30 text-primary text-xs font-medium">
                  {member.year} student
                </span>
              </div>

              <p className="text-muted-foreground leading-relaxed">{member.bio}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="bg-card border border-border rounded-2xl p-10 space-y-8">
        <div className="space-y-3">
          <h3 className="text-3xl font-serif text-primary">About the Competition</h3>
          <p className="text-muted-foreground leading-relaxed text-lg">
            The Arab AI Olympiad is a regional competition that challenges students
            across the Arab world to build AI-powered solutions addressing real
            societal problems. Rafiq was developed for the{" "}
            <span className="text-foreground font-medium">
              Intelligent Education
            </span>{" "}
            theme, in the Embedded System / Mobile Application track, as a
            demonstration that AI and embedded hardware can work together to support
            Arabic literacy from the earliest years of childhood.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          {BADGES.map((badge) => (
            <span
              key={badge}
              className="px-4 py-2 rounded-full bg-primary/10 border border-primary/30 text-primary text-sm font-medium"
            >
              {badge}
            </span>
          ))}
        </div>

        <div className="border-t border-border/50 pt-8">
          <p className="text-center text-xl font-serif text-foreground/80 leading-relaxed max-w-3xl mx-auto">
            We believe that AI and embedded systems, when thoughtfully combined, can
            give every Arabic-speaking child the daily practice and real-time
            feedback they need to master the sounds that define their language and
            identity.
          </p>
        </div>
      </div>
    </motion.div>
  );
};
