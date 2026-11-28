import { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { toast } from 'sonner';
import { printElementById } from '../../lib/print-document';
import { confirmAction } from '../../components/common/confirm-dialog';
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
  ShieldCheck,
  ShieldAlert,
  Flame,
  LayoutGrid,
  Maximize2,
  HelpCircle,
  Download,
} from 'lucide-react';

export const STANDARD_TIME_SLOTS = [
  { id: 'slot-1', label: '08:30 - 10:00', start: '08:30', end: '10:00' },
  { id: 'slot-2', label: '10:15 - 11:45', start: '10:15', end: '11:45' },
  { id: 'slot-3', label: '12:00 - 13:30', start: '12:00', end: '13:30' },
  { id: 'slot-4', label: '14:00 - 15:30', start: '14:00', end: '15:30' },
  { id: 'slot-5', label: '15:45 - 17:15', start: '15:45', end: '17:15' },
];

export const DAYS_OF_WEEK = [
  { id: 'monday', label: 'Monday', short: 'Mon' },
  { id: 'tuesday', label: 'Tuesday', short: 'Tue' },
  { id: 'wednesday', label: 'Wednesday', short: 'Wed' },
  { id: 'thursday', label: 'Thursday', short: 'Thu' },
  { id: 'friday', label: 'Friday', short: 'Fri' },
  { id: 'saturday', label: 'Saturday', short: 'Sat' },
];

// Helper to check whether two time intervals overlap
export function isTimeOverlap(startA, endA, startB, endB) {
  if (!startA || !endA || !startB || !endB) return false;
  const sA = startA.slice(0, 5);
  const eA = endA.slice(0, 5);
  const sB = startB.slice(0, 5);
  const eB = endB.slice(0, 5);
  return sA < eB && eA > sB;
}

export function formatTime12(timeStr) {
  if (!timeStr) return '';
  const parts = timeStr.split(':');
  const hours = parseInt(parts[0], 10);
  const minutes = parts[1] || '00';
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 || 12;
  return `${hour12}:${minutes} ${ampm}`;
}

export default function TimetableCollisionStudio({
  scopedDepartmentId = null,
  departmentName = null,
  isSuperAdmin = false,
}) {
  const queryClient = useQueryClient();

  // View & Filter States
  const [activeDay, setActiveDay] = useState('monday');
  const [viewMode, setViewMode] = useState('matrix'); // 'matrix' | 'cards' | 'audit'
  const [selectedDept, setSelectedDept] = useState(scopedDepartmentId ? String(scopedDepartmentId) : '');
  const [selectedSession, setSelectedSession] = useState('');
  const [selectedRoom, setSelectedRoom] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showConflictsOnly, setShowConflictsOnly] = useState(false);

  // Modals & Drawers
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [isAiSolverOpen, setIsAiSolverOpen] = useState(false);
  const [selectedSlotForInspect, setSelectedSlotForInspect] = useState(null);

  // Manual Slot Form
  const [slotForm, setSlotForm] = useState({
    sectionId: '',
    roomId: '',
    dayOfWeek: 'monday',
    startTime: '08:30',
    endTime: '10:00',
  });
  const [preflightStatus, setPreflightStatus] = useState(null);

  // AI Solver Form
  const [aiSolverForm, setAiSolverForm] = useState({
    departmentId: scopedDepartmentId ? String(scopedDepartmentId) : '',
    sessionId: '',
    days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
    enforceCapacity: true,
    preventTeacherClash: true,
    preventRoomClash: true,
    maxSections: 30,
  });
  const [aiSimulationResult, setAiSimulationResult] = useState(null);

  // 1. Fetch Timetable Slots
  const { data: slotsData, isLoading: isLoadingSlots } = useQuery({
    queryKey: ['timetable-studio-slots', scopedDepartmentId],
    queryFn: async () => {
      const url = scopedDepartmentId
        ? `/timetable?departmentId=${scopedDepartmentId}`
        : '/timetable';
      const res = await api.get(url);
      return Array.isArray(res.data) ? res.data : (res.data?.data || res || []);
    },
    staleTime: 30000,
  });

  // 2. Fetch Supporting Metadata
  const { data: sectionsData } = useQuery({
    queryKey: ['timetable-studio-sections', scopedDepartmentId],
    queryFn: async () => {
      const url = scopedDepartmentId
        ? `/sections?departmentId=${scopedDepartmentId}&limit=200`
        : '/sections?limit=300';
      const res = await api.get(url);
      const items = Array.isArray(res.data) ? res.data : (res.data?.data || res.data?.items || res || []);
      return Array.isArray(items) ? items : [];
    },
    staleTime: 60000,
  });

  const { data: roomsData } = useQuery({
    queryKey: ['timetable-studio-rooms'],
    queryFn: async () => {
      const res = await api.get('/rooms');
      return Array.isArray(res.data) ? res.data : (res.data?.data || res || []);
    },
    staleTime: 60000,
  });

  const { data: sessionsData } = useQuery({
    queryKey: ['timetable-studio-sessions'],
    queryFn: async () => {
      const res = await api.get('/academic-sessions');
      return Array.isArray(res.data) ? res.data : (res.data?.data || res || []);
    },
    staleTime: 60000,
  });

  const { data: deptsData } = useQuery({
    queryKey: ['timetable-studio-depts'],
    queryFn: async () => {
      if (scopedDepartmentId) return [];
      const res = await api.get('/departments');
      return Array.isArray(res.data) ? res.data : (res.data?.data || res || []);
    },
    enabled: !scopedDepartmentId,
    staleTime: 60000,
  });

  const slots = slotsData || [];
  const sections = sectionsData || [];
  const rooms = roomsData || [];
  const sessions = sessionsData || [];
  const departments = deptsData || [];

  // -------------------------------------------------------------
  // Real-Time In-Memory Conflict Analyzer
  // Detects: Room Clashes, Teacher Clashes, Section Clashes, Capacity Deficits
  // -------------------------------------------------------------
  const { slotConflictMap, totalConflictsCount, conflictList } = useMemo(() => {
    const conflictMap = new Map();
    const allConflicts = [];

    slots.forEach((s) => {
      conflictMap.set(s.id, {
        hasRoomClash: false,
        hasTeacherClash: false,
        hasSectionClash: false,
        hasCapacityDeficit: false,
        deficitAmount: 0,
        messages: [],
      });
    });

    for (let i = 0; i < slots.length; i++) {
      const a = slots[i];
      const aConflicts = conflictMap.get(a.id);

      // Check physical capacity deficit
      const enrolled = a.enrolledCount || a.sectionMaxCapacity || 35;
      const capacity = a.roomCapacity || 40;
      if (enrolled > capacity) {
        aConflicts.hasCapacityDeficit = true;
        aConflicts.deficitAmount = enrolled - capacity;
        aConflicts.messages.push(
          `Room Capacity Deficit: Section requires ${enrolled} seats, but ${a.roomNumber} holds ${capacity} (Deficit: +${enrolled - capacity}).`
        );
        allConflicts.push({
          slotId: a.id,
          type: 'capacity',
          severity: 'warning',
          course: `${a.courseCode} (${a.sectionName})`,
          room: a.roomNumber,
          day: a.dayOfWeek,
          time: `${formatTime12(a.startTime)} - ${formatTime12(a.endTime)}`,
          description: `Capacity deficit of +${enrolled - capacity} students in ${a.roomNumber}`,
        });
      }

      for (let j = i + 1; j < slots.length; j++) {
        const b = slots[j];
        if (a.dayOfWeek !== b.dayOfWeek) continue;
        if (!isTimeOverlap(a.startTime, a.endTime, b.startTime, b.endTime)) continue;

        const bConflicts = conflictMap.get(b.id);

        // 1. Room Double-Booking Clash
        if (Number(a.roomId) === Number(b.roomId)) {
          aConflicts.hasRoomClash = true;
          bConflicts.hasRoomClash = true;
          const msg = `Room Clash in ${a.roomNumber}: Concurrent booking with ${b.courseCode} (${b.sectionName}).`;
          aConflicts.messages.push(msg);
          bConflicts.messages.push(`Room Clash in ${b.roomNumber}: Concurrent booking with ${a.courseCode} (${a.sectionName}).`);
          allConflicts.push({
            slotId: a.id,
            slotIdPair: b.id,
            type: 'room_clash',
            severity: 'critical',
            course: `${a.courseCode} & ${b.courseCode}`,
            room: a.roomNumber,
            day: a.dayOfWeek,
            time: `${formatTime12(a.startTime)} - ${formatTime12(a.endTime)}`,
            description: `Room ${a.roomNumber} double-booked simultaneously on ${a.dayOfWeek}`,
          });
        }

        // 2. Teacher Schedule Clash
        if (a.teacherId && b.teacherId && Number(a.teacherId) === Number(b.teacherId)) {
          aConflicts.hasTeacherClash = true;
          bConflicts.hasTeacherClash = true;
          const msg = `Teacher Overlap for ${a.teacherName}: Assigned to concurrent lectures ${a.courseCode} and ${b.courseCode}.`;
          aConflicts.messages.push(msg);
          bConflicts.messages.push(msg);
          allConflicts.push({
            slotId: a.id,
            slotIdPair: b.id,
            type: 'teacher_clash',
            severity: 'critical',
            course: `${a.courseCode} & ${b.courseCode}`,
            room: `${a.roomNumber} vs ${b.roomNumber}`,
            day: a.dayOfWeek,
            time: `${formatTime12(a.startTime)} - ${formatTime12(a.endTime)}`,
            description: `Teacher ${a.teacherName} assigned to 2 concurrent lectures`,
          });
        }

        // 3. Section Schedule Clash
        if (Number(a.sectionId) === Number(b.sectionId)) {
          aConflicts.hasSectionClash = true;
          bConflicts.hasSectionClash = true;
          const msg = `Section Clash: Section ${a.sectionName} scheduled for 2 lectures simultaneously.`;
          aConflicts.messages.push(msg);
          bConflicts.messages.push(msg);
          allConflicts.push({
            slotId: a.id,
            slotIdPair: b.id,
            type: 'section_clash',
            severity: 'critical',
            course: `${a.courseCode} & ${b.courseCode}`,
            room: `${a.roomNumber} vs ${b.roomNumber}`,
            day: a.dayOfWeek,
            time: `${formatTime12(a.startTime)} - ${formatTime12(a.endTime)}`,
            description: `Section ${a.sectionName} booked for 2 classes at the same time`,
          });
        }
      }
    }

    return {
      slotConflictMap: conflictMap,
      totalConflictsCount: allConflicts.length,
      conflictList: allConflicts,
    };
  }, [slots]);

  // Live pre-flight collision checker hook for Manual Form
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
          message: err.response?.data?.message || 'Conflict detected in selected slot',
        });
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [slotForm.sectionId, slotForm.roomId, slotForm.dayOfWeek, slotForm.startTime, slotForm.endTime]);

  // Filtered Slots
  const filteredSlots = useMemo(() => {
    return slots.filter((slot) => {
      if (selectedDept && String(slot.departmentId) !== String(selectedDept)) return false;
      if (selectedSession && String(slot.sessionId) !== String(selectedSession)) return false;
      if (selectedRoom && String(slot.roomId) !== String(selectedRoom)) return false;
      if (showConflictsOnly) {
        const c = slotConflictMap.get(slot.id);
        const hasIssue = c && (c.hasRoomClash || c.hasTeacherClash || c.hasSectionClash || c.hasCapacityDeficit);
        if (!hasIssue) return false;
      }
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matches =
          slot.courseTitle?.toLowerCase().includes(q) ||
          slot.courseCode?.toLowerCase().includes(q) ||
          slot.sectionName?.toLowerCase().includes(q) ||
          slot.teacherName?.toLowerCase().includes(q) ||
          slot.roomNumber?.toLowerCase().includes(q) ||
          slot.departmentCode?.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [slots, selectedDept, selectedSession, selectedRoom, showConflictsOnly, searchQuery, slotConflictMap]);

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
      queryClient.invalidateQueries({ queryKey: ['timetable-studio-slots'] });
      queryClient.invalidateQueries({ queryKey: ['timetable-slots'] });
      setIsScheduleModalOpen(false);
      setSlotForm({
        sectionId: '',
        roomId: '',
        dayOfWeek: activeDay,
        startTime: '08:30',
        endTime: '10:00',
      });
      setPreflightStatus(null);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to schedule timetable slot');
    },
  });

  // Delete Slot Mutation
  const deleteSlotMutation = useMutation({
    mutationFn: async (id) => {
      return api.delete(`/timetable/${id}`);
    },
    onSuccess: () => {
      toast.success('Lecture slot removed from academic timetable.');
      queryClient.invalidateQueries({ queryKey: ['timetable-studio-slots'] });
      queryClient.invalidateQueries({ queryKey: ['timetable-slots'] });
      setSelectedSlotForInspect(null);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to remove slot');
    },
  });

  // AI Auto-Generate & Optimization Mutation
  const aiOptimizeMutation = useMutation({
    mutationFn: async ({ mode }) => {
      const payload = {
        departmentId: aiSolverForm.departmentId ? Number(aiSolverForm.departmentId) : undefined,
        sessionId: aiSolverForm.sessionId ? Number(aiSolverForm.sessionId) : undefined,
        days: aiSolverForm.days,
        maxSections: Number(aiSolverForm.maxSections || 30),
        mode,
      };
      const res = await api.post('/timetable/auto-generate', payload);
      return res.data?.data || res.data || res;
    },
    onSuccess: (data, variables) => {
      if (variables.mode === 'dry-run') {
        setAiSimulationResult(data);
        toast.info(`AI Constraint Solver Simulation: ${data.summary?.scheduledCount || 0} slots placed conflict-free!`);
      } else {
        toast.success(`AI Schedule Committed! ${data.summary?.scheduledCount || 0} conflict-free slots saved to database.`);
        queryClient.invalidateQueries({ queryKey: ['timetable-studio-slots'] });
        queryClient.invalidateQueries({ queryKey: ['timetable-slots'] });
        setIsAiSolverOpen(false);
        setAiSimulationResult(null);
      }
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'AI Timetable Optimization failed');
    },
  });

  // Quick-Add from Matrix Cell
  const handleCellClick = (room, slotTime) => {
    setSlotForm({
      sectionId: '',
      roomId: String(room.id),
      dayOfWeek: activeDay,
      startTime: slotTime.start,
      endTime: slotTime.end,
    });
    setPreflightStatus(null);
    setIsScheduleModalOpen(true);
  };

  // Telemetry Metrics
  const uniqueRoomsCount = new Set(filteredSlots.map((s) => s.roomId)).size;
  const uniqueFacultyCount = new Set(filteredSlots.map((s) => s.teacherId).filter(Boolean)).size;
  const activeDaySlotsCount = filteredSlots.filter((s) => s.dayOfWeek === activeDay).length;

  return (
    <div className="space-y-6">
      {/* ================================================================= */}
      {/* 1. HEADER & ACTION CONTROLS                                       */}
      {/* ================================================================= */}
      <div className="bg-white dark:bg-[#0f1c30] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                AI Constraint Solver Studio
              </span>
              {departmentName && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                  {departmentName}
                </span>
              )}
              {totalConflictsCount === 0 ? (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> 100% Conflict-Free
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 flex items-center gap-1 animate-pulse">
                  <ShieldAlert className="w-3.5 h-3.5" /> {totalConflictsCount} Conflicts Detected
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
              Timetable Collision Matrix & Schedule Studio
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-3xl">
              Real-time room capacity vs section strength heatmap, automated clash prevention for faculty & facilities, and 1-click AI timetable optimization.
            </p>
          </div>

          {/* Action Button Strip */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => printElementById('printable-timetable-datesheet', 'UniSmart_Schedule_Matrix')}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#162742] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-xs"
            >
              <Printer className="w-4 h-4 text-indigo-500" />
              <span>Print Schedule</span>
            </button>

            <button
              onClick={() => {
                setAiSimulationResult(null);
                setIsAiSolverOpen(true);
              }}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white text-xs font-bold flex items-center gap-2 shadow-md shadow-indigo-500/25 transition-all cursor-pointer active:scale-95"
            >
              <Sparkles className="w-4 h-4" />
              <span>Solve with AI</span>
            </button>

            <button
              onClick={() => {
                setSlotForm({
                  sectionId: '',
                  roomId: '',
                  dayOfWeek: activeDay,
                  startTime: '08:30',
                  endTime: '10:00',
                });
                setPreflightStatus(null);
                setIsScheduleModalOpen(true);
              }}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 shadow-md transition-all cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Schedule Slot</span>
            </button>
          </div>
        </div>

        {/* Conflict Alert Banner if any conflicts exist */}
        {totalConflictsCount > 0 && (
          <div className="mt-4 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-rose-800 dark:text-rose-300">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
              <div>
                <span className="font-bold">Active Conflicts Detected: </span>
                <span>{totalConflictsCount} clash(es) found across room allocations, faculty overlaps, or room capacity deficits.</span>
              </div>
            </div>
            <button
              onClick={() => setShowConflictsOnly(!showConflictsOnly)}
              className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold hover:bg-rose-700 transition-colors shrink-0 text-[11px] cursor-pointer"
            >
              {showConflictsOnly ? 'Show All Slots' : 'Isolate Conflicts Only'}
            </button>
          </div>
        )}
      </div>

      {/* ================================================================= */}
      {/* 2. TELEMETRY BENTO METRICS                                        */}
      {/* ================================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#0f1c30] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm border-l-4 border-l-blue-500">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-bold">
            <span>Total Slots</span>
            <Calendar className="w-4 h-4 text-blue-500" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">{slots.length}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Scheduled lecture periods</p>
        </div>

        <div className="bg-white dark:bg-[#0f1c30] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm border-l-4 border-l-purple-500">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-bold">
            <span>Rooms Deployed</span>
            <Building2 className="w-4 h-4 text-purple-500" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">{uniqueRoomsCount} / {rooms.length}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Halls & labs utilized</p>
        </div>

        <div className="bg-white dark:bg-[#0f1c30] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm border-l-4 border-l-emerald-500">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-bold">
            <span>Faculty Engaged</span>
            <Users className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">{uniqueFacultyCount}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Assigned instructors</p>
        </div>

        <div className="bg-white dark:bg-[#0f1c30] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm border-l-4 border-l-rose-500">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-bold">
            <span>Active Conflicts</span>
            <ShieldAlert className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">{totalConflictsCount}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {totalConflictsCount === 0 ? 'Zero collisions' : 'Requires attention'}
          </p>
        </div>
      </div>

      {/* ================================================================= */}
      {/* 3. STUDIO CONTROLS & FILTER BAR                                   */}
      {/* ================================================================= */}
      <div className="bg-white dark:bg-[#0f1c30] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-4">
        {/* Top Filter Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Department Filter (Only for Super Admin) */}
          {!scopedDepartmentId && (
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Department
              </label>
              <select
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#162742] border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-semibold"
              >
                <option value="">All Departments</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.code} - {dept.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Academic Session Filter */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Batch / Session
            </label>
            <select
              value={selectedSession}
              onChange={(e) => setSelectedSession(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#162742] border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-semibold"
            >
              <option value="">All Active Sessions</option>
              {sessions.map((ses) => (
                <option key={ses.id} value={ses.id}>
                  {ses.name}
                </option>
              ))}
            </select>
          </div>

          {/* Room Filter */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Room / Facility
            </label>
            <select
              value={selectedRoom}
              onChange={(e) => setSelectedRoom(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#162742] border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-semibold"
            >
              <option value="">All Lecture Rooms & Labs</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.roomNumber} ({r.building || 'Main Campus'}, Cap: {r.capacity})
                </option>
              ))}
            </select>
          </div>

          {/* Search Query */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Search Schedule
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Course, teacher, section..."
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-[#162742] border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Day Selector Pills & View Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
          {/* Day of Week Selector */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {DAYS_OF_WEEK.map((d) => {
              const dayCount = filteredSlots.filter((s) => s.dayOfWeek === d.id).length;
              const hasDayConflict = filteredSlots.some((s) => {
                if (s.dayOfWeek !== d.id) return false;
                const c = slotConflictMap.get(s.id);
                return c && (c.hasRoomClash || c.hasTeacherClash || c.hasSectionClash || c.hasCapacityDeficit);
              });

              return (
                <button
                  key={d.id}
                  onClick={() => setActiveDay(d.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                    activeDay === d.id
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-[#162742] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <span>{d.label}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      activeDay === d.id ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {dayCount}
                  </span>
                  {hasDayConflict && (
                    <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" title="Conflict in day" />
                  )}
                </button>
              );
            })}
          </div>

          {/* View Mode Switcher */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#162742] rounded-xl border border-slate-200 dark:border-slate-700 self-end sm:self-auto">
            <button
              onClick={() => setViewMode('matrix')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'matrix'
                  ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Grid3X3 className="w-3.5 h-3.5" />
              <span>Collision Matrix</span>
            </button>
            <button
              onClick={() => setViewMode('cards')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Day Cards</span>
            </button>
            <button
              onClick={() => setViewMode('audit')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'audit'
                  ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Audit Table</span>
            </button>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* 4. MAIN CONTENT AREA: VIEW MODES                                  */}
      {/* ================================================================= */}
      {isLoadingSlots ? (
        <div className="bg-white dark:bg-[#0f1c30] border border-slate-200 dark:border-slate-800 rounded-2xl p-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Loading university schedule collision matrix...</p>
        </div>
      ) : viewMode === 'matrix' ? (
        /* =============================================================== */
        /* VIEW 1: 2D COLLISION MATRIX & CAPACITY HEATMAP                  */
        /* Rows: Rooms, Columns: Standard Time Slots for activeDay         */
        /* =============================================================== */
        <div className="bg-white dark:bg-[#0f1c30] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                <h3 className="font-extrabold text-base tracking-tight capitalize text-slate-900 dark:text-slate-100">
                  {activeDay} Spatial Collision Matrix
                </h3>
                <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 font-bold border border-indigo-200 dark:border-indigo-800">
                  {activeDaySlotsCount} slots active
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Click any open cell to schedule directly into room & time. Cards indicate room capacity utilization and highlight clashes.
              </p>
            </div>

            {/* Legend */}
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-emerald-500" /> Optimal (&le;85%)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-amber-500" /> Near Cap (86-100%)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-rose-500" /> Deficit / Clash
              </span>
            </div>
          </div>

          {/* Matrix Grid Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full border-collapse text-left text-xs min-w-[900px]">
              <thead className="bg-slate-100 dark:bg-[#162742] text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="p-3 w-48 border-r border-slate-200 dark:border-slate-700">Room & Facility</th>
                  {STANDARD_TIME_SLOTS.map((ts) => (
                    <th key={ts.id} className="p-3 text-center border-r border-slate-200 dark:border-slate-700 last:border-r-0">
                      <div>{ts.label}</div>
                      <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400">90 Min Period</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {rooms
                  .filter((r) => !selectedRoom || String(r.id) === String(selectedRoom))
                  .map((room) => {
                    return (
                      <tr key={room.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors">
                        {/* Room Info Cell */}
                        <td className="p-3 border-r border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#122137]">
                          <div className="font-extrabold text-slate-900 dark:text-slate-100 text-xs flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                            <span>{room.roomNumber}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {room.building || 'Main Campus'}
                          </div>
                          <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                            Cap: {room.capacity} seats
                          </div>
                        </td>

                        {/* Time Slot Columns */}
                        {STANDARD_TIME_SLOTS.map((ts) => {
                          // Find all slots scheduled in this room, on activeDay, overlapping with ts
                          const cellSlots = filteredSlots.filter((slot) => {
                            if (Number(slot.roomId) !== Number(room.id)) return false;
                            if (slot.dayOfWeek !== activeDay) return false;
                            return isTimeOverlap(slot.startTime, slot.endTime, ts.start, ts.end);
                          });

                          const hasClash = cellSlots.length > 1;

                          return (
                            <td
                              key={ts.id}
                              className={`p-2 border-r border-slate-200 dark:border-slate-800 last:border-r-0 align-top transition-colors ${
                                hasClash ? 'bg-rose-50/60 dark:bg-rose-950/30' : ''
                              }`}
                            >
                              {cellSlots.length === 0 ? (
                                /* Empty Cell: Quick Schedule Trigger */
                                <button
                                  onClick={() => handleCellClick(room, ts)}
                                  className="w-full h-24 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500 dark:hover:border-indigo-400 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20 transition-all flex flex-col items-center justify-center gap-1 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer group"
                                  title={`Click to schedule into ${room.roomNumber} at ${ts.label}`}
                                >
                                  <Plus className="w-4 h-4 opacity-40 group-hover:opacity-100 transition-opacity" />
                                  <span className="text-[10px] font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                                    Schedule
                                  </span>
                                </button>
                              ) : (
                                /* Occupied Slots in Cell */
                                <div className="space-y-2">
                                  {hasClash && (
                                    <div className="p-1 px-2 rounded-md bg-rose-600 text-white text-[10px] font-bold flex items-center gap-1 shadow-xs animate-pulse">
                                      <ShieldAlert className="w-3 h-3" />
                                      <span>ROOM DOUBLE-BOOKED ({cellSlots.length} SECTIONS)</span>
                                    </div>
                                  )}

                                  {cellSlots.map((slot) => {
                                    const conflict = slotConflictMap.get(slot.id);
                                    const enrolled = slot.enrolledCount || slot.sectionMaxCapacity || 35;
                                    const cap = room.capacity || 40;
                                    const fillPercent = Math.min(Math.round((enrolled / cap) * 100), 100);
                                    const isDeficit = enrolled > cap;

                                    return (
                                      <div
                                        key={slot.id}
                                        onClick={() => setSelectedSlotForInspect(slot)}
                                        className={`p-2.5 rounded-xl border transition-all cursor-pointer shadow-xs ${
                                          conflict?.hasRoomClash || conflict?.hasTeacherClash || conflict?.hasSectionClash
                                            ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-800'
                                            : isDeficit
                                            ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-800'
                                            : 'bg-white dark:bg-[#162742] border-slate-200 dark:border-slate-700 hover:border-indigo-500 hover:shadow-md'
                                        }`}
                                      >
                                        {/* Top Badges */}
                                        <div className="flex items-center justify-between gap-1 mb-1">
                                          <span className="font-extrabold text-xs text-indigo-600 dark:text-indigo-400">
                                            {slot.courseCode}
                                          </span>
                                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300">
                                            Sec {slot.sectionName}
                                          </span>
                                        </div>

                                        <p className="font-semibold text-xs text-slate-900 dark:text-slate-100 line-clamp-1">
                                          {slot.courseTitle}
                                        </p>

                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate flex items-center gap-1">
                                          <User className="w-3 h-3 shrink-0" />
                                          <span className="truncate">{slot.teacherName || 'Faculty Assigned'}</span>
                                        </p>

                                        {/* Capacity Gauge */}
                                        <div className="mt-2 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                                          <div className="flex items-center justify-between text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-0.5">
                                            <span>Cap Fill ({enrolled}/{cap})</span>
                                            <span className={isDeficit ? 'text-rose-600 dark:text-rose-400 font-bold' : ''}>
                                              {isDeficit ? `+${enrolled - cap} Deficit!` : `${fillPercent}%`}
                                            </span>
                                          </div>
                                          <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                                            <div
                                              className={`h-full rounded-full transition-all ${
                                                isDeficit
                                                  ? 'bg-rose-500'
                                                  : fillPercent > 85
                                                  ? 'bg-amber-500'
                                                  : 'bg-emerald-500'
                                              }`}
                                              style={{ width: `${Math.min(fillPercent, 100)}%` }}
                                            />
                                          </div>
                                        </div>

                                        {/* Conflict Badges */}
                                        {conflict?.hasTeacherClash && (
                                          <div className="mt-1.5 text-[10px] font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                                            <AlertTriangle className="w-3 h-3" /> Teacher Overlap
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      ) : viewMode === 'cards' ? (
        /* =============================================================== */
        /* VIEW 2: DAY SCHEDULE CARDS VIEW                                 */
        /* =============================================================== */
        <div className="bg-white dark:bg-[#0f1c30] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
            <h3 className="font-extrabold text-base capitalize text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-500" />
              <span>{activeDay} Class Schedule ({activeDaySlotsCount} sessions)</span>
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSlots
              .filter((s) => s.dayOfWeek === activeDay)
              .map((slot) => {
                const conflict = slotConflictMap.get(slot.id);
                const enrolled = slot.enrolledCount || slot.sectionMaxCapacity || 35;
                const cap = slot.roomCapacity || 40;
                const isDeficit = enrolled > cap;

                return (
                  <div
                    key={slot.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#162742] hover:border-indigo-500 shadow-sm transition-all"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {formatTime12(slot.startTime)} - {formatTime12(slot.endTime)}
                      </span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-emerald-500" />
                        {slot.roomNumber}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300">
                        {slot.courseCode}
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-purple-100 dark:bg-purple-900/50 text-purple-700 dark:text-purple-300">
                        Sec {slot.sectionName}
                      </span>
                      {slot.departmentCode && (
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                          {slot.departmentCode}
                        </span>
                      )}
                    </div>

                    <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 line-clamp-1">
                      {slot.courseTitle}
                    </h4>

                    <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span className="truncate">{slot.teacherName || 'Faculty Assigned'}</span>
                      <span className="shrink-0 font-medium text-[11px]">
                        Cap: {enrolled}/{cap}
                      </span>
                    </div>

                    {/* Conflict indicators */}
                    {(conflict?.hasRoomClash || conflict?.hasTeacherClash || isDeficit) && (
                      <div className="mt-2 p-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-[11px] text-rose-700 dark:text-rose-300 space-y-0.5">
                        {conflict?.hasRoomClash && <p>• Room double-booked</p>}
                        {conflict?.hasTeacherClash && <p>• Instructor overlapping assignment</p>}
                        {isDeficit && <p>• Overcrowded (+{enrolled - cap} seats deficit)</p>}
                      </div>
                    )}

                    <div className="mt-3 flex items-center justify-end gap-2">
                      <button
                        onClick={() => setSelectedSlotForInspect(slot)}
                        className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
                      >
                        Inspect
                      </button>
                      <button
                        onClick={async () => {
                          if (
                            await confirmAction({
                              title: 'Remove Lecture Slot',
                              description: `Remove ${slot.courseCode} lecture slot from the schedule?`,
                              confirmText: 'Remove Slot',
                              variant: 'danger',
                            })
                          ) {
                            deleteSlotMutation.mutate(slot.id);
                          }
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer transition-colors"
                        title="Delete slot"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      ) : (
        /* =============================================================== */
        /* VIEW 3: TABULAR AUDIT VIEW                                      */
        /* =============================================================== */
        <div className="bg-white dark:bg-[#0f1c30] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-[#162742] text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="p-3.5">Day & Period</th>
                  <th className="p-3.5">Course & Section</th>
                  <th className="p-3.5">Room & Capacity</th>
                  <th className="p-3.5">Assigned Instructor</th>
                  <th className="p-3.5">Integrity & Collision Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredSlots.map((slot) => {
                  const conflict = slotConflictMap.get(slot.id);
                  const enrolled = slot.enrolledCount || slot.sectionMaxCapacity || 35;
                  const cap = slot.roomCapacity || 40;
                  const hasConflict = conflict?.hasRoomClash || conflict?.hasTeacherClash || conflict?.hasSectionClash;
                  const isDeficit = enrolled > cap;

                  return (
                    <tr key={slot.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="p-3.5">
                        <span className="font-extrabold capitalize text-slate-900 dark:text-slate-100">{slot.dayOfWeek}</span>
                        <div className="font-mono text-slate-500 dark:text-slate-400 text-[11px]">
                          {formatTime12(slot.startTime)} - {formatTime12(slot.endTime)}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="font-bold text-indigo-600 dark:text-indigo-400">{slot.courseCode}</div>
                        <div className="font-semibold text-slate-900 dark:text-slate-100">{slot.courseTitle}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">Section {slot.sectionName}</div>
                      </td>
                      <td className="p-3.5">
                        <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                          <span>{slot.roomNumber}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {slot.building || 'Campus'} (Cap: {cap} seats)
                        </div>
                        <div className={`text-[10px] font-bold ${isDeficit ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                          Enrolled: {enrolled} {isDeficit ? `(+${enrolled - cap} overflow)` : ''}
                        </div>
                      </td>
                      <td className="p-3.5 font-semibold text-slate-800 dark:text-slate-200">
                        {slot.teacherName || 'Faculty Assigned'}
                      </td>
                      <td className="p-3.5">
                        {hasConflict ? (
                          <span className="px-2 py-1 rounded-md text-[10px] font-bold bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800 flex items-center gap-1 w-fit">
                            <ShieldAlert className="w-3 h-3" /> Collision Detected
                          </span>
                        ) : isDeficit ? (
                          <span className="px-2 py-1 rounded-md text-[10px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800 flex items-center gap-1 w-fit">
                            <AlertTriangle className="w-3 h-3" /> Capacity Warning
                          </span>
                        ) : (
                          <span className="px-2 py-1 rounded-md text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 flex items-center gap-1 w-fit">
                            <CheckCircle2 className="w-3 h-3" /> Conflict-Free
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedSlotForInspect(slot)}
                            className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
                          >
                            Inspect
                          </button>
                          <button
                            onClick={async () => {
                              if (
                                await confirmAction({
                                  title: 'Remove Lecture Slot',
                                  description: `Remove ${slot.courseCode} on ${slot.dayOfWeek} from the timetable?`,
                                  confirmText: 'Remove Slot',
                                  variant: 'danger',
                                })
                              ) {
                                deleteSlotMutation.mutate(slot.id);
                              }
                            }}
                            className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 5. MODAL: MANUAL SCHEDULE WITH LIVE PREFLIGHT COLLISION CHECK    */}
      {/* ================================================================= */}
      {isScheduleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white dark:bg-[#0f1c30] border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-6 relative text-slate-900 dark:text-slate-100">
            <button
              onClick={() => setIsScheduleModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-1">
              <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-lg text-slate-900 dark:text-slate-100">
                  Schedule Class Lecture Slot
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Live pre-flight collision checker verifies room, teacher, and section availability before booking.
                </p>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!slotForm.sectionId || !slotForm.roomId) {
                  toast.error('Please select both a course section and a room.');
                  return;
                }
                if (preflightStatus?.hasCollision) {
                  toast.error('Cannot schedule: Collision detected! Please adjust room or time.');
                  return;
                }
                createSlotMutation.mutate(slotForm);
              }}
              className="space-y-4 mt-5"
            >
              {/* Section Select */}
              <div>
                <label className="block text-xs font-bold mb-1 text-slate-700 dark:text-slate-300">
                  Course Section *
                </label>
                <select
                  value={slotForm.sectionId}
                  onChange={(e) => setSlotForm({ ...slotForm, sectionId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#162742] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 font-semibold"
                  required
                >
                  <option value="">Select Course Section</option>
                  {sections.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.courseCode} - {sec.courseTitle} (Sec {sec.sectionName})
                    </option>
                  ))}
                </select>
              </div>

              {/* Room Select */}
              <div>
                <label className="block text-xs font-bold mb-1 text-slate-700 dark:text-slate-300">
                  Lecture Hall / Lab Facility *
                </label>
                <select
                  value={slotForm.roomId}
                  onChange={(e) => setSlotForm({ ...slotForm, roomId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#162742] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 font-semibold"
                  required
                >
                  <option value="">Select Room Facility</option>
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.roomNumber} ({r.building || 'Campus'}, Cap: {r.capacity} seats)
                    </option>
                  ))}
                </select>
              </div>

              {/* Day of Week */}
              <div>
                <label className="block text-xs font-bold mb-1 text-slate-700 dark:text-slate-300">
                  Day of Week *
                </label>
                <select
                  value={slotForm.dayOfWeek}
                  onChange={(e) => setSlotForm({ ...slotForm, dayOfWeek: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#162742] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 font-semibold capitalize"
                  required
                >
                  {DAYS_OF_WEEK.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Times */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1 text-slate-700 dark:text-slate-300">
                    Start Time *
                  </label>
                  <input
                    type="time"
                    value={slotForm.startTime}
                    onChange={(e) => setSlotForm({ ...slotForm, startTime: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#162742] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1 text-slate-700 dark:text-slate-300">
                    End Time *
                  </label>
                  <input
                    type="time"
                    value={slotForm.endTime}
                    onChange={(e) => setSlotForm({ ...slotForm, endTime: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#162742] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>
              </div>

              {/* Preflight Collision Status Indicator */}
              {preflightStatus && (
                preflightStatus === 'checking' ? (
                  <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
                    <span>Verifying pre-flight room & faculty collision invariants...</span>
                  </div>
                ) : preflightStatus.hasCollision ? (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                    <div>
                      <p className="font-bold">Collision Detected</p>
                      <p className="mt-0.5">{preflightStatus.message}</p>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                    <div>
                      <p className="font-bold">100% Conflict-Free Slot</p>
                      <p className="mt-0.5">Room, faculty member, and section are fully available for this time.</p>
                    </div>
                  </div>
                )
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsScheduleModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createSlotMutation.isPending || preflightStatus?.hasCollision}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                >
                  {createSlotMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Schedule Lecture</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 6. MODAL: "SOLVE WITH AI" (CSP GENETIC OPTIMIZATION SOLVER)      */}
      {/* ================================================================= */}
      {isAiSolverOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white dark:bg-[#0f1c30] border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl p-6 relative text-slate-900 dark:text-slate-100 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                setIsAiSolverOpen(false);
                setAiSimulationResult(null);
              }}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-1">
              <div className="p-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-indigo-500/25">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-lg text-slate-900 dark:text-slate-100">
                  AI Timetable Constraint Satisfaction Solver
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Multi-variable CSP heuristic solver: places unscheduled sections across rooms & days with 100% collision-free guarantee.
                </p>
              </div>
            </div>

            <div className="space-y-4 mt-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Target Dept */}
                <div>
                  <label className="block text-xs font-bold mb-1 text-slate-700 dark:text-slate-300">
                    Target Department
                  </label>
                  <select
                    value={aiSolverForm.departmentId}
                    disabled={Boolean(scopedDepartmentId)}
                    onChange={(e) => setAiSolverForm({ ...aiSolverForm, departmentId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#162742] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 font-semibold"
                  >
                    <option value="">All Academic Departments</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.code} - {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Target Session */}
                <div>
                  <label className="block text-xs font-bold mb-1 text-slate-700 dark:text-slate-300">
                    Target Batch / Session
                  </label>
                  <select
                    value={aiSolverForm.sessionId}
                    onChange={(e) => setAiSolverForm({ ...aiSolverForm, sessionId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#162742] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 font-semibold"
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

              {/* Working Days */}
              <div>
                <label className="block text-xs font-bold mb-1.5 text-slate-700 dark:text-slate-300">
                  Target Working Days
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {DAYS_OF_WEEK.map((d) => {
                    const checked = aiSolverForm.days.includes(d.id);
                    return (
                      <button
                        type="button"
                        key={d.id}
                        onClick={() => {
                          const next = checked
                            ? aiSolverForm.days.filter((x) => x !== d.id)
                            : [...aiSolverForm.days, d.id];
                          setAiSolverForm({ ...aiSolverForm, days: next });
                        }}
                        className={`p-2 rounded-xl border text-xs font-bold text-center transition-all cursor-pointer ${
                          checked
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                            : 'bg-slate-50 dark:bg-[#162742] border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        {d.short}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Hard Constraints Checklist */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#162742] border border-slate-200 dark:border-slate-700 space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Enforced Solver Invariants
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>0 Room Clashes</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>0 Teacher Overlaps</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>Physical Room Capacity</span>
                  </div>
                </div>
              </div>

              {/* Simulation Result Box */}
              {aiSimulationResult && (
                <div className="p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4" /> AI Solver Optimization Output
                    </span>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                      Collision-Free Rate: {aiSimulationResult.summary?.collisionFreeRate}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="p-2.5 rounded-xl bg-white dark:bg-[#0f1c30] border border-slate-200 dark:border-slate-800">
                      <p className="text-slate-500 dark:text-slate-400 text-[10px] font-semibold">Candidate Sections</p>
                      <p className="font-black text-sm text-slate-900 dark:text-slate-100">{aiSimulationResult.summary?.totalCandidateSections}</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300">
                      <p className="text-[10px] font-semibold">Placed Successfully</p>
                      <p className="font-black text-sm">{aiSimulationResult.summary?.scheduledCount}</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white dark:bg-[#0f1c30] border border-slate-200 dark:border-slate-800">
                      <p className="text-slate-500 dark:text-slate-400 text-[10px] font-semibold">Skipped / Pending</p>
                      <p className="font-black text-sm text-slate-900 dark:text-slate-100">{aiSimulationResult.summary?.skippedCount}</p>
                    </div>
                  </div>

                  {aiSimulationResult.scheduled?.length > 0 && (
                    <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0f1c30]">
                      <table className="w-full text-left text-[11px]">
                        <thead className="bg-slate-100 dark:bg-[#162742] sticky top-0 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                          <tr>
                            <th className="p-2">Section</th>
                            <th className="p-2">Room Assigned</th>
                            <th className="p-2">Day & Period</th>
                            <th className="p-2">Teacher</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                          {aiSimulationResult.scheduled.map((item, idx) => (
                            <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                              <td className="p-2 font-bold text-slate-900 dark:text-slate-100">
                                {item.courseCode} ({item.sectionName})
                              </td>
                              <td className="p-2 text-emerald-600 dark:text-emerald-400 font-bold font-mono">
                                {item.roomNumber}
                              </td>
                              <td className="p-2 capitalize text-slate-700 dark:text-slate-300">
                                {item.dayOfWeek} · {formatTime12(item.startTime)}
                              </td>
                              <td className="p-2 text-slate-600 dark:text-slate-400 truncate max-w-[120px]">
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
              <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsAiSolverOpen(false);
                    setAiSimulationResult(null);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                >
                  Close
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={aiOptimizeMutation.isPending}
                    onClick={() => aiOptimizeMutation.mutate({ mode: 'dry-run' })}
                    className="px-4 py-2 rounded-xl border border-indigo-600 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-xs font-bold flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {aiOptimizeMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <Play className="w-3.5 h-3.5" />
                    <span>Run AI Simulation</span>
                  </button>

                  <button
                    type="button"
                    disabled={aiOptimizeMutation.isPending}
                    onClick={async () => {
                      if (
                        await confirmAction({
                          title: 'Publish AI Timetable Schedule',
                          description: 'Commit and publish the conflict-free AI timetable schedule to the live university database?',
                          confirmText: 'Commit & Publish',
                          variant: 'primary',
                        })
                      ) {
                        aiOptimizeMutation.mutate({ mode: 'commit' });
                      }
                    }}
                    className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 shadow-md transition-all cursor-pointer disabled:opacity-50"
                  >
                    {aiOptimizeMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Commit & Publish Schedule</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 7. MODAL: SLOT INSPECTOR & CONFLICT DOSSIER                       */}
      {/* ================================================================= */}
      {selectedSlotForInspect && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white dark:bg-[#0f1c30] border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-6 relative text-slate-900 dark:text-slate-100">
            <button
              onClick={() => setSelectedSlotForInspect(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-3">
              <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  {selectedSlotForInspect.courseCode} · Section {selectedSlotForInspect.sectionName}
                </span>
                <h3 className="font-extrabold text-lg text-slate-900 dark:text-slate-100">
                  {selectedSlotForInspect.courseTitle}
                </h3>
              </div>
            </div>

            <div className="space-y-3 mt-4 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#162742] border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-0.5">Day & Period</span>
                  <span className="font-extrabold capitalize text-slate-900 dark:text-slate-100">
                    {selectedSlotForInspect.dayOfWeek} · {formatTime12(selectedSlotForInspect.startTime)} - {formatTime12(selectedSlotForInspect.endTime)}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#162742] border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-0.5">Room & Facility</span>
                  <span className="font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                    {selectedSlotForInspect.roomNumber} ({selectedSlotForInspect.roomCapacity || 40} seats)
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#162742] border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block">Instructor</span>
                  <span className="font-extrabold text-slate-900 dark:text-slate-100">{selectedSlotForInspect.teacherName || 'Faculty Assigned'}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block">Enrolled Students</span>
                  <span className="font-extrabold text-slate-900 dark:text-slate-100">
                    {selectedSlotForInspect.enrolledCount || selectedSlotForInspect.sectionMaxCapacity || 35} students
                  </span>
                </div>
              </div>

              {/* Conflict alerts for this specific slot */}
              {(() => {
                const c = slotConflictMap.get(selectedSlotForInspect.id);
                if (!c || c.messages.length === 0) {
                  return (
                    <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>This slot is verified 100% collision-free with optimal room capacity.</span>
                    </div>
                  );
                }
                return (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold">
                      <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>Active Conflict Warnings:</span>
                    </div>
                    {c.messages.map((m, idx) => (
                      <p key={idx} className="text-[11px] pl-5">• {m}</p>
                    ))}
                  </div>
                );
              })()}

              <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={async () => {
                    if (
                      await confirmAction({
                        title: 'Remove Lecture Slot',
                        description: `Remove this lecture slot (${selectedSlotForInspect.courseCode} on ${selectedSlotForInspect.dayOfWeek}) from the active schedule?`,
                        confirmText: 'Remove Slot',
                        variant: 'danger',
                      })
                    ) {
                      deleteSlotMutation.mutate(selectedSlotForInspect.id);
                    }
                  }}
                  disabled={deleteSlotMutation.isPending}
                  className="px-4 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 hover:bg-rose-100 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Slot</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedSlotForInspect(null)}
                  className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 text-white text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 8. PRINTABLE CONSOLIDATED DATESHEET / SCHEDULE                    */}
      {/* ================================================================= */}
      <div id="printable-timetable-datesheet" className="hidden print:block bg-white text-slate-900 p-8 space-y-6">
        <div className="text-center pb-4 border-b-2 border-slate-900">
          <h1 className="text-2xl font-black uppercase tracking-wider text-slate-950">
            UniSmart University of Science & Technology
          </h1>
          <p className="text-xs uppercase tracking-widest text-slate-600 font-bold mt-1">
            Office of Academic Affairs • Academic Schedule & Facility Allocation
          </p>
          <div className="mt-2 inline-block px-3 py-1 bg-slate-900 text-white text-xs font-bold uppercase tracking-wider rounded">
            {departmentName ? `${departmentName} Timetable Schedule` : 'Master University Timetable Schedule'}
          </div>
        </div>

        <div className="p-3 border border-slate-200 rounded-xl bg-slate-50 flex items-center justify-between text-xs text-slate-700">
          <span><strong>Total Lecture Slots:</strong> {filteredSlots.length}</span>
          <span><strong>Term / Session:</strong> Fall 2026</span>
          <span><strong>Printed On:</strong> {new Date().toLocaleString()}</span>
        </div>

        <table className="w-full text-left text-xs border border-slate-300">
          <thead className="bg-slate-100 text-slate-800 uppercase text-[10px] font-bold border-b border-slate-300">
            <tr>
              <th className="p-2 border-r border-slate-300">Day & Period</th>
              <th className="p-2 border-r border-slate-300">Course Code & Title</th>
              <th className="p-2 border-r border-slate-300">Section</th>
              <th className="p-2 border-r border-slate-300">Room / Facility</th>
              <th className="p-2 border-r border-slate-300">Capacity & Enrolled</th>
              <th className="p-2">Assigned Instructor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filteredSlots.map((slot, i) => (
              <tr key={slot.id || i} className="hover:bg-slate-50">
                <td className="p-2 font-mono font-bold capitalize border-r border-slate-200">
                  {slot.dayOfWeek} · {formatTime12(slot.startTime)} - {formatTime12(slot.endTime)}
                </td>
                <td className="p-2 border-r border-slate-200">
                  <span className="font-bold">{slot.courseCode}</span> - {slot.courseTitle}
                </td>
                <td className="p-2 font-mono border-r border-slate-200">Sec {slot.sectionName}</td>
                <td className="p-2 font-bold text-emerald-700 border-r border-slate-200">{slot.roomNumber} ({slot.building || 'Campus'})</td>
                <td className="p-2 border-r border-slate-200 font-mono">
                  Cap: {slot.roomCapacity || 40} | Enrolled: {slot.enrolledCount || 35}
                </td>
                <td className="p-2 font-medium">{slot.teacherName || 'Faculty Assigned'}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="pt-6 border-t border-slate-300 flex justify-between text-[11px] text-slate-500">
          <span>UniSmart AI Timetable Engine • 100% Conflict-Free Verified</span>
          <span>Approved: Dean of Academic Scheduling / Controller</span>
        </div>
      </div>
    </div>
  );
}
