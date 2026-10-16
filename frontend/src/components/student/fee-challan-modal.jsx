import { Printer, X, Download, Landmark, CheckCircle2 } from 'lucide-react';

export default function FeeChallanModal({ isOpen, onClose, student }) {
  if (!isOpen) return null;

  const challanNo = 'CHL-2026-F5-09142';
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
    { label: 'BANK COPY', note: 'To be retained by receiving bank branch' },
    { label: 'INSTITUTE COPY', note: 'To be submitted to Department Treasurer' },
    { label: 'STUDENT COPY', note: 'To be retained by student as proof' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150 overflow-y-auto">
      <div
        className="glass-card bg-card border border-border rounded-2xl w-full max-w-5xl shadow-2xl p-4 sm:p-6 relative my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Action Bar */}
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <div className="flex items-center gap-2">
            <Landmark className="w-5 h-5 text-primary" />
            <h3 className="font-bold text-base text-foreground">
              Official University Fee Challan — Fall 2026
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="px-3.5 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold flex items-center gap-1.5 shadow-sm hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Challan (3-Copy)</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable 3-Copy Bank Challan Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4 print:p-0">
          {copyTypes.map((copy, idx) => (
            <div
              key={idx}
              className="border-2 border-dashed border-border/80 p-3.5 rounded-xl bg-background/60 text-[11px] space-y-3 font-mono flex flex-col justify-between"
            >
              {/* Header */}
              <div className="text-center pb-2 border-b border-border">
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                  {copy.label}
                </span>
                <h4 className="font-extrabold text-xs text-foreground mt-1 tracking-tight">
                  UNISMART AI UNIVERSITY
                </h4>
                <p className="text-[9px] text-muted-foreground">Main Campus, Islamabad</p>
                <div className="mt-1 text-[10px] font-bold text-foreground bg-muted/60 py-0.5 rounded">
                  HBL / ALLIED / MEEZAN BANK
                </div>
                <div className="text-[9px] text-muted-foreground mt-0.5">
                  A/C: <strong className="text-foreground">0142-79018420-03</strong>
                </div>
              </div>

              {/* Challan & Student Metadata */}
              <div className="space-y-1 text-[10px] border-b border-border pb-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Challan No:</span>
                  <span className="font-bold text-primary">{challanNo}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Due Date:</span>
                  <span className="font-bold text-rose-500">{dueDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Issue Date:</span>
                  <span>{issueDate}</span>
                </div>
                <div className="flex justify-between pt-1">
                  <span className="text-muted-foreground">Roll No:</span>
                  <span className="font-bold text-foreground">
                    {student?.rollNumber || 'BSCS-F22-001'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Student:</span>
                  <span className="font-bold text-foreground">
                    {student?.fullName || 'Adeel Ahmad'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Program:</span>
                  <span>BS Computer Science</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Semester:</span>
                  <span>5 (Fall 2026)</span>
                </div>
              </div>

              {/* Fee Items Table */}
              <div className="space-y-1 text-[10px]">
                <div className="font-bold flex justify-between border-b border-border/60 pb-0.5">
                  <span>Particulars</span>
                  <span>Amount (PKR)</span>
                </div>
                {feeItems.map((item, fIdx) => (
                  <div key={fIdx} className="flex justify-between text-muted-foreground">
                    <span className="truncate pr-1">{item.desc}</span>
                    <span className="shrink-0">{item.amount.toLocaleString()}</span>
                  </div>
                ))}
                <div className="flex justify-between font-bold text-xs pt-1.5 border-t border-border text-foreground">
                  <span>Total Payable:</span>
                  <span className="text-primary font-black">PKR {totalAmount.toLocaleString()}</span>
                </div>
                <div className="text-[9px] text-muted-foreground italic pt-0.5">
                  Amount in words: Eighty-Five Thousand Rupees Only
                </div>
              </div>

              {/* Signatures & Stamp */}
              <div className="pt-4 border-t border-dashed border-border/80 space-y-4">
                <div className="flex justify-between text-[9px] text-muted-foreground pt-4">
                  <div className="border-t border-border pt-0.5 w-20 text-center">
                    Depositor Sig.
                  </div>
                  <div className="border-t border-border pt-0.5 w-20 text-center">
                    Bank Officer & Stamp
                  </div>
                </div>
                <div className="text-[8px] text-center text-muted-foreground leading-tight">
                  {copy.note}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
