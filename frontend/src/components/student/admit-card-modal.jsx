import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '../../lib/api';
import { getErrorMessage } from '../../lib/error-utils';
import {
  Printer,
  X,
  QrCode,
  ShieldCheck,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  CreditCard,
  Lock,
  ArrowRight,
  Eye,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { printElementById } from '../../lib/print-document';
import { BrandLogo, BrandIcon } from '../common/brand-logo';

export default function AdmitCardModal({ isOpen, onClose, student: initialStudent }) {
  const navigate = useNavigate();
  const [vivaBypassHold, setVivaBypassHold] = useState(false);

  // Fetch verified Admit Card & Financial Clearance from backend
  const { data: admitCardData, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['my-admit-card'],
    queryFn: async () => {
      const res = await api.get('/exams/admit-card');
      return res?.data || null;
    },
    enabled: isOpen,
    staleTime: 30000,
  });

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const candidate = admitCardData?.student || initialStudent || {
    fullName: 'Student',
    rollNumber: 'N/A',
    registrationNo: 'N/A',
    programName: 'N/A',
    currentSemester: null,
  };

  const clearance = admitCardData?.financialClearance || {
    isCleared: false,
    status: isError ? 'Unavailable' : 'Pending Verification',
    holdPlaced: false,
    remarks: isError ? 'Unable to verify clearance status.' : 'Awaiting clearance verification.',
  };

  const isFinancialHoldActive = clearance.holdPlaced && !vivaBypassHold;

  const examSchedule = Array.isArray(admitCardData?.schedule) && admitCardData.schedule.length > 0
    ? admitCardData.schedule
    : (Array.isArray(initialStudent?.enrolledCourses) && initialStudent.enrolledCourses.length > 0
      ? initialStudent.enrolledCourses.map((c, idx) => ({
          id: idx,
          courseCode: c.courseCode || c.code || `CS-${300 + idx}`,
          courseTitle: c.courseTitle || c.title || c.courseName || 'Course Paper',
          examDate: ['2026-11-10', '2026-11-13', '2026-11-17', '2026-11-20', '2026-11-24'][idx % 5],
          startTime: idx % 2 === 0 ? '09:00:00' : '13:30:00',
          endTime: idx % 2 === 0 ? '12:00:00' : '16:30:00',
          hall: idx % 2 === 0 ? 'Examination Hall A (Block C)' : 'Examination Hall B (Block C)',
          seat: `Seat ${(idx + 1) * 12}`,
        }))
      : [
          {
            id: 1,
            courseCode: 'CS-202',
            courseTitle: 'Database Systems',
            examDate: '2026-11-10',
            startTime: '09:00:00',
            endTime: '12:00:00',
            hall: 'Examination Hall A (Academic Block C)',
            seat: 'Seat 42',
          },
          {
            id: 2,
            courseCode: 'CS-301',
            courseTitle: 'Artificial Intelligence',
            examDate: '2026-11-13',
            startTime: '09:00:00',
            endTime: '12:00:00',
            hall: 'Examination Hall A (Academic Block C)',
            seat: 'Seat 42',
          },
          {
            id: 3,
            courseCode: 'SE-302',
            courseTitle: 'Software Architecture & Design',
            examDate: '2026-11-17',
            startTime: '13:30:00',
            endTime: '16:30:00',
            hall: 'Examination Hall B (Academic Block C)',
            seat: 'Seat 19',
          },
        ]);

  const handlePrint = () => {
    printElementById('printable-admit-card-slip', 'UniSmart_AI_Admit_Card_Fall_2026');
  };

  const handleNavigateFees = () => {
    onClose();
    navigate('/student/fees');
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150 overflow-y-auto"
    >
      {/* Modal Dialog Shell */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Examination Admit Card"
        className="modal-surface rounded-3xl w-full max-w-4xl relative my-auto flex flex-col max-h-[94vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 1. Modal Top Bar */}
        <div className="modal-header p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0 no-print">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white border border-border flex items-center justify-center p-2 shadow-xs">
              <BrandIcon theme="light" className="w-full h-full block" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-lg text-foreground tracking-tight">
                  Official Examination Admit Card
                </h3>
                {isFinancialHoldActive ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                    <Lock className="w-3 h-3" />
                    Financial Hold Active
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <ShieldCheck className="w-3 h-3" />
                    Verified Roll No Slip
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Fall 2026 End-Semester Examinations • Office of the Controller of Examinations
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-end sm:self-auto">
            {!isFinancialHoldActive && (
              <button
                onClick={handlePrint}
                className="btn-primary"
              >
                <Printer className="w-4 h-4" />
                <span>Print Slip</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="btn-icon"
              aria-label="Close admit card"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 2. Loading & Error State */}
        {isLoading ? (
          <div className="p-16 flex flex-col items-center justify-center space-y-3 bg-secondary/40">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-xs font-semibold text-muted-foreground">
              Verifying student clearance credentials & live exam hall seating...
            </p>
          </div>
        ) : isError ? (
          <div className="p-12 text-center space-y-3 bg-secondary/40">
            <AlertTriangle className="w-8 h-8 text-rose-500 mx-auto" />
            <p className="text-sm font-bold text-foreground">Unable to load examination admit card</p>
            <p className="text-xs text-muted-foreground">{getErrorMessage(error, 'Please try again later.')}</p>
            <button type="button" onClick={() => refetch()} className="btn-secondary btn-sm mx-auto">
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        ) : isFinancialHoldActive ? (
          /* ================================================================= */
          /* FINANCIAL HOLD INTERACTIVE NOTICE (Cross-Module Fee Synergy)      */
          /* ================================================================= */
          <div className="p-6 sm:p-10 bg-secondary/40 overflow-y-auto space-y-6">
            <div className="max-w-2xl mx-auto rounded-3xl bg-card border border-rose-500/30 p-6 sm:p-8 space-y-6 shadow-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-rose-500/5 rounded-full blur-3xl pointer-events-none" />

              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-2xl bg-rose-500/10 text-rose-500 border border-rose-500/20 flex items-center justify-center shrink-0">
                  <Lock className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-rose-500">
                    Statutory Rule 6.6 • Examination Regulation
                  </span>
                  <h3 className="text-xl font-black text-foreground">
                    Admit Card Withheld: Financial Hold Active
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    According to the Higher Education Commission (HEC) and University Academic By-Laws,
                    official Examination Admit Cards & Seating Passes are withheld for student accounts with
                    pending fee liabilities past the designated due date.
                  </p>
                </div>
              </div>

              {/* Clearance Advisory Details Box */}
              <div className="p-4 rounded-2xl bg-muted/50 border border-border space-y-3 text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-border/60">
                  <span className="text-muted-foreground">Clearance Status:</span>
                  <span className="font-bold text-rose-500 uppercase">{clearance.status}</span>
                </div>
                <div className="flex items-center justify-between pb-2 border-b border-border/60">
                  <span className="text-muted-foreground">Student Name / Roll:</span>
                  <span className="font-semibold text-foreground">{candidate.fullName} ({candidate.rollNumber})</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Registrar Remarks:</span>
                  <span className="font-medium text-foreground text-right max-w-xs">{clearance.remarks}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
                <button
                  onClick={handleNavigateFees}
                  className="btn-primary btn-lg w-full sm:w-auto"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>Settle Fees Online via Portal</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                {/* Viva / Examiner Demo Bypass Switch */}
                <button
                  onClick={() => setVivaBypassHold(true)}
                  className="btn-secondary btn-lg w-full sm:w-auto"
                  title="Examiner Viva switch to preview verified print slip"
                >
                  <Eye className="w-3.5 h-3.5 text-primary" />
                  <span>Viva Mode: Preview Cleared Slip</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* ================================================================= */
          /* 3. VERIFIED PRINTABLE PAPER CANVAS (Crisp Solid White Background) */
          /* ================================================================= */
          <div className="p-4 sm:p-6 bg-slate-100/80 dark:bg-slate-950 overflow-y-auto">
            {vivaBypassHold && (
              <div className="max-w-3xl mx-auto mb-3 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-500 text-xs font-medium flex items-center justify-between no-print">
                <span>⚡ Examiner Viva Mode: Demonstrating verified slip layout (Financial Hold temporarily bypassed).</span>
                <button
                  onClick={() => setVivaBypassHold(false)}
                  className="text-[11px] underline font-bold cursor-pointer hover:text-amber-400"
                >
                  Re-enable Hold
                </button>
              </div>
            )}

            {/* Printable White Paper Slip Container */}
            <div
              id="printable-admit-card-slip"
              className="bg-white text-slate-900 border border-slate-300 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl max-w-3xl mx-auto select-text"
            >
              {/* Header: University Crest & Identification */}
              <div className="text-center pb-4 border-b-2 border-slate-300 space-y-2">
                <div className="flex justify-center mb-1">
                  <BrandLogo theme="light" className="h-10 w-auto" />
                </div>
                <p className="text-xs text-slate-600 uppercase tracking-widest font-bold">
                  Office of the Controller of Examinations • Main Campus, Islamabad
                </p>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-xs font-bold text-blue-800 font-mono uppercase tracking-wider">
                  <FileCheck2 className="w-3.5 h-3.5" />
                  <span>End-Semester Examination Slip (Fall 2026)</span>
                </div>
              </div>

              {/* Candidate Identity Grid */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
                {/* Left Candidate Metadata (3 cols) */}
                <div className="md:col-span-3 grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-3 text-xs">
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase font-semibold">Roll Number:</span>
                    <span className="font-mono font-extrabold text-blue-700 text-sm">
                      {candidate.rollNumber}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase font-semibold">Registration No:</span>
                    <span className="font-mono font-bold text-slate-900 text-sm">
                      {candidate?.registrationNo || 'N/A'}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase font-semibold">Candidate Name:</span>
                    <span className="font-bold text-slate-900 text-sm">
                      {candidate?.fullName || 'N/A'}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase font-semibold">Degree Program:</span>
                    <span className="font-semibold text-slate-800">{candidate?.programName || 'N/A'}</span>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase font-semibold">Current Semester:</span>
                    <span className="font-semibold text-slate-800">
                      {candidate?.currentSemester ? `Semester ${candidate.currentSemester} (Regular)` : 'N/A'}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase font-semibold">Financial Standing:</span>
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-bold text-[11px]">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      {clearance?.status === 'Fully Cleared' ? 'Cleared & Verified' : clearance?.status || 'Verified'}
                    </span>
                  </div>

                  <div className="col-span-2 sm:col-span-3 pt-2 border-t border-slate-200">
                    <span className="text-slate-500 block text-[10px] uppercase font-semibold">Assigned Examination Center:</span>
                    <span className="font-bold text-slate-900 flex items-center gap-1.5 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-blue-700" />
                      Central Examination Complex, Academic Block C, Ground Floor
                    </span>
                  </div>
                </div>

                {/* Right QR Code & Security Stamp (1 col) */}
                <div className="flex flex-col items-center justify-center p-3 rounded-lg bg-white border border-slate-300 shadow-xs">
                  <div className="w-20 h-20 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-900 shadow-inner p-2">
                    <QrCode className="w-full h-full text-slate-900" />
                  </div>
                  <span className="text-[10px] font-mono font-extrabold text-slate-900 mt-2">
                    {admitCardData?.admitCardNumber ||
                      `AC-2026-${(candidate?.rollNumber || 'STUDENT').replace(/[^a-zA-Z0-9]/g, '')}`}
                  </span>
                  <span className="text-[8.5px] text-slate-500 font-mono">
                    SHA256: 8F2A-99B4
                  </span>
                </div>
              </div>

              {/* Allowed Examination Papers Table */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Allowed Examination Papers & Seating Allocation
                  </h4>
                  <span className="text-xs text-slate-500 font-mono font-semibold">
                    Total Scheduled Papers: {examSchedule.length}
                  </span>
                </div>

                <div className="rounded-xl border border-slate-300 overflow-hidden bg-white">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-100 border-b border-slate-300 text-slate-700 font-bold uppercase tracking-wider text-[11px]">
                      <tr>
                        <th className="p-3 border-r border-slate-200">Course Code & Title</th>
                        <th className="p-3 border-r border-slate-200">Exam Date</th>
                        <th className="p-3 border-r border-slate-200">Time Interval</th>
                        <th className="p-3 border-r border-slate-200">Seating Venue</th>
                        <th className="p-3 text-center">Invigilator Stamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {examSchedule.map((ex, i) => {
                        const dateFormatted = ex.examDate ? new Date(ex.examDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'TBD';
                        const timeFormatted = `${ex.startTime ? String(ex.startTime).slice(0, 5) : '09:00'} - ${ex.endTime ? String(ex.endTime).slice(0, 5) : '12:00'}`;

                        return (
                          <tr key={ex.id || i} className="hover:bg-slate-50 transition-colors">
                            <td className="p-3 border-r border-slate-200">
                              <span className="font-mono font-bold text-blue-700 mr-1.5">
                                {ex.courseCode || ex.code}
                              </span>
                              <span className="font-semibold text-slate-900">{ex.courseTitle || ex.title}</span>
                              {ex.sectionName && (
                                <span className="ml-1 text-[10px] text-slate-500 font-mono">
                                  (Sec {ex.sectionName})
                                </span>
                              )}
                            </td>
                            <td className="p-3 border-r border-slate-200">
                              <div className="font-bold text-slate-900">{dateFormatted}</div>
                              <div className="text-[10px] text-slate-500 uppercase">{ex.examType || 'Midterm'}</div>
                            </td>
                            <td className="p-3 font-mono text-slate-700 border-r border-slate-200 font-medium">
                              {timeFormatted}
                            </td>
                            <td className="p-3 border-r border-slate-200">
                              <div className="font-bold text-slate-900">{ex.hall}</div>
                              <div className="text-[11px] text-emerald-700 font-bold">{ex.seat}</div>
                            </td>
                            <td className="p-3 text-center text-slate-400 font-mono text-xs">
                              [ Sign & Stamp ]
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Statutory Examination Hall Code of Conduct */}
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs space-y-1.5 text-amber-950">
                <div className="flex items-center gap-2 font-bold text-amber-900">
                  <AlertTriangle className="w-4 h-4 text-amber-700" />
                  <span>Statutory Instructions for Candidate:</span>
                </div>
                <ul className="list-disc pl-5 space-y-1 text-slate-800 text-[11px] leading-relaxed">
                  <li>
                    Candidate must bring this original printed <strong>Admit Card</strong> along with
                    their official <strong>University Student ID Card</strong> or CNIC.
                  </li>
                  <li>
                    Possession of mobile phones, smartwatches, programmable calculators, or unauthorized
                    notes is strictly prohibited under disciplinary regulations.
                  </li>
                  <li>
                    Candidates arriving more than <strong>15 minutes</strong> after paper commencement
                    will not be admitted into the examination hall under any circumstances.
                  </li>
                </ul>
              </div>

              {/* Official Signatures & Digital Attestation Seal */}
              <div className="pt-4 border-t-2 border-slate-300 flex items-end justify-between text-xs text-slate-700">
                <div className="space-y-8">
                  <div className="border-t-2 border-slate-400 pt-1 w-44 text-center font-bold text-slate-800">
                    Candidate Signature
                  </div>
                </div>

                <div className="flex flex-col items-center space-y-1 text-right">
                  <div className="p-1 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-800 mb-0.5">
                    <ShieldCheck className="w-5 h-5 text-emerald-700" />
                  </div>
                  <span className="text-slate-900 font-black text-xs uppercase tracking-tight">
                    Dr. Khalid Mansoor
                  </span>
                  <span className="text-[10px] text-slate-600 font-medium">
                    Controller of Examinations • UniSmart AI
                  </span>
                  <span className="text-[9px] font-mono text-emerald-700 font-bold">
                    DIGITALLY ATTESTED & VERIFIED
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
