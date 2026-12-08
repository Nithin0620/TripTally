'use client';

import { useEffect, useState } from 'react';

interface TypewriterTextProps {
  text: string;
  speedMs?: number;
  chunkSize?: number;
  className?: string;
}

export default function TypewriterText({
  text,
  speedMs = 18,
  chunkSize = 4,
  className = '',
}: TypewriterTextProps) {
  const [visibleLength, setVisibleLength] = useState(0);

  useEffect(() => {
    setVisibleLength(0);
    if (!text) return;

    const timer = setInterval(() => {
      setVisibleLength((prev) => {
        if (prev >= text.length) {
          clearInterval(timer);
          return prev;
        }
        return Math.min(text.length, prev + chunkSize);
      });
    }, speedMs);

    return () => clearInterval(timer);
  }, [text, speedMs, chunkSize]);

  const isTyping = visibleLength < text.length;

  return (
    <span className={className}>
      {text.slice(0, visibleLength)}
      {isTyping && (
        <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-brand-orange align-middle" />
      )}
    </span>
  );
}
