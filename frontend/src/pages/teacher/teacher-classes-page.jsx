import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  MapPin,
  BookOpen,
  Users,
  GraduationCap,
  ClipboardCheck,
  Award,
  ChevronRight,
  Sparkles,
  Loader2,
  Building2,
  Eye,
  Search,
  X,
  Printer,
  CheckCircle2,
} from 'lucide-react';

const DAYS_OF_WEEK = [
  { id: 'monday', label: 'Monday' },
  { id: 'tuesday', label: 'Tuesday' },
  { id: 'wednesday', label: 'Wednesday' },
  { id: 'thursday', label: 'Thursday' },
  { id: 'friday', label: 'Friday' },
];

export default function TeacherClassesPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [activeDay, setActiveDay] = useState('all');
  const [rosterSection, setRosterSection] = useState(null);
  const [rosterSearch, setRosterSearch] = useState('');

  // 1. Fetch Teacher Profile
  const { data: teacherProfile } = useQuery({
    queryKey: ['teacher-me'],
    queryFn: async () => {
      try {
        const res = await api.get('/teachers/me');
        return res.data?.data || res.data || res || {};
      } catch (err) {
        return { id: 61, departmentName: 'Computer Science', employeeId: 'EMP-CS-101' };
      }
    },
  });

  const teacherId = teacherProfile?.id || 61;

  // 2. Fetch Teacher's Assigned Sections
  const { data: sectionsData, isLoading: isLoadingSections } = useQuery({
    queryKey: ['teacher-sections', teacherId],
    queryFn: async () => {
      const res = await api.get(`/teachers/${teacherId}/sections`);
      const list = res.data?.data || res.data || res;
      return Array.isArray(list) ? list : [];
    },
    enabled: Boolean(teacherId),
  });

  // 3. Fetch Teacher's Timetable Slots
  const { data: timetableSlotsData, isLoading: isLoadingTimetable } = useQuery({
    queryKey: ['teacher-timetable', teacherId],
    queryFn: async () => {
      const res = await api.get(`/timetable?teacherId=${teacherId}`);
      const list = res.data?.data || res.data || res;
      return Array.isArray(list) ? list : [];
    },
    enabled: Boolean(teacherId),
  });

  // 4. Fetch Enrolled Students for Selected Roster Section Modal
  const { data: rosterStudentsData = [], isLoading: isLoadingRoster } = useQuery({
    queryKey: ['section-roster-modal', rosterSection?.id || rosterSection?.sectionId],
    queryFn: async () => {
      const secId = rosterSection?.id || rosterSection?.sectionId;
      if (!secId) return [];
      const res = await api.get(`/enrollments?sectionId=${secId}&status=enrolled`);
      const list = res.data?.data || res.data || res;
      return Array.isArray(list) ? list : [];
    },
    enabled: Boolean(rosterSection?.id || rosterSection?.sectionId),
  });

  const sections = Array.isArray(sectionsData) ? sectionsData : [];
  const slots = Array.isArray(timetableSlotsData) ? timetableSlotsData : [];
  const rosterStudents = Array.isArray(rosterStudentsData) ? rosterStudentsData : [];

  const formatTime = (timeStr) => {
    if (!timeStr) return '';
    const parts = timeStr.split(':');
    const hours = parseInt(parts[0], 10);
    const minutes = parts[1] || '00';
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const hour12 = hours % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
  };

  const filteredSlots = slots.filter((s) => {
    if (activeDay !== 'all' && s.dayOfWeek?.toLowerCase() !== activeDay.toLowerCase()) return false;
    return true;
  });

  const filteredRoster = rosterStudents.filter((stu) => {
    if (!rosterSearch.trim()) return true;
    const q = rosterSearch.toLowerCase();
    const name = (stu.studentName || `${stu.firstName || ''} ${stu.lastName || ''}`).toLowerCase();
    const roll = (stu.rollNumber || stu.roll_number || stu.studentRollNumber || '').toLowerCase();
    const email = (stu.email || stu.studentEmail || '').toLowerCase();
    return name.includes(q) || roll.includes(q) || email.includes(q);
  });

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20">
              Academic Load
            </span>
            <span className="text-xs text-muted-foreground">
              Fall 2026 Semester • Department of Computer Science
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            My Classes & Lecture Schedule
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Overview of your assigned sections, enrolled student rosters, and weekly timetable slots.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => navigate('/teacher/attendance')}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-blue-500/20 transition-all cursor-pointer"
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>Launch Live Attendance</span>
          </button>
        </div>
      </div>

      {/* Sections Cards Grid */}
      <div>
        <h2 className="text-base font-bold text-foreground mb-3 flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-primary" />
          <span>Assigned Sections & Course Cohorts ({sections.length})</span>
        </h2>

        {isLoadingSections ? (
          <div className="glass-card rounded-2xl p-8 flex items-center justify-center gap-2 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
            <span className="text-xs">Loading course sections from PostgreSQL...</span>
          </div>
        ) : sections.length === 0 ? (
          <div className="glass-card rounded-2xl p-8 text-center text-xs text-muted-foreground">
            No sections currently assigned to your faculty profile for this semester.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sections.map((sec) => {
              const enrolled = sec.enrolledStudentsCount ?? sec.enrolledCount ?? sec.currentEnrollment ?? 0;
              const cap = sec.maxCapacity ?? sec.capacity ?? 40;
              const percent = Math.min(100, Math.round((enrolled / cap) * 100));

              return (
                <div
                  key={sec.id || sec.sectionId}
                  className="glass-card p-5 rounded-2xl space-y-4 hover:border-primary/40 transition-all relative overflow-hidden group flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="text-xs font-bold text-primary tracking-wide">
                          {sec.courseCode}
                        </span>
                        <h3 className="font-bold text-base text-foreground mt-0.5 line-clamp-1">
                          {sec.courseTitle}
                        </h3>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-blue-500/10 text-blue-500 border border-blue-500/20">
                        Sec {sec.sectionName}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs py-2 border-y border-border/60">
                      <div>
                        <span className="text-muted-foreground block text-[11px]">Enrolled Students</span>
                        <span className="font-bold text-foreground flex items-center gap-1 mt-0.5">
                          <Users className="w-3.5 h-3.5 text-blue-500" />
                          {enrolled} / {cap} ({percent}%)
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block text-[11px]">Credit Hours</span>
                        <span className="font-bold text-foreground flex items-center gap-1 mt-0.5">
                          <GraduationCap className="w-3.5 h-3.5 text-purple-500" />
                          {sec.creditHours || 3} Credit Hrs
                        </span>
                      </div>
                    </div>

                    {/* Progress Bar for Class Capacity */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>Enrollment Density</span>
                        <span className="font-mono">{percent}% filled</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Actions Deck */}
                  <div className="space-y-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setRosterSection(sec)}
                      className="w-full py-2 rounded-xl bg-muted/70 hover:bg-muted text-foreground text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer border border-border/80 hover:border-primary/40"
                    >
                      <Eye className="w-3.5 h-3.5 text-blue-400" />
                      <span>View Enrolled Student Roster ({enrolled})</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => navigate('/teacher/attendance')}
                        className="flex-1 py-2 rounded-xl bg-primary/10 hover:bg-primary text-primary hover:text-primary-foreground text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                      >
                        <ClipboardCheck className="w-3.5 h-3.5" />
                        <span>Attendance</span>
                      </button>
                      <button
                        onClick={() => navigate('/teacher/assessments')}
                        className="flex-1 py-2 rounded-xl bg-purple-500/10 hover:bg-purple-600 text-purple-400 hover:text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                      >
                        <Award className="w-3.5 h-3.5" />
                        <span>Assignments</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Weekly Schedule Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            <span>Weekly Teaching Timetable ({slots.length} Lectures)</span>
          </h2>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            <button
              onClick={() => setActiveDay('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                activeDay === 'all'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-card border border-border text-muted-foreground hover:text-foreground'
              }`}
            >
              All Days ({slots.length})
            </button>
            {DAYS_OF_WEEK.map((d) => {
              const dayCount = slots.filter((s) => s.dayOfWeek?.toLowerCase() === d.id.toLowerCase()).length;
              return (
                <button
                  key={d.id}
                  onClick={() => setActiveDay(d.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    activeDay === d.id
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-card border border-border text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {d.label} {dayCount > 0 ? `(${dayCount})` : ''}
                </button>
              );
            })}
          </div>
        </div>

        {isLoadingTimetable ? (
          <div className="glass-card rounded-2xl p-8 flex items-center justify-center gap-2 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
            <span className="text-xs">Loading lecture slots...</span>
          </div>
        ) : filteredSlots.length === 0 ? (
          <div className="glass-card rounded-2xl p-8 text-center text-xs text-muted-foreground">
            No lecture slots scheduled for this day filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSlots.map((slot) => (
              <div
                key={slot.id}
                className="glass-card p-4 rounded-2xl border border-border/80 space-y-3 hover:border-primary/40 transition-all"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold font-mono px-2.5 py-1 rounded-lg bg-blue-500/10 text-blue-500 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                  </span>
                  <span className="text-xs font-semibold capitalize text-foreground px-2 py-0.5 rounded-md bg-muted">
                    {slot.dayOfWeek}
                  </span>
                </div>

                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-primary">{slot.courseCode}</span>
                    <span className="text-xs text-muted-foreground">•</span>
                    <span className="text-xs font-semibold px-1.5 py-0.2 rounded bg-purple-500/10 text-purple-400">
                      Sec {slot.sectionName}
                    </span>
                  </div>
                  <h4 className="font-bold text-sm text-foreground mt-0.5 line-clamp-1">
                    {slot.courseTitle}
                  </h4>
                </div>

                <div className="pt-2 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground">
                  <div className="flex items-center gap-1 text-emerald-500 font-medium">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{slot.roomNumber || 'Room TBA'}</span>
                  </div>
                  <span>{slot.building || 'CS Academic Block'}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Interactive Enrolled Student Roster Modal */}
      {rosterSection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-4xl shadow-2xl p-6 relative max-h-[85vh] flex flex-col text-slate-900 dark:text-slate-100">
            <button
              onClick={() => setRosterSection(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Header */}
            <div className="pb-4 border-b border-border">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20">
                  {rosterSection.courseCode} • Section {rosterSection.sectionName}
                </span>
                <span className="text-xs text-muted-foreground">
                  {rosterSection.sessionName || 'Fall 2026'}
                </span>
              </div>
              <h2 className="text-xl font-bold text-foreground">
                Class Roster: {rosterSection.courseTitle}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Official enrolled students list synced directly from university registrar database.
              </p>
            </div>

            {/* Filter and Search Bar */}
            <div className="my-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter student by name or roll number..."
                  value={rosterSearch}
                  onChange={(e) => setRosterSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground font-mono">
                  Showing {filteredRoster.length} of {rosterStudents.length} enrolled students
                </span>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-muted text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-muted-foreground" />
                  <span>Print Roster</span>
                </button>
              </div>
            </div>

            {/* Students Table */}
            <div className="flex-1 overflow-y-auto border border-border rounded-xl">
              {isLoadingRoster ? (
                <div className="p-12 text-center text-xs text-muted-foreground flex flex-col items-center justify-center gap-2">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  <span>Loading enrolled student records from PostgreSQL...</span>
                </div>
              ) : filteredRoster.length === 0 ? (
                <div className="p-12 text-center text-xs text-muted-foreground">
                  No enrolled students matched your search criteria.
                </div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/50 border-b border-border text-muted-foreground font-semibold uppercase tracking-wider text-[11px] sticky top-0 backdrop-blur-md">
                    <tr>
                      <th className="p-3">#</th>
                      <th className="p-3">Roll Number</th>
                      <th className="p-3">Student Name</th>
                      <th className="p-3">Email Address</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredRoster.map((stu, idx) => (
                      <tr key={stu.id || stu.studentId} className="hover:bg-muted/30 transition-colors">
                        <td className="p-3 font-mono text-muted-foreground">{idx + 1}</td>
                        <td className="p-3 font-mono font-bold text-foreground">
                          {stu.rollNumber || stu.roll_number || stu.studentRollNumber || 'N/A'}
                        </td>
                        <td className="p-3">
                          <div className="font-bold text-foreground">
                            {stu.studentName || `${stu.firstName || ''} ${stu.lastName || ''}`.trim() || 'Student'}
                          </div>
                        </td>
                        <td className="p-3 font-mono text-muted-foreground">
                          {stu.email || stu.studentEmail || 'N/A'}
                        </td>
                        <td className="p-3">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Enrolled</span>
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between pt-3 border-t border-border mt-3">
              <span className="text-xs text-muted-foreground">
                Class section capacity: {rosterSection.maxCapacity || rosterSection.capacity || 40} seats
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRosterSection(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold hover:bg-muted text-muted-foreground transition-colors cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRosterSection(null);
                    navigate('/teacher/attendance');
                  }}
                  className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold flex items-center gap-1.5 shadow-sm hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  <span>Conduct Roll Call for this Section</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
