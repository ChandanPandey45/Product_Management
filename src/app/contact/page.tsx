'use client';

import React, { useState } from 'react';
import { toast } from 'sonner';
import { Mail, Phone, MapPin, Send, Globe, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!form.name.trim()) er.name = 'Please enter your name.';
    if (!form.email.trim()) er.email = 'Please enter your work email.';
    else if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) er.email = 'Enter a valid email address.';
    if (!form.message.trim()) er.message = 'Please write a message.';
    setErrors(er);
    if (Object.keys(er).length) return;
    setSubmitted(true);
    toast.success('Message sent. We will reply within 2 hours.');
  };

  const set = (k: 'name' | 'email' | 'message') => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [k]: e.target.value });
    if (errors[k]) setErrors({ ...errors, [k]: '' });
  };

  const label = 'block text-xs font-bold text-foreground mb-1.5';
  const err = (k: string) =>
    errors[k] ? <p id={`${k}-err`} role="alert" className="mt-1 text-[11px] font-semibold text-destructive">{errors[k]}</p> : null;

  return (
    <div className="py-10 sm:py-12 bg-background min-h-screen">
      <div className="max-w-7xl mx-auto px-4 space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            Contact Tranzita Systems
          </h1>
          <p className="text-sm text-muted-foreground">
            Reach our B2B procurement specialists for bulk quotes or account setup.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 text-white rounded-3xl p-6 lg:p-8 space-y-6 shadow-xl border border-border">
            <h2 className="font-bold text-lg">Corporate Headquarters</h2>
            <ul className="space-y-4 text-xs">
              <li className="flex items-center gap-3">
                <MapPin className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                <span>DLF Cyber City, Phase 3, Gurugram, India</span>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                <a href="tel:+919876543210" className="hover:underline">+91 98765 43210</a>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                <a href="mailto:support@tranzita.com" className="hover:underline">support@tranzita.com</a>
              </li>
              <li className="flex items-center gap-3">
                <Globe className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                <a href="https://www.tranzita.com/" target="_blank" rel="noreferrer" className="text-sky-300 hover:underline">
                  www.tranzita.com
                </a>
              </li>
            </ul>
          </div>

          <Card className="lg:col-span-7">
            <CardContent className="p-6 lg:p-8">
              {submitted ? (
                <div className="text-center py-12 space-y-3" role="status">
                  <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                  <h3 className="font-bold text-lg text-foreground">Message Sent Successfully</h3>
                  <p className="text-xs text-muted-foreground">Our support representative will reply to your inquiry within 2 hours.</p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setForm({ name: '', email: '', message: '' });
                      setSubmitted(false);
                    }}
                  >
                    Send Another Message
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  <div>
                    <label htmlFor="c-name" className={label}>Your Full Name</label>
                    <Input
                      id="c-name"
                      value={form.name}
                      onChange={set('name')}
                      aria-invalid={!!errors.name}
                      aria-describedby={errors.name ? 'name-err' : undefined}
                    />
                    {err('name')}
                  </div>
                  <div>
                    <label htmlFor="c-email" className={label}>Work Email Address</label>
                    <Input
                      id="c-email"
                      type="email"
                      value={form.email}
                      onChange={set('email')}
                      aria-invalid={!!errors.email}
                      aria-describedby={errors.email ? 'email-err' : undefined}
                    />
                    {err('email')}
                  </div>
                  <div>
                    <label htmlFor="c-message" className={label}>Message</label>
                    <Textarea
                      id="c-message"
                      rows={4}
                      value={form.message}
                      onChange={set('message')}
                      aria-invalid={!!errors.message}
                      aria-describedby={errors.message ? 'message-err' : undefined}
                    />
                    {err('message')}
                  </div>
                  <Button type="submit" className="w-full gap-1.5">
                    <Send className="w-4 h-4" /> Send Message
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
