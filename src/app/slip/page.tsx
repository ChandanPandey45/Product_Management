'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useKhata } from '@/context/KhataContext';
import { PRODUCTS, ProductType } from '@/data/productsData';
import {
  ReceiptText, ArrowLeft, Plus, Trash2, Printer, CheckCircle2,
  Sparkles, RefreshCw, FileSpreadsheet, Save, Building2,
  FileText, Search, ShoppingBag, X, Check, Copy, AlertCircle,
  PenTool, Edit3, Image as ImageIcon, RotateCcw, ShieldCheck, Upload
} from 'lucide-react';

interface SlipItem {
  id: string;
  sNo: string;
  itemName: string;
  quantity: number | string;
  unit: string;
  rate: number | string;
  total: number;
}

// Convert numbers to English words format for receipts
function numberToWords(num: number): string {
  if (!num || isNaN(num) || num <= 0) return 'Zero Rupees';

  const a = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'
  ];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function inWords(n: number): string {
    if (n < 20) return a[n];
    if (n < 100) return b[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + a[n % 10] : '');
    if (n < 1000) return a[Math.floor(n / 100)] + ' Hundred' + (n % 100 !== 0 ? ' ' + inWords(n % 100) : '');
    if (n < 100000) return inWords(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 !== 0 ? ' ' + inWords(n % 1000) : '');
    if (n < 10000000) return inWords(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 !== 0 ? ' ' + inWords(n % 100000) : '');
    return inWords(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 !== 0 ? ' ' + inWords(n % 10000000) : '');
  }

  const integerPart = Math.floor(num);
  const words = inWords(integerPart);
  return words ? `${words} Rupees Only` : '';
}

export default function SlipGeneratorPage() {
  const { addTransaction, vendors } = useKhata();

  // Header State - User customizable shop & invoice details
  const [vendorName, setVendorName] = useState('');
  const [contactPerson, setContactPerson] = useState('RajNath');
  const [vendorAddress, setVendorAddress] = useState('Near Mantri Awas, GomatiNagar , Lucknow (U.P) 226010');
  const [vendorPhone, setVendorPhone] = useState('+91 9628241888');

  // Document Info
  const [invoiceType, setInvoiceType] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(() => {
    const d = new Date();
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  });
  const [topDateNotes, setTopDateNotes] = useState('');

  // Customer / Shipping Details
  const [billToName, setBillToName] = useState('Tranzita Systems');
  const [billToAddress, setBillToAddress] = useState('1014, 10th Floor, Levana Cyber Heights,\nVibhuti Khand, Gomti Nagar, Lucknow (U.P.), 226010');
  const [billToPhone, setBillToPhone] = useState('+91 9305040834');

  const [sameAsBilling, setSameAsBilling] = useState(true);
  const [shipToName, setShipToName] = useState('Tranzita Systems');
  const [shipToAddress, setShipToAddress] = useState('1014, 10th Floor, Levana Cyber Heights,\nVibhuti Khand, Gomti Nagar, Lucknow (U.P.), 226010');
  const [shipToPhone, setShipToPhone] = useState('+91 9305040834');

  // Dynamic Product Items State (Starts Clean without hardcoded values)
  const [items, setItems] = useState<SlipItem[]>([
    { id: 'item-1', sNo: '1.', itemName: '', quantity: 1, unit: 'Pcs', rate: 0, total: 0 }
  ]);

  // Footer & Signature State
  const [signatureText, setSignatureText] = useState('RajNath');
  const [signatureType, setSignatureType] = useState<'original-photo' | 'handwritten-cursive' | 'handwritten-hindi' | 'svg-ink' | 'stamp-sign' | 'drawn-canvas' | 'plain'>('original-photo');
  const [signatureFont, setSignatureFont] = useState<'vibes' | 'dancing' | 'caveat' | 'sacramento'>('vibes');
  const [signatureColor, setSignatureColor] = useState<'blue' | 'navy' | 'black'>('blue');
  const [showStamp, setShowStamp] = useState(true);
  const [stampText, setStampText] = useState('VERIFIED & PAID');
  const [thankYouMessage, setThankYouMessage] = useState('Thank You For Your Business!');

  // Signature Drawing & Image Upload State
  const [isDrawModalOpen, setIsDrawModalOpen] = useState(false);
  const [drawnSignatureData, setDrawnSignatureData] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  // Styling & UI States
  const [fontMode, setFontMode] = useState<'classic' | 'handwritten' | 'modern'>('classic');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [activeSearchRowId, setActiveSearchRowId] = useState<string | null>(null);
  const [isCatalogModalOpen, setIsCatalogModalOpen] = useState(false);
  const [catalogSearchQuery, setCatalogSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Canvas Drawing Handlers
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    setIsDrawing(true);
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    ctx.beginPath();
    ctx.moveTo(clientX - rect.left, clientY - rect.top);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    ctx.lineTo(clientX - rect.left, clientY - rect.top);
    ctx.strokeStyle = signatureColor === 'blue' ? '#1d4ed8' : signatureColor === 'navy' ? '#0f172a' : '#000000';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setDrawnSignatureData(null);
  };

  const saveDrawnSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    setDrawnSignatureData(dataUrl);
    setSignatureType('drawn-canvas');
    setIsDrawModalOpen(false);
  };

  const handleSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setDrawnSignatureData(event.target.result as string);
          setSignatureType('drawn-canvas');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Grand Total Calculation
  const grandTotal = items.reduce((sum, item) => sum + (Number(item.total) || 0), 0);

  // Update item field handler
  const updateItem = (id: string, field: keyof SlipItem, val: any) => {
    setItems(prev => prev.map(item => {
      if (item.id !== id) return item;
      const updated = { ...item, [field]: val };
      if (field === 'quantity' || field === 'rate') {
        const q = parseFloat(String(updated.quantity)) || 0;
        const r = parseFloat(String(updated.rate)) || 0;
        updated.total = Math.round(q * r * 100) / 100;
      }
      return updated;
    }));
  };

  // Add product from catalog into target item row or create a new row
  const handleSelectProduct = (product: ProductType, targetRowId?: string) => {
    let unit = 'Pcs';
    if (product.specs && product.specs['Weight']) {
      unit = product.specs['Weight'];
    } else if (product.specs && product.specs['Volume']) {
      unit = product.specs['Volume'];
    } else if (product.name.toLowerCase().includes('pack')) {
      unit = 'Pack';
    } else if (product.name.toLowerCase().includes('kg')) {
      unit = 'Kg';
    } else if (product.name.toLowerCase().includes('box')) {
      unit = 'Box';
    }

    if (targetRowId) {
      // Update existing target row
      setItems(prev => prev.map(item => {
        if (item.id !== targetRowId) return item;
        const q = parseFloat(String(item.quantity)) || 1;
        const r = product.price;
        return {
          ...item,
          itemName: product.name,
          rate: r,
          unit: unit,
          total: Math.round(q * r * 100) / 100
        };
      }));
    } else {
      // Append new item row
      const nextNo = items.length + 1;
      setItems(prev => [
        ...prev,
        {
          id: `item-${Date.now()}-${Math.random()}`,
          sNo: `${nextNo}.`,
          itemName: product.name,
          quantity: 1,
          unit: unit,
          rate: product.price,
          total: product.price
        }
      ]);
    }
    setActiveSearchRowId(null);
  };

  // Add new empty row
  const addItem = () => {
    const lastItem = items[items.length - 1];
    const nextNo = items.length + 1;
    setItems(prev => [
      ...prev,
      {
        id: `item-${Date.now()}-${Math.random()}`,
        sNo: `${nextNo}.`,
        itemName: '',
        quantity: 1,
        unit: lastItem?.unit || 'Pcs',
        rate: 0,
        total: 0,
      }
    ]);
  };

  // Add Ditto Row (" sub-entry for same item with different rate/quantity)
  const addDittoItem = (index: number) => {
    const parent = items[index];
    const newItem: SlipItem = {
      id: `item-${Date.now()}-${Math.random()}`,
      sNo: '"',
      itemName: '"',
      quantity: 1,
      unit: parent?.unit || '"',
      rate: parent?.rate || 0,
      total: 0,
    };
    newItem.total = (Number(newItem.quantity) || 0) * (Number(newItem.rate) || 0);
    const updated = [...items];
    updated.splice(index + 1, 0, newItem);
    setItems(updated);
  };

  // Remove Row
  const removeItem = (id: string) => {
    if (items.length <= 1) return;
    setItems(prev => prev.filter(item => item.id !== id));
  };

  // Reset form to clean state
  const clearForm = () => {
    setItems([
      { id: `item-${Date.now()}`, sNo: '1.', itemName: '', quantity: 1, unit: 'Pcs', rate: 0, total: 0 }
    ]);
    setTopDateNotes('');
  };

  // Sample Presets (Optional loaders for quick testing)
  const loadPresetFruitShop = () => {
    setVendorName('RajNath Fruits Shop');
    setContactPerson('Raj Nath');
    setVendorAddress('Near Mantri Awas, GomtiNagar Lucknow');
    setVendorPhone('+91 9628241888');
    setTopDateNotes('03-06-2026   14-06-2026   15-06-2026   17-06-26');
    setItems([
      { id: '1', sNo: '1.', itemName: 'Banana', quantity: 8, unit: 'Dozen', rate: 70, total: 560 },
      { id: '2', sNo: '"', itemName: '"', quantity: 36, unit: '"', rate: 80, total: 2880 },
      { id: '3', sNo: '2.', itemName: 'Melon', quantity: 4, unit: 'Kg', rate: 50, total: 200 },
      { id: '4', sNo: '3.', itemName: 'Water Melon', quantity: 8, unit: 'Kg', rate: 30, total: 240 },
    ]);
    setSignatureText('RajNath');
    setSignatureType('original-photo');
    setSignatureFont('vibes');
    setSignatureColor('blue');
    setShowStamp(true);
    setStampText('VERIFIED & PAID');
  };

  const loadPresetOfficePantry = () => {
    setVendorName('Tranzita B2B Pantry Supplies');
    setContactPerson('Store Ops');
    setVendorAddress('Levana Cyber Heights, Gomti Nagar, Lucknow');
    setVendorPhone('+91 9305040834');
    setTopDateNotes('');
    setItems([
      { id: '1', sNo: '1.', itemName: 'Dark Roast Arabica Coffee Beans 1kg', quantity: 2, unit: 'Pack', rate: 999, total: 1998 },
      { id: '2', sNo: '2.', itemName: 'Classic Masala Chai Tea Bags (Box of 250)', quantity: 1, unit: 'Box', rate: 550, total: 550 },
      { id: '3', sNo: '3.', itemName: 'Dairy Milk Powder 1kg Pouch', quantity: 3, unit: 'Pouch', rate: 460, total: 1380 },
      { id: '4', sNo: '4.', itemName: 'Executive Conference Biscuit Assortment Tin', quantity: 2, unit: 'Tin', rate: 699, total: 1398 },
    ]);
    setSignatureText('Tranzita Store Manager');
    setSignatureType('handwritten-cursive');
    setSignatureFont('dancing');
    setSignatureColor('navy');
    setShowStamp(true);
    setStampText('OFFICIAL RECEIPT');
  };

  // Print Handler
  const handlePrint = () => {
    window.print();
  };

  // Save to Khata Ledger Handler
  const handleSaveToKhata = () => {
    const validItems = items.filter(i => i.itemName.trim() !== '');
    if (validItems.length === 0 || grandTotal <= 0) {
      alert('Please add at least one valid product item with quantity and rate before saving to Khata.');
      return;
    }

    let matchedVendor = vendors.find(v => v.name.toLowerCase().includes(vendorName.toLowerCase()));

    addTransaction({
      type: 'EXPENSE',
      title: `Purchase Slip: ${validItems.map(i => i.itemName !== '"' ? i.itemName : '').filter(Boolean).slice(0, 3).join(', ')}`,
      category: 'Pantry & Beverages',
      vendorId: matchedVendor?.id || vendors[0]?.id || 'v-general',
      vendorName: vendorName,
      amount: grandTotal,
      paidAmount: grandTotal,
      status: 'PAID',
      paymentMode: 'CASH',
      date: new Date().toISOString().split('T')[0],
      invoiceNo: `SLIP-${Date.now().toString().slice(-6)}`,
      notes: `Generated slip from ${vendorName}. Total Items: ${validItems.length}`,
      gstAmount: 0,
    });

    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 4000);
  };

  // Catalog filtering
  const filteredCatalog = PRODUCTS.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(catalogSearchQuery.toLowerCase()) ||
      p.categoryName.toLowerCase().includes(catalogSearchQuery.toLowerCase()) ||
      p.brand.toLowerCase().includes(catalogSearchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || p.categorySlug === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categoriesList = Array.from(new Set(PRODUCTS.map(p => p.categoryName)));

  return (
    <div className="bg-slate-50 dark:bg-slate-950 min-h-screen pb-20">

      {/* ── Print-only styling rules ── */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 8mm;
          }
          html, body, main, #__next {
            background: #ffffff !important;
            background-color: #ffffff !important;
            color: #000000 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            margin: 0 !important;
            padding: 0 !important;
            min-height: auto !important;
            height: auto !important;
          }
          header, footer, nav, .no-print {
            display: none !important;
          }
          div, section, article {
            background: transparent !important;
            box-shadow: none !important;
            position: static !important;
            margin: 0 !important;
            padding: 0 !important;
            top: auto !important;
          }
          .print-area {
            display: block !important;
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            z-index: 99999 !important;
          }
          .slip-paper {
            border: 2px solid #000000 !important;
            box-shadow: none !important;
            background: #ffffff !important;
            color: #000000 !important;
            width: 100% !important;
            max-width: 100% !important;
            border-radius: 0 !important;
            padding: 16px !important;
            font-size: 11pt !important;
            page-break-inside: avoid !important;
            margin: 0 !important;
          }
          .slip-paper * {
            color: #000000 !important;
          }
          .slip-paper table {
            border-collapse: collapse !important;
            width: 100% !important;
          }
          .slip-paper th, .slip-paper td {
            border: 1.5px solid #000000 !important;
            color: #000000 !important;
            background: #ffffff !important;
          }
        }
      `}</style>

      <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">

        {/* ── Page Header & Top Actions Bar ── */}
        <div className="no-print flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <nav className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 mb-2">
              <Link href="/" className="hover:text-brand transition-colors flex items-center gap-1">
                <ArrowLeft className="w-3 h-3" /> Dashboard
              </Link>
              <span>/</span>
              <span className="text-slate-700 dark:text-slate-300">Invoice &amp; Purchase Slip Generator</span>
            </nav>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white flex items-center gap-3">
              <ReceiptText className="w-8 h-8 text-brand shrink-0" />
              Invoice &amp; Purchase Slip Generator
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Add products dynamically, search product catalog, and format realistic paper purchase receipts for your Khata ledger.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setIsCatalogModalOpen(true)}
              className="btn-secondary text-xs px-4 py-2.5 flex items-center gap-2 shadow-xs"
            >
              <ShoppingBag className="w-4 h-4 text-brand" /> Browse Product Catalog
            </button>
            <button
              onClick={handleSaveToKhata}
              className="btn-secondary text-xs px-4 py-2.5 flex items-center gap-2"
            >
              <Save className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Save to Khata
            </button>
            <button
              onClick={handlePrint}
              className="btn-primary text-xs px-4 py-2.5 shadow-lg flex items-center gap-2"
            >
              <Printer className="w-4 h-4" /> Print / Save PDF
            </button>
          </div>
        </div>

        {/* Success Alert Banner */}
        {savedSuccess && (
          <div className="no-print bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 px-4 py-3 rounded-2xl flex items-center justify-between animate-fade-in shadow-sm">
            <div className="flex items-center gap-2 text-sm font-bold">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              Slip transaction saved successfully to Khata Ledger!
            </div>
            <Link href="/expenses" className="text-xs font-bold underline hover:text-emerald-900">
              View Expenses &rarr;
            </Link>
          </div>
        )}

        {/* ── Preset Toolbar & Clear Actions ── */}
        <div className="no-print card p-4 flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
            <Sparkles className="w-4 h-4 text-amber-500" />
            Quick Sample Presets:
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={loadPresetOfficePantry}
              className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-brand/40 text-slate-800 dark:text-slate-200 shadow-xs flex items-center gap-1.5 transition-colors"
            >
              ☕ Load Office Pantry Sample
            </button>
            <button
              onClick={loadPresetFruitShop}
              className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-brand/40 text-slate-800 dark:text-slate-200 shadow-xs flex items-center gap-1.5 transition-colors"
            >
              🍌 Load Fruit Shop Receipt
            </button>
            <button
              onClick={clearForm}
              className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-100 flex items-center gap-1 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Reset Form
            </button>
          </div>
        </div>

        {/* ── Main Grid: Control Inputs vs Live Paper Preview ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          {/* ── LEFT COLUMN: Inputs & Controls Form ── */}
          <div className="no-print lg:col-span-6 space-y-6">

            {/* Vendor Details */}
            <div className="card p-5 space-y-4">
              <h2 className="section-title flex items-center gap-2">
                <Building2 className="w-4.5 h-4.5 text-brand" /> Vendor / Shop Information
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Shop / Vendor Name</label>
                  <input
                    type="text"
                    className="input"
                    value={vendorName}
                    onChange={e => setVendorName(e.target.value)}
                    placeholder="Vendor / Shop Name"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Contact Person</label>
                  <input
                    type="text"
                    className="input"
                    value={contactPerson}
                    onChange={e => setContactPerson(e.target.value)}
                    placeholder="Contact Person Name"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Vendor Address</label>
                  <input
                    type="text"
                    className="input"
                    value={vendorAddress}
                    onChange={e => setVendorAddress(e.target.value)}
                    placeholder="Vendor Address"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Phone Number</label>
                  <input
                    type="text"
                    className="input"
                    value={vendorPhone}
                    onChange={e => setVendorPhone(e.target.value)}
                    placeholder="Phone"
                  />
                </div>
              </div>
            </div>

            {/* Billing & Invoice Metadata */}
            <div className="card p-5 space-y-4">
              <h2 className="section-title flex items-center gap-2">
                <FileText className="w-4.5 h-4.5 text-brand" /> Slip &amp; Customer Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Document Type Label</label>
                  <input
                    type="text"
                    className="input uppercase font-bold"
                    value={invoiceType}
                    onChange={e => setInvoiceType(e.target.value)}
                    placeholder="e.g. PURCHASE SLIP, INVOICE, CASH MEMO"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Slip Date</label>
                  <input
                    type="text"
                    className="input"
                    value={invoiceDate}
                    onChange={e => setInvoiceDate(e.target.value)}
                    placeholder="DD/MM/YYYY"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Top Margin Reference Notes / Date History (Optional)
                  </label>
                  <input
                    type="text"
                    className="input font-mono text-xs"
                    value={topDateNotes}
                    onChange={e => setTopDateNotes(e.target.value)}
                    placeholder="e.g. Delivery dates or Reference notes"
                  />
                </div>
              </div>

              {/* Bill To & Ship To */}
              <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">BILL TO (Company)</label>
                    <input
                      type="text"
                      className="input font-semibold"
                      value={billToName}
                      onChange={e => {
                        setBillToName(e.target.value);
                        if (sameAsBilling) setShipToName(e.target.value);
                      }}
                    />
                    <textarea
                      rows={3}
                      className="input mt-2 resize-none"
                      value={billToAddress}
                      onChange={e => {
                        setBillToAddress(e.target.value);
                        if (sameAsBilling) setShipToAddress(e.target.value);
                      }}
                    />
                    <input
                      type="text"
                      className="input mt-2"
                      value={billToPhone}
                      onChange={e => {
                        setBillToPhone(e.target.value);
                        if (sameAsBilling) setShipToPhone(e.target.value);
                      }}
                      placeholder="Phone"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block font-bold text-slate-700 dark:text-slate-300">SHIP TO (Address)</label>
                      <label className="flex items-center gap-1.5 text-[10px] text-slate-500 font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={sameAsBilling}
                          onChange={e => {
                            setSameAsBilling(e.target.checked);
                            if (e.target.checked) {
                              setShipToName(billToName);
                              setShipToAddress(billToAddress);
                              setShipToPhone(billToPhone);
                            }
                          }}
                          className="rounded border-slate-300"
                        />
                        Same as Billing
                      </label>
                    </div>
                    <input
                      type="text"
                      className="input font-semibold"
                      disabled={sameAsBilling}
                      value={shipToName}
                      onChange={e => setShipToName(e.target.value)}
                    />
                    <textarea
                      rows={3}
                      className="input mt-2 resize-none"
                      disabled={sameAsBilling}
                      value={shipToAddress}
                      onChange={e => setShipToAddress(e.target.value)}
                    />
                    <input
                      type="text"
                      className="input mt-2"
                      disabled={sameAsBilling}
                      value={shipToPhone}
                      onChange={e => setShipToPhone(e.target.value)}
                      placeholder="Phone"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Dynamic Items Input Section */}
            <div className="card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="section-title flex items-center gap-2">
                    <FileSpreadsheet className="w-4.5 h-4.5 text-brand" /> Product Items &amp; Pricing
                  </h2>
                  <p className="text-[11px] text-slate-400 mt-0.5">Type any item name or select from catalog search dropdown</p>
                </div>
                <span className="text-xs font-black text-brand bg-brand/10 border border-brand/20 px-3 py-1 rounded-full">
                  Total: ₹{grandTotal.toLocaleString()}
                </span>
              </div>

              <div className="space-y-3">
                {items.map((item, index) => {
                  const matchingSuggestions = item.itemName.trim() && activeSearchRowId === item.id
                    ? PRODUCTS.filter(p => p.name.toLowerCase().includes(item.itemName.toLowerCase())).slice(0, 5)
                    : [];

                  return (
                    <div
                      key={item.id}
                      className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/70 space-y-2.5 relative"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-500 w-7 shrink-0">
                          #{item.sNo}
                        </span>

                        {/* Item Name Input with Autocomplete Dropdown */}
                        <div className="relative flex-1">
                          <div className="relative">
                            <input
                              type="text"
                              className="input text-xs font-bold pr-8"
                              placeholder="Type product name or select from catalog..."
                              value={item.itemName}
                              onFocus={() => setActiveSearchRowId(item.id)}
                              onChange={e => {
                                updateItem(item.id, 'itemName', e.target.value);
                                setActiveSearchRowId(item.id);
                              }}
                            />
                            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
                          </div>

                          {/* Autocomplete Dropdown suggestions */}
                          {matchingSuggestions.length > 0 && (
                            <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-50 overflow-hidden">
                              <div className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200 dark:border-slate-700">
                                Catalog Suggestions ({matchingSuggestions.length})
                              </div>
                              {matchingSuggestions.map(prod => (
                                <button
                                  key={prod.id}
                                  type="button"
                                  onClick={() => handleSelectProduct(prod, item.id)}
                                  className="w-full text-left px-3 py-2 text-xs hover:bg-brand/10 dark:hover:bg-slate-800 flex items-center justify-between border-b border-slate-100 dark:border-slate-800 last:border-0 transition-colors"
                                >
                                  <div>
                                    <p className="font-bold text-slate-900 dark:text-white truncate">{prod.name}</p>
                                    <p className="text-[10px] text-slate-400">{prod.categoryName} &middot; {prod.brand}</p>
                                  </div>
                                  <span className="font-black text-brand text-xs shrink-0 ml-2">₹{prod.price}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <button
                          onClick={() => removeItem(item.id)}
                          disabled={items.length <= 1}
                          className="text-slate-400 hover:text-rose-500 disabled:opacity-30 p-1.5 rounded-lg transition-colors shrink-0"
                          title="Delete product row"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Quantity, Unit, Rate, Total Inputs */}
                      <div className="grid grid-cols-4 gap-2 text-xs">
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-400">Qty</label>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            className="input text-xs font-mono font-bold px-2 py-1.5 text-center"
                            value={item.quantity}
                            onChange={e => updateItem(item.id, 'quantity', e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-400">Unit</label>
                          <input
                            type="text"
                            className="input text-xs font-bold px-2 py-1.5 text-center"
                            placeholder="Pcs / Kg / Box"
                            value={item.unit}
                            onChange={e => updateItem(item.id, 'unit', e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-400">Rate (₹)</label>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            className="input text-xs font-mono font-bold px-2 py-1.5 text-right"
                            value={item.rate}
                            onChange={e => updateItem(item.id, 'rate', e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-400">Total (₹)</label>
                          <div className="input text-xs font-mono font-black px-2 py-1.5 bg-slate-100 dark:bg-slate-900 border-slate-200 text-slate-900 dark:text-white flex items-center justify-end">
                            ₹{item.total.toLocaleString()}
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-end pt-0.5">
                        <button
                          onClick={() => addDittoItem(index)}
                          className="text-[10px] font-bold text-slate-500 hover:text-brand flex items-center gap-1 transition-colors"
                          title="Add ditto sub-row for same product"
                        >
                          + Add Rate Variation (&quot; ditto mark)
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  onClick={addItem}
                  className="flex-1 py-2.5 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs hover:border-brand hover:text-brand dark:hover:border-brand dark:hover:text-brand transition-colors flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" /> Add Blank Product Row
                </button>

                <button
                  onClick={() => setIsCatalogModalOpen(true)}
                  className="px-4 py-2.5 rounded-xl bg-brand/10 hover:bg-brand/20 border border-brand/30 text-brand font-bold text-xs transition-colors flex items-center gap-1.5"
                >
                  <ShoppingBag className="w-3.5 h-3.5" /> + Catalog Product
                </button>
              </div>
            </div>

            {/* ── HANDWRITTEN SIGNATURE & STAMP CONTROLS ── */}
            <div className="card p-5 space-y-4 border-l-4 border-l-brand">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="section-title flex items-center gap-2">
                    <PenTool className="w-4.5 h-4.5 text-brand" /> Handwritten Signature &amp; Seal
                  </h2>
                  <p className="text-[11px] text-slate-400">Customize RajNath handwritten signature style for printed PDF receipt</p>
                </div>
                <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 bg-brand/10 text-brand rounded-full">
                  PDF Signature Mode
                </span>
              </div>

              {/* Quick Signature Presets */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Signature Type &amp; Presets
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setSignatureType('original-photo');
                      setSignatureText('RajNath');
                    }}
                    className={`p-2 rounded-xl border text-left font-bold transition-all flex flex-col justify-between ${
                      signatureType === 'original-photo'
                        ? 'border-brand bg-brand/10 text-brand dark:text-brand-light shadow-xs ring-2 ring-brand/40'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span className="text-[10px] uppercase font-extrabold text-brand">Actual Photo Sign ⭐</span>
                    <img src="/rajnath-signature.png" alt="RajNath Signature" className="h-6 object-contain my-0.5" />
                    <span className="text-[10px] font-semibold text-slate-500">From Physical Receipt</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSignatureType('handwritten-cursive');
                      setSignatureText('RajNath');
                      setSignatureFont('vibes');
                      setSignatureColor('blue');
                    }}
                    className={`p-2 rounded-xl border text-left font-bold transition-all flex flex-col justify-between ${
                      signatureType === 'handwritten-cursive'
                        ? 'border-brand bg-brand/10 text-brand dark:text-brand-light shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span className="text-[10px] uppercase font-extrabold text-slate-400">Preset Cursive</span>
                    <span className="font-signature-vibes text-lg leading-tight text-blue-600 dark:text-blue-400">RajNath</span>
                    <span className="text-[10px] font-semibold text-slate-500">Cursive Ink Script</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSignatureType('svg-ink');
                      setSignatureText('RajNath');
                      setSignatureColor('blue');
                    }}
                    className={`p-2 rounded-xl border text-left font-bold transition-all flex flex-col justify-between ${
                      signatureType === 'svg-ink'
                        ? 'border-brand bg-brand/10 text-brand dark:text-brand-light shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span className="text-[10px] uppercase font-extrabold text-slate-400">Preset 2</span>
                    <span className="text-xs font-black tracking-widest text-slate-800 dark:text-white">✒️ Ink Vector</span>
                    <span className="text-[10px] font-semibold text-slate-500">Fluid Pen Stroke</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSignatureType('handwritten-hindi');
                      setSignatureText('रामनाथ');
                      setSignatureColor('blue');
                    }}
                    className={`p-2 rounded-xl border text-left font-bold transition-all flex flex-col justify-between ${
                      signatureType === 'handwritten-hindi'
                        ? 'border-brand bg-brand/10 text-brand dark:text-brand-light shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span className="text-[10px] uppercase font-extrabold text-slate-400">Preset 3</span>
                    <span className="text-sm font-serif font-bold text-blue-600 dark:text-blue-400">रामनाथ</span>
                    <span className="text-[10px] font-semibold text-slate-500">Hindi Sign</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsDrawModalOpen(true)}
                    className={`p-2 rounded-xl border text-left font-bold transition-all flex flex-col justify-between ${
                      signatureType === 'drawn-canvas'
                        ? 'border-brand bg-brand/10 text-brand dark:text-brand-light shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span className="text-[10px] uppercase font-extrabold text-slate-400">Interactive</span>
                    <span className="text-xs font-black text-amber-600 dark:text-amber-400 flex items-center gap-1">
                      <Edit3 className="w-3.5 h-3.5" /> Draw Sign
                    </span>
                    <span className="text-[10px] font-semibold text-slate-500">Draw with mouse</span>
                  </button>

                  <label className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer flex flex-col justify-between text-left transition-all">
                    <span className="text-[10px] uppercase font-extrabold text-slate-400">Upload</span>
                    <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <Upload className="w-3.5 h-3.5" /> Upload File
                    </span>
                    <span className="text-[10px] font-semibold text-slate-500">PNG / JPG Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleSignatureUpload}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => setSignatureType('plain')}
                    className={`p-2 rounded-xl border text-left font-bold transition-all flex flex-col justify-between ${
                      signatureType === 'plain'
                        ? 'border-brand bg-brand/10 text-brand dark:text-brand-light shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span className="text-[10px] uppercase font-extrabold text-slate-400">Simple</span>
                    <span className="text-xs italic font-bold">Standard Text</span>
                    <span className="text-[10px] font-semibold text-slate-500">Plain font</span>
                  </button>
                </div>
              </div>

              {/* Signature Name & Ink Settings */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1 border-t border-slate-200 dark:border-slate-800">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Signature Name Label
                  </label>
                  <input
                    type="text"
                    className="input font-bold"
                    value={signatureText}
                    onChange={e => setSignatureText(e.target.value)}
                    placeholder="e.g. RajNath"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Ink Pen Color
                  </label>
                  <div className="flex items-center gap-2 pt-0.5">
                    {[
                      { id: 'blue', label: 'Royal Blue', color: 'bg-blue-600' },
                      { id: 'navy', label: 'Deep Navy', color: 'bg-slate-900' },
                      { id: 'black', label: 'Black Ink', color: 'bg-black' }
                    ].map(ink => (
                      <button
                        key={ink.id}
                        type="button"
                        onClick={() => setSignatureColor(ink.id as any)}
                        className={`flex-1 py-1.5 px-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors ${
                          signatureColor === ink.id
                            ? 'border-brand bg-brand/10 text-slate-900 dark:text-white font-extrabold'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <span className={`w-2.5 h-2.5 rounded-full ${ink.color}`} />
                        {ink.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Cursive Font Style Selection (When Handwritten mode active) */}
              {signatureType === 'handwritten-cursive' && (
                <div className="pt-1 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Handwriting Font Style
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    {[
                      { id: 'vibes', label: 'Great Vibes', cls: 'font-signature-vibes' },
                      { id: 'dancing', label: 'Dancing Script', cls: 'font-signature-dancing' },
                      { id: 'caveat', label: 'Caveat', cls: 'font-signature-caveat' },
                      { id: 'sacramento', label: 'Sacramento', cls: 'font-signature-sacramento' },
                    ].map(f => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setSignatureFont(f.id as any)}
                        className={`p-2 rounded-xl border text-center transition-all ${
                          signatureFont === f.id
                            ? 'border-brand bg-brand/10 text-brand font-bold shadow-xs'
                            : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span className={`block text-base ${f.cls}`}>RajNath</span>
                        <span className="text-[10px] text-slate-400 font-semibold">{f.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Rubber Stamp & Tagline Settings */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showStamp}
                      onChange={e => setShowStamp(e.target.checked)}
                      className="rounded border-slate-300 text-brand focus:ring-brand"
                    />
                    <ShieldCheck className="w-4 h-4 text-rose-600 dark:text-rose-400" /> Include Official Rubber Stamp Seal
                  </label>
                  {showStamp && (
                    <input
                      type="text"
                      className="input text-xs font-bold w-48 uppercase py-1 px-2 text-rose-600 dark:text-rose-400"
                      value={stampText}
                      onChange={e => setStampText(e.target.value)}
                      placeholder="STAMP TEXT"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Footer Tagline Message
                  </label>
                  <input
                    type="text"
                    className="input text-xs"
                    value={thankYouMessage}
                    onChange={e => setThankYouMessage(e.target.value)}
                    placeholder="e.g. Thank You For Your Business!"
                  />
                </div>
              </div>

            </div>

          </div>

          {/* ── RIGHT COLUMN: Live Paper Slip Preview ── */}
          <div className="lg:col-span-6 sticky top-20 space-y-4">

            {/* Typography / Style Toolbar */}
            <div className="no-print flex items-center justify-between bg-slate-900 text-white px-4 py-2.5 rounded-2xl shadow-sm">
              <span className="text-xs font-bold flex items-center gap-2">
                <ReceiptText className="w-4 h-4 text-emerald-400" /> Slip Paper Style:
              </span>
              <div className="flex items-center gap-1.5 bg-slate-800 p-1 rounded-xl">
                {(['classic', 'handwritten', 'modern'] as const).map(mode => (
                  <button
                    key={mode}
                    onClick={() => setFontMode(mode)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold capitalize transition-all ${fontMode === mode
                      ? 'bg-brand text-white shadow-xs'
                      : 'text-slate-400 hover:text-white'
                      }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            {/* ── PHYSICAL PAPER SLIP CONTAINER ── */}
            <div className="print-area">
              <div
                className={`slip-paper bg-white text-slate-950 p-6 md:p-8 rounded-2xl border-2 border-slate-900 shadow-2xl space-y-4 transition-all duration-300 ${fontMode === 'handwritten' ? 'font-serif' : fontMode === 'modern' ? 'font-sans' : 'font-mono'
                  }`}
                style={{
                  minHeight: '620px',
                  background: '#ffffff',
                }}
              >

                {/* Top Dates / Reference Notes Line */}
                {topDateNotes && (
                  <div className="text-right text-[11px] font-bold text-slate-800 tracking-wider pb-1 border-b border-dashed border-slate-400">
                    {topDateNotes}
                  </div>
                )}

                {/* Slip Header Section */}
                <div className="flex items-start justify-between gap-4 border-b-2 border-slate-900 pb-4">
                  <div>
                    <h2 className="text-xl md:text-2xl font-black text-slate-950 tracking-tight leading-none uppercase">
                      {vendorName || 'RajNath Fruits Shop'}
                    </h2>
                    {contactPerson && (
                      <p className="text-xs md:text-sm font-bold text-slate-800 mt-1">{contactPerson}</p>
                    )}
                    {vendorAddress && (
                      <p className="text-xs font-semibold text-slate-700 mt-0.5 max-w-xs leading-snug">
                        {vendorAddress}
                      </p>
                    )}
                    {vendorPhone && (
                      <p className="text-xs font-bold text-slate-900 mt-1">
                        Phone: {vendorPhone}
                      </p>
                    )}
                  </div>

                  <div className="text-right space-y-1.5">
                    <h3 className="text-lg md:text-xl font-black tracking-widest text-slate-950 uppercase border-b-2 border-slate-900 pb-0.5 inline-block">
                      {invoiceType || 'INVOICE'}
                    </h3>
                    <p className="text-xs md:text-sm font-bold text-slate-900">
                      Date: <span className="underline font-mono">{invoiceDate}</span>
                    </p>
                  </div>
                </div>

                {/* BILL TO & SHIP TO GRID */}
                <div className="grid grid-cols-2 gap-4 border-b-2 border-slate-900 pb-3 text-xs">
                  <div className="space-y-0.5">
                    <p className="font-black text-slate-950 uppercase tracking-wider text-[11px]">BILL TO:</p>
                    <p className="font-bold text-slate-900">{billToName}</p>
                    <p className="text-slate-800 whitespace-pre-line leading-relaxed">{billToAddress}</p>
                    {billToPhone && <p className="font-bold text-slate-900">Ph: {billToPhone}</p>}
                  </div>
                  <div className="space-y-0.5 border-l-2 border-slate-900 pl-4">
                    <p className="font-black text-slate-950 uppercase tracking-wider text-[11px]">SHIP TO:</p>
                    <p className="font-bold text-slate-900">{shipToName}</p>
                    <p className="text-slate-800 whitespace-pre-line leading-relaxed">{shipToAddress}</p>
                    {shipToPhone && <p className="font-bold text-slate-900">Ph: {shipToPhone}</p>}
                  </div>
                </div>

                {/* ITEMS & PRICING TABLE */}
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse border-2 border-slate-900 text-xs">
                    <thead>
                      <tr className="bg-slate-100 border-b-2 border-slate-900 text-slate-950 font-black">
                        <th className="border-r-2 border-slate-900 px-2 py-2 text-center w-12">S No.</th>
                        <th className="border-r-2 border-slate-900 px-3 py-2 text-left">ITEMS DESCRIPTION</th>
                        <th className="border-r-2 border-slate-900 px-2 py-2 text-center w-16">QTY</th>
                        <th className="border-r-2 border-slate-900 px-2 py-2 text-center w-16">UNIT</th>
                        <th className="border-r-2 border-slate-900 px-2 py-2 text-right w-20">RATE (₹)</th>
                        <th className="px-3 py-2 text-right w-24">TOTAL (₹)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item, idx) => (
                        <tr key={item.id} className="border-b border-slate-900 font-bold text-slate-900">
                          <td className="border-r-2 border-slate-900 px-2 py-2 text-center">{item.sNo}</td>
                          <td className="border-r-2 border-slate-900 px-3 py-2 capitalize">
                            {item.itemName || <span className="text-slate-300 font-normal italic">Item Name</span>}
                          </td>
                          <td className="border-r-2 border-slate-900 px-2 py-2 text-center font-mono">{item.quantity}</td>
                          <td className="border-r-2 border-slate-900 px-2 py-2 text-center">{item.unit}</td>
                          <td className="border-r-2 border-slate-900 px-2 py-2 text-right font-mono">{item.rate}</td>
                          <td className="px-3 py-2 text-right font-mono font-black">{item.total.toLocaleString()}</td>
                        </tr>
                      ))}

                      {/* Minimum 5 filler rows to keep authentic paper receipt structure */}
                      {items.length < 5 && Array.from({ length: 5 - items.length }).map((_, i) => (
                        <tr key={`empty-${i}`} className="border-b border-slate-900">
                          <td className="border-r-2 border-slate-900 px-2 py-2.5">&nbsp;</td>
                          <td className="border-r-2 border-slate-900 px-3 py-2.5">&nbsp;</td>
                          <td className="border-r-2 border-slate-900 px-2 py-2.5">&nbsp;</td>
                          <td className="border-r-2 border-slate-900 px-2 py-2.5">&nbsp;</td>
                          <td className="border-r-2 border-slate-900 px-2 py-2.5">&nbsp;</td>
                          <td className="px-3 py-2.5">&nbsp;</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      {/* Amount in words line */}
                      <tr className="border-t-2 border-slate-900 font-bold bg-slate-50">
                        <td colSpan={6} className="px-3 py-2 text-xs italic text-slate-800 border-b border-slate-900">
                          <span className="font-extrabold not-italic uppercase">Amount in Words: </span>
                          {numberToWords(grandTotal)}
                        </td>
                      </tr>

                      {/* Grand Total Row */}
                      <tr className="border-t-2 border-slate-900 font-black text-sm">
                        <td colSpan={5} className="border-r-2 border-slate-900 px-4 py-2.5 text-right uppercase tracking-wider">
                          Grand Total:
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-base font-black">
                          ₹{grandTotal.toLocaleString()}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* FOOTER & HANDWRITTEN SIGNATURE SECTION */}
                <div className="pt-4 flex items-end justify-between min-h-[120px] relative">
                  <div className="space-y-1 relative">

                    {/* Official Rubber Stamp Seal overlay if enabled */}
                    {showStamp && (
                      <div className="absolute -top-12 left-28 pointer-events-none opacity-85 rotate-[-12deg] z-10 border-2 border-dashed border-red-600 rounded-lg p-2 text-center text-red-600 uppercase tracking-widest font-black text-[10px] bg-red-50/50 select-none shadow-xs">
                        <p className="border-b border-red-600 pb-0.5">{stampText || 'VERIFIED & PAID'}</p>
                        <p className="pt-0.5 text-[8px]">{vendorName || 'RAJNATH SUPPLIES'}</p>
                      </div>
                    )}

                    {/* Handwritten Signature Render Engine */}
                    <div className="min-h-[55px] flex items-end">
                      {signatureType === 'original-photo' ? (
                        <div className="relative py-1">
                          <img
                            src="/rajnath-signature.png"
                            alt="RajNath Handwritten Signature"
                            className="h-12 md:h-14 max-w-[210px] object-contain -mb-1 select-none mix-blend-multiply"
                          />
                        </div>
                      ) : signatureType === 'drawn-canvas' && drawnSignatureData ? (
                        <img
                          src={drawnSignatureData}
                          alt="Handwritten Signature"
                          className="h-14 max-w-[200px] object-contain -mb-1"
                        />
                      ) : signatureType === 'svg-ink' ? (
                        <div className="relative py-1">
                          <svg className="h-14 w-44 -mb-1" viewBox="0 0 240 80" fill="none">
                            <path
                              d="M15,55 C25,20 30,15 40,40 C45,55 35,65 50,55 C60,48 70,50 80,52 C85,30 90,25 92,52 C100,45 110,48 120,50 C125,35 130,30 132,52 C140,46 150,48 160,50 C170,25 175,20 180,55 M10,62 Q90,68 220,55 Q180,72 130,68"
                              stroke={signatureColor === 'blue' ? '#1d4ed8' : signatureColor === 'navy' ? '#0f172a' : '#000000'}
                              strokeWidth="3.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </div>
                      ) : signatureType === 'handwritten-hindi' ? (
                        <div className="relative py-1 select-none">
                          <span
                            className="text-2xl md:text-3xl font-bold leading-none inline-block -rotate-2 font-serif"
                            style={{ color: signatureColor === 'blue' ? '#1d4ed8' : signatureColor === 'navy' ? '#0f172a' : '#000000' }}
                          >
                            {signatureText || 'रामनाथ'}
                          </span>
                          <svg className="w-32 h-3 -mt-1 opacity-80" viewBox="0 0 120 16" fill="none" stroke={signatureColor === 'blue' ? '#1d4ed8' : '#000000'}>
                            <path d="M 5 10 Q 30 15 60 8 T 115 11" strokeWidth="2.5" strokeLinecap="round" />
                          </svg>
                        </div>
                      ) : signatureType === 'handwritten-cursive' ? (
                        <div className="relative py-1 select-none">
                          <span
                            className={`text-3xl md:text-4xl leading-none inline-block -rotate-3 ${
                              signatureFont === 'vibes' ? 'font-signature-vibes' :
                              signatureFont === 'dancing' ? 'font-signature-dancing' :
                              signatureFont === 'caveat' ? 'font-signature-caveat' : 'font-signature-sacramento'
                            }`}
                            style={{
                              color: signatureColor === 'blue' ? '#1d4ed8' : signatureColor === 'navy' ? '#0f172a' : '#000000',
                            }}
                          >
                            {signatureText || 'RajNath'}
                          </span>
                          <svg className="w-36 h-4 -mt-1 opacity-90" viewBox="0 0 140 18" fill="none" stroke={signatureColor === 'blue' ? '#1d4ed8' : signatureColor === 'navy' ? '#0f172a' : '#000000'}>
                            <path d="M 5 12 Q 35 18 70 8 T 135 13" strokeWidth="2.5" strokeLinecap="round" />
                          </svg>
                        </div>
                      ) : (
                        <p className="text-sm font-bold text-slate-900 italic underline select-none pb-1">
                          {signatureText || 'RajNath'}
                        </p>
                      )}
                    </div>

                    <p className="text-xs font-bold text-slate-950 pt-1 border-t border-slate-900">
                      Authorized Signature ____________
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="inline-block px-2.5 py-1 text-[10px] font-black border border-slate-900 uppercase tracking-wider">
                      ORIGINAL PURCHASE SLIP
                    </span>
                  </div>
                </div>

                {thankYouMessage && (
                  <p className="text-center font-bold text-xs tracking-wide text-slate-900 pt-3 border-t border-dashed border-slate-400">
                    {thankYouMessage}
                  </p>
                )}

              </div>
            </div>

            {/* Quick print action CTA */}
            <div className="no-print card p-4 flex items-center justify-between text-xs bg-brand/5 border border-brand/20">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Ready to print or export paper receipt?
              </span>
              <button
                onClick={handlePrint}
                className="btn-primary text-xs px-4 py-2 flex items-center gap-1.5 shadow-md"
              >
                <Printer className="w-3.5 h-3.5" /> Print / Save PDF
              </button>
            </div>

          </div>

        </div>

      </div>

      {/* ── BROWSE PRODUCT CATALOG MODAL ── */}
      {isCatalogModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-4xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">

            {/* Modal Header */}
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-brand/10 text-brand flex items-center justify-center">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">Product Catalog Lookup</h3>
                  <p className="text-xs text-slate-500">Select products from office supplies inventory to add to slip</p>
                </div>
              </div>
              <button
                onClick={() => setIsCatalogModalOpen(false)}
                className="w-8 h-8 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Search & Category Filter */}
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3 bg-white dark:bg-slate-900">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
                <input
                  type="text"
                  className="input pl-10 text-xs py-2.5"
                  placeholder="Search products by name, category, or brand..."
                  value={catalogSearchQuery}
                  onChange={e => setCatalogSearchQuery(e.target.value)}
                />
              </div>

              {/* Category Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                <button
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3 py-1 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${selectedCategory === 'all'
                    ? 'bg-brand text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                    }`}
                >
                  All Items ({PRODUCTS.length})
                </button>
                {categoriesList.map(cat => (
                  <button
                    key={cat}
                    onClick={() => {
                      const found = PRODUCTS.find(p => p.categoryName === cat);
                      setSelectedCategory(found ? found.categorySlug : 'all');
                    }}
                    className={`px-3 py-1 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${PRODUCTS.find(p => p.categoryName === cat)?.categorySlug === selectedCategory
                      ? 'bg-brand text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                      }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Modal Product List Grid */}
            <div className="p-4 overflow-y-auto flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredCatalog.map(product => (
                <div
                  key={product.id}
                  className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:border-brand/40 transition-all flex items-center justify-between gap-3 group"
                >
                  <div className="space-y-1 min-w-0">
                    <span className="text-[10px] font-extrabold text-brand bg-brand/10 px-2 py-0.5 rounded-md">
                      {product.categoryName}
                    </span>
                    <h4 className="font-bold text-xs text-slate-900 dark:text-white truncate group-hover:text-brand transition-colors">
                      {product.name}
                    </h4>
                    <p className="text-[10px] text-slate-400">
                      Brand: {product.brand} &middot; SKU: {product.sku}
                    </p>
                  </div>

                  <div className="text-right shrink-0 space-y-1">
                    <p className="font-black text-slate-900 dark:text-white text-sm">₹{product.price}</p>
                    <button
                      onClick={() => {
                        handleSelectProduct(product);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-brand text-white text-[11px] font-bold hover:bg-brand-dark transition-colors flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" /> Add
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Showing {filteredCatalog.length} products</span>
              <button
                onClick={() => setIsCatalogModalOpen(false)}
                className="btn-secondary text-xs px-4 py-1.5"
              >
                Done
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ── DRAW SIGNATURE CANVAS MODAL ── */}
      {isDrawModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col">

            {/* Header */}
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-brand/10 text-brand flex items-center justify-center">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">Draw Handwritten Signature</h3>
                  <p className="text-xs text-slate-500">Sign with mouse, trackpad, or touchscreen</p>
                </div>
              </div>
              <button
                onClick={() => setIsDrawModalOpen(false)}
                className="w-8 h-8 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Canvas Drawing Area */}
            <div className="p-5 bg-slate-100 dark:bg-slate-950 flex flex-col items-center space-y-3">
              <div className="relative w-full h-48 bg-white border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl shadow-inner overflow-hidden cursor-crosshair">
                <canvas
                  ref={canvasRef}
                  width={460}
                  height={190}
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={startDrawing}
                  onTouchMove={draw}
                  onTouchEnd={stopDrawing}
                  className="w-full h-full touch-none"
                />
                <div className="absolute bottom-3 left-4 text-[10px] font-bold text-slate-400 pointer-events-none select-none">
                  Draw signature above ✍️
                </div>
              </div>

              <div className="flex items-center justify-between w-full text-xs font-semibold">
                <button
                  type="button"
                  onClick={clearCanvas}
                  className="px-3 py-1.5 rounded-xl text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 flex items-center gap-1 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Clear Canvas
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsDrawModalOpen(false)}
                    className="px-4 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={saveDrawnSignature}
                    className="px-5 py-1.5 rounded-xl bg-brand text-white font-bold hover:bg-brand-dark shadow-md flex items-center gap-1.5 transition-colors"
                  >
                    <Check className="w-4 h-4" /> Save Signature
                  </button>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
