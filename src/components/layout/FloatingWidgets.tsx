'use client';

import React, { useEffect, useRef, useState } from 'react';
import { MessageCircle, X, Send, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function FloatingWidgets() {
  const [isOpen, setIsOpen] = useState(false);
  const [chatMessage, setChatMessage] = useState('');
  const [chatHistory, setChatHistory] = useState<Array<{ sender: 'agent' | 'user'; text: string }>>([
    {
      sender: 'agent',
      text: 'Hello! 👋 Welcome to Tranzita Systems Corporate Procurement. How can we help you with office supplies or RFQ quotes today?',
    },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [chatHistory, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatMessage.trim()) return;

    const userText = chatMessage.trim();
    setChatHistory((prev) => [...prev, { sender: 'user', text: userText }]);
    setChatMessage('');

    setTimeout(() => {
      setChatHistory((prev) => [
        ...prev,
        {
          sender: 'agent',
          text: `Thank you for reaching out regarding "${userText}". Our account manager is connecting you directly on WhatsApp for instant B2B quotation!`,
        },
      ]);
    }, 1000);
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end gap-3">
      {isOpen && (
        <div
          role="dialog"
          aria-label="Chat with Tranzita Corporate Sales"
          className="w-[calc(100vw-2rem)] sm:w-96 bg-card text-card-foreground border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-fade-in"
        >
          {/* Chat Header */}
          <div className="bg-gradient-to-r from-primary to-indigo-600 p-4 text-white flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-10 h-10 rounded-full bg-white/20 text-white flex items-center justify-center font-bold text-lg border border-white/30">
                  T
                </div>
                <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-400 border-2 border-white/80 rounded-full" />
              </div>
              <div>
                <h4 className="font-bold text-sm leading-tight">Tranzita Corporate Sales</h4>
                <p className="text-[11px] text-white/80 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-300" aria-hidden="true" /> B2B Instant Support Online
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close chat"
              className="p-1.5 rounded-full hover:bg-white/20 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Chat Body */}
          <div className="p-4 bg-muted/40 max-h-72 overflow-y-auto space-y-3" aria-live="polite">
            {chatHistory.map((msg, index) => (
              <div key={index} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] p-3 rounded-2xl text-xs leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-primary text-primary-foreground rounded-br-none'
                      : 'bg-card text-foreground border border-border rounded-bl-none shadow-sm'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            <div ref={endRef} />
          </div>

          {/* Chat Input */}
          <div className="p-3 bg-card border-t border-border">
            <form onSubmit={handleSendMessage} className="flex gap-2">
              <label htmlFor="chat-input" className="sr-only">Your message</label>
              <Input
                id="chat-input"
                type="text"
                value={chatMessage}
                onChange={(e) => setChatMessage(e.target.value)}
                placeholder="Type your query or RFQ request..."
                className="text-xs"
              />
              <Button type="submit" size="icon" aria-label="Send message" disabled={!chatMessage.trim()}>
                <Send className="w-4 h-4" />
              </Button>
            </form>

            <a
              href="https://wa.me/919876543210?text=Hi%20Tranzita%20Systems,%20I%20need%20a%20corporate%20quotation"
              target="_blank"
              rel="noreferrer"
              className="mt-2 block w-full text-center py-2 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold text-[11px] rounded-lg hover:bg-emerald-500/25 transition-colors"
            >
              Direct Chat on WhatsApp App →
            </a>
          </div>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Close chat' : 'Chat with Tranzita B2B Sales'}
        title="Chat with Tranzita B2B Sales"
        className="group relative flex items-center justify-center w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-glow hover:scale-110 active:scale-95 transition-all duration-300 ring-4 ring-primary/25 focus-visible:outline-none focus-visible:ring-ring"
      >
        <MessageCircle className="w-7 h-7 group-hover:rotate-12 transition-transform" />
        {!isOpen && (
          <span className="absolute -top-1 -right-1 flex h-4 w-4" aria-hidden="true">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500" />
          </span>
        )}
      </button>
    </div>
  );
}
