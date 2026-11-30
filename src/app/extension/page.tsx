'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Copy, Download } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

const code = 'rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground';

function Steps({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="space-y-4 p-6">
      <h2 className="section-title">{title}</h2>
      <ol className="list-decimal space-y-3 pl-5 text-sm text-muted-foreground marker:font-bold marker:text-primary">
        {children}
      </ol>
    </Card>
  );
}

export default function ExtensionPage() {
  const [address, setAddress] = useState('');
  useEffect(() => setAddress(window.location.origin), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      toast.success('App address copied');
    } catch {
      toast.error('Could not copy. Select the address and copy it.');
    }
  };

  return (
    <div className="bg-background min-h-screen">
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <nav className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground mb-2">
              <Link href="/" className="hover:text-primary transition-colors flex items-center gap-1">
                <ArrowLeft className="w-3 h-3" /> Dashboard
              </Link>
              <span>/</span>
              <span className="text-foreground">Sync Extension</span>
            </nav>
            <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">Tranzita Sync Extension</h1>
            <p className="section-sub mt-1">
              Brings your Blinkit and Amazon orders into this app. Works in Chrome, Edge or Brave on a computer, not on phones.
            </p>
          </div>
          <Button asChild className="gap-2 self-start md:self-auto">
            <a href="/api/extension" download="tranzita-sync.zip">
              <Download className="h-4 w-4" /> Download zip
            </a>
          </Button>
        </header>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Steps title="Install it once">
            <li>Click <b className="text-foreground">Download zip</b>.</li>
            <li>
              Right-click <span className={code}>tranzita-sync.zip</span> and choose <b className="text-foreground">Extract All</b>.
              Keep the extracted folder: the browser runs the extension from it.
            </li>
            <li>
              Type <span className={code}>chrome://extensions</span> in the address bar
              (Edge: <span className={code}>edge://extensions</span>, Brave: <span className={code}>brave://extensions</span>).
            </li>
            <li>Turn on <b className="text-foreground">Developer mode</b>.</li>
            <li>
              Click <b className="text-foreground">Load unpacked</b> and choose the extracted folder, the one with{' '}
              <span className={code}>manifest.json</span> inside.
            </li>
            <li>Pin <b className="text-foreground">Tranzita Sync</b> to the toolbar.</li>
          </Steps>

          <Steps title="Sync your orders">
            <li>Click the <b className="text-foreground">Tranzita Sync</b> icon. A sync page opens.</li>
            <li>
              Paste this as the <b className="text-foreground">App address</b>:
              <span className="mt-2 flex flex-wrap items-center gap-2">
                <span className={`${code} break-all`}>{address || '…'}</span>
                <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={copy} disabled={!address}>
                  <Copy className="h-3.5 w-3.5" /> Copy
                </Button>
              </span>
            </li>
            <li>
              Enter the <b className="text-foreground">Import key</b> (the <span className={code}>IMPORT_SECRET</span> value).
              Ask whoever manages this app. Then click <b className="text-foreground">Test connection</b>.
            </li>
            <li>The first time, tick <b className="text-foreground">Preview only</b>: orders are read but nothing changes.</li>
            <li>
              Click <b className="text-foreground">Sync Blinkit</b> or <b className="text-foreground">Sync Amazon</b>, and log in to the
              shop if asked. Keep that window and the sync page open.
            </li>
          </Steps>
        </div>

        <p className="text-sm text-muted-foreground">
          <b className="text-foreground">Updating:</b> download the zip again, extract it into the same folder and replace the files,
          then press the reload button on the extensions page. Your saved address and key stay.
        </p>
      </div>
    </div>
  );
}
