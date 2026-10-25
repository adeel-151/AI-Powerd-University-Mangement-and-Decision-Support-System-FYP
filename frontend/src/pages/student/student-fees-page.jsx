import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import { toast } from 'sonner';
import {
  CreditCard,
  Landmark,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Clock,
  Sparkles,
  Download,
  Printer,
  Copy,
  Check,
  Search,
  Filter,
  RefreshCw,
  Wallet,
  ArrowRight,
  FileText,
  Building2,
  X,
  Loader2,
  BadgeAlert,
  ChevronDown,
  History,
  QrCode,
} from 'lucide-react';
import FeeChallanModal from '../../components/student/fee-challan-modal';

export default function StudentFeesPage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'unpaid' | 'partial' | 'paid'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedInvoiceForChallan, setSelectedInvoiceForChallan] = useState(null);
  const [isChallanModalOpen, setIsChallanModalOpen] = useState(false);

  // Online Payment Modal State
  const [paymentModalInvoice, setPaymentModalInvoice] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('online_banking');
  const [transactionRef, setTransactionRef] = useState('');

  // Payment Receipts Ledger Modal State
  const [viewReceiptsInvoice, setViewReceiptsInvoice] = useState(null);

  // Copy state helper
  const [copiedInvoiceNo, setCopiedInvoiceNo] = useState(null);

  // 1. Fetch Student Fees & Telemetry
  const {
    data: feesData,
    isLoading,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['my-fees-data'],
    queryFn: async () => {
      const res = await api.get('/fees/my-fees');
      return res?.data?.data || res?.data || null;
    },
    staleTime: 30000,
  });

  const student = feesData?.student || {
    id: user?.studentId || user?.id || 1,
    rollNumber: user?.rollNumber || 'US-2023-CS-00041',
    fullName: user ? `${user.firstName} ${user.lastName}` : 'Adeel Ahmad',
    programName: 'BS Computer Science',
    currentSemester: 5,
  };

  const summary = feesData?.summary || {
    totalBilled: 0,
    totalScholarships: 0,
    totalPayable: 0,
    totalPaid: 0,
    totalBalance: 0,
    invoicesCount: 0,
    paidCount: 0,
    unpaidCount: 0,
    partialCount: 0,
    financialClearance: {
      isCleared: true,
      status: 'Fully Cleared',
      holdPlaced: false,
      remarks: 'All semester dues are fully settled. Account in good standing.',
    },
  };

  const clearance = summary.financialClearance || {
    isCleared: true,
    status: 'Fully Cleared',
    holdPlaced: false,
    remarks: 'All semester dues are fully settled.',
  };

  const invoices = feesData?.invoices || [];

  // 2. Submit Online Payment Mutation
  const payMutation = useMutation({
    mutationFn: async (payload) => {
      return api.post('/fees/pay', payload);
    },
    onSuccess: (res) => {
      const remaining = res?.data?.data?.invoice?.balanceAmount ?? 0;
      toast.success(
        `Payment recorded successfully! Remaining balance: PKR ${Number(remaining).toLocaleString()}`
      );
      queryClient.invalidateQueries({ queryKey: ['my-fees-data'] });
      setPaymentModalInvoice(null);
      setPaymentAmount('');
      setTransactionRef('');
    },
    onError: (err) => {
      const msg = err.response?.data?.message || err.message || 'Payment processing failed';
      toast.error(msg);
    },
  });

  const handleOpenChallan = (invoice) => {
    setSelectedInvoiceForChallan(invoice);
    setIsChallanModalOpen(true);
  };

  const handleOpenPayment = (invoice) => {
    setPaymentModalInvoice(invoice);
    setPaymentAmount(String(invoice.balanceAmount));
    setTransactionRef(`TXN-1LINK-${Math.floor(100000 + Math.random() * 900000)}`);
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedInvoiceNo(text);
    toast.success('Challan / Invoice number copied to clipboard!');
    setTimeout(() => setCopiedInvoiceNo(null), 2000);
  };

  const handlePaymentSubmit = (e) => {
    e.preventDefault();
    if (!paymentModalInvoice) return;
    const amount = Number(paymentAmount);
    if (!amount || amount <= 0) {
      toast.warning('Please enter a valid payment amount greater than zero.');
      return;
    }
    if (amount > Number(paymentModalInvoice.balanceAmount)) {
      toast.warning(
        `Payment amount cannot exceed outstanding balance of PKR ${Number(
          paymentModalInvoice.balanceAmount
        ).toLocaleString()}`
      );
      return;
    }

    payMutation.mutate({
      invoiceId: paymentModalInvoice.id,
      amount,
      paymentMethod,
      transactionReference: transactionRef.trim() || undefined,
    });
  };

  // Filter Invoices
  const filteredInvoices = invoices.filter((inv) => {
    const matchesStatus = statusFilter === 'all' || inv.status === statusFilter;
    const matchesSearch =
      !searchQuery ||
      inv.invoiceNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inv.sessionName?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* 1. Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20 flex items-center gap-1.5">
              <Landmark className="w-3.5 h-3.5 text-blue-500" />
              Directorate of Finance &amp; Accounts
            </span>
            <span
              className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border flex items-center gap-1.5 ${
                clearance.holdPlaced
                  ? 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                  : clearance.isCleared
                  ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                  : 'bg-amber-500/10 text-amber-500 border-amber-500/20'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {clearance.status}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Student Fees &amp; Financial Desk
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Verified academic semester invoices, official 3-copy bank challans, scholarship concessions, and instant online payment reconciliation.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="px-3.5 py-2 rounded-xl border border-border bg-card/60 hover:bg-muted text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            <span>Sync Accounts</span>
          </button>
        </div>
      </div>

      {/* 2. Financial Clearance Notice Banner */}
      <div
        className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs ${
          clearance.holdPlaced
            ? 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
            : clearance.isCleared
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
            : 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
        }`}
      >
        <div className="flex items-start gap-3">
          {clearance.holdPlaced ? (
            <BadgeAlert className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
          )}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider">
              HEC Academic Financial Clearance Standing: {clearance.status}
            </h4>
            <p className="text-xs opacity-90 mt-0.5 leading-relaxed">{clearance.remarks}</p>
          </div>
        </div>

        <div className="shrink-0 text-xs font-mono font-bold">
          Student ID: <span className="underline">{student.rollNumber}</span>
        </div>
      </div>

      {/* 3. Telemetry KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Billed */}
        <div className="p-5 rounded-2xl bg-card border border-border shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Total Billed Tuition
            </p>
            <h3 className="text-2xl font-extrabold text-foreground mt-1">
              PKR {Number(summary.totalBilled).toLocaleString()}
            </h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {summary.invoicesCount} term invoices generated
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-500">
            <CreditCard className="w-6 h-6" />
          </div>
        </div>

        {/* Scholarships / Concessions */}
        <div className="p-5 rounded-2xl bg-card border border-border shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-purple-400">
              Scholarship &amp; Aid
            </p>
            <h3 className="text-2xl font-extrabold text-purple-400 mt-1">
              PKR {Number(summary.totalScholarships).toLocaleString()}
            </h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">Merit &amp; HEC fee deductions</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
            <Sparkles className="w-6 h-6" />
          </div>
        </div>

        {/* Total Settled / Paid */}
        <div className="p-5 rounded-2xl bg-card border border-border shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-500">
              Total Settled
            </p>
            <h3 className="text-2xl font-extrabold text-emerald-500 mt-1">
              PKR {Number(summary.totalPaid).toLocaleString()}
            </h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">Verified bank/online credits</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        {/* Outstanding Balance */}
        <div className="p-5 rounded-2xl bg-card border border-border shadow-xs flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-500">
                Outstanding Dues
              </p>
              {Number(summary.totalBalance) > 0 && (
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
              )}
            </div>
            <h3
              className={`text-2xl font-extrabold mt-1 ${
                Number(summary.totalBalance) > 0 ? 'text-amber-500' : 'text-emerald-500'
              }`}
            >
              PKR {Number(summary.totalBalance).toLocaleString()}
            </h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {Number(summary.totalBalance) === 0 ? 'Account settled in full' : 'Payment required'}
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500">
            <Wallet className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* 4. Filter & Search Controls */}
      <div className="p-4 rounded-2xl bg-card border border-border shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search invoice # or term name..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-background border border-border focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>

        {/* Status Filter Buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: 'All Invoices' },
            { id: 'unpaid', label: 'Unpaid' },
            { id: 'partial', label: 'Partial' },
            { id: 'paid', label: 'Paid & Settled' },
          ].map((st) => (
            <button
              key={st.id}
              onClick={() => setStatusFilter(st.id)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer ${
                statusFilter === st.id
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground bg-muted/40 hover:bg-muted/70'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* 5. Invoices & Vouchers Ledger Table */}
      {isLoading ? (
        <div className="p-12 rounded-2xl bg-card border border-border flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <p className="text-sm text-muted-foreground">Loading fee invoices and payment records...</p>
        </div>
      ) : filteredInvoices.length === 0 ? (
        <div className="p-12 rounded-2xl bg-card border border-border text-center">
          <CheckCircle2 className="w-12 h-12 text-emerald-500/40 mx-auto mb-3" />
          <h3 className="text-base font-bold text-foreground">No Invoices Found</h3>
          <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1">
            {searchQuery || statusFilter !== 'all'
              ? 'No fee records match your filter criteria. Try resetting the filters.'
              : 'There are currently no semester fee invoices issued for your academic account.'}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-card border border-border overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/50 border-b border-border text-muted-foreground font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="p-3.5">Invoice / Challan #</th>
                  <th className="p-3.5">Academic Session</th>
                  <th className="p-3.5">Dates (Issue &rarr; Due)</th>
                  <th className="p-3.5">Tuition &amp; Aid</th>
                  <th className="p-3.5">Payable / Balance</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredInvoices.map((inv) => {
                  const isOverdue =
                    Number(inv.balanceAmount) > 0 && new Date(inv.dueDate) < new Date();
                  const isPaid = inv.status === 'paid' || Number(inv.balanceAmount) === 0;

                  return (
                    <tr key={inv.id} className="hover:bg-muted/30 transition-colors">
                      {/* Invoice # */}
                      <td className="p-3.5">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-foreground">
                            {inv.invoiceNumber}
                          </span>
                          <button
                            onClick={() => handleCopy(inv.invoiceNumber)}
                            className="p-1 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                            title="Copy Challan Number"
                          >
                            {copiedInvoiceNo === inv.invoiceNumber ? (
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                        <span className="text-[10px] text-muted-foreground font-mono">
                          1Bill ID: 100294{String(inv.id).padStart(6, '0')}
                        </span>
                      </td>

                      {/* Academic Session */}
                      <td className="p-3.5">
                        <div className="font-semibold text-foreground">{inv.sessionName}</div>
                        <span className="text-[10px] text-muted-foreground font-mono">
                          {inv.sessionCode || 'FALL-2026'}
                        </span>
                      </td>

                      {/* Dates */}
                      <td className="p-3.5">
                        <div className="text-[11px]">
                          <span className="text-muted-foreground">Issued: </span>
                          <span className="font-medium text-foreground">
                            {inv.issueDate
                              ? new Date(inv.issueDate).toLocaleDateString()
                              : '15 Oct 2026'}
                          </span>
                        </div>
                        <div className="text-[11px] mt-0.5 flex items-center gap-1">
                          <span className="text-muted-foreground">Due: </span>
                          <span
                            className={`font-semibold ${
                              isOverdue ? 'text-rose-500' : 'text-foreground'
                            }`}
                          >
                            {inv.dueDate ? new Date(inv.dueDate).toLocaleDateString() : '30 Oct 2026'}
                          </span>
                          {isOverdue && (
                            <span className="px-1.5 py-0.2 rounded-md bg-rose-500/10 text-rose-500 text-[9px] font-bold">
                              Overdue
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Tuition & Aid */}
                      <td className="p-3.5">
                        <div className="font-mono text-foreground font-semibold">
                          PKR {Number(inv.totalAmount).toLocaleString()}
                        </div>
                        {Number(inv.scholarshipAmount) > 0 ? (
                          <div className="text-[10px] text-purple-400 font-semibold mt-0.5">
                            - PKR {Number(inv.scholarshipAmount).toLocaleString()} (Aid)
                          </div>
                        ) : (
                          <div className="text-[10px] text-muted-foreground">No Scholarship</div>
                        )}
                      </td>

                      {/* Payable / Balance */}
                      <td className="p-3.5">
                        <div className="text-xs">
                          <span className="text-muted-foreground text-[10px]">Net Payable: </span>
                          <strong className="text-foreground font-mono">
                            PKR {Number(inv.payableAmount).toLocaleString()}
                          </strong>
                        </div>
                        <div className="mt-0.5">
                          <span className="text-muted-foreground text-[10px]">Balance Due: </span>
                          <strong
                            className={`font-mono ${
                              Number(inv.balanceAmount) > 0 ? 'text-amber-500' : 'text-emerald-500'
                            }`}
                          >
                            PKR {Number(inv.balanceAmount).toLocaleString()}
                          </strong>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="p-3.5">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold capitalize inline-flex items-center gap-1.5 ${
                            isPaid
                              ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                              : inv.status === 'partial'
                              ? 'bg-blue-500/10 text-blue-500 border border-blue-500/20'
                              : 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isPaid
                                ? 'bg-emerald-500'
                                : inv.status === 'partial'
                                ? 'bg-blue-500'
                                : 'bg-rose-500'
                            }`}
                          />
                          {inv.status}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {/* Print 3-Copy Challan Button */}
                          <button
                            onClick={() => handleOpenChallan(inv)}
                            className="px-2.5 py-1.5 rounded-xl border border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 dark:text-blue-400 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            title="Generate and Print Official 3-Copy Bank Challan"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>3-Copy Challan</span>
                          </button>

                          {/* Pay Online Button */}
                          {Number(inv.balanceAmount) > 0 ? (
                            <button
                              onClick={() => handleOpenPayment(inv)}
                              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-teal-600 to-blue-700 hover:opacity-95 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                              title="Settle online via Bank Transfer, Raast, or Card"
                            >
                              <Wallet className="w-3.5 h-3.5" />
                              <span>Pay Online</span>
                            </button>
                          ) : (
                            <button
                              onClick={() => setViewReceiptsInvoice(inv)}
                              className="px-2.5 py-1.5 rounded-xl border border-border bg-muted/40 hover:bg-muted text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                              title="View Payment Receipts"
                            >
                              <History className="w-3.5 h-3.5 text-muted-foreground" />
                              <span>Receipts</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. Online Payment Simulation Modal */}
      {paymentModalInvoice && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-card border border-border rounded-3xl shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-5 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-teal-500/10 text-teal-500 border border-teal-500/20">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                    1Link / Raast Instant Settlement
                  </span>
                  <h3 className="text-base font-bold text-foreground">
                    Pay Fee Voucher: {paymentModalInvoice.invoiceNumber}
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setPaymentModalInvoice(null)}
                className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handlePaymentSubmit} className="p-6 space-y-4">
              {/* Voucher Quick Meta */}
              <div className="p-3.5 rounded-xl bg-muted/40 border border-border grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-semibold text-muted-foreground block">
                    Session
                  </span>
                  <span className="font-bold text-foreground">
                    {paymentModalInvoice.sessionName}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-semibold text-muted-foreground block">
                    Outstanding Balance
                  </span>
                  <span className="font-mono font-extrabold text-amber-500">
                    PKR {Number(paymentModalInvoice.balanceAmount).toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Payment Method Selector */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-foreground">
                  Select Payment Gateway
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'online_banking', label: '1Bill / Online Banking', note: 'HBL, Allied, Meezan' },
                    { id: 'raast', label: 'Raast Instant QR', note: 'Zero Fee Transfer' },
                    { id: 'debit_card', label: 'Visa / Mastercard', note: 'Debit & Credit Cards' },
                    { id: 'easypaisa', label: 'EasyPaisa / JazzCash', note: 'Mobile Wallets' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMethod(m.id)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        paymentMethod === m.id
                          ? 'border-primary bg-primary/10 shadow-xs'
                          : 'border-border bg-background hover:bg-muted/40'
                      }`}
                    >
                      <div className="text-xs font-bold text-foreground">{m.label}</div>
                      <div className="text-[10px] text-muted-foreground mt-0.5">{m.note}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Amount to Pay */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-foreground">
                  Payment Amount (PKR)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">
                    PKR
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    max={paymentModalInvoice.balanceAmount}
                    required
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    className="w-full pl-12 pr-4 py-2 text-xs rounded-xl bg-background border border-border font-mono font-bold focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>
                <p className="text-[10px] text-muted-foreground">
                  You can pay the full balance or enter a partial installment amount.
                </p>
              </div>

              {/* Transaction Reference / Deposit Slip # */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-foreground">
                  Transaction / Bank Deposit Reference
                </label>
                <input
                  type="text"
                  required
                  value={transactionRef}
                  onChange={(e) => setTransactionRef(e.target.value)}
                  placeholder="e.g. ABL-TXN-90241 or EasyPaisa TID 8941042"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-background border border-border font-mono focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setPaymentModalInvoice(null)}
                  className="px-4 py-2 rounded-xl border border-border hover:bg-muted text-xs font-semibold text-foreground transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={payMutation.isPending}
                  className="px-5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
                >
                  {payMutation.isPending ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Reconciling Payment...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Confirm &amp; Settle Voucher</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. Receipts Ledger Drawer / Modal */}
      {viewReceiptsInvoice && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-card border border-border rounded-3xl shadow-2xl overflow-hidden my-8">
            <div className="p-5 border-b border-border flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-500">
                  Payment Audit Ledger
                </span>
                <h3 className="text-base font-bold text-foreground">
                  Receipts for {viewReceiptsInvoice.invoiceNumber}
                </h3>
              </div>
              <button
                onClick={() => setViewReceiptsInvoice(null)}
                className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-3 max-h-96 overflow-y-auto">
              {Array.isArray(viewReceiptsInvoice.payments) && viewReceiptsInvoice.payments.length > 0 ? (
                viewReceiptsInvoice.payments.map((p, idx) => (
                  <div
                    key={p.paymentId || idx}
                    className="p-4 rounded-xl bg-muted/30 border border-border text-xs space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-foreground">
                        Receipt: {p.receiptNumber}
                      </span>
                      <span className="font-mono font-extrabold text-emerald-500">
                        PKR {Number(p.amount).toLocaleString()}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[11px] text-muted-foreground">
                      <div>
                        <span>Channel: </span>
                        <strong className="text-foreground capitalize">
                          {p.paymentMethod?.replace(/_/g, ' ')}
                        </strong>
                      </div>
                      <div>
                        <span>Date: </span>
                        <strong className="text-foreground">
                          {p.paymentDate ? new Date(p.paymentDate).toLocaleDateString() : '—'}
                        </strong>
                      </div>
                    </div>
                    {p.transactionReference && (
                      <div className="text-[10px] font-mono text-muted-foreground pt-1 border-t border-border">
                        Ref: {p.transactionReference}
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-xs text-muted-foreground">
                  No payment transactions recorded for this invoice yet.
                </div>
              )}
            </div>

            <div className="p-4 border-t border-border bg-muted/20 flex justify-end">
              <button
                onClick={() => setViewReceiptsInvoice(null)}
                className="px-4 py-1.5 rounded-xl border border-border hover:bg-muted text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. 3-Copy Bank Challan Modal */}
      {isChallanModalOpen && selectedInvoiceForChallan && (
        <FeeChallanModal
          isOpen={isChallanModalOpen}
          onClose={() => setIsChallanModalOpen(false)}
          student={student}
          invoice={selectedInvoiceForChallan}
        />
      )}
    </div>
  );
}
