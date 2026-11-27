'use client';

import React from 'react';
import { useTheme } from '@/context/ThemeContext';
import { cn } from '@/lib/utils';

/** The Tranzita logo, with white lettering in dark mode. Size it with a height class. */
export function Logo({ className }: { className?: string }) {
  const { theme } = useTheme();
  return (
    <img
      src={theme === 'dark' ? '/logo-white.svg' : '/logo.svg'}
      alt="Tranzita"
      width={396}
      height={115}
      className={cn('w-auto', className)}
    />
  );
}
