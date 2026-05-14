import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { TabProblem } from "./tabs/TabProblem";
import { TabSolution } from "./tabs/TabSolution";
import { TabHowItWorks } from "./tabs/TabHowItWorks";
import { TabToy } from "./tabs/TabToy";
import { TabCircuit } from "./tabs/TabCircuit";
import { TabLiveDemo } from "./tabs/TabLiveDemo";
import { TabParentApp } from "./tabs/TabParentApp";
import { TabWhoAreWe } from "./tabs/TabWhoAreWe";

const TABS = [
  { id: "problem", label: "The Problem", Component: TabProblem },
  { id: "solution", label: "Our Solution", Component: TabSolution },
  { id: "how", label: "How It Works", Component: TabHowItWorks },
  { id: "toy", label: "The Toy", Component: TabToy },
  { id: "circuit", label: "The Circuit", Component: TabCircuit },
  { id: "demo", label: "Live Demo", Component: TabLiveDemo },
  { id: "parent", label: "Parent App", Component: TabParentApp },
  { id: "team", label: "Who Are We", Component: TabWhoAreWe },
] as const;

type TabId = (typeof TABS)[number]["id"];

function OpeningScreen({ onEnter }: { onEnter: () => void }) {
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setShowPrompt(true), 4000);
    return () => clearTimeout(t);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.8 }}
      className="fixed inset-0 z-50 bg-[#0a0a1a]"
    >
      <iframe
        src="https://arabic-letter-buddy.replit.app"
        className="absolute inset-0 w-full h-full border-0"
        style={{ zIndex: 1, pointerEvents: "none" }}
        sandbox="allow-scripts allow-same-origin allow-forms"
        title="Rafiq opening animation"
      />
      <div
        className="absolute inset-0 cursor-pointer"
        style={{ zIndex: 2 }}
        onClick={onEnter}
        data-testid="opening-overlay"
        aria-label="Click to enter"
        role="button"
      />
      <AnimatePresence>
        {showPrompt && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            className="absolute bottom-12 left-0 right-0 flex justify-center pointer-events-none"
            style={{ zIndex: 3 }}
          >
            <motion.div
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              className="px-8 py-3 rounded-full bg-black/60 backdrop-blur-md border border-primary/40 text-primary font-serif text-xl tracking-wide gold-glow"
            >
              Click to enter
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function Nav({ active, onChange }: { active: TabId; onChange: (id: TabId) => void }) {
  return (
    <nav className="fixed top-0 left-0 right-0 z-40 bg-[#0a0a1a]/80 backdrop-blur-xl border-b border-primary/20">
      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center gap-x-2 gap-y-1">
        <div className="flex items-baseline gap-2 mr-3 shrink-0">
          <span className="font-serif text-xl text-primary gold-glow tracking-wide">
            Rafiq
          </span>
          <span className="text-primary/60 text-lg">—</span>
          <span className="arabic-font text-xl text-primary" dir="rtl">
            رفيق
          </span>
        </div>
        <div className="flex items-center gap-0.5 flex-wrap">
          {TABS.map((tab) => {
            const isActive = tab.id === active;
            return (
              <button
                key={tab.id}
                onClick={() => onChange(tab.id)}
                className={`relative px-2.5 py-1.5 text-xs md:text-sm transition-colors font-medium whitespace-nowrap ${
                  isActive
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                data-testid={`tab-${tab.id}`}
              >
                {tab.label}
                {isActive && (
                  <motion.span
                    layoutId="active-tab-underline"
                    className="absolute bottom-0 left-1 right-1 h-[2px] bg-primary shadow-[0_0_10px_rgba(212,175,55,0.6)]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

const TAB_IDS = TABS.map((t) => t.id) as readonly TabId[];
const STORAGE_KEY = "rafiq:active-tab";

function isTabId(value: string | null | undefined): value is TabId {
  return !!value && (TAB_IDS as readonly string[]).includes(value);
}

function readInitialTab(): { tab: TabId; restore: boolean } {
  if (typeof window === "undefined") return { tab: "problem", restore: false };
  const hash = window.location.hash.replace(/^#/, "");
  if (isTabId(hash)) return { tab: hash, restore: true };
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (isTabId(stored)) return { tab: stored, restore: true };
  } catch {
    // ignore
  }
  return { tab: "problem", restore: false };
}

function App() {
  const initial = readInitialTab();
  const [entered, setEntered] = useState(initial.restore);
  const [active, setActive] = useState<TabId>(initial.tab);

  const ActiveComponent = TABS.find((t) => t.id === active)!.Component;

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, active);
    } catch {
      // ignore
    }
    if (window.location.hash.replace(/^#/, "") !== active) {
      window.history.replaceState(null, "", `#${active}`);
    }
  }, [active]);

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace(/^#/, "");
      if (isTabId(hash)) {
        setActive(hash);
        setEntered(true);
      }
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    if (!entered) return;
    const handler = (e: KeyboardEvent) => {
      const isPrev = e.key === "ArrowLeft" || e.key === "PageUp";
      const isNext = e.key === "ArrowRight" || e.key === "PageDown";
      if (!isPrev && !isNext) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        tag === "IFRAME" ||
        target?.isContentEditable
      ) {
        return;
      }
      e.preventDefault();
      setActive((current) => {
        const idx = TABS.findIndex((t) => t.id === current);
        if (idx === -1) return current;
        const nextIdx = isNext
          ? Math.min(TABS.length - 1, idx + 1)
          : Math.max(0, idx - 1);
        return TABS[nextIdx].id;
      });
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [entered]);

  return (
    <div className="min-h-screen starfield text-foreground">
      <AnimatePresence>
        {!entered && <OpeningScreen onEnter={() => setEntered(true)} />}
      </AnimatePresence>

      {entered && (
        <>
          <Nav active={active} onChange={setActive} />
          <main style={{ paddingTop: "calc(var(--nav-height) + 16px)", paddingLeft: "1.5rem", paddingRight: "1.5rem" }}>
            <AnimatePresence mode="wait">
              <motion.div
                key={active}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4 }}
              >
                <ActiveComponent />
              </motion.div>
            </AnimatePresence>
          </main>
        </>
      )}
    </div>
  );
}

export default App;
