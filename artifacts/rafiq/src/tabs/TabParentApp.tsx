import React, { useEffect, useState } from "react";
import { IframeEmbed } from "../components/IframeEmbed";

const STORAGE_KEY = "rafiq.parentAppUrl";
const PLACEHOLDER = "[PARENT_APP_URL]";

export const TabParentApp: React.FC = () => {
  const [savedUrl, setSavedUrl] = useState<string>(PLACEHOLDER);
  const [draft, setDraft] = useState<string>("");

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      setSavedUrl(stored);
      setDraft(stored);
    }
  }, []);

  const load = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    localStorage.setItem(STORAGE_KEY, trimmed);
    setSavedUrl(trimmed);
  };

  const clear = () => {
    localStorage.removeItem(STORAGE_KEY);
    setSavedUrl(PLACEHOLDER);
    setDraft("");
  };

  const isPlaceholder = savedUrl === PLACEHOLDER || !savedUrl;

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-20">
      <h2 className="text-3xl font-serif text-primary text-center">
        Live Parent Dashboard — reads real session data from Firebase
      </h2>

      <div className="bg-card border border-border rounded-xl p-6 space-y-3">
        <div className="text-xs uppercase tracking-wider text-muted-foreground">
          Parent app URL — replace [PARENT_APP_URL] with published Replit URL
        </div>
        <div className="flex gap-2 flex-wrap">
          <input
            type="url"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="https://your-parent-app.replit.app"
            className="flex-1 min-w-[240px] px-4 py-2 rounded-lg bg-secondary border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors"
            data-testid="input-parent-url"
          />
          <button
            onClick={load}
            className="px-6 py-2 rounded-lg bg-primary text-primary-foreground font-medium hover:brightness-110 transition-all"
            data-testid="button-load-parent-url"
          >
            Load
          </button>
          {!isPlaceholder && (
            <button
              onClick={clear}
              className="px-4 py-2 rounded-lg bg-secondary border border-border text-foreground hover:bg-secondary/70 transition-colors"
              data-testid="button-clear-parent-url"
            >
              Clear
            </button>
          )}
        </div>
        {!isPlaceholder && (
          <div className="text-xs text-muted-foreground font-mono break-all">
            Loaded: {savedUrl}
          </div>
        )}
      </div>

      {isPlaceholder ? (
        <div className="h-[650px] rounded-xl border border-dashed border-border bg-card flex items-center justify-center">
          <div className="text-center space-y-2 px-8">
            <div className="text-2xl font-serif text-primary">
              Awaiting parent app URL
            </div>
            <div className="text-muted-foreground">
              Paste the published Replit URL above and press Load.
            </div>
          </div>
        </div>
      ) : (
        <IframeEmbed
          src={savedUrl}
          className="h-[650px]"
          title="Parent dashboard"
        />
      )}

      <p className="text-sm text-muted-foreground italic text-center">
        Parents install this as a PWA on their phone. All data updates in real
        time.
      </p>
    </div>
  );
};
