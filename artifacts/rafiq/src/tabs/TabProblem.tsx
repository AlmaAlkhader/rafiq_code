import React from 'react';
import { motion } from 'framer-motion';

export const TabProblem: React.FC = () => {
  const letters = ["ع", "ح", "خ", "غ", "ق", "ص"];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.5 }}
      className="max-w-5xl mx-auto space-y-16 pb-20"
    >
      <div className="text-center space-y-6">
        <h2 className="text-5xl font-serif text-primary">The Problem</h2>
        <p className="text-2xl text-foreground font-light max-w-3xl mx-auto">
          Arabic is one of the most phonetically complex languages in the world.
        </p>
      </div>

      <div className="flex justify-center gap-8 md:gap-12 flex-wrap" dir="rtl">
        {letters.map((letter, i) => (
          <motion.div
            key={letter}
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.15 + 0.3, duration: 0.6 }}
            className="text-7xl md:text-8xl arabic-font text-primary gold-glow"
          >
            {letter}
          </motion.div>
        ))}
      </div>
      
      <p className="text-center text-muted-foreground text-lg uppercase tracking-widest">
        These sounds have no equivalent in any other language
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-card border border-border rounded-xl p-8 card-hover-lift">
          <h3 className="text-xl font-serif text-primary mb-4">Access Gap</h3>
          <p className="text-muted-foreground leading-relaxed">
            Most families cannot afford private Arabic tutors. Classroom teachers have no time for individual pronunciation feedback.
          </p>
        </div>
        <div className="bg-card border border-border rounded-xl p-8 card-hover-lift">
          <h3 className="text-xl font-serif text-primary mb-4">Consistency Gap</h3>
          <p className="text-muted-foreground leading-relaxed">
            Children need daily repeated practice to internalize correct pronunciation. No autonomous daily system exists for young children.
          </p>
        </div>
        <div className="bg-card border border-border rounded-xl p-8 card-hover-lift">
          <h3 className="text-xl font-serif text-primary mb-4">Engagement Gap</h3>
          <p className="text-muted-foreground leading-relaxed">
            Existing apps require screens, parental setup, and internet. None work well for children aged 3–8.
          </p>
        </div>
      </div>

      <div className="text-center py-10">
        <h3 className="text-3xl md:text-4xl font-serif text-primary gold-glow max-w-4xl mx-auto leading-tight">
          No physical autonomous Arabic pronunciation device exists anywhere in the Arab world.
        </h3>
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-secondary/50">
              <th className="p-6 text-muted-foreground font-medium uppercase tracking-wider w-1/2 border-b border-border">What exists today</th>
              <th className="p-6 text-primary font-medium uppercase tracking-wider w-1/2 border-b border-border border-l">What Rafiq adds</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            <tr className="hover:bg-secondary/20 transition-colors">
              <td className="p-6 text-muted-foreground">Human teachers — expensive, unavailable daily</td>
              <td className="p-6 text-foreground border-l border-border/50">Physical companion — child names it, forms a daily routine</td>
            </tr>
            <tr className="bg-secondary/10 hover:bg-secondary/30 transition-colors">
              <td className="p-6 text-muted-foreground">Smartphone apps — require setup, screen time, internet</td>
              <td className="p-6 text-foreground border-l border-border/50">Autonomous daily session — calls child at scheduled time</td>
            </tr>
            <tr className="hover:bg-secondary/20 transition-colors">
              <td className="p-6 text-muted-foreground">YouTube videos — passive, no feedback</td>
              <td className="p-6 text-foreground border-l border-border/50">Real-time AI feedback — classifies pronunciation instantly</td>
            </tr>
            <tr className="bg-secondary/10 hover:bg-secondary/30 transition-colors">
              <td className="p-6 text-muted-foreground">All require parental involvement</td>
              <td className="p-6 text-foreground border-l border-border/50">Offline-first — works without internet</td>
            </tr>
          </tbody>
        </table>
      </div>
    </motion.div>
  );
};
