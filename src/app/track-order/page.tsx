'use client';

import React, { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { Truck, CheckCircle2, ArrowLeft, Download, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const initialOrderId = searchParams.get('orderId') || 'TRZ-994821';

  const [orderInput, setOrderInput] = useState(initialOrderId);
  const [orderId, setOrderId] = useState(initialOrderId);
  const [error, setError] = useState('');

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderInput.trim()) {
      setError('Please enter an order ID to track.');
      return;
    }
    setError('');
    setOrderId(orderInput.trim());
  };

  const STAGES = [
    { label: 'Order Confirmed', date: 'Today, 10:30 AM', done: true },
    { label: 'PO & GST Invoice Verified', date: 'Today, 11:15 AM', done: true },
    { label: 'Packaged at Metro Warehouse', date: 'Today, 02:00 PM', done: true },
    { label: 'Out for Scheduled Dispatch', date: 'Expected Tomorrow, 09:00 AM', done: false },
    { label: 'Delivered to Office', date: 'Expected Tomorrow, 04:00 PM', done: false },
  ];

  return (
    <div className="py-8 sm:py-10 bg-background min-h-screen">
      <div className="max-w-7xl mx-auto px-4 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              Track Workplace Order Status
            </h1>
            <p className="text-xs text-muted-foreground font-medium mt-1">
              Real-time express dispatch tracking for Tranzita B2B orders
            </p>
          </div>
          <Link href="/" className="text-xs font-bold text-primary hover:underline flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Store
          </Link>
        </div>

        {/* Order Search Form */}
        <Card>
          <CardContent className="p-4">
            <form onSubmit={handleTrack} noValidate className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <label htmlFor="order-id" className="sr-only">Order ID</label>
                <div className="relative">
                  <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-3" aria-hidden="true" />
                  <Input
                    id="order-id"
                    type="text"
                    value={orderInput}
                    onChange={(e) => setOrderInput(e.target.value)}
                    aria-invalid={!!error}
                    placeholder="Enter Order ID (e.g. TRZ-994821)..."
                    className="pl-9 font-mono text-xs"
                  />
                </div>
                {error && <p className="mt-1 text-[11px] font-semibold text-destructive">{error}</p>}
              </div>
              <Button type="submit">Track Order</Button>
            </form>
          </CardContent>
        </Card>

        {/* Status Card */}
        <Card>
          <CardContent className="p-5 lg:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-border">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                  Order Tracking Reference
                </span>
                <h2 className="text-2xl font-black text-foreground font-mono break-all">{orderId}</h2>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Badge variant="success" className="gap-1 py-1">
                  <Truck className="w-3.5 h-3.5" /> In Transit (Express)
                </Badge>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => toast.success(`Downloading GST Invoice PDF for Order ${orderId}...`)}
                  className="gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> GST Invoice
                </Button>
              </div>
            </div>

            {/* Timeline */}
            <ol className="pt-2" aria-label="Order progress">
              {STAGES.map((stage, idx) => (
                <li key={idx} className="flex items-start gap-4 relative pb-6 last:pb-0">
                  {idx < STAGES.length - 1 && (
                    <span
                      aria-hidden="true"
                      className={`absolute left-4 top-8 bottom-0 w-0.5 -translate-x-1/2 ${
                        stage.done && STAGES[idx + 1].done ? 'bg-primary' : 'bg-border'
                      }`}
                    />
                  )}
                  <div
                    className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center font-bold text-xs z-10 ${
                      stage.done
                        ? 'bg-primary text-primary-foreground shadow-md shadow-primary/25'
                        : 'bg-muted text-muted-foreground border border-border'
                    }`}
                  >
                    {stage.done ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                  </div>

                  <div className="flex-1 pt-1">
                    <h4 className={`font-bold text-sm ${stage.done ? 'text-foreground' : 'text-muted-foreground'}`}>
                      {stage.label}
                      <span className="sr-only">{stage.done ? ' (completed)' : ' (pending)'}</span>
                    </h4>
                    <p className="text-xs text-muted-foreground">{stage.date}</p>
                  </div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-10 space-y-4" aria-busy="true" aria-label="Loading order tracker">
          <Skeleton className="h-16 w-full rounded-2xl" />
          <Skeleton className="h-80 w-full rounded-2xl" />
        </div>
      }
    >
      <TrackOrderContent />
    </Suspense>
  );
}
