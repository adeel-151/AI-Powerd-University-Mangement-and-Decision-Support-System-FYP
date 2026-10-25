import { useState } from 'react';
import {
  Printer,
  X,
  Landmark,
  ShieldCheck,
  AlertCircle,
  Copy,
  Check,
  Building2,
  FileText,
  CreditCard,
} from 'lucide-react';
import { toast } from 'sonner';
import { printElementById } from '../../lib/print-document';
import { BrandLogo } from '../common/brand-logo';

export default function FeeChallanModal({ isOpen, onClose, student, invoice }) {
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'bank', 'institute', 'student'
  const [hasCopied, setHasCopied] = useState(false);

  if (!isOpen) return null;

  const challanNo = invoice?.invoiceNumber || 'CHL-2026-F5-09142';
  const consumerId = invoice?.id ? `100294${String(invoice.id).padStart(6, '0')}` : '100294829142';
  const dueDate = invoice?.dueDate
    ? new Date(invoice.dueDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase()
    : '30-OCT-2026';
  const issueDate = invoice?.issueDate
    ? new Date(invoice.issueDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase()
    : '15-OCT-2026';
  const sessionTitle = invoice?.sessionName || 'Fall 2026 Semester';

  const baseTotal = invoice?.totalAmount ? Number(invoice.totalAmount) : 85000;
  const scholarship = invoice?.scholarshipAmount ? Number(invoice.scholarshipAmount) : 0;
  const netPayable = invoice?.payableAmount ? Number(invoice.payableAmount) : (baseTotal - scholarship);

  const feeItems = invoice?.totalAmount
    ? [
        { desc: 'Tuition Fee (Per Registered Credits)', amount: Math.round(baseTotal * 0.75) },
        { desc: 'Computing Lab & Software License Fee', amount: Math.round(baseTotal * 0.12) },
        { desc: 'Library & Digital Repository Fund', amount: Math.round(baseTotal * 0.05) },
        { desc: 'Examination & Evaluation Charges', amount: baseTotal - Math.round(baseTotal * 0.75) - Math.round(baseTotal * 0.12) - Math.round(baseTotal * 0.05) },
        ...(scholarship > 0 ? [{ desc: 'HEC / Merit Scholarship Deduction', amount: -scholarship }] : []),
      ]
    : [
        { desc: 'Tuition Fee (16 Credit Hours)', amount: 68000 },
        { desc: 'Computing Lab & Software License Fee', amount: 9500 },
        { desc: 'Library & Digital Repository Fund', amount: 3000 },
        { desc: 'Examination & Evaluation Charges', amount: 4500 },
      ];

  const totalAmount = netPayable;

  const copyTypes = [
    {
      id: 'bank',
      label: 'BANK COPY',
      tagBadge: 'bg-blue-100 text-blue-800 border-blue-300',
      note: 'To be retained by receiving bank branch cashier',
      recipient: 'Bank Branch Records',
    },
    {
      id: 'institute',
      label: 'INSTITUTE COPY',
      tagBadge: 'bg-purple-100 text-purple-800 border-purple-300',
      note: 'To be submitted to Department Accounts Office',
      recipient: 'Treasurer Directorate',
    },
    {
      id: 'student',
      label: 'STUDENT COPY',
      tagBadge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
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
    // Print the isolated 3-copy document container
    printElementById('printable-fee-challan-all', 'UniSmart_AI_Fee_Challan_Fall_2026');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150 overflow-y-auto">
      {/* Modal Dialog Container */}
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-3xl w-full max-w-6xl shadow-2xl relative my-auto flex flex-col max-h-[94vh] overflow-hidden text-slate-900 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 1. Modal Top Bar */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0 no-print">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20 shadow-xs">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-lg text-slate-900 dark:text-white tracking-tight">
                  Official University Fee Challan
                </h3>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border border-emerald-500/20">
                  <ShieldCheck className="w-3 h-3" />
                  Verified HEC Instrument
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Fall 2026 Semester • 3-Part Official Bank Tuition Voucher
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-end sm:self-auto">
            <button
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#10A6A6] to-[#16345C] hover:opacity-95 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-teal-500/25 transition-all cursor-pointer active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>Print Challan (3-Copy)</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer border border-slate-200 dark:border-slate-700/60"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 2. Controls & Fast Telemetry Banner */}
        <div className="px-4 sm:px-6 py-2.5 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0 no-print">
          {/* View Mode Tabs */}
          <div className="flex items-center p-1 rounded-xl bg-slate-200/60 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'all'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              3-Copy Overview
            </button>
            <button
              onClick={() => setActiveTab('bank')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'bank'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Bank Copy
            </button>
            <button
              onClick={() => setActiveTab('institute')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'institute'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Institute Copy
            </button>
            <button
              onClick={() => setActiveTab('student')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'student'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Student Copy
            </button>
          </div>

          {/* Quick Badges */}
          <div className="flex items-center gap-2 text-xs">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300">
              <span className="text-slate-500">Challan:</span>
              <strong className="text-slate-900 dark:text-white font-mono">{challanNo}</strong>
              <button
                onClick={handleCopyChallan}
                className="hover:text-blue-600 transition-colors cursor-pointer ml-1"
                title="Copy Challan"
              >
                {hasCopied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>

            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 font-semibold">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Due: {dueDate}</span>
            </div>

            <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-bold">
              <span>Total: PKR {totalAmount.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* 3. Document Paper Canvas (Clean Crisp Solid White Background!) */}
        <div className="p-4 sm:p-6 bg-slate-100/80 dark:bg-slate-950 overflow-y-auto">
          {/* Visible Document Grid (Screen View) */}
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
                className="bg-white text-slate-900 border border-slate-300 rounded-2xl p-4 sm:p-5 shadow-lg flex flex-col justify-between space-y-3.5 relative select-text"
              >
                {/* Top Colored Copy Header Badge */}
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <span
                    className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded border ${copy.tagBadge}`}
                  >
                    {copy.label}
                  </span>
                  <span className="text-[10px] text-slate-600 font-mono font-bold">
                    1Bill ID: {consumerId}
                  </span>
                </div>

                {/* University Brand Header */}
                <div className="text-center space-y-1">
                  <div className="flex justify-center pb-0.5">
                    <BrandLogo theme="light" className="h-6 w-auto" />
                  </div>
                  <p className="text-[10px] text-slate-600 font-medium">
                    Directorate of Finance & Accounts • Main Campus, Islamabad
                  </p>
                  <div className="p-1.5 rounded-lg bg-slate-100 border border-slate-200 text-[10px] text-slate-800 space-y-0.5 mt-1">
                    <div className="font-bold text-blue-900">
                      HABIB BANK LIMITED / ALLIED BANK / MEEZAN BANK
                    </div>
                    <div className="text-slate-600 text-[9px]">
                      A/C Title: UniSmart University Fee • A/C: <span className="font-mono font-bold text-slate-900">0142-79018420-03</span>
                    </div>
                  </div>
                </div>

                {/* Student Particulars Table */}
                <div className="border border-slate-200 rounded-lg p-2.5 bg-slate-50 text-[11px] space-y-1">
                  <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                    <div>
                      <span className="text-slate-500 text-[10px] block">Challan No:</span>
                      <span className="font-mono font-bold text-blue-700">{challanNo}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 text-[10px] block">Due Date:</span>
                      <span className="font-bold text-rose-600">{dueDate}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 text-[10px] block">Issue Date:</span>
                      <span className="text-slate-800 font-medium">{issueDate}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 text-[10px] block">Roll Number:</span>
                      <span className="font-mono font-bold text-slate-900">
                        {student?.rollNumber || 'BSCS-F22-001'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-1.5 border-t border-slate-200 space-y-0.5">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Student Name:</span>
                      <span className="font-bold text-slate-900">
                        {student?.fullName || 'Adeel Ahmad'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Program:</span>
                      <span className="text-slate-800 font-medium">{student?.programName || 'BS Computer Science'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Semester:</span>
                      <span className="text-slate-800 font-medium">
                        {student?.currentSemester ? `Semester ${student.currentSemester} (Fall 2026)` : 'Semester 5 (Fall 2026)'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Fee Particulars Table */}
                <div className="space-y-1.5 text-[11px]">
                  <div className="font-bold text-slate-700 bg-slate-100 px-2 py-1 rounded flex justify-between uppercase text-[10px] border border-slate-200">
                    <span>Particulars</span>
                    <span>Amount (PKR)</span>
                  </div>

                  <div className="space-y-1 px-1">
                    {feeItems.map((item, fIdx) => (
                      <div key={fIdx} className="flex justify-between text-slate-700">
                        <span className="truncate pr-1">{item.desc}</span>
                        <span className="font-mono text-slate-900 font-semibold shrink-0">
                          {item.amount.toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Total Amount Box */}
                  <div className="p-2 rounded-lg bg-blue-50 border border-blue-200 flex justify-between items-center text-xs font-bold text-slate-900">
                    <span>Total Amount Payable:</span>
                    <span className="text-sm font-extrabold text-blue-700 font-mono">
                      PKR {totalAmount.toLocaleString()}
                    </span>
                  </div>

                  <div className="text-[9px] text-slate-500 italic px-1">
                    Eighty-Five Thousand Rupees Only
                  </div>
                </div>

                {/* Barcode & Verification */}
                <div className="pt-2 border-t border-slate-300 space-y-2">
                  <div className="flex items-center justify-between px-2 py-1 rounded bg-slate-100 border border-slate-200 text-slate-600">
                    <span className="font-mono tracking-widest text-xs font-bold select-none text-slate-800">
                      ||| | || |||| | ||| || |||
                    </span>
                    <span className="text-[9px] font-mono font-bold text-slate-600">
                      1LINK / AUTOPAY
                    </span>
                  </div>

                  {/* Signatures */}
                  <div className="grid grid-cols-2 gap-4 text-[9px] text-slate-600 pt-3">
                    <div className="border-t border-slate-400 pt-0.5 text-center font-semibold">
                      Depositor Signature
                    </div>
                    <div className="border-t border-slate-400 pt-0.5 text-center font-semibold">
                      Bank Cashier & Stamp
                    </div>
                  </div>

                  <div className="text-[9px] text-center text-slate-500 leading-tight pt-1">
                    {copy.note}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Institutional Payment Guidance Notice */}
          <div className="mt-4 p-3.5 rounded-2xl bg-white border border-slate-300 text-xs text-slate-700 flex items-start gap-2.5 shadow-sm no-print">
            <Building2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5 leading-relaxed text-[11px]">
              <strong className="text-slate-900 font-bold">Official Payment Instructions:</strong> Fee can be
              deposited across all 1Link ATM machines, Mobile Banking apps using 1Bill Topup
              Consumer ID <span className="font-mono font-bold text-slate-900">{consumerId}</span>,
              or at any online branch of HBL, Allied Bank, or Meezan Bank across Pakistan. A late
              surcharge of PKR 200/day applies after {dueDate}.
            </div>
          </div>
        </div>

        {/* 4. Dedicated Hidden Full 3-Copy Print Container (Guaranteed 3-Copy Print!) */}
        <div id="printable-fee-challan-all" className="hidden">
          <div className="challan-grid-3copy">
            {copyTypes.map((copy) => (
              <div
                key={copy.id}
                style={{
                  backgroundColor: '#ffffff',
                  color: '#0f172a',
                  border: '1px solid #94a3b8',
                  borderRadius: '10px',
                  padding: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  minHeight: '620px',
                  fontSize: '11px',
                  boxSizing: 'border-box',
                }}
              >
                {/* Header */}
                <div style={{ textAlign: 'center', borderBottom: '1px solid #cbd5e1', paddingBottom: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <span style={{ fontSize: '9px', fontWeight: 'bold', padding: '2px 6px', borderRadius: '4px', border: '1px solid #94a3b8' }}>
                      {copy.label}
                    </span>
                    <span style={{ fontSize: '9px', fontFamily: 'monospace' }}>
                      1Bill ID: {consumerId}
                    </span>
                  </div>
                  <h4 style={{ margin: '4px 0 2px 0', fontSize: '13px', fontWeight: '900', textTransform: 'uppercase' }}>
                    UNISMART AI UNIVERSITY
                  </h4>
                  <p style={{ margin: '0', fontSize: '9px', color: '#475569' }}>
                    Directorate of Finance & Accounts • Main Campus, Islamabad
                  </p>
                  <div style={{ marginTop: '6px', padding: '4px', background: '#f1f5f9', borderRadius: '4px', fontSize: '9px' }}>
                    <strong>HBL / ALLIED BANK / MEEZAN BANK</strong>
                    <div>A/C: <span style={{ fontFamily: 'monospace', fontWeight: 'bold' }}>0142-79018420-03</span></div>
                  </div>
                </div>

                {/* Particulars */}
                <div style={{ border: '1px solid #e2e8f0', borderRadius: '6px', padding: '8px', background: '#f8fafc', fontSize: '10px', margin: '8px 0' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px', marginBottom: '6px' }}>
                    <div>Challan No: <strong style={{ color: '#1d4ed8' }}>{challanNo}</strong></div>
                    <div>Due Date: <strong style={{ color: '#e11d48' }}>{dueDate}</strong></div>
                    <div>Issue Date: <strong>{issueDate}</strong></div>
                    <div>Roll No: <strong>{student?.rollNumber || 'BSCS-F22-001'}</strong></div>
                  </div>
                  <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '4px' }}>
                    <div>Student: <strong>{student?.fullName || 'Adeel Ahmad'}</strong></div>
                    <div>Program: BS Computer Science (Sem 5)</div>
                  </div>
                </div>

                {/* Items */}
                <div style={{ flex: 1, fontSize: '10px' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ background: '#f1f5f9', borderBottom: '1px solid #cbd5e1' }}>
                        <th style={{ padding: '4px' }}>Particulars</th>
                        <th style={{ padding: '4px', textAlign: 'right' }}>Amount (PKR)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {feeItems.map((item, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '4px' }}>{item.desc}</td>
                          <td style={{ padding: '4px', textAlign: 'right', fontFamily: 'monospace' }}>{item.amount.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div style={{ marginTop: '8px', padding: '6px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '6px', display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '11px' }}>
                    <span>Total Amount Payable:</span>
                    <span style={{ color: '#1d4ed8', fontFamily: 'monospace' }}>PKR {totalAmount.toLocaleString()}</span>
                  </div>
                  <div style={{ fontSize: '8px', color: '#64748b', fontStyle: 'italic', marginTop: '2px' }}>
                    Eighty-Five Thousand Rupees Only
                  </div>
                </div>

                {/* Footer & Signatures */}
                <div style={{ borderTop: '1px dashed #94a3b8', paddingTop: '8px', marginTop: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9px', marginBottom: '12px' }}>
                    <span>Barcode: ||| | || |||| | ||| ||</span>
                    <span>1LINK VERIFIED</span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', textAlign: 'center', fontSize: '8px', color: '#475569' }}>
                    <div style={{ borderTop: '1px solid #94a3b8', paddingTop: '2px' }}>Depositor Signature</div>
                    <div style={{ borderTop: '1px solid #94a3b8', paddingTop: '2px' }}>Bank Cashier & Stamp</div>
                  </div>
                  <div style={{ fontSize: '7.5px', textAlign: 'center', color: '#64748b', marginTop: '6px' }}>
                    {copy.note}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
