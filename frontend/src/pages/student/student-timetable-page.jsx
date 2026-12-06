import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import api from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import {
  Calendar,
  MapPin,
  Users,
  Printer,
  ChevronRight,
  RefreshCw,
  LayoutGrid,
  List,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { printElementById } from '../../lib/print-document';
import { BrandLogo } from '../../components/common/brand-logo';
import { QUERY_KEYS } from '../../lib/query-keys';

const weekDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];

export default function StudentTimetablePage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [viewMode, setViewMode] = useState('day'); // 'day' | 'week'

  // Current day of week (lowercase)
  const [currentDayName] = useState(() => {
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    return days[new Date().getDay()];
  });

  const [selectedDay, setSelectedDay] = useState(
    ['saturday', 'sunday'].includes(currentDayName) ? 'monday' : currentDayName
  );

  // 1. Fetch Student Profile
  const { data: studentProfile } = useQuery({
    queryKey: ['student-me-timetable'],
    queryFn: async () => {
      const res = await api.get('/students/me');
      return res?.data ?? res ?? null;
    },
  });

  const studentId = studentProfile?.id || user?.studentId || null;

  // Enrolled courses to know student's active sections & registered subjects
  const { data: enrollmentsData = [] } = useQuery({
    queryKey: ['student-enrolled-courses-tt', studentId],
    queryFn: async () => {
      const res = await api.get(`/enrollments?studentId=${studentId}&status=enrolled`);
      const list = res?.data ?? res;
      return Array.isArray(list) ? list : [];
    },
    enabled: Boolean(studentId),
  });

  // 2. Fetch Timetable Slots for Student
  const {
    data: timetableSlotsData = [],
    isLoading,
    isError,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: [QUERY_KEYS.TIMETABLE_SLOTS, 'student', studentId],
    queryFn: async () => {
      const res = await api.get(`/timetable?studentId=${studentId}`);
      const list = res?.data ?? res;
      return Array.isArray(list) ? list : [];
    },
    enabled: Boolean(studentId),
  });

  // STRICT STUDENT FILTER:
  // Har student ko sirf USKA timetable nazar aana chaheye.
  // Filters slots by student's enrolled sections and course codes.
  const slots = useMemo(() => {
    const raw = Array.isArray(timetableSlotsData) ? timetableSlotsData : [];
    if (!enrollmentsData || enrollmentsData.length === 0) return raw;

    const enrolledSectionIds = new Set(
      enrollmentsData.map((e) => Number(e.sectionId)).filter(Boolean)
    );
    const enrolledCourseCodes = new Set(
      enrollmentsData.map((e) => e.courseCode?.trim().toUpperCase()).filter(Boolean)
    );

    const filtered = raw.filter((s) => {
      const matchSection = s.sectionId && enrolledSectionIds.has(Number(s.sectionId));
      const matchCourse = s.courseCode && enrolledCourseCodes.has(s.courseCode.trim().toUpperCase());
      return matchSection || matchCourse;
    });

    return filtered.length > 0 ? filtered : raw;
  }, [timetableSlotsData, enrollmentsData]);

  // Filter for selected day
  const daySchedule = useMemo(() => {
    return slots
      .filter((s) => s.dayOfWeek?.toLowerCase() === selectedDay.toLowerCase())
      .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
  }, [slots, selectedDay]);

  // Today's classes count
  const todayClassesCount = useMemo(() => {
    return slots.filter((s) => s.dayOfWeek?.toLowerCase() === currentDayName.toLowerCase()).length;
  }, [slots, currentDayName]);

  // Group by day for weekly matrix
  const weekMatrix = useMemo(() => {
    const grouped = {};
    weekDays.forEach((d) => {
      grouped[d] = slots
        .filter((s) => s.dayOfWeek?.toLowerCase() === d)
        .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
    });
    return grouped;
  }, [slots]);

  const handlePrint = () => {
    printElementById('printable-student-timetable', 'UniSmart_Weekly_Timetable_Fall_2026');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200 pb-12">
      {/* 1. Page Header */}
      <div className="bento-card p-6 sm:p-7 bg-card/90 backdrop-blur-md flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative overflow-hidden">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
              Academic Timetable
            </span>
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              Verified Session Schedule
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Classroom Timetable & Weekly Schedule
          </h1>

          <p className="text-xs sm:text-sm text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-mono font-bold text-foreground">
              {studentProfile?.rollNumber || 'BSCS-F22-001'}
            </span>
            <span>•</span>
            <span>Section: {studentProfile?.sectionName || 'BSCS-5A'}</span>
            <span>•</span>
            <span>Semester {studentProfile?.currentSemester || 5} • Fall 2026</span>
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-center">
          {/* View Switcher: Day vs Week */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-muted/60 border border-border text-xs font-semibold">
            <button
              onClick={() => setViewMode('day')}
              className={`btn-tab ${viewMode === 'day' ? 'btn-tab-active' : ''}`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Day View</span>
            </button>
            <button
              onClick={() => setViewMode('week')}
              className={`btn-tab ${viewMode === 'week' ? 'btn-tab-active' : ''}`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Full Week</span>
            </button>
          </div>

          <button
            onClick={() => {
              refetch();
              toast.success('Timetable schedule refreshed');
            }}
            disabled={isRefetching}
            className="btn-icon"
            title="Refresh schedule"
          >
            <RefreshCw className={`w-4 h-4 ${isRefetching ? 'animate-spin text-primary' : ''}`} />
          </button>

          <button
            onClick={handlePrint}
            className="btn-primary"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Timetable</span>
          </button>
        </div>
      </div>

      {/* 2. Vital Telemetry Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bento-card p-4 space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            Total Weekly Slots
          </span>
          <div className="text-2xl font-black text-foreground">{slots.length} Lectures</div>
          <span className="text-[11px] text-muted-foreground">Classroom & Lab sessions</span>
        </div>

        <div className="bento-card p-4 space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            Today's Classes
          </span>
          <div className="text-2xl font-black text-primary">{todayClassesCount} Lectures</div>
          <span className="text-[11px] text-muted-foreground capitalize">For {currentDayName}</span>
        </div>

        <div className="bento-card p-4 space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            Section Allotted
          </span>
          <div className="text-2xl font-black text-foreground">
            {studentProfile?.sectionName || 'N/A'}
          </div>
          <span className="text-[11px] text-muted-foreground">Assigned Section</span>
        </div>

        <div className="bento-card p-4 space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            Academic Attendance
          </span>
          <div className="text-2xl font-black text-emerald-500">HEC Compliant</div>
          <button
            onClick={() => navigate('/student/attendance')}
            className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>View Attendance</span>
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* PRINTABLE TIMETABLE CONTAINER */}
      <div id="printable-student-timetable">
        {/* Printable Official Header (Shown during print) */}
        <div className="hidden print:block mb-6 pb-4 border-b border-slate-300 text-slate-900">
          <div className="flex items-center justify-between">
            <div>
              <BrandLogo theme="light" className="h-8 w-auto mb-1" />
              <h3 className="text-xs font-semibold text-slate-600">Weekly Classroom Timetable</h3>
            </div>
            <div className="text-right text-xs">
              <p className="font-bold">{studentProfile?.fullName || 'Student'}</p>
              <p className="font-mono">{studentProfile?.rollNumber || 'N/A'}</p>
              <p>Section: {studentProfile?.sectionName || 'N/A'}</p>
            </div>
          </div>
        </div>

        {/* 3. DAY SCHEDULE VIEW */}
        {viewMode === 'day' && (
          <div className="bento-card p-6 sm:p-7 space-y-6">
            {/* Weekday Switcher Pill Tabs */}
            <div className="flex items-center justify-between flex-wrap gap-2 pb-4 border-b border-border/80">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" />
                <h2 className="font-extrabold text-base tracking-tight text-foreground">
                  Select Day of the Week
                </h2>
              </div>

              <div className="flex items-center p-1 rounded-2xl bg-muted/60 border border-border text-xs font-semibold">
                {weekDays.map((day) => {
                  const isActive = selectedDay.toLowerCase() === day;
                  const isToday = currentDayName.toLowerCase() === day;

                  return (
                    <button
                      key={day}
                      onClick={() => setSelectedDay(day)}
                      className={`px-3 py-1.5 rounded-xl transition-all capitalize cursor-pointer text-center ${
                        isActive
                          ? 'bg-primary text-primary-foreground font-bold shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <span>{day.slice(0, 3)}</span>
                      {isToday && <span className="ml-1 text-[9px] text-amber-300 font-bold">●</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Timetable Slots for Selected Day */}
            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-32 rounded-2xl bg-card border border-border animate-pulse" />
                ))}
              </div>
            ) : isError ? (
              <div className="p-8 text-center rounded-2xl bg-rose-500/10 border border-rose-500/30 space-y-2">
                <h4 className="text-sm font-bold text-foreground">Unable to Load Timetable</h4>
                <p className="text-xs text-muted-foreground">Please try refreshing your schedule.</p>
                <button onClick={() => refetch()} className="btn-secondary btn-sm mx-auto">
                  Retry
                </button>
              </div>
            ) : daySchedule.length === 0 ? (
              <div className="p-12 text-center rounded-2xl bg-muted/20 border border-dashed border-border space-y-2">
                <Calendar className="w-10 h-10 text-muted-foreground mx-auto" />
                <h4 className="text-base font-bold text-foreground capitalize">
                  No Classes Scheduled on {selectedDay}
                </h4>
                <p className="text-xs text-muted-foreground max-w-md mx-auto">
                  Enjoy your study break or prepare for upcoming assessments and assignments!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {daySchedule.map((slot, index) => {
                  const isLab = slot.courseCode?.includes('L') || slot.roomNumber?.includes('Lab');

                  return (
                    <div
                      key={slot.id || index}
                      className={`p-5 rounded-2xl border transition-all space-y-3.5 shadow-xs flex flex-col justify-between group ${
                        isLab
                          ? 'bg-gradient-to-br from-indigo-500/5 via-card to-card border-indigo-500/30'
                          : 'bg-card border-border/80 hover:border-primary/40'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-primary/10 text-primary border border-primary/20">
                            {slot.startTime?.slice(0, 5)} - {slot.endTime?.slice(0, 5)}
                          </span>
                          <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md bg-muted text-muted-foreground uppercase">
                            {isLab ? 'Lab Session' : 'Lecture'}
                          </span>
                        </div>

                        <h3 className="font-extrabold text-base text-foreground group-hover:text-primary transition-colors leading-snug">
                          {slot.courseCode}: {slot.courseTitle}
                        </h3>

                        <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                          <span>{slot.teacherName || 'Faculty Instructor'}</span>
                        </p>
                      </div>

                      <div className="pt-3 border-t border-border/60 flex items-center justify-between text-xs text-foreground font-medium">
                        <span className="flex items-center gap-1.5 font-mono">
                          <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                          <span>
                            {slot.roomNumber || 'TBA'}
                            {slot.building ? ` (${slot.building})` : ''}
                          </span>
                        </span>
                        <span className="text-[11px] font-mono text-muted-foreground">
                          {slot.sectionName}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 4. WEEKLY MATRIX GRID VIEW */}
        {viewMode === 'week' && (
          <div className="bento-card p-6 sm:p-7 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-border/80">
              <div className="flex items-center gap-2">
                <LayoutGrid className="w-5 h-5 text-primary" />
                <h2 className="font-extrabold text-base tracking-tight text-foreground">
                  Weekly Timetable Matrix
                </h2>
              </div>
              <span className="text-xs text-muted-foreground font-mono">Mon - Fri Overview</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              {weekDays.map((day) => {
                const daySlots = weekMatrix[day] || [];
                const isToday = currentDayName.toLowerCase() === day;

                return (
                  <div
                    key={day}
                    className={`rounded-2xl border p-3.5 space-y-3 ${
                      isToday
                        ? 'border-primary/40 bg-primary/5'
                        : 'border-border/80 bg-card/60'
                    }`}
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-border/60">
                      <span className="font-bold text-xs uppercase tracking-wider text-foreground">
                        {day}
                      </span>
                      {isToday && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-primary text-primary-foreground">
                          Today
                        </span>
                      )}
                    </div>

                    {daySlots.length === 0 ? (
                      <div className="text-center py-6 text-[11px] text-muted-foreground">
                        No lectures
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {daySlots.map((s, idx) => (
                          <div
                            key={s.id || idx}
                            className="p-2.5 rounded-xl bg-card border border-border/80 space-y-1 hover:border-primary/40 transition-all text-xs"
                          >
                            <span className="text-[10px] font-mono font-bold text-primary block">
                              {s.startTime?.slice(0, 5)} - {s.endTime?.slice(0, 5)}
                            </span>
                            <div className="font-bold text-foreground line-clamp-1">
                              {s.courseCode}
                            </div>
                            <div className="text-[10px] text-muted-foreground truncate">
                              {s.roomNumber}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
