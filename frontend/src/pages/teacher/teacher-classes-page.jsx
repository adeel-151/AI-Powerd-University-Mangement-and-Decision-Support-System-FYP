import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import { useNavigate } from 'react-router-dom';
import { printElementById } from '../../lib/print-document';
import { BrandLogo } from '../../components/common/brand-logo';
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

  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [selectedBatch, setSelectedBatch] = useState('all');
  const [selectedSemester, setSelectedSemester] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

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

  const availableDepartments = Array.from(new Set(sections.map((s) => s.departmentName).filter(Boolean)));
  const availableBatches = Array.from(new Set(sections.map((s) => s.batchYear).filter(Boolean))).sort();
  const availableSemesters = Array.from(new Set(sections.map((s) => s.semester).filter(Boolean))).sort((a, b) => a - b);

  const filteredSections = sections.filter((sec) => {
    if (selectedDepartment !== 'all' && sec.departmentName !== selectedDepartment) return false;
    if (selectedBatch !== 'all' && String(sec.batchYear) !== String(selectedBatch)) return false;
    if (selectedSemester !== 'all' && String(sec.semester) !== String(selectedSemester)) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const code = (sec.courseCode || '').toLowerCase();
      const title = (sec.courseTitle || '').toLowerCase();
      const secName = (sec.sectionName || '').toLowerCase();
      const dept = (sec.departmentName || '').toLowerCase();
      if (!code.includes(q) && !title.includes(q) && !secName.includes(q) && !dept.includes(q)) return false;
    }
    return true;
  });

  const hasActiveFilters = selectedDepartment !== 'all' || selectedBatch !== 'all' || selectedSemester !== 'all' || searchQuery.trim() !== '';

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
              Academic Load & Hierarchy
            </span>
            <span className="text-xs text-muted-foreground">
              {teacherProfile?.departmentName ? `Department of ${teacherProfile.departmentName}` : 'Academic Faculty Load'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            My Assigned Classes & Schedule
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Full academic hierarchy breakdown by Department, Batch, Semester, and Section.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => navigate('/teacher/attendance')}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#10A6A6] to-[#16345C] hover:opacity-95 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-teal-500/20 transition-all cursor-pointer"
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>Launch Live Attendance</span>
          </button>
        </div>
      </div>

      {/* Sections Filter & Hierarchy Navigator Deck */}
      <div className="glass-card p-4 rounded-2xl space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-primary" />
            <span className="text-sm font-bold text-foreground">
              Assigned Cohorts ({filteredSections.length} of {sections.length})
            </span>
          </div>

          {hasActiveFilters && (
            <button
              onClick={() => {
                setSelectedDepartment('all');
                setSelectedBatch('all');
                setSelectedSemester('all');
                setSearchQuery('');
              }}
              className="text-xs text-primary hover:underline font-semibold self-start md:self-auto cursor-pointer"
            >
              Reset All Filters
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {/* 1. Search */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search course code, title, section..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>

          {/* 2. Department Filter */}
          <div>
            <select
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl bg-background border border-border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
            >
              <option value="all">All Departments ({availableDepartments.length})</option>
              {availableDepartments.map((dept) => (
                <option key={dept} value={dept}>
                  Dept: {dept}
                </option>
              ))}
            </select>
          </div>

          {/* 3. Batch Filter */}
          <div>
            <select
              value={selectedBatch}
              onChange={(e) => setSelectedBatch(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl bg-background border border-border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
            >
              <option value="all">All Batches ({availableBatches.length})</option>
              {availableBatches.map((b) => (
                <option key={b} value={b}>
                  Batch {b}
                </option>
              ))}
            </select>
          </div>

          {/* 4. Semester Filter */}
          <div>
            <select
              value={selectedSemester}
              onChange={(e) => setSelectedSemester(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl bg-background border border-border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
            >
              <option value="all">All Semesters ({availableSemesters.length})</option>
              {availableSemesters.map((sem) => (
                <option key={sem} value={sem}>
                  Semester {sem}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Sections Cards Grid */}
      <div>
        {isLoadingSections ? (
          <div className="glass-card rounded-2xl p-8 flex items-center justify-center gap-2 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
            <span className="text-xs">Loading course sections with academic hierarchy...</span>
          </div>
        ) : filteredSections.length === 0 ? (
          <div className="glass-card rounded-2xl p-8 text-center text-xs text-muted-foreground">
            {sections.length === 0
              ? 'No sections currently assigned to your faculty profile for this semester.'
              : 'No sections match the selected Department, Batch, or Semester filters.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSections.map((sec) => {
              const enrolled = sec.enrolledStudentsCount ?? sec.enrolledCount ?? sec.currentEnrollment ?? 0;
              const cap = sec.maxCapacity ?? sec.capacity ?? 40;
              const percent = Math.min(100, Math.round((enrolled / cap) * 100));

              return (
                <div
                  key={sec.id || sec.sectionId}
                  className="glass-card p-5 rounded-2xl space-y-4 hover:border-primary/40 transition-all relative overflow-hidden group flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    {/* Academic Hierarchy Header Badges */}
                    <div className="flex flex-wrap items-center gap-1.5 pb-2.5 border-b border-border/60 text-[11px]">
                      {/* Department Badge */}
                      <span
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20"
                        title={`Department: ${sec.departmentName || 'Computer Science'}`}
                      >
                        <Building2 className="w-3 h-3" />
                        <span>{sec.departmentCode || sec.departmentName || 'CS'}</span>
                      </span>

                      <span className="text-muted-foreground/40 text-[10px]">›</span>

                      {/* Program & Batch Badge */}
                      <span
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20"
                        title={`Program & Batch`}
                      >
                        <span>{sec.programCode || 'BS'}</span>
                        <span className="opacity-50">·</span>
                        <span>Batch {sec.batchYear || '2026'}</span>
                      </span>

                      <span className="text-muted-foreground/40 text-[10px]">›</span>

                      {/* Semester Badge */}
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        <GraduationCap className="w-3 h-3" />
                        <span>Semester {sec.semester || 1}</span>
                      </span>

                      <span className="text-muted-foreground/40 text-[10px]">›</span>

                      {/* Section Badge */}
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-extrabold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                        <Users className="w-3 h-3" />
                        <span>Sec {sec.sectionName}</span>
                      </span>
                    </div>

                    {/* Course Code & Title */}
                    <div>
                      <span className="text-xs font-bold text-primary tracking-wide">
                        {sec.courseCode}
                      </span>
                      <h3 className="font-bold text-base text-foreground mt-0.5 line-clamp-1">
                        {sec.courseTitle}
                      </h3>
                      <p className="text-[11px] text-muted-foreground mt-0.5 flex items-center gap-1">
                        <span>{sec.departmentName || 'Computer Science'}</span>
                        <span>•</span>
                        <span>{sec.sessionName || 'Fall 2026'}</span>
                      </p>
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

                {/* Academic Hierarchy Strip for Timetable */}
                <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                  <span className="font-bold px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                    {slot.departmentCode || 'CS'}
                  </span>
                  <span className="font-medium px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                    Batch {slot.batchYear || '2026'}
                  </span>
                  <span className="font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                    Sem {slot.semester || 1}
                  </span>
                  <span className="font-extrabold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                    Sec {slot.sectionName}
                  </span>
                </div>

                <div>
                  <span className="text-xs font-bold text-primary">{slot.courseCode}</span>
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
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-4xl shadow-2xl p-6 relative max-h-[85vh] flex flex-col text-slate-900">
            <button
              onClick={() => setRosterSection(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Header with Full Academic Hierarchy */}
            <div className="pb-4 border-b border-slate-200 space-y-2">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                  {rosterSection.departmentName || 'Computer Science'} ({rosterSection.departmentCode || 'CS'})
                </span>
                <span className="text-slate-400">›</span>
                <span className="font-semibold px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200">
                  {rosterSection.programCode || 'BSCS'} · Batch {rosterSection.batchYear || '2026'}
                </span>
                <span className="text-slate-400">›</span>
                <span className="font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Semester {rosterSection.semester || 1}
                </span>
                <span className="text-slate-400">›</span>
                <span className="font-extrabold px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200">
                  Section {rosterSection.sectionName}
                </span>
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                Class Roster: {rosterSection.courseCode} — {rosterSection.courseTitle}
              </h2>
              <p className="text-xs text-slate-500">
                Official enrolled students cohort synced directly from PostgreSQL database.
              </p>
            </div>

            {/* Filter and Search Bar */}
            <div className="my-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter student by name or roll number..."
                  value={rosterSearch}
                  onChange={(e) => setRosterSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-slate-800"
                />
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 font-mono">
                  Showing {filteredRoster.length} of {rosterStudents.length} enrolled students
                </span>
                <button
                  type="button"
                  onClick={() => printElementById('printable-class-roster-report', `Class_Roster_${rosterSection.sectionName}`)}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Roster</span>
                </button>
              </div>
            </div>

            {/* Students Table */}
            <div className="flex-1 overflow-y-auto border border-slate-200 rounded-xl bg-white">
              {isLoadingRoster ? (
                <div className="p-12 text-center text-xs text-slate-500 flex flex-col items-center justify-center gap-2">
                  <Loader2 className="w-6 h-6 animate-spin text-slate-900" />
                  <span>Loading enrolled student records from PostgreSQL...</span>
                </div>
              ) : filteredRoster.length === 0 ? (
                <div className="p-12 text-center text-xs text-slate-500">
                  No enrolled students matched your search criteria.
                </div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px] sticky top-0 backdrop-blur-md">
                    <tr>
                      <th className="p-3">#</th>
                      <th className="p-3">Roll Number</th>
                      <th className="p-3">Student Name</th>
                      <th className="p-3">Batch & Program</th>
                      <th className="p-3">Semester</th>
                      <th className="p-3">Email Address</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRoster.map((stu, idx) => (
                      <tr key={stu.id || stu.studentId} className="hover:bg-slate-50 transition-colors">
                        <td className="p-3 font-mono text-slate-500">{idx + 1}</td>
                        <td className="p-3 font-mono font-bold text-slate-900">
                          {stu.rollNumber || stu.roll_number || stu.studentRollNumber || 'N/A'}
                        </td>
                        <td className="p-3">
                          <div className="font-bold text-slate-900">
                            {stu.studentName || `${stu.firstName || ''} ${stu.lastName || ''}`.trim() || 'Student'}
                          </div>
                        </td>
                        <td className="p-3">
                          <span className="font-mono text-xs text-purple-700 font-semibold">
                            {stu.programCode || rosterSection.programCode || 'BSCS'} · Batch {stu.batchYear || rosterSection.batchYear || '2026'}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Sem {stu.currentSemester || stu.semester || rosterSection.semester || 1}
                          </span>
                        </td>
                        <td className="p-3 font-mono text-slate-500">
                          {stu.email || stu.studentEmail || 'N/A'}
                        </td>
                        <td className="p-3">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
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
            <div className="flex items-center justify-between pt-3 border-t border-slate-200 mt-3">
              <span className="text-xs text-slate-500">
                Class section capacity: {rosterSection.maxCapacity || rosterSection.capacity || 40} seats
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRosterSection(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRosterSection(null);
                    navigate('/teacher/attendance');
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-opacity cursor-pointer"
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  <span>Conduct Roll Call for this Section</span>
                </button>
              </div>
            </div>

            {/* Hidden Printable Class Roster for printElementById */}
            <div className="hidden">
              <div
                id="printable-class-roster-report"
                className="bg-white text-slate-900 p-8 space-y-6 font-sans select-text"
              >
                <div className="text-center pb-4 border-b-2 border-slate-300 space-y-1.5">
                  <div className="flex justify-center mb-1">
                    <BrandLogo theme="light" className="h-9 w-auto" />
                  </div>
                  <h2 className="text-base font-black uppercase tracking-wider text-slate-900">
                    UniSmart AI University Management System
                  </h2>
                  <p className="text-xs text-slate-600 font-bold uppercase tracking-widest">
                    Department of {rosterSection.departmentName || 'Academic Affairs'} • Official Class Enrollment Roster
                  </p>
                  <div className="flex items-center justify-center gap-3 text-[11px] text-slate-600 font-medium pt-1">
                    <span><strong>Course:</strong> {rosterSection.courseCode} — {rosterSection.courseTitle}</span>
                    <span>•</span>
                    <span><strong>Section:</strong> {rosterSection.sectionName}</span>
                    <span>•</span>
                    <span><strong>Semester:</strong> {rosterSection.semester || 1}</span>
                    <span>•</span>
                    <span><strong>Enrolled:</strong> {rosterStudents.length} Students</span>
                  </div>
                </div>

                <table className="w-full text-left text-xs border border-slate-300 border-collapse">
                  <thead className="bg-slate-100 border-b border-slate-300 text-slate-700 font-bold uppercase text-[10px]">
                    <tr>
                      <th className="p-2 border-r border-slate-300 text-center w-10">#</th>
                      <th className="p-2 border-r border-slate-300">Roll Number</th>
                      <th className="p-2 border-r border-slate-300">Student Name</th>
                      <th className="p-2 border-r border-slate-300">Program / Batch</th>
                      <th className="p-2 border-r border-slate-300">Email Address</th>
                      <th className="p-2 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {rosterStudents.map((stu, idx) => (
                      <tr key={stu.id || idx} className="hover:bg-slate-50">
                        <td className="p-2 border-r border-slate-200 text-center font-mono">{idx + 1}</td>
                        <td className="p-2 border-r border-slate-200 font-mono font-bold">{stu.rollNumber || stu.roll_number || stu.studentRollNumber}</td>
                        <td className="p-2 border-r border-slate-200 font-medium">{stu.studentName || `${stu.firstName || ''} ${stu.lastName || ''}`.trim()}</td>
                        <td className="p-2 border-r border-slate-200 font-mono">{stu.programCode || rosterSection.programCode || 'BSCS'} · {stu.batchYear || rosterSection.batchYear}</td>
                        <td className="p-2 border-r border-slate-200 font-mono text-[11px]">{stu.email || stu.studentEmail}</td>
                        <td className="p-2 text-center font-bold text-emerald-700 text-[10px]">ENROLLED</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="pt-8 flex justify-between text-xs text-slate-600 border-t border-slate-200">
                  <div className="text-center">
                    <div className="w-40 border-b border-slate-400 mb-1"></div>
                    <span>Course Instructor</span>
                  </div>
                  <div className="text-center">
                    <div className="w-40 border-b border-slate-400 mb-1"></div>
                    <span>Academic Coordinator</span>
                  </div>
                  <div className="text-center">
                    <div className="w-40 border-b border-slate-400 mb-1"></div>
                    <span>Registrar Office</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
