import React from "react";
import { IframeEmbed } from "../components/IframeEmbed";

const PARENT_DASHBOARD_URL = "https://parent-dashboard-almakhader.replit.app";

export const TabParentApp: React.FC = () => {
  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-20">
      <h2 className="text-3xl font-serif text-primary text-center">
        Live Parent Dashboard — reads real session data from Firebase
      </h2>

      <IframeEmbed
        src={PARENT_DASHBOARD_URL}
        className="h-[650px]"
        title="Parent dashboard"
      />

      <p className="text-sm text-muted-foreground italic text-center">
        Parents install this as a PWA on their phone. All data updates in real
        time.
      </p>
    </div>
  );
};
