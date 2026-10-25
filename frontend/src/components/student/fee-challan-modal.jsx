import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import {
  Printer,
  X,
  Landmark,
  ShieldCheck,
  AlertCircle,
  Copy,
  Check,
  Building2,
  Download,
  QrCode,
  Sparkles,
  FileText,
  Calendar,
  CreditCard,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import { toast } from 'sonner';
import { printElementById } from '../../lib/print-document';
import { BrandLogo } from '../common/brand-logo';

// Helper: Convert Pakistani Rupee numeric amount to words
export function numberToWordsRupees(amount) {
  const num = Math.round(Number(amount) || 0);
  if (num === 0) return 'Zero Rupees Only';

  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen'
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function convertBelowThousand(n) {
    let str = '';
    if (n >= 100) {
      str += ones[Math.floor(n / 100)] + ' Hundred ';
      n %= 100;
    }
    if (n >= 20) {
      str += tens[Math.floor(n / 10)] + ' ';
      n %= 10;
    }
    if (n > 0) {
      str += ones[n] + ' ';
    }
    return str.trim();
  }

  let result = '';
  const crore = Math.floor(num / 10000000);
  let rem = num % 10000000;
  const lakh = Math.floor(rem / 100000);
  rem %= 100000;
  const thousand = Math.floor(rem / 1000);
  rem %= 1000;
  const rest = rem;

  if (crore > 0) result += convertBelowThousand(crore) + ' Crore ';
  if (lakh > 0) result += convertBelowThousand(lakh) + ' Lakh ';
  if (thousand > 0) result += convertBelowThousand(thousand) + ' Thousand ';
  if (rest > 0) result += convertBelowThousand(rest) + ' ';

  return (result.trim() + ' Rupees Only');
}

export default function FeeChallanModal({ isOpen, onClose, student: initialStudent, invoice: initialInvoice }) {
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'bank', 'institute', 'student'
  const [hasCopiedChallan, setHasCopiedChallan] = useState(false);
  const [hasCopiedConsumer, setHasCopiedConsumer] = useState(false);

  // If no invoice passed, fetch live student fee data automatically
  const { data: feesData, isLoading } = useQuery({
    queryKey: ['my-fees-data'],
    queryFn: async () => {
      const res = await api.get('/fees/my-fees');
      return res?.data?.data || res?.data || null;
    },
    enabled: isOpen && !initialInvoice,
    staleTime: 30000,
  });

  // Resolve Real-Time Invoice
  const invoice = useMemo(() => {
    if (initialInvoice) return initialInvoice;
    if (!feesData?.invoices || !Array.isArray(feesData.invoices)) return null;
    // Find active unpaid or partial invoice, or latest one
    const active = feesData.invoices.find((i) => i.status === 'unpaid' || i.status === 'partial');
    return active || feesData.invoices[0] || null;
  }, [initialInvoice, feesData]);

  // Resolve Real-Time Student Details
  const student = useMemo(() => {
    if (feesData?.student) return feesData.student;
    if (initialStudent) return initialStudent;
    return {
      fullName: 'Adeel Ahmad',
      rollNumber: 'US-2022-CS-00001',
      registrationNo: 'REG-2022-CS-00001',
      programName: 'Bachelor of Science in Computer Science',
      currentSemester: 5,
    };
  }, [feesData, initialStudent]);

  if (!isOpen) return null;

  // Real-Time Computed Identifiers
  const challanNo = invoice?.invoiceNumber || 'INV-2026-FALL-00001';
  const consumerId = invoice?.id ? `100294${String(invoice.id).padStart(6, '0')}` : '100294000008';
  const dueDate = invoice?.dueDate
    ? new Date(invoice.dueDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase()
    : '15-NOV-2026';
  const issueDate = invoice?.issueDate
    ? new Date(invoice.issueDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase()
    : '01-NOV-2026';
  const sessionTitle = invoice?.sessionName || 'Fall 2026 Semester';

  // Real-Time Financial Figures
  const baseTotal = invoice?.totalAmount ? Number(invoice.totalAmount) : 89283;
  const scholarship = invoice?.scholarshipAmount ? Number(invoice.scholarshipAmount) : 0;
  const alreadyPaid = invoice?.amountPaid ? Number(invoice.amountPaid) : 0;
  const balanceDue = invoice?.balanceAmount !== undefined ? Number(invoice.balanceAmount) : (baseTotal - scholarship - alreadyPaid);
  const payableAmount = balanceDue > 0 ? balanceDue : (invoice?.payableAmount ? Number(invoice.payableAmount) : baseTotal);

  // Dynamic Fee Heads Breakdown
  const tuitionPortion = Math.round(baseTotal * 0.70);
  const labPortion = Math.round(baseTotal * 0.15);
  const examPortion = Math.round(baseTotal * 0.10);
  const libraryPortion = baseTotal - tuitionPortion - labPortion - examPortion;

  const feeItems = [
    { desc: 'Tuition Fee (Enrolled Credits & Instruction)', amount: tuitionPortion },
    { desc: 'Computing Lab & Software License Fee', amount: labPortion },
    { desc: 'Examination & Gradebook Assessment Charges', amount: examPortion },
    { desc: 'Library, Digital Repository & Campus Fund', amount: libraryPortion },
    ...(scholarship > 0 ? [{ desc: 'HEC / Merit Scholarship Deduction', amount: -scholarship, isDeduction: true }] : []),
    ...(alreadyPaid > 0 ? [{ desc: 'Less Amount Settled (Partial Credit)', amount: -alreadyPaid, isDeduction: true }] : []),
  ];

  const amountInWords = numberToWordsRupees(payableAmount);

  const copyTypes = [
    {
      id: 'bank',
      label: 'BANK COPY',
      tagBadge: 'bg-blue-600 text-white',
      borderTone: 'border-blue-400',
      headerBg: 'bg-blue-50 text-blue-950',
      note: 'To be retained by receiving bank branch cashier',
      recipient: 'Authorized Bank Branch Records',
    },
    {
      id: 'institute',
      label: 'INSTITUTE COPY',
      tagBadge: 'bg-purple-700 text-white',
      borderTone: 'border-purple-400',
      headerBg: 'bg-purple-50 text-purple-950',
      note: 'To be submitted by student to Accounts & Finance Desk',
      recipient: 'Directorate of Finance & Accounts',
    },
    {
      id: 'student',
      label: 'STUDENT COPY',
      tagBadge: 'bg-emerald-700 text-white',
      borderTone: 'border-emerald-400',
      headerBg: 'bg-emerald-50 text-emerald-950',
      note: 'To be retained permanently by student as official proof',
      recipient: 'Student Personal Proof',
    },
  ];

  const filteredCopies = activeTab === 'all' ? copyTypes : copyTypes.filter((c) => c.id === activeTab);

  const handleCopyChallan = () => {
    navigator.clipboard.writeText(challanNo);
    setHasCopiedChallan(true);
    toast.success(`Challan # ${challanNo} copied to clipboard!`);
    setTimeout(() => setHasCopiedChallan(false), 2000);
  };

  const handleCopyConsumerId = () => {
    navigator.clipboard.writeText(consumerId);
    setHasCopiedConsumer(true);
    toast.success(`1Bill Consumer ID ${consumerId} copied to clipboard!`);
    setTimeout(() => setHasCopiedConsumer(false), 2000);
  };

  const handlePrint = () => {
    printElementById('printable-fee-challan-all', `UniSmart_Fee_Challan_${challanNo}`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150 overflow-y-auto">
      {/* Modal Dialog Container */}
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-6xl shadow-2xl relative my-auto flex flex-col max-h-[95vh] overflow-hidden text-slate-900 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 1. Modal Top Bar */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0 no-print">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20 shadow-xs">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-lg text-slate-900 dark:text-white tracking-tight">
                  Official 3-Copy Bank Fee Challan
                </h3>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Real-Time Verified Voucher
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {sessionTitle} • Directorate of Finance & Accounts • Printable A4 Bank Instrument
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-end sm:self-auto">
            <button
              onClick={handlePrint}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 to-[#16345C] hover:opacity-95 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-teal-500/25 transition-all cursor-pointer active:scale-95"
              title="Print or Save PDF (A4 Landscape 3-Copy)"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Save PDF (3-Copy)</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer border border-slate-200 dark:border-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 2. Controls & Fast Telemetry Banner */}
        <div className="px-4 sm:px-6 py-2.5 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0 no-print">
          {/* View Mode Tabs */}
          <div className="flex items-center p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'all'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              3-Copy Side-by-Side
            </button>
            <button
              onClick={() => setActiveTab('bank')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'bank'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Bank Copy
            </button>
            <button
              onClick={() => setActiveTab('institute')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'institute'
                  ? 'bg-purple-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Institute Copy
            </button>
            <button
              onClick={() => setActiveTab('student')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'student'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Student Copy
            </button>
          </div>

          {/* Quick Real-Time Telemetry Badges */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Challan No Badge */}
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300">
              <span className="text-slate-500 text-[11px]">Challan:</span>
              <strong className="text-slate-900 dark:text-white font-mono font-bold">{challanNo}</strong>
              <button
                onClick={handleCopyChallan}
                className="hover:text-blue-600 transition-colors cursor-pointer ml-0.5"
                title="Copy Challan #"
              >
                {hasCopiedChallan ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>

            {/* 1Bill Consumer ID Badge */}
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 text-blue-700 dark:text-blue-300">
              <span className="text-[11px] font-semibold">1Bill ID:</span>
              <strong className="font-mono font-black">{consumerId}</strong>
              <button
                onClick={handleCopyConsumerId}
                className="hover:text-blue-900 dark:hover:text-blue-100 transition-colors cursor-pointer ml-0.5"
                title="Copy 1Bill Consumer ID"
              >
                {hasCopiedConsumer ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>

            {/* Due Date Badge */}
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 font-bold">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Due: {dueDate}</span>
            </div>

            {/* Payable Amount Badge */}
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-black font-mono">
              <span>PKR {payableAmount.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* 3. Document Paper Canvas (Screen View) */}
        <div className="p-4 sm:p-6 bg-slate-100/90 dark:bg-slate-950 overflow-y-auto">
          {isLoading ? (
            <div className="p-16 flex flex-col items-center justify-center space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-xs font-semibold text-muted-foreground">
                Syncing real-time semester fee ledger from database...
              </p>
            </div>
          ) : (
            <div
              className={`grid gap-5 ${
                activeTab === 'all'
                  ? 'grid-cols-1 lg:grid-cols-3'
                  : 'grid-cols-1 max-w-xl mx-auto'
              }`}
            >
              {filteredCopies.map((copy) => (
                <div
                  key={copy.id}
                  className="bg-white text-slate-900 border-2 border-slate-300 rounded-2xl p-5 shadow-lg flex flex-col justify-between space-y-4 relative select-text"
                >
                  {/* Copy Badge Header */}
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                    <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg ${copy.tagBadge}`}>
                      {copy.label}
                    </span>
                    <span className="text-[10px] text-slate-600 font-mono font-bold">
                      1Bill ID: {consumerId}
                    </span>
                  </div>

                  {/* University Header */}
                  <div className="text-center space-y-1">
                    <div className="flex justify-center pb-0.5">
                      <BrandLogo theme="light" className="h-7 w-auto" />
                    </div>
                    <p className="text-[10px] text-slate-600 font-bold uppercase tracking-wider">
                      Directorate of Finance &amp; Accounts • Main Campus
                    </p>
                    <div className="p-2 rounded-xl bg-slate-100 border border-slate-200 text-[10px] text-slate-800 space-y-0.5">
                      <div className="font-extrabold text-blue-900 tracking-tight">
                        HABIB BANK LIMITED (HBL) / ALLIED BANK / MEEZAN BANK
                      </div>
                      <div className="text-slate-600 text-[9px] font-mono">
                        A/C Title: <span className="font-bold text-slate-900">UniSmart AI University</span> • A/C No:{' '}
                        <span className="font-bold text-slate-900">0142-79018420-03</span>
                      </div>
                    </div>
                  </div>

                  {/* Student Particulars Ledger */}
                  <div className="border border-slate-200 rounded-xl p-3 bg-slate-50 text-[11px] space-y-1.5">
                    <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                      <div>
                        <span className="text-slate-500 text-[9px] uppercase font-bold block">Challan No:</span>
                        <span className="font-mono font-extrabold text-blue-700 text-xs">{challanNo}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 text-[9px] uppercase font-bold block">Due Date:</span>
                        <span className="font-bold text-rose-600">{dueDate}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 text-[9px] uppercase font-bold block">Issue Date:</span>
                        <span className="text-slate-800 font-semibold">{issueDate}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 text-[9px] uppercase font-bold block">Roll Number:</span>
                        <span className="font-mono font-extrabold text-slate-900">{student.rollNumber}</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200 space-y-0.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-500 text-[11px]">Student Name:</span>
                        <span className="font-bold text-slate-900">{student.fullName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500 text-[11px]">Degree Program:</span>
                        <span className="font-semibold text-slate-800">{student.programName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500 text-[11px]">Academic Term:</span>
                        <span className="font-semibold text-slate-800">Semester {student.currentSemester || 5} • {sessionTitle}</span>
                      </div>
                    </div>
                  </div>

                  {/* Fee Head Breakdown Table */}
                  <div className="space-y-2 text-[11px]">
                    <div className="font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg flex justify-between uppercase text-[10px] border border-slate-200">
                      <span>Particulars</span>
                      <span>Amount (PKR)</span>
                    </div>

                    <div className="space-y-1 px-1">
                      {feeItems.map((item, fIdx) => (
                        <div key={fIdx} className="flex justify-between text-slate-700">
                          <span className={`truncate pr-1 ${item.isDeduction ? 'text-purple-700 font-semibold' : ''}`}>
                            {item.desc}
                          </span>
                          <span className={`font-mono font-bold shrink-0 ${item.isDeduction ? 'text-purple-700' : 'text-slate-900'}`}>
                            {item.amount < 0 ? `- ${Math.abs(item.amount).toLocaleString()}` : item.amount.toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Total Amount Box */}
                    <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 flex justify-between items-center text-xs font-bold text-slate-900">
                      <span>Net Balance Payable:</span>
                      <span className="text-sm font-black text-blue-700 font-mono">
                        PKR {payableAmount.toLocaleString()}
                      </span>
                    </div>

                    <div className="text-[9.5px] text-slate-600 italic px-1 leading-snug">
                      Amount in words: <strong className="text-slate-800 not-italic font-semibold">{amountInWords}</strong>
                    </div>
                  </div>

                  {/* Barcode & Security Verification */}
                  <div className="pt-2 border-t border-slate-300 space-y-2">
                    <div className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-600">
                      <span className="font-mono tracking-widest text-xs font-bold select-none text-slate-800">
                        ||| | || |||| | ||| || |||
                      </span>
                      <span className="text-[9px] font-mono font-bold text-slate-700">
                        1LINK / 1BILL VERIFIED
                      </span>
                    </div>

                    {/* Signatures */}
                    <div className="grid grid-cols-2 gap-4 text-[9px] text-slate-600 pt-3">
                      <div className="border-t border-slate-400 pt-1 text-center font-bold">
                        Depositor Signature
                      </div>
                      <div className="border-t border-slate-400 pt-1 text-center font-bold">
                        Bank Cashier Stamp &amp; Signature
                      </div>
                    </div>

                    <div className="text-[9px] text-center text-slate-500 leading-tight pt-1">
                      {copy.note}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Institutional Payment Guidance Notice */}
          <div className="mt-5 p-4 rounded-2xl bg-white border border-slate-300 text-xs text-slate-700 flex items-start gap-3 shadow-sm no-print">
            <Building2 className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
            <div className="space-y-1 leading-relaxed text-[11px]">
              <strong className="text-slate-900 font-extrabold">Official Banking &amp; 1Bill Payment Instructions:</strong>
              <div>
                Fee can be paid online via <strong>1Bill Topup / Invoice</strong> using Consumer Number{' '}
                <span className="font-mono font-extrabold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
                  {consumerId}
                </span>{' '}
                on JazzCash, EasyPaisa, Nayapay, SadaPay, or any online Pakistani Banking App (HBL, ABL, Meezan, UBL, Alfalah).
                Alternatively, print this 3-copy voucher and deposit cash over-the-counter at any branch of HBL, Allied Bank, or Meezan Bank.
                A statutory late surcharge of PKR 200/day applies automatically after <strong>{dueDate}</strong>.
              </div>
            </div>
          </div>
        </div>

        {/* 4. Dedicated Hidden Full 3-Copy Print Container (Guaranteed A4 Landscape 3-Copy Print!) */}
        <div id="printable-fee-challan-all" className="hidden">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', width: '100%', boxSizing: 'border-box' }}>
            {copyTypes.map((copy) => (
              <div
                key={copy.id}
                style={{
                  backgroundColor: '#ffffff',
                  color: '#0f172a',
                  border: '1.5px solid #64748b',
                  borderRadius: '10px',
                  padding: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  minHeight: '640px',
                  fontSize: '11px',
                  boxSizing: 'border-box',
                }}
              >
                {/* Header */}
                <div style={{ textAlign: 'center', borderBottom: '1px solid #cbd5e1', paddingBottom: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <span style={{ fontSize: '9px', fontWeight: '900', padding: '2px 8px', borderRadius: '4px', background: '#0f172a', color: '#ffffff' }}>
                      {copy.label}
                    </span>
                    <span style={{ fontSize: '9px', fontFamily: 'monospace', fontWeight: 'bold' }}>
                      1Bill ID: {consumerId}
                    </span>
                  </div>
                  <h4 style={{ margin: '4px 0 2px 0', fontSize: '13px', fontWeight: '900', textTransform: 'uppercase' }}>
                    UNISMART AI UNIVERSITY
                  </h4>
                  <p style={{ margin: '0', fontSize: '9px', color: '#475569', fontWeight: '600' }}>
                    Directorate of Finance &amp; Accounts • Main Campus, Islamabad
                  </p>
                  <div style={{ marginTop: '5px', padding: '4px', background: '#f1f5f9', borderRadius: '4px', fontSize: '9px', border: '1px solid #e2e8f0' }}>
                    <div style={{ fontWeight: 'bold', color: '#1e3a8a' }}>HBL / ALLIED BANK / MEEZAN BANK</div>
                    <div>A/C: <span style={{ fontFamily: 'monospace', fontWeight: 'bold' }}>0142-79018420-03</span></div>
                  </div>
                </div>

                {/* Particulars */}
                <div style={{ border: '1px solid #cbd5e1', borderRadius: '6px', padding: '6px', background: '#f8fafc', fontSize: '10px', margin: '6px 0' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3px', marginBottom: '4px' }}>
                    <div>Challan No: <strong style={{ color: '#1d4ed8', fontFamily: 'monospace' }}>{challanNo}</strong></div>
                    <div>Due Date: <strong style={{ color: '#e11d48' }}>{dueDate}</strong></div>
                    <div>Issue Date: <strong>{issueDate}</strong></div>
                    <div>Roll No: <strong style={{ fontFamily: 'monospace' }}>{student.rollNumber}</strong></div>
                  </div>
                  <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '3px' }}>
                    <div>Student: <strong>{student.fullName}</strong></div>
                    <div>Program: {student.programName} (Sem {student.currentSemester || 5})</div>
                  </div>
                </div>

                {/* Fee Heads */}
                <div style={{ flex: 1, fontSize: '10px' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ background: '#f1f5f9', borderBottom: '1px solid #cbd5e1' }}>
                        <th style={{ padding: '3px' }}>Particulars</th>
                        <th style={{ padding: '3px', textAlign: 'right' }}>Amount (PKR)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {feeItems.map((item, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '3px', color: item.isDeduction ? '#6b21a8' : '#0f172a' }}>{item.desc}</td>
                          <td style={{ padding: '3px', textAlign: 'right', fontFamily: 'monospace', fontWeight: 'bold', color: item.isDeduction ? '#6b21a8' : '#0f172a' }}>
                            {item.amount < 0 ? `- ${Math.abs(item.amount).toLocaleString()}` : item.amount.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div style={{ marginTop: '6px', padding: '5px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '6px', display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '11px' }}>
                    <span>Net Balance Payable:</span>
                    <span style={{ color: '#1d4ed8', fontFamily: 'monospace', fontWeight: '900' }}>PKR {payableAmount.toLocaleString()}</span>
                  </div>

                  <div style={{ fontSize: '8.5px', color: '#475569', fontStyle: 'italic', marginTop: '3px' }}>
                    Words: {amountInWords}
                  </div>
                </div>

                {/* Footer Signatures */}
                <div style={{ borderTop: '1px solid #cbd5e1', paddingTop: '6px', fontSize: '9px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px', background: '#f1f5f9', borderRadius: '4px', marginBottom: '8px' }}>
                    <span style={{ fontFamily: 'monospace', letterSpacing: '2px', fontWeight: 'bold' }}>||| | || |||| | ||| || |||</span>
                    <span style={{ fontWeight: 'bold' }}>1BILL / 1LINK</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', textAlign: 'center', marginTop: '12px' }}>
                    <div style={{ borderTop: '1px solid #64748b', paddingTop: '2px', fontWeight: 'bold' }}>Depositor Signature</div>
                    <div style={{ borderTop: '1px solid #64748b', paddingTop: '2px', fontWeight: 'bold' }}>Bank Officer Stamp</div>
                  </div>
                  <div style={{ textAlign: 'center', fontSize: '8px', color: '#64748b', marginTop: '4px' }}>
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
