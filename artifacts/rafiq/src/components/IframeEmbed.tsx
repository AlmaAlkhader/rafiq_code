import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';

interface IframeEmbedProps extends React.IframeHTMLAttributes<HTMLIFrameElement> {
  src: string;
}

export const IframeEmbed: React.FC<IframeEmbedProps> = ({ src, className = '', ...props }) => {
  const [loading, setLoading] = useState(true);

  return (
    <div className={`relative w-full overflow-hidden rounded-xl bg-card border border-border ${className}`}>
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-card z-10">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      )}
      <iframe
        src={src}
        onLoad={() => setLoading(false)}
        className="w-full h-full border-none"
        sandbox="allow-scripts allow-same-origin allow-forms"
        {...props}
      />
    </div>
  );
};
