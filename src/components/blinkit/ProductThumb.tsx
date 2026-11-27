'use client';

import React, { useState } from 'react';
import { getBlinkitProductImage } from '@/lib/blinkitImages';

interface Props {
  name: string;
  className?: string;
  alt?: string;
}

/**
 * Product photo when we know one; otherwise a neutral tile with the product's
 * first letter (never another product's picture).
 */
export function ProductThumb({ name, className = '', alt = '' }: Props) {
  const src = getBlinkitProductImage(name);
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt || name}
        className={`${className} flex items-center justify-center bg-muted text-muted-foreground font-black select-none`}
      >
        <span className="text-base leading-none">{(name || '?').trim().charAt(0).toUpperCase()}</span>
      </div>
    );
  }
  return <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className={className} />;
}
