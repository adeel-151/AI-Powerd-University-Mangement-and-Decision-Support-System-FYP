import { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import { toast } from 'sonner';
import { openAiCopilot } from '../../lib/copilot';
import { TableSkeleton } from '../../components/common/skeleton-loaders';
import { safeFormatDate } from '../../lib/formatters';
import { getErrorMessage } from '../../lib/error-utils';
import {
  CreditCard,
  Landmark,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  Printer,
  Copy,
  Check,
  Search,
  RefreshCw,
  Wallet,
  X,
  BadgeAlert,
  History,
} from 'lucide-react';
import FeeChallanModal from '../../components/student/fee-challan-modal';

export default function StudentFeesPage() {
  const { user } = useAuthStore();

  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'unpaid' | 'partial' | 'paid'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedInvoiceForChallan, setSelectedInvoiceForChallan] = useState(null);
  const [isChallanModalOpen, setIsChallanModalOpen] = useState(false);

  // Payment Receipts Ledger Modal State
  const [viewReceiptsInvoice, setViewReceiptsInvoice] = useState(null);

  // Copy state helper
  const [copiedInvoiceNo, setCopiedInvoiceNo] = useState(null);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!viewReceiptsInvoice) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setViewReceiptsInvoice(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewReceiptsInvoice]);

  // 1. Fetch Student Fees & Telemetry
  const {
    data: feesData,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['my-fees-data'],
    queryFn: async () => {
      const res = await api.get('/fees/my-fees');
      return res?.data || null;
    },
    staleTime: 30000,
  });

  const student = feesData?.student || {
    id: user?.studentId || null,
    rollNumber: user?.rollNumber || 'N/A',
    fullName: user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Student' : 'Student',
    programName: 'N/A',
    currentSemester: null,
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
      isCleared: false,
      status: isLoading ? 'Syncing Ledger...' : 'Pending Verification',
      holdPlaced: false,
      remarks: isLoading ? 'Loading your semester fee standing...' : 'No ledger records returned yet.',
    },
  };

  const clearance = summary.financialClearance || {
    isCleared: false,
    status: 'Pending Verification',
    holdPlaced: false,
    remarks: 'Financial status is awaiting verification.',
  };

  const invoices = feesData?.invoices || [];

  const handleOpenChallan = (invoice) => {
    setSelectedInvoiceForChallan(invoice);
    setIsChallanModalOpen(true);
  };

  const handleCopy = async (text) => {
    try {
      await navigator.clipboard?.writeText(text);
      setCopiedInvoiceNo(text);
      toast.success('Challan / Invoice number copied to clipboard!');
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedInvoiceNo(null), 2000);
    } catch {
      toast.error('Clipboard copy unavailable.');
    }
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

        <div className="flex items-center gap-2.5 self-start sm:self-auto flex-wrap">
          <button
            type="button"
            onClick={() => openAiCopilot('Meri fee dues aur balance status check karo')}
            className="btn-ai"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Check Fees with AI</span>
          </button>

          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="btn-secondary"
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
            <p className="text-xs font-semibold uppercase tracking-wider text-purple-600 dark:text-purple-400">
              Scholarship &amp; Aid
            </p>
            <h3 className="text-2xl font-extrabold text-purple-600 dark:text-purple-400 mt-1">
              PKR {Number(summary.totalScholarships).toLocaleString()}
            </h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">Merit &amp; HEC fee deductions</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-600 dark:text-purple-400">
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
              className={`btn-tab capitalize ${statusFilter === st.id ? 'btn-tab-active' : ''}`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* 5. Invoices & Vouchers Ledger Table */}
      {isLoading ? (
        <TableSkeleton rows={6} cols={6} />
      ) : isError ? (
        <div className="p-12 rounded-2xl bg-card border border-rose-500/30 text-center space-y-2">
          <BadgeAlert className="w-10 h-10 text-rose-500 mx-auto" />
          <h3 className="text-base font-bold text-foreground">Unable to Load Fee Ledger</h3>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            {getErrorMessage(error, 'Could not fetch semester fee invoices.')}
          </p>
          <button onClick={() => refetch()} className="btn-secondary btn-sm mx-auto">
            Retry
          </button>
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
                            {safeFormatDate(inv.issueDate, '—')}
                          </span>
                        </div>
                        <div className="text-[11px] mt-0.5 flex items-center gap-1">
                          <span className="text-muted-foreground">Due: </span>
                          <span
                            className={`font-semibold ${
                              isOverdue ? 'text-rose-500' : 'text-foreground'
                            }`}
                          >
                            {safeFormatDate(inv.dueDate, '—')}
                          </span>
                          {isOverdue && (
                            <span className="px-1.5 py-0.5 rounded-md bg-rose-500/10 text-rose-500 text-[9px] font-bold">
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
                          {/* Print / Save PDF Challan Button */}
                          <button
                            onClick={() => handleOpenChallan(inv)}
                            className="btn-primary btn-sm"
                            title="Generate and Print Official 3-Copy Bank Challan / Save as PDF"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Print Challan (PDF)</span>
                          </button>

                          {/* Receipts History Button */}
                          {Array.isArray(inv.payments) && inv.payments.length > 0 && (
                            <button
                              onClick={() => setViewReceiptsInvoice(inv)}
                              className="btn-secondary btn-sm"
                              title="View Verified Payment Receipts"
                            >
                              <History className="w-3.5 h-3.5" />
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

      {/* 7. Receipts Ledger Drawer / Modal */}
      {viewReceiptsInvoice && (
        <div
          onClick={() => setViewReceiptsInvoice(null)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Payment Audit Ledger"
            className="modal-surface w-full max-w-lg rounded-3xl overflow-hidden my-8"
          >
            <div className="modal-header p-5 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Payment Audit Ledger
                </span>
                <h3 className="text-base font-extrabold text-foreground">
                  Receipts for {viewReceiptsInvoice.invoiceNumber}
                </h3>
              </div>
              <button
                onClick={() => setViewReceiptsInvoice(null)}
                className="btn-icon-sm"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-3 max-h-96 overflow-y-auto bg-secondary/40">
              {Array.isArray(viewReceiptsInvoice.payments) && viewReceiptsInvoice.payments.length > 0 ? (
                viewReceiptsInvoice.payments.map((p, idx) => (
                  <div
                    key={p.paymentId || idx}
                    className="p-4 rounded-xl bg-card border border-border text-xs space-y-2 shadow-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-foreground">
                        Receipt: {p.receiptNumber}
                      </span>
                      <span className="font-mono font-extrabold text-emerald-600 dark:text-emerald-400">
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

            <div className="modal-footer p-4 flex justify-end">
              <button
                onClick={() => setViewReceiptsInvoice(null)}
                className="btn-secondary btn-sm"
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
