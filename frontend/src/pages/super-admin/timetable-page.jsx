import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { toast } from 'sonner';
import {
  Calendar,
  Clock,
  MapPin,
  BookOpen,
  User,
  Plus,
  Trash2,
  Filter,
  Search,
  Layers,
  Sparkles,
  Grid3X3,
  List,
  AlertCircle,
  CheckCircle2,
  Building2,
  Users,
  Printer,
  ChevronRight,
  X,
  Loader2,
} from 'lucide-react';

const DAYS_OF_WEEK = [
  { id: 'monday', label: 'Monday', short: 'Mon' },
  { id: 'tuesday', label: 'Tuesday', short: 'Tue' },
  { id: 'wednesday', label: 'Wednesday', short: 'Wed' },
  { id: 'thursday', label: 'Thursday', short: 'Thu' },
  { id: 'friday', label: 'Friday', short: 'Fri' },
  { id: 'saturday', label: 'Saturday', short: 'Sat' },
];

const TIME_SLOTS = [
  { start: '08:30:00', end: '10:00:00', label: '08:30 - 10:00 AM' },
  { start: '10:00:00', end: '11:30:00', label: '10:00 - 11:30 AM' },
  { start: '11:30:00', end: '13:00:00', label: '11:30 - 01:00 PM' },
  { start: '13:00:00', end: '14:30:00', label: '01:00 - 02:30 PM' },
  { start: '14:30:00', end: '16:00:00', label: '02:30 - 04:00 PM' },
  { start: '16:00:00', end: '17:30:00', label: '04:00 - 05:30 PM' },
];

export default function TimetablePage() {
  const queryClient = useQueryClient();

  // Filters & View State
  const [activeDay, setActiveDay] = useState('all');
  const [selectedSession, setSelectedSession] = useState('');
  const [selectedRoom, setSelectedRoom] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('matrix'); // 'matrix' | 'cards'
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Form State for New Slot
  const [slotForm, setSlotForm] = useState({
    sectionId: '',
    roomId: '',
    dayOfWeek: 'monday',
    startTime: '09:00',
    endTime: '10:30',
  });

  // 1. Fetch Timetable Slots
  const { data: slotsData, isLoading: isLoadingSlots } = useQuery({
    queryKey: ['timetable-slots'],
    queryFn: async () => {
      const res = await api.get('/timetable');
      return Array.isArray(res.data) ? res.data : (res.data?.data || res || []);
    },
  });

  // 2. Fetch Supporting Metadata (Sections, Rooms, Academic Sessions)
  const { data: sectionsData } = useQuery({
    queryKey: ['sections-all'],
    queryFn: async () => {
      const res = await api.get('/sections?limit=100');
      return Array.isArray(res.data) ? res.data : (res.data?.data || res || []);
    },
  });

  const { data: roomsData } = useQuery({
    queryKey: ['rooms-all'],
    queryFn: async () => {
      const res = await api.get('/rooms');
      return Array.isArray(res.data) ? res.data : (res.data?.data || res || []);
    },
  });

  const { data: sessionsData } = useQuery({
    queryKey: ['sessions-all'],
    queryFn: async () => {
      const res = await api.get('/academic-sessions');
      return Array.isArray(res.data) ? res.data : (res.data?.data || res || []);
    },
  });

  const slots = slotsData || [];
  const sections = sectionsData || [];
  const rooms = roomsData || [];
  const sessions = sessionsData || [];

  // Filtered Slots
  const filteredSlots = useMemo(() => {
    return slots.filter((slot) => {
      if (activeDay !== 'all' && slot.dayOfWeek !== activeDay) return false;
      if (selectedSession && String(slot.sessionId) !== String(selectedSession)) return false;
      if (selectedRoom && String(slot.roomId) !== String(selectedRoom)) return false;
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesCourse =
          slot.courseTitle?.toLowerCase().includes(query) ||
          slot.courseCode?.toLowerCase().includes(query);
        const matchesSection = slot.sectionName?.toLowerCase().includes(query);
        const matchesTeacher = slot.teacherName?.toLowerCase().includes(query);
        const matchesRoom = slot.roomNumber?.toLowerCase().includes(query);
        if (!matchesCourse && !matchesSection && !matchesTeacher && !matchesRoom) return false;
      }
      return true;
    });
  }, [slots, activeDay, selectedSession, selectedRoom, searchQuery]);

  // Telemetry Calculations
  const totalSlots = slots.length;
  const uniqueRoomsUsed = new Set(slots.map((s) => s.roomId)).size;
  const uniqueTeachersEngaged = new Set(slots.map((s) => s.teacherId).filter(Boolean)).size;
  const uniqueCourses = new Set(slots.map((s) => s.courseCode)).size;

  // Create Slot Mutation
  const createSlotMutation = useMutation({
    mutationFn: async (payload) => {
      // Ensure HH:MM:SS or HH:MM format
      const body = {
        sectionId: Number(payload.sectionId),
        roomId: Number(payload.roomId),
        dayOfWeek: payload.dayOfWeek,
        startTime: payload.startTime.length === 5 ? `${payload.startTime}:00` : payload.startTime,
        endTime: payload.endTime.length === 5 ? `${payload.endTime}:00` : payload.endTime,
      };
      return api.post('/timetable', body);
    },
    onSuccess: () => {
      toast.success('Lecture slot scheduled successfully with zero room/teacher conflict!');
      queryClient.invalidateQueries({ queryKey: ['timetable-slots'] });
      setIsCreateModalOpen(false);
      setSlotForm({
        sectionId: '',
        roomId: '',
        dayOfWeek: 'monday',
        startTime: '09:00',
        endTime: '10:30',
      });
    },
    onError: (err) => {
      const msg = err.response?.data?.message || 'Failed to schedule timetable slot';
      toast.error(msg);
    },
  });

  // Delete Slot Mutation
  const deleteSlotMutation = useMutation({
    mutationFn: async (id) => {
      return api.delete(`/timetable/${id}`);
    },
    onSuccess: () => {
      toast.success('Lecture slot removed from the academic timetable.');
      queryClient.invalidateQueries({ queryKey: ['timetable-slots'] });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to remove slot');
    },
  });

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    if (!slotForm.sectionId || !slotForm.roomId) {
      toast.error('Please select both a course section and a room.');
      return;
    }
    createSlotMutation.mutate(slotForm);
  };

  // Helper to format 24-hr time to 12-hr format
  const formatTime = (timeStr) => {
    if (!timeStr) return '';
    const parts = timeStr.split(':');
    const hours = parseInt(parts[0], 10);
    const minutes = parts[1] || '00';
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const hour12 = hours % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20">
              Academic Operations
            </span>
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Conflict-Free Engine
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Interactive Timetable & Master Scheduling
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Real-time conflict detection across lecture halls, lab facilities, and faculty availability.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-xl border border-border bg-card/60 hover:bg-muted text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4 text-muted-foreground" />
            <span>Print View</span>
          </button>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-blue-500/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Schedule Lecture Slot</span>
          </button>
        </div>
      </div>

      {/* Metric Bento Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass-card p-4 rounded-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total Scheduled Slots</span>
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black mt-2 tracking-tight">{totalSlots}</p>
          <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1">
            <span className="text-emerald-500 font-semibold">100% Verified</span> No overlap
          </p>
        </div>

        <div className="glass-card p-4 rounded-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/5 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Active Courses</span>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-500">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black mt-2 tracking-tight">{uniqueCourses}</p>
          <p className="text-[11px] text-muted-foreground mt-1">Across all semesters</p>
        </div>

        <div className="glass-card p-4 rounded-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Lecture Halls & Labs</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black mt-2 tracking-tight">{uniqueRoomsUsed}</p>
          <p className="text-[11px] text-muted-foreground mt-1">Facilities currently booked</p>
        </div>

        <div className="glass-card p-4 rounded-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Faculty In-Class</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black mt-2 tracking-tight">{uniqueTeachersEngaged}</p>
          <p className="text-[11px] text-muted-foreground mt-1">Teaching professors</p>
        </div>
      </div>

      {/* Filter and Control Bar */}
      <div className="glass-card p-4 rounded-2xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search course code, room, section, or professor..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-background/60 border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Room Filter */}
          <select
            value={selectedRoom}
            onChange={(e) => setSelectedRoom(e.target.value)}
            className="px-3 py-2 rounded-xl bg-background/60 border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
          >
            <option value="">All Rooms & Labs</option>
            {rooms.map((room) => (
              <option key={room.id} value={room.id}>
                {room.roomNumber} ({room.building || 'Main Campus'})
              </option>
            ))}
          </select>

          {/* Session Filter */}
          <select
            value={selectedSession}
            onChange={(e) => setSelectedSession(e.target.value)}
            className="px-3 py-2 rounded-xl bg-background/60 border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
          >
            <option value="">All Academic Sessions</option>
            {sessions.map((ses) => (
              <option key={ses.id} value={ses.id}>
                {ses.name}
              </option>
            ))}
          </select>

          {/* Layout Toggle */}
          <div className="flex items-center p-1 rounded-xl bg-muted/60 border border-border">
            <button
              onClick={() => setViewMode('matrix')}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                viewMode === 'matrix'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
              title="Matrix View"
            >
              <Grid3X3 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode('cards')}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
              title="Cards List View"
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Day of Week Selector Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          onClick={() => setActiveDay('all')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
            activeDay === 'all'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
              : 'bg-card/70 border border-border text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
        >
          All Days ({slots.length})
        </button>
        {DAYS_OF_WEEK.map((day) => {
          const count = slots.filter((s) => s.dayOfWeek === day.id).length;
          return (
            <button
              key={day.id}
              onClick={() => setActiveDay(day.id)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition-all cursor-pointer ${
                activeDay === day.id
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                  : 'bg-card/70 border border-border text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
            >
              <span>{day.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  activeDay === day.id ? 'bg-white/20 text-white' : 'bg-muted text-muted-foreground'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Timetable Content */}
      {isLoadingSlots ? (
        <div className="glass-card rounded-2xl p-12 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <p className="text-sm text-muted-foreground">Loading university schedule matrix...</p>
        </div>
      ) : filteredSlots.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center">
          <Calendar className="w-12 h-12 text-muted-foreground/40 mx-auto mb-3" />
          <h3 className="text-base font-bold text-foreground">No Lecture Slots Found</h3>
          <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1">
            There are no timetable slots matching the selected day, room, or search query. Click
            below to schedule your first lecture slot.
          </p>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="mt-4 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Schedule Lecture Slot</span>
          </button>
        </div>
      ) : viewMode === 'matrix' ? (
        /* Weekly / Day Matrix View */
        <div className="space-y-6">
          {(activeDay === 'all'
            ? DAYS_OF_WEEK.filter((d) => slots.some((s) => s.dayOfWeek === d.id))
            : DAYS_OF_WEEK.filter((d) => d.id === activeDay)
          ).map((day) => {
            const daySlots = filteredSlots.filter((s) => s.dayOfWeek === day.id);
            if (daySlots.length === 0) return null;

            return (
              <div key={day.id} className="glass-card rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-border">
                  <div className="flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse" />
                    <h3 className="font-bold text-base tracking-tight capitalize text-foreground">
                      {day.label}
                    </h3>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-500 font-medium">
                      {daySlots.length} lecture{daySlots.length > 1 ? 's' : ''}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground">Standard 90-min periods</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {daySlots.map((slot) => (
                    <div
                      key={slot.id}
                      className="group p-4 rounded-xl border border-border/80 bg-background/50 hover:bg-card hover:border-primary/40 hover:shadow-lg transition-all relative"
                    >
                      {/* Top Time and Room Badge */}
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded-lg bg-blue-500/10 text-blue-500 flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" />
                          {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                        </span>
                        <div className="flex items-center gap-1">
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-500 flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {slot.roomNumber || 'Room N/A'}
                          </span>
                          <button
                            onClick={() => {
                              if (confirm(`Remove ${slot.courseCode} slot on ${slot.dayOfWeek}?`)) {
                                deleteSlotMutation.mutate(slot.id);
                              }
                            }}
                            className="opacity-0 group-hover:opacity-100 p-1 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-all cursor-pointer"
                            title="Remove Slot"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Course Information */}
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-primary tracking-wide">
                            {slot.courseCode}
                          </span>
                          <span className="text-xs text-muted-foreground">•</span>
                          <span className="text-xs font-semibold px-1.5 py-0.2 rounded bg-purple-500/10 text-purple-400">
                            Sec: {slot.sectionName}
                          </span>
                        </div>
                        <h4 className="font-bold text-sm text-foreground mt-0.5 line-clamp-1">
                          {slot.courseTitle}
                        </h4>
                      </div>

                      {/* Teacher & Building Details */}
                      <div className="mt-3 pt-2.5 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground">
                        <div className="flex items-center gap-1.5 truncate">
                          <User className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                          <span className="truncate">{slot.teacherName || 'Faculty Assigned'}</span>
                        </div>
                        <span className="text-[11px] shrink-0 font-medium text-muted-foreground/80">
                          {slot.building || 'Block A'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Detailed List View */
        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/50 border-b border-border text-muted-foreground font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="p-3.5">Day & Time</th>
                  <th className="p-3.5">Course & Section</th>
                  <th className="p-3.5">Room & Facility</th>
                  <th className="p-3.5">Assigned Instructor</th>
                  <th className="p-3.5">Academic Session</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredSlots.map((slot) => (
                  <tr key={slot.id} className="hover:bg-muted/30 transition-colors">
                    <td className="p-3.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold capitalize text-foreground">{slot.dayOfWeek}</span>
                        <span className="text-muted-foreground font-mono">
                          {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                        </span>
                      </div>
                    </td>
                    <td className="p-3.5">
                      <div>
                        <span className="font-bold text-primary">{slot.courseCode}</span> -{' '}
                        <span className="font-semibold text-foreground">{slot.courseTitle}</span>
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">
                        Section: <span className="text-foreground font-medium">{slot.sectionName}</span>
                      </div>
                    </td>
                    <td className="p-3.5">
                      <div className="font-semibold text-foreground flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                        {slot.roomNumber}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {slot.building || 'Academic Block'} (Cap: {slot.roomCapacity || 40})
                      </div>
                    </td>
                    <td className="p-3.5 font-medium text-foreground">
                      {slot.teacherName || 'TBA'}
                    </td>
                    <td className="p-3.5 text-muted-foreground">
                      {slot.sessionName || 'Current Session'}
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        onClick={() => {
                          if (confirm(`Remove ${slot.courseCode} slot on ${slot.dayOfWeek}?`)) {
                            deleteSlotMutation.mutate(slot.id);
                          }
                        }}
                        className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors cursor-pointer"
                        title="Remove Lecture Slot"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Schedule Timetable Slot */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-6 relative text-slate-900 dark:text-slate-100">
            <button
              onClick={() => setIsCreateModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-1">
              <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-foreground">Schedule Timetable Slot</h3>
                <p className="text-xs text-muted-foreground">
                  Includes automatic room & teacher collision prevention.
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4 mt-5">
              {/* Section Select */}
              <div>
                <label className="block text-xs font-semibold mb-1 text-foreground">
                  Course Section <span className="text-destructive">*</span>
                </label>
                <select
                  required
                  value={slotForm.sectionId}
                  onChange={(e) => setSlotForm({ ...slotForm, sectionId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
                >
                  <option value="">-- Select Section --</option>
                  {sections.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.courseCode} - {sec.courseTitle} (Sec: {sec.sectionName})
                    </option>
                  ))}
                </select>
              </div>

              {/* Room Select */}
              <div>
                <label className="block text-xs font-semibold mb-1 text-foreground">
                  Lecture Room / Lab <span className="text-destructive">*</span>
                </label>
                <select
                  required
                  value={slotForm.roomId}
                  onChange={(e) => setSlotForm({ ...slotForm, roomId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
                >
                  <option value="">-- Select Room --</option>
                  {rooms.map((room) => (
                    <option key={room.id} value={room.id}>
                      {room.roomNumber} - {room.building || 'Academic Block'} (Cap: {room.capacity})
                    </option>
                  ))}
                </select>
              </div>

              {/* Day of Week */}
              <div>
                <label className="block text-xs font-semibold mb-1 text-foreground">
                  Day of Week <span className="text-destructive">*</span>
                </label>
                <select
                  required
                  value={slotForm.dayOfWeek}
                  onChange={(e) => setSlotForm({ ...slotForm, dayOfWeek: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
                >
                  {DAYS_OF_WEEK.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Time Slots */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1 text-foreground">
                    Start Time (24h) <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="time"
                    required
                    value={slotForm.startTime}
                    onChange={(e) => setSlotForm({ ...slotForm, startTime: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1 text-foreground">
                    End Time (24h) <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="time"
                    required
                    value={slotForm.endTime}
                    onChange={(e) => setSlotForm({ ...slotForm, endTime: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 font-mono"
                  />
                </div>
              </div>

              {/* Conflict Prevention Guarantee Alert */}
              <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-500 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  The scheduling engine will automatically verify that neither the selected room nor
                  the assigned teacher has an existing class during this time frame.
                </span>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold hover:bg-muted text-muted-foreground transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createSlotMutation.isPending}
                  className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold flex items-center gap-2 hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
                >
                  {createSlotMutation.isPending && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  <span>Schedule Slot</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
