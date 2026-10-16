import { Printer, X, QrCode, ShieldCheck, GraduationCap, CheckCircle2 } from 'lucide-react';

export default function AdmitCardModal({ isOpen, onClose, student }) {
  if (!isOpen) return null;

  const examSchedule = [
    {
      code: 'CS-202',
      title: 'Database Systems',
      date: '10-NOV-2026 (Mon)',
      time: '09:00 - 12:00 PM',
      hall: 'Hall A (Seat 42)',
    },
    {
      code: 'CS-301',
      title: 'Artificial Intelligence',
      date: '13-NOV-2026 (Thu)',
      time: '09:00 - 12:00 PM',
      hall: 'Hall A (Seat 42)',
    },
    {
      code: 'SE-302',
      title: 'Software Architecture & Design',
      date: '17-NOV-2026 (Tue)',
      time: '01:30 - 04:30 PM',
      hall: 'Hall B (Seat 19)',
    },
    {
      code: 'CS-201',
      title: 'Data Structures & Algorithms',
      date: '20-NOV-2026 (Fri)',
      time: '09:00 - 12:00 PM',
      hall: 'Hall A (Seat 42)',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150 overflow-y-auto">
      <div
        className="glass-card bg-card border border-border rounded-2xl w-full max-w-3xl shadow-2xl p-6 relative my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Control Bar */}
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-primary" />
            <h3 className="font-bold text-base text-foreground">
              Official Examination Hall Admit Card
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="px-3.5 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold flex items-center gap-1.5 shadow-sm hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Slip</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Examination Roll No Slip Document */}
        <div className="mt-4 p-6 rounded-2xl border-2 border-border/80 bg-background/80 space-y-5 font-sans print:p-0">
          {/* Header */}
          <div className="text-center pb-4 border-b-2 border-border">
            <h2 className="text-xl font-black text-foreground tracking-tight uppercase">
              UniSmart AI University
            </h2>
            <p className="text-xs text-muted-foreground uppercase tracking-widest font-semibold mt-0.5">
              Office of the Controller of Examinations
            </p>
            <div className="mt-2 inline-block px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-bold uppercase tracking-wider font-mono">
              Fall 2026 End-Semester Examination Admit Card
            </div>
          </div>

          {/* Student Profile & QR Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pb-4 border-b border-border">
            {/* Student Particulars (3 cols) */}
            <div className="sm:col-span-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              <div>
                <span className="text-muted-foreground block text-[11px]">Roll Number:</span>
                <span className="font-mono font-bold text-foreground text-sm">
                  {student?.rollNumber || 'BSCS-F22-001'}
                </span>
              </div>

              <div>
                <span className="text-muted-foreground block text-[11px]">Registration No:</span>
                <span className="font-mono font-bold text-foreground text-sm">
                  2022-USAI-00142
                </span>
              </div>

              <div>
                <span className="text-muted-foreground block text-[11px]">Candidate Name:</span>
                <span className="font-bold text-foreground">
                  {student?.fullName || 'Adeel Ahmad'}
                </span>
              </div>

              <div>
                <span className="text-muted-foreground block text-[11px]">Degree Program:</span>
                <span className="font-semibold text-foreground">BS Computer Science</span>
              </div>

              <div>
                <span className="text-muted-foreground block text-[11px]">Current Semester:</span>
                <span className="font-semibold text-foreground">Semester 5</span>
              </div>

              <div>
                <span className="text-muted-foreground block text-[11px]">Examination Center:</span>
                <span className="font-semibold text-foreground">Main Hall, Academic Block C</span>
              </div>
            </div>

            {/* Candidate Photo & QR Placeholder (1 col) */}
            <div className="flex flex-col items-center justify-center p-2 rounded-xl border border-dashed border-border bg-muted/30">
              <div className="w-16 h-16 rounded-lg bg-background border border-border flex items-center justify-center text-muted-foreground shadow-inner">
                <QrCode className="w-12 h-12 text-primary" />
              </div>
              <span className="text-[9px] font-mono text-muted-foreground mt-1.5">
                SECURE QR ID
              </span>
            </div>
          </div>

          {/* Exam Schedule Table */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
              Allowed Examination Papers & Seating Allocation
            </h4>
            <div className="rounded-xl border border-border overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/60 border-b border-border text-muted-foreground font-semibold">
                  <tr>
                    <th className="p-2.5">Course Code & Title</th>
                    <th className="p-2.5">Exam Date & Day</th>
                    <th className="p-2.5">Time Interval</th>
                    <th className="p-2.5">Seating Venue</th>
                    <th className="p-2.5 text-center">Invigilator Sig.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {examSchedule.map((ex, i) => (
                    <tr key={i} className="hover:bg-muted/20">
                      <td className="p-2.5">
                        <span className="font-mono font-bold text-primary">{ex.code}</span> -{' '}
                        <span className="text-foreground font-semibold">{ex.title}</span>
                      </td>
                      <td className="p-2.5 font-medium text-foreground">{ex.date}</td>
                      <td className="p-2.5 font-mono text-muted-foreground">{ex.time}</td>
                      <td className="p-2.5 font-bold text-emerald-500">{ex.hall}</td>
                      <td className="p-2.5 text-center border-l border-border text-muted-foreground/30 font-mono">
                        ________
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Statutory Candidate Instructions */}
          <div className="p-3.5 rounded-xl bg-muted/40 border border-border/80 text-[11px] space-y-1 text-muted-foreground leading-relaxed">
            <span className="font-bold text-foreground block">
              Instructions for the Candidate:
            </span>
            <ul className="list-disc pl-4 space-y-0.5 text-[10px]">
              <li>
                Candidate must produce this printed Admit Card and original University Student ID /
                CNIC at the examination hall.
              </li>
              <li>
                Mobile phones, smartwatches, and programmable devices are strictly prohibited in the
                examination hall.
              </li>
              <li>
                Entry to the examination hall will strictly close 15 minutes after paper commencement.
              </li>
            </ul>
          </div>

          {/* Signatures Footer */}
          <div className="pt-6 flex items-center justify-between text-xs text-muted-foreground">
            <div className="border-t border-border pt-1 w-36 text-center font-medium">
              Candidate Signature
            </div>
            <div className="flex flex-col items-center">
              <span className="text-emerald-500 font-bold flex items-center gap-1 text-[11px]">
                <ShieldCheck className="w-4 h-4" /> Digitally Verified
              </span>
              <span className="text-[10px] text-muted-foreground">Controller of Examinations</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
