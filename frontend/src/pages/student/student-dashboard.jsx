import { useState } from 'react';
import { useAuthStore } from '../../store/auth.store';
import {
  GraduationCap,
  Award,
  ClipboardCheck,
  Calendar,
  BookOpen,
  FileDown,
  Sparkles,
  CheckCircle,
  QrCode,
} from 'lucide-react';
import { toast } from 'sonner';
import FeeChallanModal from '../../components/student/fee-challan-modal';
import AdmitCardModal from '../../components/student/admit-card-modal';

export default function StudentDashboard() {
  const { user } = useAuthStore();
  const [isChallanModalOpen, setIsChallanModalOpen] = useState(false);
  const [isAdmitCardModalOpen, setIsAdmitCardModalOpen] = useState(false);

  const studentInfo = {
    rollNumber: 'BSCS-F22-001',
    fullName: `${user?.firstName || 'Adeel'} ${user?.lastName || 'Ahmad'}`,
  };

  return (
    <div className="space-y-6">
      {/* Student Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Academic Portal — <span className="text-gradient-primary">{user?.firstName || 'Adeel'} {user?.lastName || 'Ahmad'}</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Roll No: BSCS-F22-001 • Program: BS Computer Science (Semester 5)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsChallanModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-card border border-border text-xs font-semibold hover:border-primary/40 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5 text-muted-foreground" />
            <span>Fee Challan (3-Copy)</span>
          </button>
          <button
            onClick={() => setIsAdmitCardModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-md shadow-primary/20 hover:opacity-95 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>Examination Admit Card</span>
          </button>
        </div>
      </div>

      {/* Top 3 Student Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* CGPA */}
        <div className="bento-card p-5 space-y-2">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase">Cumulative GPA</span>
            <Award className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-3xl font-extrabold tracking-tight text-foreground">3.75 <span className="text-xs font-normal text-muted-foreground">/ 4.00</span></div>
          <p className="text-xs text-emerald-500 font-medium">Dean's Honor List Recognition</p>
        </div>

        {/* Attendance */}
        <div className="bento-card p-5 space-y-2">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase">Semester Attendance</span>
            <ClipboardCheck className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-3xl font-extrabold tracking-tight text-foreground">91.4%</div>
          <div className="flex items-center gap-1 text-xs text-emerald-500 font-medium">
            <CheckCircle className="w-3.5 h-3.5" />
            <span>Eligible for Final Exams (&gt;75%)</span>
          </div>
        </div>

        {/* Registered Courses */}
        <div className="bento-card p-5 space-y-2">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase">Current Load</span>
            <BookOpen className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-3xl font-extrabold tracking-tight text-foreground">5 Courses</div>
          <p className="text-xs text-muted-foreground">17 Credit Hours Registered</p>
        </div>
      </div>

      {/* Courses & Lectures Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Enrolled Courses */}
        <div className="lg:col-span-8 bento-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base">Enrolled Courses (Fall 2026)</h3>
            <span className="text-xs text-muted-foreground font-mono">BSCS-5A</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-card border border-border/80 space-y-1 hover:border-primary/40 transition-colors">
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 font-mono">
                CS-301 • 3 CR
              </span>
              <h4 className="text-sm font-semibold pt-1">Data Structures & Algorithms</h4>
              <p className="text-xs text-muted-foreground">Instructor: Dr. Tariq Mahmood</p>
            </div>

            <div className="p-3.5 rounded-xl bg-card border border-border/80 space-y-1 hover:border-primary/40 transition-colors">
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-400 font-mono">
                CS-302 • 4 CR
              </span>
              <h4 className="text-sm font-semibold pt-1">Database Systems & SQL</h4>
              <p className="text-xs text-muted-foreground">Instructor: Dr. Ayesha Khan</p>
            </div>

            <div className="p-3.5 rounded-xl bg-card border border-border/80 space-y-1 hover:border-primary/40 transition-colors">
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-mono">
                CS-303 • 3 CR
              </span>
              <h4 className="text-sm font-semibold pt-1">Artificial Intelligence</h4>
              <p className="text-xs text-muted-foreground">Instructor: Dr. Ayesha Khan</p>
            </div>

            <div className="p-3.5 rounded-xl bg-card border border-border/80 space-y-1 hover:border-primary/40 transition-colors">
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 font-mono">
                SE-301 • 3 CR
              </span>
              <h4 className="text-sm font-semibold pt-1">Software Engineering Practice</h4>
              <p className="text-xs text-muted-foreground">Instructor: Dr. Tariq Mahmood</p>
            </div>
          </div>
        </div>

        {/* Today's Classes */}
        <div className="lg:col-span-4 bento-card p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            <h3 className="font-bold text-sm">Today's Class Schedule</h3>
          </div>

          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-primary/10 border border-primary/20 space-y-1">
              <span className="text-[10px] font-bold text-primary uppercase">Current Lecture</span>
              <h4 className="text-xs font-bold text-foreground">Data Structures Lab</h4>
              <p className="text-xs text-muted-foreground font-mono">10:00 - 11:30 AM • Lab 302</p>
            </div>

            <div className="p-3 rounded-xl bg-card border border-border space-y-1">
              <span className="text-[10px] font-bold text-muted-foreground uppercase">Next Up</span>
              <h4 className="text-xs font-bold text-foreground">Database Systems</h4>
              <p className="text-xs text-muted-foreground font-mono">01:00 - 02:30 PM • Hall 1</p>
            </div>
          </div>
        </div>
      </div>

      {/* Printable Bank-Grade Fee Challan Modal */}
      <FeeChallanModal
        isOpen={isChallanModalOpen}
        onClose={() => setIsChallanModalOpen(false)}
        student={studentInfo}
      />

      {/* Official Examination Admit Card Modal */}
      <AdmitCardModal
        isOpen={isAdmitCardModalOpen}
        onClose={() => setIsAdmitCardModalOpen(false)}
        student={studentInfo}
      />
    </div>
  );
}
