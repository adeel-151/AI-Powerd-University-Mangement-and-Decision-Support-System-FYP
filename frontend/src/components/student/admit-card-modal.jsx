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
import { printElementById } from '../../lib/print-document';
import { BrandLogo, BrandIcon } from '../common/brand-logo';

export default function AdmitCardModal({ isOpen, onClose, student }) {
  if (!isOpen) return null;

  const defaultSchedule = [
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

  const examSchedule = Array.isArray(student?.enrolledCourses) && student.enrolledCourses.length > 0
    ? student.enrolledCourses.map((c, idx) => ({
        code: c.courseCode || c.code || `CS-${300 + idx}`,
        title: c.courseTitle || c.title || c.courseName || 'Course Paper',
        date: ['10-NOV-2026', '13-NOV-2026', '17-NOV-2026', '20-NOV-2026', '24-NOV-2026'][idx % 5],
        day: ['Monday', 'Thursday', 'Tuesday', 'Friday', 'Tuesday'][idx % 5],
        time: idx % 2 === 0 ? '09:00 AM - 12:00 PM' : '01:30 PM - 04:30 PM',
        hall: idx % 2 === 0 ? 'Examination Hall A' : 'Examination Hall B',
        seat: `Seat ${(idx + 1) * 14}`,
      }))
    : defaultSchedule;

  const handlePrint = () => {
    printElementById('printable-admit-card-slip', 'UniSmart_AI_Admit_Card_Fall_2026');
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
            <div className="w-10 h-10 rounded-2xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center p-2 shadow-xs">
              <BrandIcon theme="light" className="w-full h-full block dark:hidden" />
              <BrandIcon theme="dark" className="w-full h-full hidden dark:block" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-lg text-slate-900 dark:text-white tracking-tight">
                  Official Examination Admit Card
                </h3>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border border-emerald-500/20">
                  <ShieldCheck className="w-3 h-3" />
                  Verified Roll No Slip
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Fall 2026 End-Semester Examinations • Office of the Controller of Examinations
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-end sm:self-auto">
            <button
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#10A6A6] to-[#16345C] hover:opacity-95 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-teal-500/25 transition-all cursor-pointer active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>Print Slip</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer border border-slate-200 dark:border-slate-700/60"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 2. Document Paper Canvas (Clean Crisp Solid White Background!) */}
        <div className="p-4 sm:p-6 bg-slate-100/80 dark:bg-slate-950 overflow-y-auto">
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
                    {student?.rollNumber || 'BSCS-F22-001'}
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-semibold">Registration No:</span>
                  <span className="font-mono font-bold text-slate-900 text-sm">
                    {student?.registrationNo || student?.registrationNumber || '2022-USAI-00142'}
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-semibold">Candidate Name:</span>
                  <span className="font-bold text-slate-900 text-sm">
                    {student?.fullName || 'Adeel Ahmad'}
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-semibold">Degree Program:</span>
                  <span className="font-semibold text-slate-800">{student?.programName || 'BS Computer Science'}</span>
                </div>

                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-semibold">Current Semester:</span>
                  <span className="font-semibold text-slate-800">
                    {student?.currentSemester ? `Semester ${student.currentSemester} (Regular)` : 'Semester 5 (Regular)'}
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-semibold">Exam Clearance:</span>
                  {student?.attendancePercentage !== undefined ? (
                    <span className={`inline-flex items-center gap-1 font-bold text-[11px] ${
                      Number(student.attendancePercentage) >= 75 ? 'text-emerald-700' : 'text-amber-700'
                    }`}>
                      <CheckCircle2 className={`w-3.5 h-3.5 ${
                        Number(student.attendancePercentage) >= 75 ? 'text-emerald-600' : 'text-amber-600'
                      }`} /> {student.attendancePercentage}% ({Number(student.attendancePercentage) >= 75 ? 'Approved' : 'Warning'})
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-bold text-[11px]">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> 91.4% (Approved)
                    </span>
                  )}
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
                  SECURE QR ID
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
                  Total Papers: {examSchedule.length}
                </span>
              </div>

              <div className="rounded-xl border border-slate-300 overflow-hidden bg-white">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-100 border-b border-slate-300 text-slate-700 font-bold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="p-3 border-r border-slate-200">Course Code & Title</th>
                      <th className="p-3 border-r border-slate-200">Exam Date & Day</th>
                      <th className="p-3 border-r border-slate-200">Time Interval</th>
                      <th className="p-3 border-r border-slate-200">Seating Venue</th>
                      <th className="p-3 text-center">Invigilator Stamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {examSchedule.map((ex, i) => (
                      <tr key={i} className="hover:bg-slate-50 transition-colors">
                        <td className="p-3 border-r border-slate-200">
                          <span className="font-mono font-bold text-blue-700 mr-1.5">
                            {ex.code}
                          </span>
                          <span className="font-semibold text-slate-900">{ex.title}</span>
                        </td>
                        <td className="p-3 border-r border-slate-200">
                          <div className="font-bold text-slate-900">{ex.date}</div>
                          <div className="text-[11px] text-slate-600">{ex.day}</div>
                        </td>
                        <td className="p-3 font-mono text-slate-700 border-r border-slate-200 font-medium">
                          {ex.time}
                        </td>
                        <td className="p-3 border-r border-slate-200">
                          <div className="font-bold text-slate-900">{ex.hall}</div>
                          <div className="text-[11px] text-emerald-700 font-bold">{ex.seat}</div>
                        </td>
                        <td className="p-3 text-center text-slate-400 font-mono text-xs">
                          [ Sign & Stamp ]
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Statutory Examination Hall Code of Conduct */}
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs space-y-1.5 text-amber-950">
              <div className="flex items-center gap-2 font-bold text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-700" />
                <span>Statutory Instructions for the Candidate:</span>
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
      </div>
    </div>
  );
}
