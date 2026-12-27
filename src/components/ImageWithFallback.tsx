import React, { useState } from 'react';
import { Code2 } from 'lucide-react';
import { sanitizeExternalUrl } from '../lib/formatters';

interface ImageWithFallbackProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export const ImageWithFallback: React.FC<ImageWithFallbackProps> = ({
  src,
  alt,
  className = 'w-full h-48 object-cover',
  fallbackTitle,
}) => {
  const [errored, setErrored] = useState(false);
  const safeSrc = sanitizeExternalUrl(src);

  if (!safeSrc || errored) {
    return (
      <div
        className={`${className} bg-gradient-to-br from-[#0A1D32] via-[#0D223A] to-[#102B48] border border-[#1B3A58] flex flex-col items-center justify-center p-4 text-center`}
        role="img"
        aria-label={alt}
      >
        <Code2 className="w-8 h-8 text-[#00BFFF] mb-2" />
        {fallbackTitle && (
          <span className="text-xs font-medium text-[#A8B8C9] line-clamp-2 max-w-[200px]">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={className}
    />
  );
};
