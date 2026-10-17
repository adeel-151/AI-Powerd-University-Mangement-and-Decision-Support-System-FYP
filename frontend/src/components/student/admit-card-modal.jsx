import {
  Printer,
  X,
  QrCode,
  ShieldCheck,
  GraduationCap,
  Calendar,
  Clock,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
} from 'lucide-react';

export default function AdmitCardModal({ isOpen, onClose, student }) {
  if (!isOpen) return null;

  const examSchedule = [
    {
      code: 'CS-202',
      title: 'Database Systems',
      date: '10-NOV-2026',
      day: 'Monday',
      time: '09:00 AM - 12:00 PM',
      hall: 'Examination Hall A',
      seat: 'Seat 42',
    },
    {
      code: 'CS-301',
      title: 'Artificial Intelligence',
      date: '13-NOV-2026',
      day: 'Thursday',
      time: '09:00 AM - 12:00 PM',
      hall: 'Examination Hall A',
      seat: 'Seat 42',
    },
    {
      code: 'SE-302',
      title: 'Software Architecture & Design',
      date: '17-NOV-2026',
      day: 'Tuesday',
      time: '01:30 PM - 04:30 PM',
      hall: 'Examination Hall B',
      seat: 'Seat 19',
    },
    {
      code: 'CS-201',
      title: 'Data Structures & Algorithms',
      date: '20-NOV-2026',
      day: 'Friday',
      time: '09:00 AM - 12:00 PM',
      hall: 'Examination Hall A',
      seat: 'Seat 42',
    },
  ];

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-md animate-in fade-in duration-150 overflow-y-auto">
      {/* Modal Container */}
      <div
        className="glass-card bg-card border border-border/80 rounded-3xl w-full max-w-4xl shadow-2xl relative my-auto flex flex-col max-h-[92vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle Ambient Glow */}
        <div className="absolute top-0 right-1/4 w-96 h-32 bg-primary/10 rounded-full blur-3xl pointer-events-none" />

        {/* 1. Modal Action Header */}
        <div className="p-4 sm:p-6 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0 no-print">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-gradient-to-tr from-purple-600/15 via-indigo-600/15 to-blue-600/15 text-accent border border-accent/20 shadow-inner">
              <GraduationCap className="w-5 h-5 text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-lg text-foreground tracking-tight">
                  Official Examination Admit Card
                </h3>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  <ShieldCheck className="w-3 h-3" />
                  Verified Roll No Slip
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Fall 2026 End-Semester Examinations • Office of the Controller of Examinations
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-end sm:self-auto">
            <button
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-primary/20 transition-all cursor-pointer hover:shadow-primary/30"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Admit Slip</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer border border-border/50"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 2. Scrollable Document Area */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 print-only-container">
          {/* Official Document Banner */}
          <div className="bento-card bg-card/90 border border-border/80 rounded-2xl p-5 sm:p-6 space-y-6 relative overflow-hidden shadow-xs">
            {/* Top Decorative Gradient Line */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500" />

            {/* University Title & Clearance Seal */}
            <div className="text-center pb-4 border-b border-border/80 space-y-1.5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs font-bold text-primary font-mono uppercase tracking-wider">
                <FileCheck2 className="w-3.5 h-3.5" />
                <span>End-Semester Examination Slip (Fall 2026)</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-foreground tracking-tight uppercase">
                UniSmart AI University
              </h2>
              <p className="text-xs text-muted-foreground uppercase tracking-widest font-semibold">
                Office of the Controller of Examinations • Main Campus
              </p>
            </div>

            {/* Candidate Credentials Bento Box */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 rounded-2xl bg-muted/30 border border-border/70">
              {/* Left Profile Columns (3 cols) */}
              <div className="md:col-span-3 grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-3 text-xs">
                <div>
                  <span className="text-muted-foreground block text-[11px]">Roll Number:</span>
                  <span className="font-mono font-extrabold text-primary text-sm">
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
                  <span className="font-bold text-foreground text-sm">
                    {student?.fullName || 'Adeel Ahmad'}
                  </span>
                </div>

                <div>
                  <span className="text-muted-foreground block text-[11px]">Degree Program:</span>
                  <span className="font-medium text-foreground">BS Computer Science</span>
                </div>

                <div>
                  <span className="text-muted-foreground block text-[11px]">Current Semester:</span>
                  <span className="font-medium text-foreground">Semester 5 (Regular)</span>
                </div>

                <div>
                  <span className="text-muted-foreground block text-[11px]">Exam Eligibility:</span>
                  <span className="inline-flex items-center gap-1 text-emerald-500 font-bold text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5" /> 91.4% Attendance
                  </span>
                </div>

                <div className="col-span-2 sm:col-span-3 pt-1 border-t border-border/50">
                  <span className="text-muted-foreground block text-[11px]">Assigned Examination Center:</span>
                  <span className="font-semibold text-foreground flex items-center gap-1.5 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-primary" />
                    Central Examination Complex, Academic Block C, Ground Floor
                  </span>
                </div>
              </div>

              {/* Right QR Code & Authentication Card (1 col) */}
              <div className="flex flex-col items-center justify-center p-3 rounded-xl bg-card border border-border shadow-xs">
                <div className="w-20 h-20 rounded-xl bg-muted/60 border border-border flex items-center justify-center text-primary shadow-inner p-2">
                  <QrCode className="w-full h-full text-primary" />
                </div>
                <span className="text-[10px] font-mono font-bold text-foreground mt-2">
                  SECURE QR ID
                </span>
                <span className="text-[9px] text-muted-foreground font-mono">
                  SHA256-VERIFIED
                </span>
              </div>
            </div>

            {/* Allowed Examination Papers Table */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Allowed Examination Papers & Seating Venue
                </h4>
                <span className="text-xs text-muted-foreground font-mono">
                  Total Papers: {examSchedule.length}
                </span>
              </div>

              <div className="rounded-2xl border border-border overflow-hidden bg-card">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/50 border-b border-border text-muted-foreground font-semibold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="p-3">Course Code & Title</th>
                      <th className="p-3">Exam Date & Day</th>
                      <th className="p-3">Time Interval</th>
                      <th className="p-3">Seating Venue</th>
                      <th className="p-3 text-center">Invigilator Stamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {examSchedule.map((ex, i) => (
                      <tr key={i} className="hover:bg-muted/30 transition-colors">
                        <td className="p-3">
                          <span className="font-mono font-bold text-primary mr-1.5">
                            {ex.code}
                          </span>
                          <span className="font-semibold text-foreground">{ex.title}</span>
                        </td>
                        <td className="p-3">
                          <div className="font-medium text-foreground">{ex.date}</div>
                          <div className="text-[11px] text-muted-foreground">{ex.day}</div>
                        </td>
                        <td className="p-3 font-mono text-muted-foreground">
                          {ex.time}
                        </td>
                        <td className="p-3">
                          <div className="font-bold text-foreground">{ex.hall}</div>
                          <div className="text-[11px] text-emerald-500 font-semibold">{ex.seat}</div>
                        </td>
                        <td className="p-3 text-center border-l border-border text-muted-foreground/40 font-mono text-xs">
                          [ Sign & Stamp ]
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Statutory Examination Hall Code of Conduct */}
            <div className="p-4 rounded-2xl bg-amber-500/5 dark:bg-amber-500/10 border border-amber-500/20 text-xs space-y-2">
              <div className="flex items-center gap-2 font-bold text-amber-600 dark:text-amber-400">
                <AlertTriangle className="w-4 h-4" />
                <span>Statutory Instructions for Candidates:</span>
              </div>
              <ul className="list-disc pl-5 space-y-1 text-muted-foreground text-[11px] leading-relaxed">
                <li>
                  Candidate must bring this original printed <strong>Admit Card</strong> along with
                  their official <strong>University Student ID Card</strong> or CNIC.
                </li>
                <li>
                  Possession of mobile phones, smartwatches, programmable calculators, or unauthorized
                  notes is strictly prohibited under disciplinary regulations.
                </li>
                <li>
                  Candidates arriving more than <strong>15 minutes</strong> after the scheduled start
                  time will not be admitted into the examination hall under any circumstances.
                </li>
              </ul>
            </div>

            {/* Official Signatures & Digital Attestation */}
            <div className="pt-4 border-t border-border/80 flex items-end justify-between text-xs text-muted-foreground">
              <div className="space-y-8">
                <div className="border-t border-border pt-1 w-44 text-center font-medium">
                  Candidate Signature
                </div>
              </div>

              <div className="flex flex-col items-center space-y-1 text-right">
                <div className="p-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 mb-1">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <span className="text-foreground font-bold text-xs uppercase tracking-tight">
                  Dr. Khalid Mansoor
                </span>
                <span className="text-[10px] text-muted-foreground">
                  Controller of Examinations • UniSmart AI
                </span>
                <span className="text-[9px] font-mono text-emerald-500">
                  DIGITALLY ATTESTED & VERIFIED
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
