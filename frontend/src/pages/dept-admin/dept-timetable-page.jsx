import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import {
  Calendar,
  Clock,
  Layers,
  MapPin,
  UserCheck,
  RefreshCw,
  Search,
  BookOpen,
} from 'lucide-react';

const DAYS = [
  { key: 'monday', label: 'Monday' },
  { key: 'tuesday', label: 'Tuesday' },
  { key: 'wednesday', label: 'Wednesday' },
  { key: 'thursday', label: 'Thursday' },
  { key: 'friday', label: 'Friday' },
  { key: 'saturday', label: 'Saturday' },
];

export default function DeptTimetablePage() {
  const { user } = useAuthStore();
  const departmentId = user?.departmentId || 1;
  const deptName = user?.departmentName || 'Computer Science';

  const [activeDay, setActiveDay] = useState('monday');
  const [sectionFilter, setSectionFilter] = useState('');

  // 1. Fetch Department Timetable Slots
  const {
    data: timetableSlots,
    isLoading,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['dept-timetable', departmentId],
    queryFn: async () => {
      const res = await api.get(`/timetable?departmentId=${departmentId}`);
      return res?.data?.data || res?.data || [];
    },
    staleTime: 30000,
  });

  const allSlots = Array.isArray(timetableSlots) ? timetableSlots : [];

  // 2. Fetch Department Sections for filtering
  const { data: deptSections } = useQuery({
    queryKey: ['dept-sections-dropdown', departmentId],
    queryFn: async () => {
      const res = await api.get(`/sections?departmentId=${departmentId}&limit=100`);
      const data = res?.data?.data || res?.data || [];
      return Array.isArray(data) ? data : data.items || [];
    },
    staleTime: 60000,
  });

  // Filter slots for the active day and optional section
  const daySlots = allSlots.filter((slot) => {
    const matchesDay = (slot.dayOfWeek || '').toLowerCase() === activeDay.toLowerCase();
    const matchesSection = sectionFilter ? String(slot.sectionId) === String(sectionFilter) : true;
    return matchesDay && matchesSection;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 border border-indigo-200 dark:border-indigo-800">
                Department Timetable
              </span>
              <span className="text-xs text-muted-foreground font-mono">{deptName}</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Class Schedule & Room Allocation
            </h1>
            <p className="text-xs text-muted-foreground mt-1">
              Weekly scheduled lecture slots, laboratory allocations, and classroom assignments for {deptName}.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => refetch()}
              disabled={isFetching}
              className="p-2.5 rounded-xl border border-border bg-white dark:bg-card hover:bg-muted text-foreground transition-colors cursor-pointer"
              title="Refresh Timetable"
            >
              <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Section Filter */}
        <div className="mt-6 pt-5 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-foreground">Filter Section:</span>
            <select
              value={sectionFilter}
              onChange={(e) => setSectionFilter(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-xl border border-border bg-white dark:bg-muted text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="">All Department Sections</option>
              {(deptSections || []).map((sec) => (
                <option key={sec.id} value={sec.id}>
                  {sec.sectionName} — {sec.courseCode}
                </option>
              ))}
            </select>
            {sectionFilter && (
              <button
                onClick={() => setSectionFilter('')}
                className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          <div className="text-xs text-muted-foreground font-mono">
            Total active slots in department: <span className="font-semibold text-foreground">{allSlots.length}</span>
          </div>
        </div>
      </div>

      {/* Day of Week Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {DAYS.map((d) => {
          const count = allSlots.filter(
            (s) => (s.dayOfWeek || '').toLowerCase() === d.key.toLowerCase()
          ).length;
          const isActive = activeDay === d.key;

          return (
            <button
              key={d.key}
              onClick={() => setActiveDay(d.key)}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
                isActive
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'bg-white dark:bg-card text-muted-foreground hover:text-foreground border border-border'
              }`}
            >
              <span>{d.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                  isActive ? 'bg-primary-foreground/20 text-white' : 'bg-muted text-muted-foreground'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Timetable Slots Display */}
      {isLoading ? (
        <div className="py-24 bg-white dark:bg-card border border-border rounded-2xl flex flex-col items-center justify-center gap-3">
          <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
          <span className="text-xs text-muted-foreground">Loading timetable slots...</span>
        </div>
      ) : daySlots.length === 0 ? (
        <div className="py-20 bg-white dark:bg-card border border-border rounded-2xl text-center space-y-2">
          <Calendar className="w-8 h-8 text-muted-foreground mx-auto" />
          <div className="text-sm font-semibold text-foreground">No lecture slots scheduled</div>
          <div className="text-xs text-muted-foreground">
            {sectionFilter
              ? 'No slots scheduled for this section on this day.'
              : `No department classes scheduled on ${DAYS.find((d) => d.key === activeDay)?.label}.`}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {daySlots.map((slot) => (
            <div
              key={slot.id}
              className="bg-white dark:bg-card border border-border hover:border-primary/40 transition-all rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4 group"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-mono font-semibold bg-primary/10 text-primary border border-primary/20">
                    <Clock className="w-3 h-3" />
                    <span>
                      {slot.startTime?.slice(0, 5)} - {slot.endTime?.slice(0, 5)}
                    </span>
                  </span>
                  <span className="px-2 py-0.5 rounded-lg text-xs font-semibold bg-muted text-muted-foreground font-mono">
                    {slot.sectionName}
                  </span>
                </div>

                <div>
                  <div className="text-xs font-mono font-semibold text-primary">
                    {slot.courseCode}
                  </div>
                  <div className="text-sm font-bold text-foreground leading-snug group-hover:text-primary transition-colors">
                    {slot.courseTitle}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-border space-y-1.5 text-xs text-muted-foreground">
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>
                    Room {slot.roomNumber || slot.roomId} • {slot.building || 'Academic Complex'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <UserCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span className="font-medium text-foreground">
                    {slot.teacherName || 'Assigned Department Faculty'}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
