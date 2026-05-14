import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';

interface LightboxProps {
  src: string;
  alt?: string;
  fallbackText?: string;
}

export const Lightbox: React.FC<LightboxProps> = ({ src, alt = "Image", fallbackText = "Image not found" }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  return (
    <>
      <div 
        className="relative w-full overflow-hidden rounded-xl border border-border bg-card cursor-pointer group card-hover-lift"
        onClick={() => !error && setIsOpen(true)}
      >
        {!error ? (
          <img 
            src={src} 
            alt={alt} 
            onError={() => setError(true)}
            className="w-full h-auto object-cover opacity-80 group-hover:opacity-100 transition-opacity"
          />
        ) : (
          <div className="w-full p-12 flex flex-col items-center justify-center text-muted-foreground text-center">
            <span className="font-mono text-sm">{fallbackText}</span>
          </div>
        )}
      </div>

      {isOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4"
          onClick={() => setIsOpen(false)}
        >
          <button 
            className="absolute top-6 right-6 p-2 bg-black/50 hover:bg-primary/20 text-white rounded-full transition-colors"
            onClick={(e) => { e.stopPropagation(); setIsOpen(false); }}
          >
            <X className="w-6 h-6" />
          </button>
          <img 
            src={src} 
            alt={alt} 
            className="max-w-full max-h-[90vh] object-contain rounded-lg border border-border shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
};
