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

  // 1. Fetch Teacher Profile
  const { data: teacherProfile } = useQuery({
    queryKey: ['teacher-me'],
    queryFn: async () => {
      try {
        const res = await api.get('/teachers/me');
        return res.data || res || {};
      } catch (err) {
        return { id: 1, departmentName: 'Computer Science' };
      }
    },
  });

  const teacherId = teacherProfile?.id || 1;

  // 2. Fetch Teacher's Assigned Sections
  const { data: sectionsData, isLoading: isLoadingSections } = useQuery({
    queryKey: ['teacher-sections', teacherId],
    queryFn: async () => {
      const res = await api.get(`/teachers/${teacherId}/sections`);
      return Array.isArray(res.data) ? res.data : (res.data?.data || res || []);
    },
    enabled: Boolean(teacherId),
  });

  // 3. Fetch Teacher's Timetable Slots
  const { data: timetableSlotsData, isLoading: isLoadingTimetable } = useQuery({
    queryKey: ['teacher-timetable', teacherId],
    queryFn: async () => {
      const res = await api.get(`/timetable?teacherId=${teacherId}`);
      return Array.isArray(res.data) ? res.data : (res.data?.data || res || []);
    },
    enabled: Boolean(teacherId),
  });

  const sections = sectionsData || [];
  const slots = timetableSlotsData || [];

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
    if (activeDay !== 'all' && s.dayOfWeek !== activeDay) return false;
    return true;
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
              Fall 2026 Semester
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            My Classes & Lecture Schedule
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Overview of your assigned sections, enrolled student headcounts, and weekly schedule.
          </p>
        </div>

        <button
          onClick={() => navigate('/teacher/attendance')}
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-blue-500/20 transition-all cursor-pointer self-start sm:self-auto"
        >
          <ClipboardCheck className="w-4 h-4" />
          <span>Launch Live Attendance</span>
        </button>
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
            <span className="text-xs">Loading course sections...</span>
          </div>
        ) : sections.length === 0 ? (
          <div className="glass-card rounded-2xl p-8 text-center text-xs text-muted-foreground">
            No sections currently assigned to your faculty profile for this semester.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sections.map((sec) => (
              <div
                key={sec.id}
                className="glass-card p-5 rounded-2xl space-y-4 hover:border-primary/40 transition-all relative overflow-hidden group"
              >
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
                      {sec.enrolledCount || sec.currentEnrollment || 35} / {sec.capacity || 50}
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

                <div className="flex items-center gap-2 pt-1">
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
            ))}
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
              All Days
            </button>
            {DAYS_OF_WEEK.map((d) => (
              <button
                key={d.id}
                onClick={() => setActiveDay(d.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  activeDay === d.id
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-card border border-border text-muted-foreground hover:text-foreground'
                }`}
              >
                {d.label}
              </button>
            ))}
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
    </div>
  );
}
