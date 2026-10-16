import { useState } from 'react';
import { useAuthStore } from '../../store/auth.store';
import {
  Calendar,
  Clock,
  MapPin,
  ClipboardCheck,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Sparkles,
  FileText,
  Users,
  Award,
} from 'lucide-react';
import { toast } from 'sonner';

export default function TeacherDashboard() {
  const { user } = useAuthStore();

  // Interactive Live Attendance Demo State
  const [students, setStudents] = useState([
    { id: 1, rollNo: 'BSCS-F22-001', name: 'Adeel Ahmad', status: 'present' },
    { id: 2, rollNo: 'BSCS-F22-002', name: 'Fatima Zahra', status: 'present' },
    { id: 3, rollNo: 'BSCS-F22-003', name: 'Bilal Hassan', status: 'late' },
  ]);

  const toggleStatus = (id, newStatus) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status: newStatus } : s))
    );
  };

  const handleSaveAttendance = () => {
    toast.success('Attendance recorded and synced to PostgreSQL attendance_records table!');
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Faculty Cockpit — <span className="text-gradient-primary">Prof. {user?.lastName || 'Mahmood'}</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Department of Computer Science • Active Academic Session: Fall 2026
          </p>
        </div>

        <button
          onClick={() => toast.info("Opening AI Question Generator with Bloom's Taxonomy...")}
          className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-xs font-semibold shadow-md shadow-purple-500/20 hover:opacity-95 flex items-center gap-1.5 transition-all cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>AI Question Generator</span>
        </button>
      </div>

      {/* Top 3 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bento-card p-5 space-y-2">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase">Assigned Sections</span>
            <Users className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-extrabold">2 Sections</div>
          <p className="text-xs text-muted-foreground">BSCS-5A & BSCS-5B (65 Students Total)</p>
        </div>

        <div className="bento-card p-5 space-y-2">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase">Today's Schedule</span>
            <Clock className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-extrabold">2 Lectures</div>
          <p className="text-xs text-muted-foreground">CS-301 Data Structures & Algorithms</p>
        </div>

        <div className="bento-card p-5 space-y-2">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase">Grading Queue</span>
            <Award className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-extrabold">3 Submissions</div>
          <p className="text-xs text-emerald-500 font-medium">Assignment #2 Graph Traversal</p>
        </div>
      </div>

      {/* Main Grid: Today's Schedule & Interactive Attendance Sheet */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left (5 cols): Today's Lectures */}
        <div className="lg:col-span-5 bento-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base">Today's Classes</h3>
            <span className="text-xs text-muted-foreground font-mono">Room 302, CS Block</span>
          </div>

          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-primary/10 border border-primary/20 space-y-1">
              <div className="flex items-center justify-between text-xs font-semibold text-primary">
                <span>CS-301: Data Structures</span>
                <span className="px-2 py-0.5 rounded-full bg-primary/20 font-mono">10:00 - 11:30 AM</span>
              </div>
              <p className="text-xs text-muted-foreground">Section BSCS-5A • Lab 302</p>
            </div>

            <div className="p-3.5 rounded-xl bg-card border border-border space-y-1">
              <div className="flex items-center justify-between text-xs font-semibold text-foreground">
                <span>CS-302: Database Systems</span>
                <span className="px-2 py-0.5 rounded-full bg-muted font-mono">01:00 - 02:30 PM</span>
              </div>
              <p className="text-xs text-muted-foreground">Section BSCS-5B • Lecture Hall 1</p>
            </div>
          </div>
        </div>

        {/* Right (7 cols): Interactive Live Attendance Marker */}
        <div className="lg:col-span-7 bento-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-base">1-Click Fast Attendance Marking</h3>
              <p className="text-xs text-muted-foreground">CS-301 Section 5A • Lecture #14</p>
            </div>
            <button
              onClick={handleSaveAttendance}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Commit Attendance
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-border/60 text-muted-foreground">
                <tr>
                  <th className="py-2.5 px-3">Roll No</th>
                  <th className="py-2.5 px-3">Student Name</th>
                  <th className="py-2.5 px-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 font-medium">
                {students.map((student) => (
                  <tr key={student.id} className="hover:bg-muted/30 transition-colors">
                    <td className="py-2.5 px-3 font-mono">{student.rollNo}</td>
                    <td className="py-2.5 px-3 font-semibold">{student.name}</td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => toggleStatus(student.id, 'present')}
                          className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                            student.status === 'present'
                              ? 'bg-emerald-500 text-white shadow-sm'
                              : 'bg-muted text-muted-foreground hover:bg-muted/80'
                          }`}
                        >
                          Present
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleStatus(student.id, 'late')}
                          className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                            student.status === 'late'
                              ? 'bg-amber-500 text-white shadow-sm'
                              : 'bg-muted text-muted-foreground hover:bg-muted/80'
                          }`}
                        >
                          Late
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleStatus(student.id, 'absent')}
                          className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                            student.status === 'absent'
                              ? 'bg-rose-500 text-white shadow-sm'
                              : 'bg-muted text-muted-foreground hover:bg-muted/80'
                          }`}
                        >
                          Absent
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
