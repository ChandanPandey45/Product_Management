'use client';

import React, { useEffect, useState } from 'react';
import { Palette, Sun, Moon, Check, Sparkles } from 'lucide-react';
import { Button } from './button';

export interface ThemeOption {
  id: string;
  name: string;
  colorClass: string;
  badgeBg: string;
  previewGradient: string;
}

export const THEME_PALETTES: ThemeOption[] = [
  {
    id: 'blue',
    name: 'Ocean Blue',
    colorClass: '',
    badgeBg: 'bg-sky-500',
    previewGradient: 'from-sky-500 to-blue-600',
  },
  {
    id: 'violet',
    name: 'Royal Violet',
    colorClass: 'theme-violet',
    badgeBg: 'bg-violet-600',
    previewGradient: 'from-violet-500 to-purple-600',
  },
  {
    id: 'emerald',
    name: 'Emerald Mint',
    colorClass: 'theme-emerald',
    badgeBg: 'bg-emerald-500',
    previewGradient: 'from-emerald-500 to-teal-600',
  },
  {
    id: 'amber',
    name: 'Sunset Amber',
    colorClass: 'theme-amber',
    badgeBg: 'bg-amber-500',
    previewGradient: 'from-amber-500 to-orange-600',
  },
  {
    id: 'rose',
    name: 'Crimson Rose',
    colorClass: 'theme-rose',
    badgeBg: 'bg-rose-500',
    previewGradient: 'from-rose-500 to-pink-600',
  },
  {
    id: 'teal',
    name: 'Cyber Teal',
    colorClass: 'theme-teal',
    badgeBg: 'bg-teal-500',
    previewGradient: 'from-teal-400 to-cyan-600',
  },
];

export function ThemeColorPicker() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTheme, setActiveTheme] = useState('blue');
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    // Check saved theme
    const savedTheme = localStorage.getItem('tranzita-shadcn-theme') || 'blue';
    const savedMode = localStorage.getItem('tranzita-dark-mode');

    applyTheme(savedTheme);

    if (savedMode === 'true' || (!savedMode && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark');
      setIsDark(true);
    } else {
      document.documentElement.classList.remove('dark');
      setIsDark(false);
    }
  }, []);

  const applyTheme = (themeId: string) => {
    setActiveTheme(themeId);
    localStorage.setItem('tranzita-shadcn-theme', themeId);
    
    // Remove all theme classes first
    THEME_PALETTES.forEach((p) => {
      if (p.colorClass) {
        document.documentElement.classList.remove(p.colorClass);
      }
    });

    const targetPalette = THEME_PALETTES.find((p) => p.id === themeId);
    if (targetPalette && targetPalette.colorClass) {
      document.documentElement.classList.add(targetPalette.colorClass);
    }
    document.documentElement.setAttribute('data-theme', themeId);
  };

  const toggleDarkMode = () => {
    const nextMode = !isDark;
    setIsDark(nextMode);
    localStorage.setItem('tranzita-dark-mode', String(nextMode));
    if (nextMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  return (
    <div className="relative inline-block text-left">
      <Button
        variant="outline"
        size="sm"
        onClick={() => setIsOpen(!isOpen)}
        className="gap-2 border-primary/30 hover:border-primary/60 font-bold bg-background/80 backdrop-blur-md transition-all shadow-sm"
        title="Customize Shadcn Theme Colors"
      >
        <Palette className="w-4 h-4 text-primary animate-pulse" />
        <span className="hidden 2xl:inline">Theme Colors</span>
        <span className="w-2.5 h-2.5 rounded-full bg-primary" />
      </Button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 mt-2 z-50 w-72 rounded-2xl bg-card border border-border shadow-2xl p-4 animate-slide-up">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                <span className="font-extrabold text-xs uppercase tracking-wider text-foreground">
                  Shadcn UI Palette
                </span>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={toggleDarkMode}
                className="rounded-full hover:bg-muted"
                title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {isDark ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4 text-slate-700" />
                )}
              </Button>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-muted-foreground mb-2">
                Select Brand Accent Color
              </p>
              <div className="grid grid-cols-2 gap-2">
                {THEME_PALETTES.map((palette) => {
                  const isSelected = activeTheme === palette.id;
                  return (
                    <button
                      key={palette.id}
                      onClick={() => applyTheme(palette.id)}
                      className={`flex items-center justify-between p-2 rounded-xl text-xs font-bold transition-all border ${
                        isSelected
                          ? 'border-primary bg-primary/10 text-foreground ring-1 ring-primary'
                          : 'border-border/60 hover:bg-muted text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-3.5 h-3.5 rounded-full bg-gradient-to-tr ${palette.previewGradient} shadow-sm`}
                        />
                        <span>{palette.name}</span>
                      </div>
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-primary" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-border flex justify-between items-center text-[10px] text-muted-foreground font-mono">
              <span>Shadcn CSS System</span>
              <span className="text-primary font-bold">Live Variables</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
