import { useState } from 'react';
import {
  Printer,
  X,
  Landmark,
  CheckCircle2,
  AlertCircle,
  Calendar,
  CreditCard,
  Copy,
  Check,
  Building2,
  FileText,
  ShieldCheck,
  ExternalLink,
} from 'lucide-react';
import { toast } from 'sonner';

export default function FeeChallanModal({ isOpen, onClose, student }) {
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'bank', 'institute', 'student'
  const [hasCopied, setHasCopied] = useState(false);

  if (!isOpen) return null;

  const challanNo = 'CHL-2026-F5-09142';
  const consumerId = '100294829142';
  const dueDate = '30-OCT-2026';
  const issueDate = '15-OCT-2026';

  const feeItems = [
    { desc: 'Tuition Fee (16 Credit Hours)', amount: 68000 },
    { desc: 'Computing Lab & Software License Fee', amount: 9500 },
    { desc: 'Library & Digital Repository Fund', amount: 3000 },
    { desc: 'Examination & Evaluation Charges', amount: 4500 },
  ];

  const totalAmount = feeItems.reduce((sum, item) => sum + item.amount, 0);

  const copyTypes = [
    {
      id: 'bank',
      label: 'BANK COPY',
      tagColor: 'bg-blue-500/10 text-blue-500 dark:text-blue-400 border-blue-500/20',
      note: 'To be retained by receiving bank branch cashier',
      recipient: 'Bank Branch Records',
    },
    {
      id: 'institute',
      label: 'INSTITUTE COPY',
      tagColor: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
      note: 'To be submitted to Department Accounts Office',
      recipient: 'Treasurer Directorate',
    },
    {
      id: 'student',
      label: 'STUDENT COPY',
      tagColor: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
      note: 'To be retained by student as permanent payment proof',
      recipient: 'Student Personal Proof',
    },
  ];

  const filteredCopies =
    activeTab === 'all' ? copyTypes : copyTypes.filter((c) => c.id === activeTab);

  const handleCopyChallan = () => {
    navigator.clipboard.writeText(challanNo);
    setHasCopied(true);
    toast.success('Challan Number copied to clipboard');
    setTimeout(() => setHasCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-md animate-in fade-in duration-150 overflow-y-auto">
      {/* Modal Container */}
      <div
        className="glass-card bg-card border border-border/80 rounded-3xl w-full max-w-5xl shadow-2xl relative my-auto flex flex-col max-h-[92vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle Ambient Glow */}
        <div className="absolute top-0 right-1/4 w-96 h-32 bg-primary/10 rounded-full blur-3xl pointer-events-none" />

        {/* 1. Modal Header & Actions */}
        <div className="p-4 sm:p-6 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0 no-print">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-gradient-to-tr from-blue-600/15 via-indigo-600/15 to-purple-600/15 text-primary border border-primary/20 shadow-inner">
              <Landmark className="w-5 h-5 text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-lg text-foreground tracking-tight">
                  Official University Fee Challan
                </h3>
                <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  <ShieldCheck className="w-3 h-3" />
                  Verified HEC Instrument
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Semester Fall 2026 • 3-Part Bank-Grade Tuition & Examination Voucher
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-end sm:self-auto">
            <button
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-primary/20 transition-all cursor-pointer hover:shadow-primary/30"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Challan (3-Copy)</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer border border-border/50"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 2. Interactive Navigation & Telemetry Banner */}
        <div className="px-4 sm:px-6 py-3 bg-muted/40 border-b border-border/60 flex flex-wrap items-center justify-between gap-3 shrink-0 no-print">
          {/* View Mode Switcher */}
          <div className="flex items-center p-1 rounded-xl bg-card border border-border shadow-xs">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'all'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              3-Copy Overview
            </button>
            <button
              onClick={() => setActiveTab('bank')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'bank'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Bank Copy
            </button>
            <button
              onClick={() => setActiveTab('institute')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'institute'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Institute Copy
            </button>
            <button
              onClick={() => setActiveTab('student')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'student'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Student Copy
            </button>
          </div>

          {/* Quick Details Badges */}
          <div className="flex items-center gap-2 text-xs">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-card border border-border/70 text-muted-foreground">
              <span>Challan:</span>
              <strong className="text-foreground font-mono">{challanNo}</strong>
              <button
                onClick={handleCopyChallan}
                className="hover:text-primary transition-colors cursor-pointer ml-0.5"
                title="Copy Challan Number"
              >
                {hasCopied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>

            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-500 font-medium">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Due: {dueDate}</span>
            </div>

            <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold">
              <span>Payable: PKR {totalAmount.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* 3. Printable Challan Slips Content Area */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 print-only-container">
          <div
            className={`grid gap-4 ${
              activeTab === 'all'
                ? 'grid-cols-1 md:grid-cols-3'
                : 'grid-cols-1 max-w-xl mx-auto'
            }`}
          >
            {filteredCopies.map((copy) => (
              <div
                key={copy.id}
                className="bento-card bg-card/95 border border-border/90 rounded-2xl p-4 sm:p-5 flex flex-col justify-between space-y-4 relative overflow-hidden shadow-xs hover:border-primary/40 transition-all"
              >
                {/* Decorative Top Accent Stripe */}
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500" />

                {/* Slip Header */}
                <div className="text-center pb-3 border-b border-border/80 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md border ${copy.tagColor}`}
                    >
                      {copy.label}
                    </span>
                    <span className="text-[10px] text-muted-foreground font-mono">
                      1Bill ID: {consumerId}
                    </span>
                  </div>

                  <div className="pt-1">
                    <h4 className="font-extrabold text-sm text-foreground tracking-tight">
                      UNISMART AI UNIVERSITY
                    </h4>
                    <p className="text-[11px] text-muted-foreground">
                      Directorate of Finance & Accounts • Main Campus
                    </p>
                  </div>

                  <div className="p-1.5 rounded-xl bg-muted/50 border border-border/60 text-[11px] space-y-0.5 text-foreground">
                    <div className="font-bold text-primary">
                      HABIB BANK LIMITED / ALLIED BANK / MEEZAN BANK
                    </div>
                    <div className="text-muted-foreground text-[10px]">
                      A/C Title: UniSmart University Fee Collection • A/C: <span className="font-mono font-semibold text-foreground">0142-79018420-03</span>
                    </div>
                  </div>
                </div>

                {/* Student Particulars Table */}
                <div className="space-y-1.5 text-xs border-b border-border/80 pb-3">
                  <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px]">
                    <div>
                      <span className="text-muted-foreground block text-[10px]">Challan No:</span>
                      <span className="font-mono font-bold text-primary">{challanNo}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block text-[10px]">Due Date:</span>
                      <span className="font-bold text-rose-500">{dueDate}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block text-[10px]">Issue Date:</span>
                      <span className="text-foreground font-medium">{issueDate}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block text-[10px]">Roll Number:</span>
                      <span className="font-mono font-bold text-foreground">
                        {student?.rollNumber || 'BSCS-F22-001'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-1.5 border-t border-border/50 text-[11px] space-y-0.5">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Student Name:</span>
                      <span className="font-bold text-foreground">
                        {student?.fullName || 'Adeel Ahmad'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Program:</span>
                      <span className="text-foreground">BS Computer Science</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Semester:</span>
                      <span className="text-foreground">Semester 5 (Fall 2026)</span>
                    </div>
                  </div>
                </div>

                {/* Fee Particulars Table */}
                <div className="space-y-2 text-xs flex-1">
                  <div className="font-semibold text-muted-foreground flex justify-between text-[11px] uppercase tracking-wider border-b border-border/60 pb-1">
                    <span>Fee Particulars</span>
                    <span>Amount (PKR)</span>
                  </div>

                  <div className="space-y-1 text-[11px]">
                    {feeItems.map((item, fIdx) => (
                      <div key={fIdx} className="flex justify-between text-muted-foreground">
                        <span className="truncate pr-2">{item.desc}</span>
                        <span className="font-mono text-foreground font-medium shrink-0">
                          {item.amount.toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-border flex items-center justify-between text-xs font-bold text-foreground">
                    <span>Total Amount Payable:</span>
                    <span className="text-sm font-extrabold text-primary font-mono">
                      PKR {totalAmount.toLocaleString()}
                    </span>
                  </div>

                  <div className="text-[10px] text-muted-foreground italic">
                    Amount in words: Eighty-Five Thousand Rupees Only
                  </div>
                </div>

                {/* Barcode & Verification */}
                <div className="pt-3 border-t border-dashed border-border/80 space-y-3">
                  <div className="flex items-center justify-between px-2 py-1.5 rounded-lg bg-muted/40 border border-border/60">
                    <div className="font-mono tracking-widest text-[11px] text-muted-foreground select-none">
                      ||| | || |||| | ||| || |||
                    </div>
                    <span className="text-[9px] font-mono text-muted-foreground">
                      AUTOPAY VERIFIED
                    </span>
                  </div>

                  {/* Signatures */}
                  <div className="grid grid-cols-2 gap-4 text-[10px] text-muted-foreground pt-3">
                    <div className="border-t border-border pt-1 text-center font-medium">
                      Depositor Signature
                    </div>
                    <div className="border-t border-border pt-1 text-center font-medium">
                      Bank Cashier & Stamp
                    </div>
                  </div>

                  <div className="text-[9px] text-center text-muted-foreground leading-tight pt-1">
                    {copy.note}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Institutional Payment Guidance Notice */}
          <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/70 text-xs text-muted-foreground flex items-start gap-2.5 no-print">
            <Building2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <div className="space-y-0.5 leading-relaxed text-[11px]">
              <strong className="text-foreground">Official Banking Instructions:</strong> Fee can be
              deposited across all 1Link ATM machines, Mobile Banking apps using 1Bill Topup
              Consumer ID <span className="font-mono font-bold text-foreground">{consumerId}</span>,
              or at any online branch of HBL, Allied Bank, or Meezan Bank across Pakistan. A late
              surcharge of PKR 200/day applies after {dueDate}.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
