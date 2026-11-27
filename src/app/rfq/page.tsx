'use client';

import React, { useState } from 'react';
import { toast } from 'sonner';
import { FileText, Send, CheckCircle2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

const GST_REGEX = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export default function RFQPage() {
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [fileName, setFileName] = useState('');
  const [formData, setFormData] = useState({
    companyName: '',
    gstNumber: '',
    contactName: '',
    email: '',
    phone: '',
    categories: [] as string[],
    monthlyBudget: '₹50,000 - ₹2,000,000',
    notes: '',
  });

  const validate = () => {
    const e: Record<string, string> = {};
    if (!formData.companyName.trim()) e.companyName = 'Company legal name is required.';
    const gst = formData.gstNumber.trim().toUpperCase();
    if (!gst) e.gstNumber = 'GSTIN is required.';
    else if (!GST_REGEX.test(gst)) e.gstNumber = 'Enter a valid 15-character GSTIN (e.g. 07AAAAA0000A1Z5).';
    if (!formData.contactName.trim()) e.contactName = 'Contact person is required.';
    if (!formData.email.trim()) e.email = 'Corporate email is required.';
    else if (!/^\S+@\S+\.\S+$/.test(formData.email.trim())) e.email = 'Enter a valid email address.';
    if (!formData.notes.trim()) e.notes = 'Please list the items or quantities you need.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      toast.error('Please fix the highlighted fields.');
      return;
    }
    setSubmitted(true);
    toast.success('RFQ submitted successfully.');
  };

  const set = (k: keyof typeof formData) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [k]: e.target.value });
    if (errors[k]) setErrors({ ...errors, [k]: '' });
  };

  const label = 'block text-xs font-bold text-foreground mb-1.5';
  const err = (k: string) =>
    errors[k] ? (
      <p id={`${k}-err`} role="alert" className="mt-1 text-[11px] font-semibold text-destructive">{errors[k]}</p>
    ) : null;

  return (
    <div className="py-10 sm:py-12 bg-background min-h-screen">
      <div className="max-w-7xl mx-auto px-4 space-y-8">
        {/* Header */}
        <div className="text-center space-y-3 max-w-xl mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider">
            <FileText className="w-3.5 h-3.5" />
            <span>Corporate RFQ Portal</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            Request For Quotation (RFQ)
          </h1>
          <p className="text-sm text-muted-foreground">
            Submit your office supply requirements to receive a customized volume discount quotation with Net 30 terms within 2 business hours.
          </p>
        </div>

        {submitted ? (
          <Card className="max-w-lg mx-auto">
            <CardContent className="p-10 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-foreground">RFQ Submitted Successfully!</h3>
              <p className="text-xs text-muted-foreground">
                Quotation Reference: <b className="font-mono text-primary">RFQ-2026-90412</b>
              </p>
              <p className="text-xs text-muted-foreground">
                Our Senior Procurement Account Manager will email the itemized pricing sheet and GST invoice contract to your work email.
              </p>
              <Button onClick={() => setSubmitted(false)}>Submit Another RFQ</Button>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-5 lg:p-8">
              <form onSubmit={handleSubmit} noValidate className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="companyName" className={label}>Company Legal Name *</label>
                    <Input
                      id="companyName"
                      placeholder="e.g. Acme Systems Pvt Ltd"
                      value={formData.companyName}
                      onChange={set('companyName')}
                      aria-invalid={!!errors.companyName}
                      aria-describedby={errors.companyName ? 'companyName-err' : undefined}
                    />
                    {err('companyName')}
                  </div>

                  <div>
                    <label htmlFor="gstNumber" className={label}>GSTIN Tax Registration *</label>
                    <Input
                      id="gstNumber"
                      placeholder="e.g. 07AAAAA0000A1Z5"
                      value={formData.gstNumber}
                      onChange={set('gstNumber')}
                      maxLength={15}
                      className="uppercase font-mono"
                      aria-invalid={!!errors.gstNumber}
                      aria-describedby={errors.gstNumber ? 'gstNumber-err' : undefined}
                    />
                    {err('gstNumber')}
                  </div>

                  <div>
                    <label htmlFor="contactName" className={label}>Procurement Contact Person *</label>
                    <Input
                      id="contactName"
                      placeholder="Full Name"
                      value={formData.contactName}
                      onChange={set('contactName')}
                      aria-invalid={!!errors.contactName}
                      aria-describedby={errors.contactName ? 'contactName-err' : undefined}
                    />
                    {err('contactName')}
                  </div>

                  <div>
                    <label htmlFor="email" className={label}>Corporate Email Address *</label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="procurement@company.com"
                      value={formData.email}
                      onChange={set('email')}
                      aria-invalid={!!errors.email}
                      aria-describedby={errors.email ? 'email-err' : undefined}
                    />
                    {err('email')}
                  </div>
                </div>

                <div className="pt-4 border-t border-border">
                  <label htmlFor="notes" className={label}>Requirements / Product Specs / Quantities *</label>
                  <Textarea
                    id="notes"
                    rows={4}
                    placeholder="List the required items, brands, quantities or SKUs (e.g. 50 Cartons NESCAFÉ, 20 Reams A4 Paper, 10 Ergonomic Chairs)..."
                    value={formData.notes}
                    onChange={set('notes')}
                    aria-invalid={!!errors.notes}
                    aria-describedby={errors.notes ? 'notes-err' : undefined}
                  />
                  {err('notes')}
                </div>

                {/* File Upload Field */}
                <div className="p-5 border-2 border-dashed border-border rounded-2xl text-center space-y-1 text-xs bg-muted/30">
                  <Upload className="w-6 h-6 text-muted-foreground mx-auto" aria-hidden="true" />
                  <p className="font-bold text-foreground">Upload RFQ Excel Sheet or PDF (Optional)</p>
                  <p className="text-[11px] text-muted-foreground">Accepted formats: .xlsx, .csv, .pdf (Max 10MB)</p>
                  <input
                    type="file"
                    className="sr-only"
                    id="rfq-file"
                    accept=".xlsx,.csv,.pdf"
                    onChange={(e) => setFileName(e.target.files?.[0]?.name || '')}
                  />
                  <label
                    htmlFor="rfq-file"
                    className="inline-block mt-2 px-4 py-1.5 bg-background border border-input hover:bg-accent text-foreground rounded-lg font-semibold cursor-pointer focus-within:ring-2 focus-within:ring-ring"
                  >
                    Browse File
                  </label>
                  {fileName && <p className="text-[11px] font-semibold text-primary pt-1">Selected: {fileName}</p>}
                </div>

                <Button type="submit" size="lg" className="w-full gap-2">
                  <Send className="w-4 h-4" />
                  <span>Submit Request For Quotation</span>
                </Button>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
