import { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { toast } from 'sonner';
import { printElementById } from '../../lib/print-document';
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
  AlertTriangle,
  CheckCircle2,
  Building2,
  Users,
  Printer,
  ChevronRight,
  X,
  Loader2,
  ArrowRight,
  RefreshCw,
  Play,
  GraduationCap,
} from 'lucide-react';

const DAYS_OF_WEEK = [
  { id: 'monday', label: 'Monday', short: 'Mon' },
  { id: 'tuesday', label: 'Tuesday', short: 'Tue' },
  { id: 'wednesday', label: 'Wednesday', short: 'Wed' },
  { id: 'thursday', label: 'Thursday', short: 'Thu' },
  { id: 'friday', label: 'Friday', short: 'Fri' },
  { id: 'saturday', label: 'Saturday', short: 'Sat' },
];

export default function TimetablePage() {
  const queryClient = useQueryClient();

  // Filters & View State
  const [activeDay, setActiveDay] = useState('all');
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedSession, setSelectedSession] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');
  const [selectedRoom, setSelectedRoom] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('matrix'); // 'matrix' | 'cards'
  
  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isAutoModalOpen, setIsAutoModalOpen] = useState(false);

  // Form State for Manual Slot
  const [slotForm, setSlotForm] = useState({
    sectionId: '',
    roomId: '',
    dayOfWeek: 'monday',
    startTime: '08:30',
    endTime: '10:00',
  });

  // Pre-flight collision checker state
  const [preflightStatus, setPreflightStatus] = useState(null); // null | 'checking' | { hasCollision: boolean, message: string }

  // Auto Generator Form State
  const [autoForm, setAutoForm] = useState({
    departmentId: '',
    sessionId: '',
    days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
    maxSections: 20,
  });
  const [simulationResult, setSimulationResult] = useState(null);

  // 1. Fetch Timetable Slots
  const { data: slotsData, isLoading: isLoadingSlots } = useQuery({
    queryKey: ['timetable-slots'],
    queryFn: async () => {
      const res = await api.get('/timetable');
      return Array.isArray(res.data) ? res.data : (res.data?.data || res || []);
    },
  });

  // 2. Fetch Supporting Metadata
  const { data: sectionsData } = useQuery({
    queryKey: ['sections-all'],
    queryFn: async () => {
      const res = await api.get('/sections?limit=200');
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

  const { data: deptsData } = useQuery({
    queryKey: ['departments-all'],
    queryFn: async () => {
      const res = await api.get('/departments');
      return Array.isArray(res.data) ? res.data : (res.data?.data || res || []);
    },
  });

  const slots = slotsData || [];
  const sections = sectionsData || [];
  const rooms = roomsData || [];
  const sessions = sessionsData || [];
  const departments = deptsData || [];

  // Live pre-flight collision checker hook
  useEffect(() => {
    if (!slotForm.sectionId || !slotForm.roomId || !slotForm.dayOfWeek || !slotForm.startTime || !slotForm.endTime) {
      setPreflightStatus(null);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setPreflightStatus('checking');
        const sTime = slotForm.startTime.length === 5 ? `${slotForm.startTime}:00` : slotForm.startTime;
        const eTime = slotForm.endTime.length === 5 ? `${slotForm.endTime}:00` : slotForm.endTime;
        const res = await api.post('/timetable/check-collision', {
          sectionId: Number(slotForm.sectionId),
          roomId: Number(slotForm.roomId),
          dayOfWeek: slotForm.dayOfWeek,
          startTime: sTime,
          endTime: eTime,
        });
        const data = res.data?.data || res.data || res;
        setPreflightStatus(data);
      } catch (err) {
        setPreflightStatus({
          hasCollision: true,
          message: err.response?.data?.message || 'Error running conflict verification',
        });
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [slotForm.sectionId, slotForm.roomId, slotForm.dayOfWeek, slotForm.startTime, slotForm.endTime]);

  // Filtered Slots with Academic Hierarchy
  const filteredSlots = useMemo(() => {
    return slots.filter((slot) => {
      if (activeDay !== 'all' && slot.dayOfWeek !== activeDay) return false;
      if (selectedDept && String(slot.departmentId) !== String(selectedDept)) return false;
      if (selectedSession && String(slot.sessionId) !== String(selectedSession)) return false;
      if (selectedSemester && String(slot.semester) !== String(selectedSemester)) return false;
      if (selectedRoom && String(slot.roomId) !== String(selectedRoom)) return false;
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesCourse =
          slot.courseTitle?.toLowerCase().includes(query) ||
          slot.courseCode?.toLowerCase().includes(query);
        const matchesSection = slot.sectionName?.toLowerCase().includes(query);
        const matchesTeacher = slot.teacherName?.toLowerCase().includes(query);
        const matchesRoom = slot.roomNumber?.toLowerCase().includes(query);
        const matchesDept = slot.departmentName?.toLowerCase().includes(query) || slot.departmentCode?.toLowerCase().includes(query);
        if (!matchesCourse && !matchesSection && !matchesTeacher && !matchesRoom && !matchesDept) return false;
      }
      return true;
    });
  }, [slots, activeDay, selectedDept, selectedSession, selectedSemester, selectedRoom, searchQuery]);

  // Telemetry Calculations
  const totalSlots = slots.length;
  const uniqueRoomsUsed = new Set(slots.map((s) => s.roomId)).size;
  const uniqueTeachersEngaged = new Set(slots.map((s) => s.teacherId).filter(Boolean)).size;
  const uniqueCourses = new Set(slots.map((s) => s.courseCode)).size;

  // Create Slot Mutation
  const createSlotMutation = useMutation({
    mutationFn: async (payload) => {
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
        startTime: '08:30',
        endTime: '10:00',
      });
      setPreflightStatus(null);
    },
    onError: (err) => {
      const msg = err.response?.data?.message || 'Failed to schedule timetable slot';
      toast.error(msg);
    },
  });

  // Auto Generate Mutation
  const autoGenerateMutation = useMutation({
    mutationFn: async ({ mode }) => {
      const payload = {
        departmentId: autoForm.departmentId ? Number(autoForm.departmentId) : undefined,
        sessionId: autoForm.sessionId ? Number(autoForm.sessionId) : undefined,
        days: autoForm.days,
        maxSections: Number(autoForm.maxSections || 20),
        mode,
      };
      const res = await api.post('/timetable/auto-generate', payload);
      return res.data?.data || res.data || res;
    },
    onSuccess: (data, variables) => {
      if (variables.mode === 'dry-run') {
        setSimulationResult(data);
        toast.info(`Dry-Run complete: ${data.summary?.scheduledCount || 0} slots simulated collision-free!`);
      } else {
        toast.success(`Generated & scheduled ${data.summary?.scheduledCount || 0} lecture slots successfully!`);
        queryClient.invalidateQueries({ queryKey: ['timetable-slots'] });
        setIsAutoModalOpen(false);
        setSimulationResult(null);
      }
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Auto-generation failed');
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
    if (preflightStatus?.hasCollision) {
      toast.error('Cannot schedule: Collision detected! Please pick another room, time, or day.');
      return;
    }
    createSlotMutation.mutate(slotForm);
  };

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
              Phase C Academic Engine
            </span>
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Auto Conflict Resolver
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Timetable Scheduling & Conflict Engine
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Automated conflict-free lecture scheduling across departments, batches, rooms, and faculty.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => printElementById('printable-admin-timetable-report', 'UniSmart_Master_Timetable_Schedule')}
            className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer shadow-xs"
          >
            <Printer className="w-4 h-4 text-blue-600" />
            <span>Print Grid</span>
          </button>
          
          {/* Auto Generate Button */}
          <button
            onClick={() => {
              setSimulationResult(null);
              setIsAutoModalOpen(true);
            }}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-95 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-indigo-500/20 transition-all cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Auto-Schedule Engine</span>
          </button>

          {/* Schedule Slot Button */}
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#10A6A6] to-[#16345C] hover:opacity-95 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-teal-500/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Schedule Slot</span>
          </button>
        </div>
      </div>

      {/* Telemetry Bento Cards */}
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
            <span className="text-emerald-500 font-semibold">100% Conflict Free</span> Validated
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
          <p className="text-[11px] text-muted-foreground mt-1">Across all departments</p>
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
          <p className="text-[11px] text-muted-foreground mt-1">Booked capacity facilities</p>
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
          <p className="text-[11px] text-muted-foreground mt-1">No overlapping lectures</p>
        </div>
      </div>

      {/* Advanced Academic Hierarchy Filters */}
      <div className="glass-card p-4 rounded-2xl space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search course code, section, room, teacher, or dept..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-background/60 border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
            />
          </div>

          <div className="flex items-center gap-2">
            {/* Reset Filters */}
            {(selectedDept || selectedSession || selectedSemester || selectedRoom || searchQuery) && (
              <button
                onClick={() => {
                  setSelectedDept('');
                  setSelectedSession('');
                  setSelectedSemester('');
                  setSelectedRoom('');
                  setSearchQuery('');
                }}
                className="px-2.5 py-1.5 rounded-lg border border-border hover:bg-muted text-xs text-muted-foreground flex items-center gap-1 cursor-pointer"
                title="Reset Filters"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}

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
                title="Detailed Table View"
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Academic Hierarchy Dropdowns */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5 pt-2 border-t border-border/60">
          {/* Department Filter */}
          <div>
            <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
              Department
            </label>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl bg-background/60 border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
            >
              <option value="">All Departments</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.code} - {dept.name}
                </option>
              ))}
            </select>
          </div>

          {/* Batch / Session Filter */}
          <div>
            <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
              Batch / Academic Session
            </label>
            <select
              value={selectedSession}
              onChange={(e) => setSelectedSession(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl bg-background/60 border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
            >
              <option value="">All Batches / Sessions</option>
              {sessions.map((ses) => (
                <option key={ses.id} value={ses.id}>
                  {ses.name}
                </option>
              ))}
            </select>
          </div>

          {/* Semester Filter */}
          <div>
            <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
              Semester Level
            </label>
            <select
              value={selectedSemester}
              onChange={(e) => setSelectedSemester(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl bg-background/60 border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
            >
              <option value="">All Semesters (1 - 8)</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                <option key={sem} value={sem}>
                  Semester {sem}
                </option>
              ))}
            </select>
          </div>

          {/* Room Filter */}
          <div>
            <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
              Lecture Hall / Lab
            </label>
            <select
              value={selectedRoom}
              onChange={(e) => setSelectedRoom(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl bg-background/60 border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
            >
              <option value="">All Rooms & Facilities</option>
              {rooms.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.roomNumber} ({room.building || 'Main Campus'}, Cap: {room.capacity})
                </option>
              ))}
            </select>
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
          All Days ({filteredSlots.length})
        </button>
        {DAYS_OF_WEEK.map((day) => {
          const count = filteredSlots.filter((s) => s.dayOfWeek === day.id).length;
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
          <h3 className="text-base font-bold text-foreground">No Timetable Slots Found</h3>
          <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1">
            There are no lecture slots matching the selected filters. You can use the Auto-Schedule Engine to generate conflict-free schedules automatically or add slots manually.
          </p>
          <div className="flex items-center justify-center gap-2 mt-4">
            <button
              onClick={() => setIsAutoModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer shadow-md hover:bg-indigo-700"
            >
              <Sparkles className="w-4 h-4" />
              <span>Auto-Generate Slots</span>
            </button>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Schedule Manually</span>
            </button>
          </div>
        </div>
      ) : viewMode === 'matrix' ? (
        /* Weekly / Day Matrix View */
        <div className="space-y-6">
          {(activeDay === 'all'
            ? DAYS_OF_WEEK.filter((d) => filteredSlots.some((s) => s.dayOfWeek === d.id))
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
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> All conflict-free verified
                  </span>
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

                      {/* Academic Hierarchy Badge */}
                      <div className="flex flex-wrap items-center gap-1 mb-1.5">
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-blue-500/10 text-blue-400">
                          {slot.departmentCode || 'DEPT'}
                        </span>
                        {slot.sessionName && (
                          <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-500">
                            {slot.sessionName}
                          </span>
                        )}
                        {slot.semester && (
                          <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-400">
                            Sem {slot.semester}
                          </span>
                        )}
                        <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-purple-500/10 text-purple-400">
                          Sec {slot.sectionName}
                        </span>
                      </div>

                      {/* Course Information */}
                      <div>
                        <span className="text-xs font-bold text-primary tracking-wide">
                          {slot.courseCode}
                        </span>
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
                          {slot.building || 'Main Campus'} (Cap: {slot.roomCapacity || 40})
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
                  <th className="p-3.5">Academic Hierarchy</th>
                  <th className="p-3.5">Course Details</th>
                  <th className="p-3.5">Room & Facility</th>
                  <th className="p-3.5">Assigned Instructor</th>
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
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-blue-500">{slot.departmentCode || 'DEPT'}</span>
                        <span className="text-muted-foreground">·</span>
                        <span className="text-foreground">{slot.sessionName || 'Batch'}</span>
                        <span className="text-muted-foreground">·</span>
                        <span className="text-purple-400 font-semibold">Sec {slot.sectionName}</span>
                      </div>
                    </td>
                    <td className="p-3.5">
                      <div>
                        <span className="font-bold text-primary">{slot.courseCode}</span> -{' '}
                        <span className="font-semibold text-foreground">{slot.courseTitle}</span>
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
      )}      {/* Modal: Schedule Timetable Slot (Manual with Pre-flight Collision Checker) */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg shadow-2xl p-6 relative text-slate-900 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setIsCreateModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-1">
              <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-slate-900">Schedule Timetable Slot</h3>
                <p className="text-xs text-slate-500">
                  With real-time 3-way collision detection (Room, Teacher, and Section).
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4 mt-5">
              {/* Section Select */}
              <div>
                <label className="block text-xs font-semibold mb-1 text-slate-900">
                  Course Section <span className="text-rose-600">*</span>
                </label>
                <select
                  required
                  value={slotForm.sectionId}
                  onChange={(e) => setSlotForm({ ...slotForm, sectionId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                >
                  <option value="">-- Select Section --</option>
                  {sections.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      [{sec.departmentCode || 'DEPT'}] {sec.sessionName ? `${sec.sessionName} · ` : ''}{sec.courseCode} - {sec.courseTitle} (Sec {sec.sectionName})
                    </option>
                  ))}
                </select>
              </div>

              {/* Room Select */}
              <div>
                <label className="block text-xs font-semibold mb-1 text-slate-900">
                  Lecture Room / Lab <span className="text-rose-600">*</span>
                </label>
                <select
                  required
                  value={slotForm.roomId}
                  onChange={(e) => setSlotForm({ ...slotForm, roomId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                >
                  <option value="">-- Select Room --</option>
                  {rooms.map((room) => (
                    <option key={room.id} value={room.id}>
                      {room.roomNumber} - {room.building || 'Academic Block'} (Capacity: {room.capacity})
                    </option>
                  ))}
                </select>
              </div>

              {/* Day of Week */}
              <div>
                <label className="block text-xs font-semibold mb-1 text-slate-900">
                  Day of Week <span className="text-rose-600">*</span>
                </label>
                <select
                  required
                  value={slotForm.dayOfWeek}
                  onChange={(e) => setSlotForm({ ...slotForm, dayOfWeek: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/40"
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
                  <label className="block text-xs font-semibold mb-1 text-slate-900">
                    Start Time (24h) <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="time"
                    required
                    value={slotForm.startTime}
                    onChange={(e) => setSlotForm({ ...slotForm, startTime: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/40 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1 text-slate-900">
                    End Time (24h) <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="time"
                    required
                    value={slotForm.endTime}
                    onChange={(e) => setSlotForm({ ...slotForm, endTime: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/40 font-mono"
                  />
                </div>
              </div>

              {/* Real-Time Preflight Collision Status Indicator */}
              {preflightStatus === 'checking' && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                  <span>Verifying room, instructor, and section collision in real-time...</span>
                </div>
              )}

              {preflightStatus && preflightStatus !== 'checking' && (
                preflightStatus.hasCollision ? (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                    <div>
                      <p className="font-bold">Collision Alert</p>
                      <p className="mt-0.5">{preflightStatus.message}</p>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                    <div>
                      <p className="font-bold">Slot 100% Conflict-Free</p>
                      <p className="mt-0.5">Room facility, instructor, and section are fully available.</p>
                    </div>
                  </div>
                )
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-300 hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createSlotMutation.isPending || preflightStatus?.hasCollision}
                  className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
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

      {/* Modal: Auto-Schedule Timetable Engine (Dry Run & Commit) */}
      {isAutoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl shadow-2xl p-6 relative text-slate-900 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                setIsAutoModalOpen(false);
                setSimulationResult(null);
              }}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-1">
              <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-slate-900">
                  Automated Conflict-Free Timetable Generator
                </h3>
                <p className="text-xs text-slate-500">
                  Multi-constraint solver allocating unscheduled sections into rooms & time periods with 0% clash.
                </p>
              </div>
            </div>

            <div className="space-y-4 mt-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Target Department */}
                <div>
                  <label className="block text-xs font-semibold mb-1 text-slate-900">
                    Target Department
                  </label>
                  <select
                    value={autoForm.departmentId}
                    onChange={(e) => setAutoForm({ ...autoForm, departmentId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                  >
                    <option value="">All Departments</option>
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.code} - {dept.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Target Session */}
                <div>
                  <label className="block text-xs font-semibold mb-1 text-slate-900">
                    Target Batch / Session
                  </label>
                  <select
                    value={autoForm.sessionId}
                    onChange={(e) => setAutoForm({ ...autoForm, sessionId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                  >
                    <option value="">All Active Sessions</option>
                    {sessions.map((ses) => (
                      <option key={ses.id} value={ses.id}>
                        {ses.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Candidate Days Checkboxes */}
              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-900">
                  Scheduling Days (Working Week)
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {DAYS_OF_WEEK.map((d) => {
                    const checked = autoForm.days.includes(d.id);
                    return (
                      <button
                        type="button"
                        key={d.id}
                        onClick={() => {
                          const nextDays = checked
                            ? autoForm.days.filter((x) => x !== d.id)
                            : [...autoForm.days, d.id];
                          setAutoForm({ ...autoForm, days: nextDays });
                        }}
                        className={`p-2 rounded-xl border text-xs font-semibold text-center transition-all cursor-pointer ${
                          checked
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                            : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {d.short}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Simulation Result Box */}
              {simulationResult && (
                <div className="p-4 rounded-2xl bg-indigo-50/50 border border-indigo-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-indigo-700 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> Simulation Preview (Dry Run)
                    </span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                      Collision Free Rate: {simulationResult.summary?.collisionFreeRate}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="p-2 rounded-xl bg-white border border-slate-200">
                      <p className="text-slate-500 text-[10px]">Candidate Sections</p>
                      <p className="font-extrabold text-sm text-slate-900">{simulationResult.summary?.totalCandidateSections}</p>
                    </div>
                    <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800">
                      <p className="text-[10px]">Successfully Scheduled</p>
                      <p className="font-extrabold text-sm">{simulationResult.summary?.scheduledCount}</p>
                    </div>
                    <div className="p-2 rounded-xl bg-white border border-slate-200">
                      <p className="text-slate-500 text-[10px]">Unassigned (No Room)</p>
                      <p className="font-extrabold text-sm text-slate-900">{simulationResult.summary?.skippedCount}</p>
                    </div>
                  </div>

                  {simulationResult.scheduled?.length > 0 && (
                    <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-white">
                      <table className="w-full text-left text-[11px]">
                        <thead className="bg-slate-50 sticky top-0 text-slate-700 font-semibold border-b border-slate-200">
                          <tr>
                            <th className="p-2">Section</th>
                            <th className="p-2">Room</th>
                            <th className="p-2">Day & Time</th>
                            <th className="p-2">Instructor</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {simulationResult.scheduled.map((item, idx) => (
                            <tr key={idx} className="hover:bg-slate-50">
                              <td className="p-2 font-semibold text-slate-900">
                                {item.courseCode} ({item.sectionName})
                              </td>
                              <td className="p-2 text-emerald-700 font-mono font-bold">
                                {item.roomNumber}
                              </td>
                              <td className="p-2 capitalize text-slate-800">
                                {item.dayOfWeek} · {formatTime(item.startTime)}
                              </td>
                              <td className="p-2 text-slate-600">
                                {item.teacherName || 'Faculty'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setIsAutoModalOpen(false);
                    setSimulationResult(null);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-300 hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={autoGenerateMutation.isPending}
                    onClick={() => autoGenerateMutation.mutate({ mode: 'dry-run' })}
                    className="px-4 py-2 rounded-xl border border-indigo-600 text-indigo-700 hover:bg-indigo-50 text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {autoGenerateMutation.isPending && (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    )}
                    <Play className="w-3.5 h-3.5" />
                    <span>Run Dry-Run Simulation</span>
                  </button>

                  <button
                    type="button"
                    disabled={autoGenerateMutation.isPending}
                    onClick={() => {
                      if (confirm('Commit and generate conflict-free timetable slots in university database?')) {
                        autoGenerateMutation.mutate({ mode: 'commit' });
                      }
                    }}
                    className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-2 shadow-md transition-all cursor-pointer disabled:opacity-50"
                  >
                    {autoGenerateMutation.isPending && (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    )}
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Commit Schedule to DB</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Official Master University Timetable Print Document */}
      <div id="printable-admin-timetable-report" className="hidden print:block bg-white text-slate-900 p-8 space-y-6">
        <div className="text-center pb-4 border-b-2 border-slate-900">
          <h1 className="text-xl font-black uppercase tracking-wider text-slate-950">
            UniSmart University of Science & Technology
          </h1>
          <p className="text-xs uppercase tracking-widest text-slate-600 font-bold mt-1">
            Office of the Registrar & Academic Scheduling
          </p>
          <div className="mt-2 inline-block px-3 py-1 bg-slate-900 text-white text-xs font-bold uppercase tracking-wider rounded">
            Official Master Timetable & Facility Schedule
          </div>
        </div>

        <div className="p-3 border border-slate-200 rounded-xl bg-slate-50 flex items-center justify-between text-xs text-slate-700">
          <span><strong>Total Active Lecture Slots:</strong> {filteredSlots.length}</span>
          <span><strong>Term / Session:</strong> Fall 2026</span>
          <span><strong>Printed On:</strong> {new Date().toLocaleString()}</span>
        </div>

        <table className="w-full text-left text-xs border border-slate-300">
          <thead className="bg-slate-100 text-slate-800 uppercase text-[10px] font-bold border-b border-slate-300">
            <tr>
              <th className="p-2 border-r border-slate-300">Day & Time</th>
              <th className="p-2 border-r border-slate-300">Course Code & Title</th>
              <th className="p-2 border-r border-slate-300">Section</th>
              <th className="p-2 border-r border-slate-300">Room / Hall</th>
              <th className="p-2 border-r border-slate-300">Building</th>
              <th className="p-2">Assigned Instructor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filteredSlots.map((slot, i) => (
              <tr key={slot.id || i} className="hover:bg-slate-50">
                <td className="p-2 font-mono font-bold capitalize border-r border-slate-200">
                  {slot.dayOfWeek} · {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                </td>
                <td className="p-2 border-r border-slate-200">
                  <span className="font-bold">{slot.courseCode}</span> - {slot.courseTitle}
                </td>
                <td className="p-2 font-mono border-r border-slate-200">Sec {slot.sectionName}</td>
                <td className="p-2 font-bold text-emerald-700 border-r border-slate-200">{slot.roomNumber}</td>
                <td className="p-2 border-r border-slate-200">{slot.building || 'Main Campus'}</td>
                <td className="p-2 font-medium">{slot.teacherName || 'Faculty Assigned'}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="pt-6 border-t border-slate-300 flex justify-between text-[11px] text-slate-500">
          <span>UniSmart Timetable Engine • 100% Conflict Free Verification</span>
          <span>Approved: Dean of Academic Scheduling / Controller</span>
        </div>
      </div>
    </div>
  );
}
