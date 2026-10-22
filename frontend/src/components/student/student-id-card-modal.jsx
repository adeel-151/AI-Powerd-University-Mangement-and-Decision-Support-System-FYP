import { useState } from 'react';
import {
  Printer,
  X,
  QrCode,
  ShieldCheck,
  GraduationCap,
  CreditCard,
  CheckCircle2,
  Phone,
  MapPin,
  Barcode,
  Calendar,
  Sparkles,
  Download,
  AlertCircle,
} from 'lucide-react';
import { printElementById } from '../../lib/print-document';
import { BrandLogo, BrandIcon } from '../common/brand-logo';

export default function StudentIdCardModal({ isOpen, onClose, student }) {
  const [activeSide, setActiveSide] = useState('both'); // 'both', 'front', 'back'

  if (!isOpen) return null;

  const rollNumber = student?.rollNumber || 'BSCS-F22-001';
  const registrationNo = student?.registrationNo || 'REG-2022-CS-001';
  const fullName = student?.fullName || 'Adeel Ahmad';
  const programName = student?.programName || 'Bachelor of Science in Computer Science';
  const currentSemester = student?.currentSemester || 5;
  const batch = '2022 - 2026';
  const validThru = '30-JUN-2026';
  const bloodGroup = student?.bloodGroup || 'B+';
  const issueDate = '01-SEP-2022';
  const emergencyPhone = '+92 (51) 111-864-762';
  const campusAddress = 'Main Academic Avenue, Sector H-9/4, Islamabad, Pakistan';

  const handlePrint = () => {
    printElementById('printable-student-id-card', `UniSmart_ID_Card_${rollNumber.replace(/[^a-zA-Z0-9_-]/g, '_')}`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150 overflow-y-auto">
      {/* Modal Dialog Shell */}
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-3xl w-full max-w-4xl shadow-2xl relative my-auto flex flex-col max-h-[94vh] overflow-hidden text-slate-900 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 1. Modal Top Bar */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0 no-print">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-primary/10 text-primary border border-primary/20 shadow-xs">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-lg text-slate-900 dark:text-white tracking-tight">
                  Official Smart Student ID Card
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  RFID Encrypted
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Institutional Identification & Turnstile Smart Access • Batch {batch}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 self-end sm:self-auto">
            {/* View Mode Switcher */}
            <div className="hidden sm:flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">
              <button
                onClick={() => setActiveSide('both')}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                  activeSide === 'both'
                    ? 'bg-primary text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Full (Both)
              </button>
              <button
                onClick={() => setActiveSide('front')}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                  activeSide === 'front'
                    ? 'bg-primary text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Front
              </button>
              <button
                onClick={() => setActiveSide('back')}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                  activeSide === 'back'
                    ? 'bg-primary text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Back
              </button>
            </div>

            <button
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold shadow-md shadow-primary/25 flex items-center gap-2 transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Official Card</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer border border-slate-200 dark:border-slate-700/60"
              title="Close (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 2. Modal Body (Preview Area) */}
        <div className="p-4 sm:p-8 overflow-y-auto flex-1 bg-slate-50 dark:bg-slate-950/50 space-y-6">
          {/* Helpful Instructions Banner */}
          <div className="p-3.5 rounded-2xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 flex items-start gap-3 text-xs text-blue-700 dark:text-blue-200">
            <Sparkles className="w-4 h-4 text-blue-500 dark:text-blue-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <span className="font-bold text-blue-900 dark:text-white">Smart NFC / RFID Verification:</span>
              <p className="text-slate-300">
                This digital card is recognized across all campus turnstiles, automated library kiosks, examination halls, and cafeteria POS checkouts. Click "Print Official Card" to generate a standard PVC-compliant printable version.
              </p>
            </div>
          </div>

          {/* PRINTABLE CONTAINER: Standard CR-80 PVC Card layout (85.6mm x 54mm standard) */}
          <div id="printable-student-id-card" className="flex flex-col items-center justify-center gap-8 py-2">
            <div className="flex flex-col md:flex-row items-center justify-center gap-8 w-full max-w-3xl">
              {/* ============================================================ */}
              {/* CARD FRONT SIDE                                             */}
              {/* ============================================================ */}
              {(activeSide === 'both' || activeSide === 'front') && (
                <div
                  className="w-full max-w-[340px] h-[480px] rounded-3xl overflow-hidden shadow-2xl border border-[#16345C]/60 bg-gradient-to-b from-[#0b1626] via-[#16345C]/50 to-[#070d18] text-white flex flex-col justify-between relative group transition-all"
                  style={{
                    boxShadow: '0 20px 40px -15px rgba(22, 52, 92, 0.45), 0 0 0 1px rgba(16, 166, 166, 0.2) inset',
                  }}
                >
                  {/* Decorative background holographic sheen */}
                  <div className="absolute top-0 right-0 w-44 h-44 bg-[#10A6A6]/15 rounded-full blur-2xl pointer-events-none" />
                  <div className="absolute bottom-0 left-0 w-36 h-36 bg-[#16345C]/30 rounded-full blur-2xl pointer-events-none" />

                  {/* Top University Brand Strip */}
                  <div className="p-4 bg-gradient-to-r from-[#16345C] via-teal-800 to-[#10A6A6] text-white shrink-0 relative overflow-hidden">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center shrink-0 p-1.5 shadow-inner">
                        <BrandIcon theme="dark" className="w-full h-full" />
                      </div>
                      <div className="leading-tight overflow-hidden">
                        <h4 className="font-black text-xs uppercase tracking-wider truncate">
                          UniSmart AI University
                        </h4>
                        <p className="text-[9px] text-white/80 font-mono tracking-widest uppercase">
                          Islamabad Campus • Pakistan
                        </p>
                      </div>
                    </div>

                    <div className="mt-2.5 pt-1.5 border-t border-white/20 flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-amber-300">
                      <span>Student Identity Card</span>
                      <span className="text-[9px] text-white/90 font-mono font-semibold">Active</span>
                    </div>
                  </div>

                  {/* Middle Student Photo & Key Telemetry */}
                  <div className="px-5 py-4 flex-1 flex flex-col items-center justify-center text-center space-y-3 relative z-10">
                    {/* Photo Avatar Frame */}
                    <div className="relative">
                      <div className="w-24 h-24 rounded-2xl bg-gradient-to-tr from-[#10A6A6] to-[#16345C] p-1 shadow-lg shadow-teal-500/20 flex items-center justify-center">
                        <div className="w-full h-full rounded-xl bg-slate-800 flex flex-col items-center justify-center overflow-hidden border border-white/20">
                          <span className="font-black text-2xl text-white tracking-wider">
                            {fullName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                          </span>
                          <span className="text-[8px] text-slate-400 font-mono mt-0.5">STUDENT</span>
                        </div>
                      </div>
                      <span className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full bg-emerald-500 border-2 border-slate-900 flex items-center justify-center text-white" title="Active">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </span>
                    </div>

                    {/* Student Full Name & Roll No */}
                    <div className="space-y-0.5">
                      <h3 className="font-extrabold text-base tracking-tight text-white line-clamp-1">
                        {fullName}
                      </h3>
                      <div className="font-mono text-sm font-black text-indigo-400 tracking-wider">
                        {rollNumber}
                      </div>
                    </div>

                    {/* Degree & Department Details */}
                    <div className="w-full bg-white/5 backdrop-blur-sm rounded-xl p-2.5 border border-white/10 text-left space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-slate-400 font-mono uppercase">Program:</span>
                        <span className="font-bold text-white text-[11px] truncate max-w-[160px] text-right">
                          {programName}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-slate-400 font-mono uppercase">Reg. No:</span>
                        <span className="font-mono font-semibold text-slate-200 text-[11px]">
                          {registrationNo}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-slate-400 font-mono uppercase">Semester:</span>
                        <span className="font-bold text-indigo-300 text-[11px]">
                          Semester {currentSemester} (Fall 2026)
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-slate-400 font-mono uppercase">Blood Group:</span>
                        <span className="font-mono font-bold text-rose-400 text-[11px]">
                          {bloodGroup}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card Bottom Barcode & Expiry Footer */}
                  <div className="p-3.5 bg-slate-950/80 border-t border-slate-800 flex items-center justify-between shrink-0">
                    <div className="space-y-0.5">
                      <div className="text-[8px] font-mono text-slate-400 uppercase tracking-wider">
                        Valid Thru
                      </div>
                      <div className="font-mono font-bold text-xs text-amber-400">
                        {validThru}
                      </div>
                    </div>

                    {/* Simulated Gate Turnstile Barcode */}
                    <div className="text-right flex flex-col items-end">
                      <div className="font-mono text-[9px] tracking-widest text-slate-300 font-semibold flex items-center gap-1">
                        <Barcode className="w-8 h-4 text-slate-300 inline" />
                        <span>{rollNumber.replace(/[^a-zA-Z0-9]/g, '')}</span>
                      </div>
                      <span className="text-[8px] font-mono text-slate-400">Campus Pass ID</span>
                    </div>
                  </div>
                </div>
              )}

              {/* ============================================================ */}
              {/* CARD BACK SIDE                                              */}
              {/* ============================================================ */}
              {(activeSide === 'both' || activeSide === 'back') && (
                <div
                  className="w-full max-w-[340px] h-[480px] rounded-3xl overflow-hidden shadow-2xl border border-slate-700/60 bg-gradient-to-b from-slate-900 via-slate-950 to-black text-white flex flex-col justify-between relative transition-all"
                  style={{
                    boxShadow: '0 20px 40px -15px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.1) inset',
                  }}
                >
                  {/* Magnetic Stripe Simulator */}
                  <div className="mt-4 w-full h-11 bg-slate-950 border-y border-slate-800 flex items-center px-4">
                    <div className="w-full h-1.5 bg-slate-800/80 rounded-full" />
                  </div>

                  {/* Card Back Content */}
                  <div className="px-5 py-3 flex-1 space-y-3.5 text-xs">
                    {/* QR Code & Digital Signature */}
                    <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white/5 border border-white/10">
                      <div className="p-1.5 rounded-xl bg-white text-slate-900 shadow-md">
                        <QrCode className="w-14 h-14" />
                      </div>
                      <div className="space-y-1 text-right flex-1 min-w-0">
                        <div className="text-[10px] text-slate-400 font-mono uppercase">
                          Digital Verification
                        </div>
                        <div className="font-mono text-xs font-bold text-emerald-400 truncate">
                          VERIFIED STUDENT
                        </div>
                        <div className="pt-1 border-t border-slate-700/80">
                          <span className="font-serif italic text-xs text-indigo-300 block">
                            Dr. M. Qasim
                          </span>
                          <span className="text-[8px] font-mono text-slate-400 uppercase">
                            Registrar Authorized
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Official Campus Rules & Instructions */}
                    <div className="space-y-1.5 text-[10px] text-slate-300 leading-relaxed">
                      <p className="font-bold text-white uppercase tracking-wider text-[9px]">
                        Terms & Conditions:
                      </p>
                      <ul className="list-disc list-inside space-y-1 text-slate-400">
                        <li>This card is non-transferable and must be carried on campus.</li>
                        <li>Required for entry at turnstile gates, exam halls, & library.</li>
                        <li>If found, please deposit at Security Office / Registrar Desk.</li>
                      </ul>
                    </div>

                    {/* Campus Contact & Helpline */}
                    <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1 text-[10px]">
                      <div className="flex items-center gap-1.5 text-slate-300 font-semibold">
                        <Phone className="w-3 h-3 text-indigo-400 shrink-0" />
                        <span>Helpline: {emergencyPhone}</span>
                      </div>
                      <div className="flex items-start gap-1.5 text-slate-400 text-[9px]">
                        <MapPin className="w-3 h-3 text-indigo-400 shrink-0 mt-0.5" />
                        <span>{campusAddress}</span>
                      </div>
                    </div>
                  </div>

                  {/* Card Back Bottom Disclaimer */}
                  <div className="p-3 bg-slate-950 border-t border-slate-800/80 flex flex-col items-center justify-center gap-1 text-[9px] text-slate-400 font-mono">
                    <BrandLogo theme="dark" className="h-4 w-auto opacity-75" />
                    <span>Property of UniSmart AI University • All Rights Reserved</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 3. Modal Footer Bar */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between text-xs text-slate-400 shrink-0 no-print">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Digital Signature Verified by Examination & Registrar Directorate</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium transition-colors cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}
