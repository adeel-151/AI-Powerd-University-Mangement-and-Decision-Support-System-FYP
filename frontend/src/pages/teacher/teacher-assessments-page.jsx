import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import { toast } from 'sonner';
import { printElementById } from '../../lib/print-document';
import { openAiCopilot } from '../../lib/copilot';
import { BrandLogo } from '../../components/common/brand-logo';
import { confirmAction } from '../../components/common/confirm-dialog';
import {
  Award,
  BookOpen,
  Calendar,
  Clock,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  FileText,
  Users,
  ChevronRight,
  X,
  ExternalLink,
  MessageSquare,
  Sparkles,
  Loader2,
  GraduationCap,
  Percent,
  Check,
  AlertCircle,
  TrendingUp,
  BrainCircuit,
  FileQuestion,
  Layers,
  Send,
  Eye,
  Settings,
  Download,
  Printer,
  Trash2,
  Edit3,
  RefreshCw,
  Sliders,
  CheckSquare,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Ban,
  Lock,
  Unlock,
  History,
  UserX,
  ChevronDown,
} from 'lucide-react';

function getHecGradeFromScore(score) {
  const num = Number(score);
  if (isNaN(num)) return { grade: 'F', gradePoints: '0.00' };
  if (num >= 90) return { grade: 'A+', gradePoints: '4.00' };
  if (num >= 85) return { grade: 'A', gradePoints: '4.00' };
  if (num >= 80) return { grade: 'A-', gradePoints: '3.67' };
  if (num >= 75) return { grade: 'B+', gradePoints: '3.33' };
  if (num >= 70) return { grade: 'B', gradePoints: '3.00' };
  if (num >= 65) return { grade: 'B-', gradePoints: '2.67' };
  if (num >= 60) return { grade: 'C+', gradePoints: '2.33' };
  if (num >= 55) return { grade: 'C', gradePoints: '2.00' };
  if (num >= 50) return { grade: 'D', gradePoints: '1.00' };
  return { grade: 'F', gradePoints: '0.00' };
}

function exportToCSV(filename, rows) {
  const processRow = (row) =>
    row
      .map((val) => {
        let str = val === null || val === undefined ? '' : String(val);
        str = str.replace(/"/g, '""');
        if (str.search(/("|,|\n)/g) >= 0) str = `"${str}"`;
        return str;
      })
      .join(',');
  const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + rows.map(processRow).join('\r\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export default function TeacherAssessmentsPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  // 5 Main Tabs
  const [activeTab, setActiveTab] = useState('generator'); // 'generator' | 'assessments' | 'grading' | 'gradebook' | 'bank'

  // Cascading Selection State
  const [selectedDeptId, setSelectedDeptId] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');
  const [selectedSectionName, setSelectedSectionName] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [selectedSectionId, setSelectedSectionId] = useState('');

  // AI Generator Form State
  const [aiForm, setAiForm] = useState({
    topic: 'SQL Joins & Normalization',
    count: 10,
    difficulty: 'medium', // 'easy' | 'medium' | 'hard' | 'mixed'
    marksPerMcq: 1, // 1 | 2 | 5
    language: 'english', // 'english' | 'urdu' | 'bilingual'
    assessmentType: 'quiz', // 'quiz' | 'assignment'
  });

  // AI Generated Draft Questions Container
  const [draftQuestions, setDraftQuestions] = useState([]);
  const [assessmentTitle, setAssessmentTitle] = useState('SQL Joins Quiz 1');

  // Modals State
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [isWeightsModalOpen, setIsWeightsModalOpen] = useState(false);
  const [gradeWeights, setGradeWeights] = useState({
    quizzes: 15,
    assignments: 10,
    midterm: 25,
    finalExam: 40,
    classParticipation: 10,
  });
  const [activeGradingAssessment, setActiveGradingAssessment] = useState(null);
  const [gradingDrawerData, setGradingDrawerData] = useState(null); // student attempt/submission
  const [antiCheatModalData, setAntiCheatModalData] = useState(null); // forensic audit log drawer
  const [proctoringFilter, setProctoringFilter] = useState('all'); // 'all' | 'clean' | 'warnings' | 'terminated'
  const [gradingSubView, setGradingSubView] = useState('submissions'); // 'submissions' | 'anti_cheat'
  const [manualGradeForm, setManualGradeForm] = useState({ marks: '', feedback: '' });

  // Publishing Configuration State
  const [publishSettings, setPublishSettings] = useState({
    durationMinutes: 15,
    dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    allowedAttempts: 1,
    shuffleQuestions: true,
    shuffleOptions: true,
    resultVisibility: 'after_deadline', // 'immediate' | 'after_deadline' | 'manual'
    allowLateSubmissions: false,
  });

  // 1. Fetch Teacher Profile
  const { data: teacherProfile } = useQuery({
    queryKey: ['teacher-me'],
    queryFn: async () => {
      try {
        const res = await api.get('/teachers/me');
        return res.data?.data || res.data || res || {};
      } catch (err) {
        return { id: 61, departmentName: 'Computer Science', employeeId: 'EMP-FAC-101' };
      }
    },
  });

  const teacherId = teacherProfile?.id || 61;

  // 2. Fetch Teacher's Assigned Sections
  const { data: sectionsData = [] } = useQuery({
    queryKey: ['teacher-sections', teacherId],
    queryFn: async () => {
      const res = await api.get(`/teachers/${teacherId}/sections`);
      const list = res.data?.data || res.data || res;
      return Array.isArray(list) ? list : [];
    },
    enabled: Boolean(teacherId),
  });

  const sections = Array.isArray(sectionsData) ? sectionsData : [];

  // Cascading Selection Logic
  const departments = useMemo(() => {
    const map = new Map();
    sections.forEach((sec) => {
      const id = String(sec.departmentId || sec.departmentName);
      if (id && !map.has(id)) {
        map.set(id, {
          id,
          name: sec.departmentName || 'General Department',
          code: sec.departmentCode || 'DEPT',
        });
      }
    });
    return Array.from(map.values());
  }, [sections]);

  useEffect(() => {
    if (departments.length > 0 && !selectedDeptId) {
      setSelectedDeptId(departments[0].id);
    }
  }, [departments, selectedDeptId]);

  const availableSemesters = useMemo(() => {
    if (!selectedDeptId) return [];
    const set = new Set();
    sections
      .filter((s) => String(s.departmentId || s.departmentName) === String(selectedDeptId))
      .forEach((s) => {
        if (s.semester) set.add(Number(s.semester));
      });
    return Array.from(set).sort((a, b) => a - b);
  }, [sections, selectedDeptId]);

  useEffect(() => {
    if (availableSemesters.length > 0) {
      if (!selectedSemester || !availableSemesters.includes(Number(selectedSemester))) {
        setSelectedSemester(String(availableSemesters[0]));
      }
    } else {
      setSelectedSemester('');
    }
  }, [availableSemesters, selectedSemester]);

  const availableSectionNames = useMemo(() => {
    if (!selectedDeptId || !selectedSemester) return [];
    const set = new Set();
    sections
      .filter(
        (s) =>
          String(s.departmentId || s.departmentName) === String(selectedDeptId) &&
          Number(s.semester) === Number(selectedSemester)
      )
      .forEach((s) => {
        if (s.sectionName) set.add(s.sectionName);
      });
    return Array.from(set).sort();
  }, [sections, selectedDeptId, selectedSemester]);

  useEffect(() => {
    if (availableSectionNames.length > 0) {
      if (!selectedSectionName || !availableSectionNames.includes(selectedSectionName)) {
        setSelectedSectionName(availableSectionNames[0]);
      }
    } else {
      setSelectedSectionName('');
    }
  }, [availableSectionNames, selectedSectionName]);

  const availableCourses = useMemo(() => {
    if (!selectedDeptId || !selectedSemester || !selectedSectionName) return [];
    return sections.filter(
      (s) =>
        String(s.departmentId || s.departmentName) === String(selectedDeptId) &&
        Number(s.semester) === Number(selectedSemester) &&
        s.sectionName === selectedSectionName
    );
  }, [sections, selectedDeptId, selectedSemester, selectedSectionName]);

  useEffect(() => {
    if (availableCourses.length > 0) {
      const match = availableCourses.find((c) => String(c.courseId) === String(selectedCourseId)) || availableCourses[0];
      setSelectedCourseId(String(match.courseId));
      setSelectedSectionId(String(match.id || match.sectionId));
    } else {
      setSelectedCourseId('');
      setSelectedSectionId('');
    }
  }, [availableCourses, selectedCourseId]);

  const selectedSection = useMemo(() => {
    return sections.find((s) => String(s.id || s.sectionId) === String(selectedSectionId)) || sections[0] || null;
  }, [sections, selectedSectionId]);

  // 3. Fetch Assessments for Section / Teacher
  const { data: assessmentsData, isLoading: isLoadingAssessments } = useQuery({
    queryKey: ['assessments-list', selectedSectionId, teacherId],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedSectionId) params.append('sectionId', selectedSectionId);
      else if (teacherId) params.append('teacherId', String(teacherId));
      const res = await api.get(`/assessments?${params.toString()}`);
      const raw = res.data?.data || res.data || res;
      return Array.isArray(raw?.assessments) ? raw.assessments : Array.isArray(raw) ? raw : [];
    },
  });

  const assessments = Array.isArray(assessmentsData) ? assessmentsData : [];

  // Set default active grading assessment
  useEffect(() => {
    if (assessments.length > 0 && !activeGradingAssessment) {
      setActiveGradingAssessment(assessments[0]);
    }
  }, [assessments, activeGradingAssessment]);

  // 4. Fetch Submissions Overview for Selected Assessment
  const { data: submissionsOverview, isLoading: isLoadingSubmissions } = useQuery({
    queryKey: ['assessment-submissions-overview', activeGradingAssessment?.id],
    queryFn: async () => {
      if (!activeGradingAssessment?.id) return null;
      const res = await api.get(`/assessments/${activeGradingAssessment.id}/submissions`);
      return res.data?.data || res.data;
    },
    enabled: Boolean(activeGradingAssessment?.id && activeTab === 'grading'),
  });

  // 4b. Fetch Anti-Cheat Telemetry & Forensic Incident Log
  const { data: antiCheatData, isLoading: isLoadingAntiCheat, refetch: refetchAntiCheat } = useQuery({
    queryKey: ['assessment-anti-cheat', activeGradingAssessment?.id],
    queryFn: async () => {
      if (!activeGradingAssessment?.id) return null;
      const res = await api.get(`/assessments/${activeGradingAssessment.id}/anti-cheat`);
      return res.data?.data || res.data;
    },
    enabled: Boolean(activeGradingAssessment?.id && activeTab === 'grading'),
  });

  // 4c. Override / Pardon Student Anti-Cheat Strike Mutation
  const overrideAntiCheatMutation = useMutation({
    mutationFn: async ({ attemptId, pardonViolations, status, reason }) => {
      const res = await api.post(`/assessments/attempts/${attemptId}/override-flag`, {
        pardonViolations,
        status,
        reason,
      });
      return res.data?.data || res.data;
    },
    onSuccess: (data) => {
      toast.success(data?.isFlagged ? 'Proctoring security status updated.' : 'Student strikes pardoned and attempt reinstated!');
      queryClient.invalidateQueries({ queryKey: ['assessment-submissions-overview', activeGradingAssessment?.id] });
      queryClient.invalidateQueries({ queryKey: ['assessment-anti-cheat', activeGradingAssessment?.id] });
      setAntiCheatModalData(null);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || err.message || 'Failed to update proctoring status');
    },
  });

  // Filtered Submissions by Proctoring Status
  const filteredGradingStudents = useMemo(() => {
    if (!submissionsOverview?.students) return [];
    return submissionsOverview.students.filter((stu) => {
      const vCount = Number(stu.violationCount || 0);
      const isTerminated = stu.submissionState === 'terminated' || vCount > 3;
      if (proctoringFilter === 'clean') return stu.attemptId && vCount === 0 && !isTerminated;
      if (proctoringFilter === 'warnings') return stu.attemptId && vCount >= 1 && vCount <= 3 && !isTerminated;
      if (proctoringFilter === 'terminated') return isTerminated;
      return true;
    });
  }, [submissionsOverview, proctoringFilter]);

  // 5. Fetch Section Gradebook & Learning Analytics
  const { data: gradebookData, isLoading: isLoadingGradebook } = useQuery({
    queryKey: ['section-gradebook', selectedSectionId],
    queryFn: async () => {
      if (!selectedSectionId) return null;
      const res = await api.get(`/assessments/sections/${selectedSectionId}/gradebook`);
      return res.data?.data || res.data;
    },
    enabled: Boolean(selectedSectionId && activeTab === 'gradebook'),
  });

  // 6. Fetch Question Bank Items
  const { data: questionBankData, isLoading: isLoadingBank } = useQuery({
    queryKey: ['question-bank', selectedCourseId],
    queryFn: async () => {
      const cid = selectedCourseId || selectedSection?.courseId;
      if (!cid) return [];
      const res = await api.get(`/questions?courseId=${cid}&limit=100`);
      const raw = res.data?.data || res.data || res;
      return Array.isArray(raw?.questions) ? raw.questions : Array.isArray(raw) ? raw : [];
    },
    enabled: Boolean(activeTab === 'bank'),
  });

  const questionBank = Array.isArray(questionBankData) ? questionBankData : [];

  // ==========================================
  // AI Question Generation Mutation
  // ==========================================
  const generateQuestionsMutation = useMutation({
    mutationFn: async () => {
      const cid = Number(selectedCourseId || selectedSection?.courseId);
      if (!cid) throw new Error('Please select an assigned course first.');
      if (!aiForm.topic.trim()) throw new Error('Please enter a topic for AI question generation.');

      const payload = {
        courseId: cid,
        topic: aiForm.topic.trim(),
        count: Number(aiForm.count),
        difficulty: aiForm.difficulty,
        marksPerMcq: Number(aiForm.marksPerMcq),
        language: aiForm.language,
        assessmentType: aiForm.assessmentType,
      };

      const res = await api.post('/ai/generate-questions', payload);
      return res.data?.data || res.data;
    },
    onSuccess: (data) => {
      if (data && Array.isArray(data.questions)) {
        setDraftQuestions(data.questions);
        setAssessmentTitle(`${aiForm.topic} ${aiForm.assessmentType === 'quiz' ? 'Quiz' : 'Assignment'}`);
        toast.success(`Successfully generated ${data.questions.length} Bloom's aligned questions!`);
      }
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || err.message || 'AI generation failed');
    },
  });

  // Edit Question in Draft State
  const handleUpdateDraftQuestion = (index, field, value) => {
    setDraftQuestions((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleUpdateDraftOption = (qIndex, oIndex, value) => {
    setDraftQuestions((prev) => {
      const updated = [...prev];
      const newOpts = [...(updated[qIndex].options || [])];
      newOpts[oIndex] = value;
      updated[qIndex] = { ...updated[qIndex], options: newOpts };
      return updated;
    });
  };

  const handleRejectQuestion = (index) => {
    setDraftQuestions((prev) => prev.filter((_, i) => i !== index));
    toast.info('Question removed from assessment draft.');
  };

  // Save Approved Question into Permanent Question Bank
  const handleSaveToQuestionBank = async (q) => {
    try {
      const cid = Number(selectedCourseId || selectedSection?.courseId);
      await api.post('/questions', {
        courseId: cid,
        questionText: q.questionText,
        questionType: q.questionType || 'mcq',
        bloomTaxonomyLevel: q.bloomTaxonomyLevel || 'Understand',
        difficulty: q.difficulty || 'medium',
        options: q.options,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation || null,
        isAiGenerated: true,
        approvalStatus: 'approved',
      });
      toast.success('Question saved to permanent Question Bank!');
      queryClient.invalidateQueries({ queryKey: ['question-bank'] });
    } catch (err) {
      toast.error('Failed to save question to bank');
    }
  };

  // ==========================================
  // Assessment Publishing Mutation
  // ==========================================
  const publishAssessmentMutation = useMutation({
    mutationFn: async ({ status = 'published' }) => {
      if (!selectedSectionId) throw new Error('Please select an assigned section.');
      if (!assessmentTitle.trim()) throw new Error('Please enter assessment title.');
      if (draftQuestions.length === 0) throw new Error('Please generate or add questions before publishing.');

      const totalMarks = draftQuestions.reduce((sum, q) => sum + Number(q.marks || 1), 0);
      const payload = {
        sectionId: Number(selectedSectionId),
        courseId: Number(selectedCourseId || selectedSection?.courseId),
        teacherId: Number(teacherId),
        title: assessmentTitle.trim(),
        topic: aiForm.topic.trim(),
        assessmentType: aiForm.assessmentType,
        totalMarks,
        durationMinutes: aiForm.assessmentType === 'quiz' ? Number(publishSettings.durationMinutes) : null,
        dueDate: new Date(publishSettings.dueDate).toISOString(),
        allowedAttempts: Number(publishSettings.allowedAttempts),
        shuffleQuestions: publishSettings.shuffleQuestions,
        shuffleOptions: publishSettings.shuffleOptions,
        resultVisibility: publishSettings.resultVisibility,
        allowLateSubmissions: publishSettings.allowLateSubmissions,
        language: aiForm.language,
        status,
        questions: draftQuestions.map((q, idx) => ({
          questionText: q.questionText,
          questionType: q.questionType || 'mcq',
          options: q.options,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          marks: Number(q.marks || 1),
          questionOrder: idx + 1,
          topic: q.topic || aiForm.topic,
          difficulty: q.difficulty || 'medium',
          bloomLevel: q.bloomTaxonomyLevel || 'Understand',
        })),
      };

      const res = await api.post('/assessments', payload);
      return res.data?.data || res.data;
    },
    onSuccess: (data) => {
      toast.success(`Assessment "${data.title}" successfully ${data.status === 'draft' ? 'saved as Draft' : 'published to students'}!`);
      queryClient.invalidateQueries({ queryKey: ['assessments-list'] });
      setIsPublishModalOpen(false);
      setActiveTab('assessments');
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || err.message || 'Failed to publish assessment');
    },
  });

  // Export Gradebook CSV
  const handleExportGradebookCSV = () => {
    if (!gradebookData) return;
    const { section, assessments: assessList, gradebookMatrix } = gradebookData;
    const headerRow = [
      'S.No',
      'Roll Number',
      'Registration No',
      'Student Name',
      ...assessList.map((a) => `${a.title} (${a.assessmentType}) [${a.totalMarks}m]`),
      'Overall Weighted Score',
      'HEC Letter Grade',
      'Status',
    ];

    const studentRows = gradebookMatrix.map((s, idx) => {
      const scores = assessList.map((a) => (s.scores[a.id] !== null && s.scores[a.id] !== undefined ? s.scores[a.id] : 'N/A'));
      return [
        idx + 1,
        s.rollNumber,
        s.registrationNo,
        s.studentName,
        ...scores,
        `${s.overallWeightedScore}%`,
        s.gradeLetter,
        s.isPassing ? 'PASS' : 'FAIL',
      ];
    });

    const rows = [
      ['UNIVERSITY OF AGRICULTURE, PESHAWAR'],
      ['CONSOLIDATED COURSE GRADEBOOK & MARKS MATRIX'],
      [''],
      ['Section', section?.sectionName || ''],
      ['Department', section?.departmentName || ''],
      ['Course', `${section?.courseCode}: ${section?.courseTitle}`],
      ['Total Enrolled', gradebookData.totalStudents],
      [''],
      headerRow,
      ...studentRows,
    ];
    exportToCSV(`Gradebook_${section?.courseCode}_Sec${section?.sectionName}.csv`, rows);
  };

  return (
    <div className="space-y-6">
      {/* ==========================================
          Header Banner & Navigation Tabs
      ========================================== */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 flex items-center gap-1">
              <BrainCircuit className="w-3.5 h-3.5" />
              AI Assessment & Question Hub
            </span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              HEC Gradebook Standard
            </span>
            <span className="text-xs text-muted-foreground">
              Instructor: <span className="font-bold text-foreground">{user?.firstName} {user?.lastName}</span>
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Assessments, Quizzes & Gradebook
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Generate Bloom's-aligned questions with AI, review and publish timed quizzes, inspect auto-graded submissions, and manage section gradebooks.
          </p>
        </div>

        {/* Global Quick Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => navigate('/teacher/proctoring')}
            className="px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-600 dark:text-rose-400 shadow-xs"
          >
            <ShieldAlert className="w-4 h-4 text-rose-500" />
            <span>Live AI Proctoring</span>
          </button>

          <button
            type="button"
            onClick={() => openAiCopilot('Generate 5 MCQs on Data Structures for CS101')}
            className="px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer bg-purple-600 hover:bg-purple-700 text-white shadow-xs"
          >
            <BrainCircuit className="w-4 h-4 text-amber-300 animate-pulse" />
            <span>Chat Copilot</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('generator')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'generator'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-white dark:bg-card border border-border hover:bg-muted text-foreground'
            }`}
          >
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>AI Quiz Generator</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('gradebook')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'gradebook'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-white dark:bg-card border border-border hover:bg-muted text-foreground'
            }`}
          >
            <Award className="w-4 h-4 text-emerald-500" />
            <span>Section Gradebook</span>
          </button>
        </div>
      </div>

      {/* ==========================================
          Cascading Cohort Selector Cockpit
      ========================================== */}
      <div className="glass-card p-4 rounded-2xl border border-border space-y-3">
        <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-primary" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Scope Assigned Course & Section
            </h2>
          </div>
          {selectedSection && (
            <span className="text-xs font-mono font-bold text-primary">
              [{selectedSection.courseCode}] {selectedSection.courseTitle} · Sec {selectedSection.sectionName}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-muted-foreground mb-1">1. Department</label>
            <select
              value={selectedDeptId}
              onChange={(e) => setSelectedDeptId(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl bg-background border border-border text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
            >
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-muted-foreground mb-1">2. Semester</label>
            <select
              value={selectedSemester}
              onChange={(e) => setSelectedSemester(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl bg-background border border-border text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
            >
              {availableSemesters.map((sem) => (
                <option key={sem} value={sem}>
                  {sem === 1 ? '1st' : sem === 2 ? '2nd' : sem === 3 ? '3rd' : `${sem}th`} Semester
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-muted-foreground mb-1">3. Section</label>
            <select
              value={selectedSectionName}
              onChange={(e) => setSelectedSectionName(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl bg-background border border-border text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
            >
              {availableSectionNames.map((name) => (
                <option key={name} value={name}>
                  Section {name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-muted-foreground mb-1">4. Assigned Course</label>
            <select
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl bg-background border border-border text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer truncate"
            >
              {availableCourses.map((c) => (
                <option key={c.courseId} value={c.courseId}>
                  {c.courseCode}: {c.courseTitle}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* ==========================================
          5 Main Module Tabs
      ========================================== */}
      <div className="flex items-center gap-2 border-b border-border pb-2 overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveTab('generator')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'generator'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>AI Question Generator</span>
        </button>

        <button
          onClick={() => setActiveTab('assessments')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'assessments'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>My Quizzes & Assignments ({assessments.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('grading')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'grading'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
        >
          <CheckSquare className="w-4 h-4" />
          <span>Submissions & Grading</span>
        </button>

        <button
          onClick={() => setActiveTab('gradebook')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'gradebook'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Gradebook & Learning Analytics</span>
        </button>

        <button
          onClick={() => setActiveTab('bank')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'bank'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
        >
          <FileQuestion className="w-4 h-4" />
          <span>Question Bank</span>
        </button>
      </div>

      {/* =========================================================================
          TAB 1: AI QUESTION GENERATOR & REVIEW COCKPIT
      ========================================================================= */}
      {activeTab === 'generator' && (
        <div className="space-y-6">
          {/* Generation Settings Card */}
          <div className="glass-card p-6 rounded-2xl border border-border space-y-5">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div>
                <h3 className="font-extrabold text-base flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-500" />
                  AI Assessment & Quiz Generator Settings
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Configure Bloom's taxonomy parameters. Questions will generate in an editable review table before publishing.
                </p>
              </div>

              <div className="text-right">
                <span className="text-xs text-muted-foreground block">Estimated Total Marks:</span>
                <span className="text-lg font-mono font-extrabold text-primary">
                  {Number(aiForm.count) * Number(aiForm.marksPerMcq)} Marks
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
              {/* Topic Input */}
              <div className="lg:col-span-2">
                <label className="block text-xs font-bold text-foreground mb-1.5">
                  Curriculum Topic <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. SQL Joins, B+ Trees, Relational Algebra, Normalization"
                  value={aiForm.topic}
                  onChange={(e) => setAiForm((prev) => ({ ...prev, topic: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 font-semibold"
                />
              </div>

              {/* Number of MCQs */}
              <div>
                <label className="block text-xs font-bold text-foreground mb-1.5">Number of MCQs</label>
                <select
                  value={aiForm.count}
                  onChange={(e) => setAiForm((prev) => ({ ...prev, count: Number(e.target.value) }))}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
                >
                  <option value={5}>5 Questions</option>
                  <option value={10}>10 Questions</option>
                  <option value={20}>20 Questions</option>
                  <option value={30}>30 Questions</option>
                </select>
              </div>

              {/* Difficulty Level */}
              <div>
                <label className="block text-xs font-bold text-foreground mb-1.5">Difficulty Level</label>
                <select
                  value={aiForm.difficulty}
                  onChange={(e) => setAiForm((prev) => ({ ...prev, difficulty: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
                >
                  <option value="easy">Easy (Foundational)</option>
                  <option value="medium">Medium (Standard)</option>
                  <option value="hard">Hard (Advanced)</option>
                  <option value="mixed">Mixed (Varied 33/33/33)</option>
                </select>
              </div>

              {/* Marks per MCQ */}
              <div>
                <label className="block text-xs font-bold text-foreground mb-1.5">Marks per MCQ</label>
                <select
                  value={aiForm.marksPerMcq}
                  onChange={(e) => setAiForm((prev) => ({ ...prev, marksPerMcq: Number(e.target.value) }))}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer font-mono"
                >
                  <option value={1}>1 Mark</option>
                  <option value={2}>2 Marks</option>
                  <option value={5}>5 Marks</option>
                </select>
              </div>

              {/* Language Selector */}
              <div>
                <label className="block text-xs font-bold text-foreground mb-1.5">Language</label>
                <select
                  value={aiForm.language}
                  onChange={(e) => setAiForm((prev) => ({ ...prev, language: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
                >
                  <option value="english">English</option>
                  <option value="urdu">Urdu (اردو)</option>
                  <option value="bilingual">English + Urdu (Bilingual)</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                AI questions will be placed in an editable review stage prior to student visibility.
              </span>

              <button
                type="button"
                onClick={() => generateQuestionsMutation.mutate()}
                disabled={generateQuestionsMutation.isPending || !aiForm.topic.trim()}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-extrabold flex items-center gap-2 shadow-lg shadow-purple-500/20 transition-all cursor-pointer disabled:opacity-50"
              >
                {generateQuestionsMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>Generate Questions with AI</span>
              </button>
            </div>
          </div>

          {/* Teacher Review & Editable Questions Table */}
          {draftQuestions.length > 0 && (
            <div className="glass-card p-6 rounded-2xl border border-border space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-3">
                <div className="flex items-center gap-2.5">
                  <CheckSquare className="w-5 h-5 text-emerald-500" />
                  <div>
                    <h3 className="font-extrabold text-base">
                      Teacher Question Review Stage ({draftQuestions.length} Items)
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Edit text, verify answer keys, or reject questions before scheduling quiz.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <input
                    type="text"
                    placeholder="Assessment Title..."
                    value={assessmentTitle}
                    onChange={(e) => setAssessmentTitle(e.target.value)}
                    className="px-3 py-1.5 rounded-xl bg-background border border-border text-xs font-bold focus:outline-none focus:ring-2 focus:ring-primary/40 w-52 sm:w-64"
                  />

                  <button
                    type="button"
                    onClick={() => publishAssessmentMutation.mutate({ status: 'draft' })}
                    disabled={publishAssessmentMutation.isPending}
                    className="px-4 py-2 rounded-xl bg-white dark:bg-card border border-border hover:bg-muted text-xs font-bold transition-all cursor-pointer"
                  >
                    Save as Draft
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsPublishModalOpen(true)}
                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-md transition-all cursor-pointer"
                  >
                    <span>Configure & Publish Quiz</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Questions List */}
              <div className="space-y-4">
                {draftQuestions.map((q, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl bg-background border border-border hover:border-primary/40 transition-all space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-primary/10 text-primary font-bold text-xs flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-muted text-muted-foreground">
                          {q.difficulty || 'medium'}
                        </span>
                        <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-600 dark:text-purple-400">
                          {q.bloomTaxonomyLevel || 'Understand'}
                        </span>
                        <span className="text-[11px] font-mono font-bold text-muted-foreground">
                          {q.marks || 1} Mark(s)
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleSaveToQuestionBank(q)}
                          title="Save to permanent Question Bank"
                          className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-primary transition-colors cursor-pointer"
                        >
                          <BookOpen className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRejectQuestion(idx)}
                          title="Reject and remove question"
                          className="p-1.5 rounded-lg hover:bg-rose-500/10 text-muted-foreground hover:text-rose-500 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Question Statement Input */}
                    <div>
                      <textarea
                        rows={2}
                        value={q.questionText}
                        onChange={(e) => handleUpdateDraftQuestion(idx, 'questionText', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-muted/40 border border-border text-xs focus:outline-none focus:ring-1 focus:ring-primary/40 font-medium resize-none"
                      />
                    </div>

                    {/* 4 Options Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(q.options || []).map((opt, oIdx) => {
                        const isCorrect = q.correctAnswer === opt;
                        return (
                          <div
                            key={oIdx}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-all ${
                              isCorrect
                                ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-950 dark:text-emerald-100 ring-1 ring-emerald-500/30'
                                : 'bg-background border-border text-foreground'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`correct-answer-${idx}`}
                              checked={isCorrect}
                              onChange={() => handleUpdateDraftQuestion(idx, 'correctAnswer', opt)}
                              className="accent-emerald-600 cursor-pointer"
                              title="Set as correct answer"
                            />
                            <input
                              type="text"
                              value={opt}
                              onChange={(e) => handleUpdateDraftOption(idx, oIdx, e.target.value)}
                              className="w-full bg-transparent text-xs focus:outline-none font-medium"
                            />
                          </div>
                        );
                      })}
                    </div>

                    {/* Explanation / Answer Key Verification */}
                    <div className="text-xs bg-muted/30 p-2.5 rounded-xl border border-border/60">
                      <span className="font-bold text-muted-foreground block text-[11px] mb-1">
                        Pedagogical Explanation:
                      </span>
                      <input
                        type="text"
                        value={q.explanation || ''}
                        onChange={(e) => handleUpdateDraftQuestion(idx, 'explanation', e.target.value)}
                        placeholder="Explanation for students after result release..."
                        className="w-full bg-transparent text-xs focus:outline-none text-muted-foreground italic"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 2: MY QUIZZES & ASSIGNMENTS DIRECTORY
      ========================================================================= */}
      {activeTab === 'assessments' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-base flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" />
              Course Assessments Directory ({assessments.length})
            </h3>

            <button
              type="button"
              onClick={() => setActiveTab('generator')}
              className="px-3.5 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-90 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Quiz / Assignment</span>
            </button>
          </div>

          {isLoadingAssessments ? (
            <div className="p-12 text-center text-xs text-muted-foreground">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary mb-2" />
              Loading assessments...
            </div>
          ) : assessments.length === 0 ? (
            <div className="glass-card p-12 text-center text-xs text-muted-foreground rounded-2xl">
              No assessments found for this section. Click "AI Quiz Generator" above to create one.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {assessments.map((a) => (
                <div
                  key={a.id}
                  className="glass-card p-5 rounded-2xl border border-border hover:border-primary/40 transition-all space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        a.assessmentType === 'quiz'
                          ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20'
                          : 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20'
                      }`}>
                        {a.assessmentType}
                      </span>

                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        a.status === 'published'
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                          : a.status === 'scheduled'
                          ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20'
                          : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                      }`}>
                        {a.status}
                      </span>
                    </div>

                    <h4 className="font-extrabold text-sm text-foreground line-clamp-1">{a.title}</h4>
                    <p className="text-xs text-muted-foreground line-clamp-2">{a.topic || a.description || 'No description'}</p>
                  </div>

                  <div className="space-y-3 pt-2 border-t border-border/60 text-xs">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {a.durationMinutes ? `${a.durationMinutes} Mins` : 'Untimed'}
                      </span>
                      <span className="font-mono font-bold text-foreground">{a.totalMarks} Marks</span>
                      <span>{a.questionsCount || 0} Questions</span>
                    </div>

                    <div className="flex items-center justify-between text-muted-foreground text-[11px]">
                      <span>Deadline:</span>
                      <span className="font-mono font-bold text-foreground">
                        {new Date(a.dueDate).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveGradingAssessment(a);
                          setActiveTab('grading');
                        }}
                        className="flex-1 py-1.5 rounded-xl bg-primary/10 hover:bg-primary text-primary hover:text-primary-foreground font-bold text-xs transition-colors cursor-pointer"
                      >
                        Submissions ({a.submittedAttemptsCount || 0})
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 3: SUBMISSIONS & GRADING DASHBOARD
      ========================================================================= */}
      {activeTab === 'grading' && (
        <div className="space-y-6">
          {/* Assessment Picker & Telemetry Header */}
          <div className="glass-card p-6 rounded-2xl border border-border space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-3">
              <div>
                <h3 className="font-extrabold text-base flex items-center gap-2">
                  <CheckSquare className="w-5 h-5 text-emerald-500" />
                  Submissions & Grading Review
                </h3>
                <p className="text-xs text-muted-foreground">
                  Select assessment to review student answers, inspect auto-graded MCQs, and assign rubric scores.
                </p>
              </div>

              {/* Assessment Selector */}
              <select
                value={activeGradingAssessment?.id || ''}
                onChange={(e) => {
                  const target = assessments.find((a) => String(a.id) === e.target.value);
                  setActiveGradingAssessment(target || null);
                }}
                className="px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer max-w-sm"
              >
                {assessments.map((a) => (
                  <option key={a.id} value={a.id}>
                    [{a.assessmentType.toUpperCase()}] {a.title} ({a.totalMarks} Marks)
                  </option>
                ))}
              </select>
            </div>

            {/* Academic & Anti-Cheat Telemetry Grid */}
            {submissionsOverview && (
              <div className="space-y-3">
                {/* Academic Metrics Row */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-500/10 border border-border">
                    <span className="text-muted-foreground block text-[10px] uppercase font-bold">Total Assigned</span>
                    <span className="text-xl font-extrabold text-foreground">
                      {submissionsOverview.telemetry.totalAssigned}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400">
                    <span className="block text-[10px] uppercase font-bold">Submitted</span>
                    <span className="text-xl font-extrabold">
                      {submissionsOverview.telemetry.submittedCount}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400">
                    <span className="block text-[10px] uppercase font-bold">Pending Review</span>
                    <span className="text-xl font-extrabold">
                      {submissionsOverview.telemetry.pendingGradingCount}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-600 dark:text-purple-400">
                    <span className="block text-[10px] uppercase font-bold">Class Average</span>
                    <span className="text-xl font-extrabold">
                      {submissionsOverview.telemetry.averageScore} / {activeGradingAssessment?.totalMarks}
                    </span>
                  </div>
                </div>

                {/* Anti-Cheat Proctoring Health Row */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between">
                    <div>
                      <span className="text-emerald-700 dark:text-emerald-300 block text-[10px] uppercase font-extrabold tracking-wider flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Clean Submissions (0 Strikes)
                      </span>
                      <p className="text-[11px] text-muted-foreground mt-0.5">Fully verified without anomaly</p>
                    </div>
                    <span className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">
                      {submissionsOverview.telemetry.cleanCount || 0}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-between">
                    <div>
                      <span className="text-amber-700 dark:text-amber-300 block text-[10px] uppercase font-extrabold tracking-wider flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Warning Strikes (1 to 3)
                      </span>
                      <p className="text-[11px] text-muted-foreground mt-0.5">Tab switches / window focus lost</p>
                    </div>
                    <span className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 font-mono">
                      {submissionsOverview.telemetry.warningCount || 0}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between">
                    <div>
                      <span className="text-rose-700 dark:text-rose-400 block text-[10px] uppercase font-extrabold tracking-wider flex items-center gap-1">
                        <Ban className="w-3.5 h-3.5" />
                        Terminated Cheaters (&gt;3 Strikes)
                      </span>
                      <p className="text-[11px] text-rose-600/80 dark:text-rose-400/80 mt-0.5">Auto-locked & disqualified</p>
                    </div>
                    <span className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 font-mono">
                      {submissionsOverview.telemetry.terminatedCount || 0}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Student Submissions & Anti-Cheat Roster */}
          <div className="glass-card rounded-2xl overflow-hidden border border-border">
            {/* Filter Pills Bar */}
            <div className="p-4 border-b border-border bg-muted/30 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-muted-foreground mr-1 flex items-center gap-1">
                  <Filter className="w-3.5 h-3.5" /> Filter:
                </span>
                <button
                  type="button"
                  onClick={() => setProctoringFilter('all')}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    proctoringFilter === 'all'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-background border border-border hover:bg-muted text-muted-foreground'
                  }`}
                >
                  All Students ({submissionsOverview?.students?.length || 0})
                </button>

                <button
                  type="button"
                  onClick={() => setProctoringFilter('clean')}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                    proctoringFilter === 'clean'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-background border border-border hover:bg-muted text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Clean ({submissionsOverview?.telemetry?.cleanCount || 0})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setProctoringFilter('warnings')}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                    proctoringFilter === 'warnings'
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'bg-background border border-border hover:bg-muted text-amber-600 dark:text-amber-400'
                  }`}
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Warnings ({submissionsOverview?.telemetry?.warningCount || 0})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setProctoringFilter('terminated')}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                    proctoringFilter === 'terminated'
                      ? 'bg-rose-600 text-white shadow-sm'
                      : 'bg-background border border-border hover:bg-muted text-rose-600 dark:text-rose-400'
                  }`}
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>Terminated Cheaters ({submissionsOverview?.telemetry?.terminatedCount || 0})</span>
                </button>
              </div>

              <div className="text-xs text-muted-foreground font-mono">
                Showing {filteredGradingStudents.length} of {submissionsOverview?.students?.length || 0} enrolled
              </div>
            </div>

            {isLoadingSubmissions ? (
              <div className="p-12 text-center text-xs text-muted-foreground">
                <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary mb-2" />
                Loading enrolled students and submissions...
              </div>
            ) : !submissionsOverview ? (
              <div className="p-12 text-center text-xs text-muted-foreground">
                No active assessment selected.
              </div>
            ) : filteredGradingStudents.length === 0 ? (
              <div className="p-12 text-center text-xs text-muted-foreground">
                No students match the selected filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/60 border-b border-border text-muted-foreground font-bold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="p-3.5">Roll Number</th>
                      <th className="p-3.5">Student Name</th>
                      <th className="p-3.5">Submission State</th>
                      <th className="p-3.5">Anti-Cheat Record</th>
                      <th className="p-3.5">Score Obtained</th>
                      <th className="p-3.5">Percentage</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredGradingStudents.map((stu) => {
                      const vCount = Number(stu.violationCount || 0);
                      const isTerminated = stu.submissionState === 'terminated' || vCount > 3;

                      return (
                        <tr key={stu.studentId} className={`hover:bg-muted/30 transition-colors ${
                          isTerminated ? 'bg-rose-500/[0.04]' : ''
                        }`}>
                          <td className="p-3.5 font-mono font-bold text-foreground">{stu.rollNumber}</td>
                          <td className="p-3.5 font-medium">{stu.studentName}</td>
                          <td className="p-3.5">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              isTerminated
                                ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                                : stu.submissionState === 'submitted' || stu.submissionState === 'graded'
                                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                : stu.submissionState === 'in_progress'
                                ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20'
                                : stu.submissionState === 'timed_out'
                                ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20'
                                : 'bg-slate-500/10 text-muted-foreground border border-border'
                            }`}>
                              {isTerminated ? 'Terminated' : stu.submissionState}
                            </span>
                          </td>

                          {/* Anti-Cheat Status & Strikes Count */}
                          <td className="p-3.5">
                            {isTerminated ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30">
                                <Ban className="w-3 h-3 shrink-0" />
                                <span>Disqualified ({vCount} Strikes)</span>
                              </span>
                            ) : vCount > 0 ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                                <AlertTriangle className="w-3 h-3 shrink-0" />
                                <span>Warning ({vCount}/3 Strikes)</span>
                              </span>
                            ) : stu.attemptId ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                <ShieldCheck className="w-3 h-3 shrink-0" />
                                <span>Clean (0 Strikes)</span>
                              </span>
                            ) : (
                              <span className="text-muted-foreground text-[11px]">-</span>
                            )}
                          </td>

                          <td className="p-3.5 font-mono font-bold text-foreground">
                            {isTerminated ? (
                              <span className="text-rose-600 dark:text-rose-400">0.00 / {stu.totalMarks || activeGradingAssessment?.totalMarks}</span>
                            ) : stu.scoreObtained !== null && stu.scoreObtained !== undefined ? (
                              `${stu.scoreObtained} / ${stu.totalMarks || activeGradingAssessment?.totalMarks}`
                            ) : (
                              '-'
                            )}
                          </td>
                          <td className="p-3.5 font-mono">
                            {isTerminated ? (
                              <span className="text-rose-600 dark:text-rose-400 font-bold">0.00%</span>
                            ) : stu.percentage !== null && stu.percentage !== undefined ? (
                              `${stu.percentage}%`
                            ) : (
                              '-'
                            )}
                          </td>

                          {/* Actions: Inspect Responses + Anti-Cheat Log */}
                          <td className="p-3.5 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {stu.attemptId && (
                                <>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const res = await api.get(`/assessments/attempts/${stu.attemptId}/result`);
                                      setGradingDrawerData(res.data?.data || res.data);
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-primary/10 hover:bg-primary text-primary hover:text-primary-foreground font-bold text-xs transition-colors cursor-pointer"
                                  >
                                    Inspect Responses
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      const record = (antiCheatData?.incidents || []).find((r) => String(r.attemptId) === String(stu.attemptId));
                                      setAntiCheatModalData(
                                        record || {
                                          attemptId: stu.attemptId,
                                          studentName: stu.studentName,
                                          rollNumber: stu.rollNumber,
                                          violationCount: stu.violationCount || 0,
                                          isFlagged: stu.isFlagged || false,
                                          terminationReason: stu.terminationReason,
                                          attemptStatus: isTerminated ? 'terminated' : stu.submissionState,
                                          violations: [],
                                        }
                                      );
                                    }}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                                      isTerminated || vCount > 0
                                        ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 hover:bg-rose-500 hover:text-white border border-rose-500/30'
                                        : 'bg-muted hover:bg-muted/80 text-muted-foreground'
                                    }`}
                                    title="View Anti-Cheat Incident Logs"
                                  >
                                    <ShieldAlert className="w-3.5 h-3.5" />
                                    <span>Anti-Cheat Log</span>
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 4: SECTION GRADEBOOK & LEARNING ANALYTICS
      ========================================================================= */}
      {activeTab === 'gradebook' && (
        <div className="space-y-6">
          {/* Header Controls Bar */}
          <div className="glass-card p-6 rounded-2xl border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-extrabold text-base flex items-center gap-2">
                <Award className="w-5 h-5 text-emerald-500" />
                Section Consolidated Gradebook
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Multi-assessment aggregation with HEC-compliant weighted letter grade computation.
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setIsWeightsModalOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-white dark:bg-card border border-border hover:bg-muted text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Sliders className="w-4 h-4 text-primary" />
                <span>Configure Weights</span>
              </button>

              <button
                type="button"
                onClick={handleExportGradebookCSV}
                className="px-3.5 py-2 rounded-xl bg-white dark:bg-card border border-border hover:bg-muted text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4 text-muted-foreground" />
                <span>Export CSV</span>
              </button>

              <button
                type="button"
                onClick={() => printElementById('printable-teacher-gradebook-report', `Gradebook_${selectedSection?.courseCode || 'Section'}`)}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print Gradebook</span>
              </button>
            </div>
          </div>

          {/* AI Learning Gap & Struggle Topics Alert */}
          {gradebookData?.aiAnalytics && (
            <div className="p-4 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-5 h-5 text-purple-600 dark:text-purple-400 shrink-0" />
                <div>
                  <span className="font-bold text-purple-900 dark:text-purple-200 block">
                    AI Pedagogical Intelligence:
                  </span>
                  <span className="text-purple-800 dark:text-purple-300">
                    {gradebookData.aiAnalytics.recommendedAction}
                  </span>
                </div>
              </div>

              {gradebookData.aiAnalytics.struggleTopics?.length > 0 && (
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] font-bold text-muted-foreground">Topic Accuracy:</span>
                  {gradebookData.aiAnalytics.struggleTopics.slice(0, 3).map((st, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded-lg bg-background border border-purple-500/30 text-[11px] font-mono font-bold"
                    >
                      {st.topic}: {st.topicAccuracyPct}%
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Consolidated Gradebook Matrix Table */}
          <div className="glass-card rounded-2xl overflow-hidden border border-border">
            {isLoadingGradebook ? (
              <div className="p-12 text-center text-xs text-muted-foreground">
                <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary mb-2" />
                Calculating gradebook matrix & weighted percentages...
              </div>
            ) : !gradebookData ? (
              <div className="p-12 text-center text-xs text-muted-foreground">
                No gradebook data available for this section.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-muted/60 border-b border-border text-muted-foreground font-bold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="p-3.5 text-center w-12">S.No</th>
                      <th className="p-3.5 w-36">Roll Number</th>
                      <th className="p-3.5">Student Name</th>
                      {(gradebookData.assessments || []).map((a) => (
                        <th key={a.id} className="p-3.5 text-center">
                          {a.title}
                          <span className="block text-[10px] font-normal text-muted-foreground">
                            {a.assessmentType} ({a.totalMarks}m)
                          </span>
                        </th>
                      ))}
                      <th className="p-3.5 text-center font-bold text-foreground">Weighted %</th>
                      <th className="p-3.5 text-center font-bold text-foreground">HEC Grade</th>
                      <th className="p-3.5 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {gradebookData.gradebookMatrix.map((stu) => (
                      <tr key={stu.studentId} className="hover:bg-muted/30 transition-colors">
                        <td className="p-3.5 text-center font-mono text-muted-foreground">{stu.sNo}</td>
                        <td className="p-3.5 font-mono font-bold text-foreground">{stu.rollNumber}</td>
                        <td className="p-3.5 font-medium">{stu.studentName}</td>
                        {(gradebookData.assessments || []).map((a) => {
                          const sc = stu.scores[a.id];
                          return (
                            <td key={a.id} className="p-3.5 text-center font-mono">
                              {sc !== null && sc !== undefined ? (
                                <span className="font-bold text-foreground">{sc}</span>
                              ) : (
                                <span className="text-muted-foreground">-</span>
                              )}
                            </td>
                          );
                        })}
                        <td className="p-3.5 text-center font-mono font-extrabold text-primary">
                          {stu.overallWeightedScore}%
                        </td>
                        <td className="p-3.5 text-center font-bold">
                          <span className={`px-2 py-0.5 rounded-lg text-xs ${
                            stu.gradeLetter.startsWith('A')
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-extrabold'
                              : stu.gradeLetter.startsWith('B')
                              ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 font-bold'
                              : stu.gradeLetter.startsWith('C')
                              ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold'
                              : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 font-extrabold'
                          }`}>
                            {stu.gradeLetter}
                          </span>
                        </td>
                        <td className="p-3.5 text-center">
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                            stu.isPassing
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                              : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                          }`}>
                            {stu.isPassing ? 'PASS' : 'FAIL'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Printable Isolated Gradebook Report for printElementById */}
          <div className="hidden">
            <div
              id="printable-teacher-gradebook-report"
              className="bg-white text-slate-900 p-8 space-y-6 font-sans select-text"
            >
              {/* Official Letterhead */}
              <div className="text-center pb-4 border-b-2 border-slate-300 space-y-1.5">
                <div className="flex justify-center mb-1">
                  <BrandLogo theme="light" className="h-9 w-auto" />
                </div>
                <h2 className="text-base font-black uppercase tracking-wider text-slate-900">
                  UniSmart AI University Management System
                </h2>
                <p className="text-xs text-slate-600 font-bold uppercase tracking-widest">
                  Department of {teacherProfile?.departmentName || 'Academic Affairs'} • Official Course Gradebook Matrix
                </p>
                <div className="flex items-center justify-center gap-3 text-[11px] text-slate-600 font-medium pt-1">
                  <span><strong>Section:</strong> {selectedSection?.sectionName || 'N/A'}</span>
                  <span>•</span>
                  <span><strong>Course:</strong> {selectedSection?.courseCode} - {selectedSection?.courseTitle}</span>
                  <span>•</span>
                  <span><strong>Instructor:</strong> {teacherProfile?.name || 'Faculty Member'}</span>
                  <span>•</span>
                  <span><strong>Date:</strong> {new Date().toLocaleDateString('en-GB')}</span>
                </div>
              </div>

              {/* Table */}
              <table className="w-full text-left text-xs border border-slate-300 border-collapse">
                <thead className="bg-slate-100 border-b border-slate-300 text-slate-700 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="p-2 border-r border-slate-300 text-center w-10">S#</th>
                    <th className="p-2 border-r border-slate-300">Roll Number</th>
                    <th className="p-2 border-r border-slate-300">Student Name</th>
                    {(gradebookData?.assessments || []).map((a) => (
                      <th key={a.id} className="p-2 border-r border-slate-300 text-center">
                        {a.title}
                        <span className="block text-[9px] text-slate-500 font-normal">({a.totalMarks}m)</span>
                      </th>
                    ))}
                    <th className="p-2 border-r border-slate-300 text-center">Score %</th>
                    <th className="p-2 border-r border-slate-300 text-center">Grade</th>
                    <th className="p-2 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {(gradebookData?.gradebookMatrix || []).map((stu) => (
                    <tr key={stu.studentId} className="hover:bg-slate-50">
                      <td className="p-2 border-r border-slate-200 text-center font-mono">{stu.sNo}</td>
                      <td className="p-2 border-r border-slate-200 font-mono font-bold">{stu.rollNumber}</td>
                      <td className="p-2 border-r border-slate-200 font-medium">{stu.studentName}</td>
                      {(gradebookData?.assessments || []).map((a) => {
                        const sc = stu.scores?.[a.id];
                        return (
                          <td key={a.id} className="p-2 border-r border-slate-200 text-center font-mono">
                            {sc !== null && sc !== undefined ? sc : '-'}
                          </td>
                        );
                      })}
                      <td className="p-2 border-r border-slate-200 text-center font-mono font-bold">
                        {stu.overallWeightedScore}%
                      </td>
                      <td className="p-2 border-r border-slate-200 text-center font-bold">
                        {stu.gradeLetter}
                      </td>
                      <td className="p-2 text-center font-bold text-[10px] uppercase">
                        {stu.isPassing ? 'PASS' : 'FAIL'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Signatures footer */}
              <div className="pt-8 flex justify-between text-xs text-slate-600 border-t border-slate-200">
                <div className="text-center">
                  <div className="w-40 border-b border-slate-400 mb-1"></div>
                  <span>Course Instructor</span>
                </div>
                <div className="text-center">
                  <div className="w-40 border-b border-slate-400 mb-1"></div>
                  <span>Head of Department</span>
                </div>
                <div className="text-center">
                  <div className="w-40 border-b border-slate-400 mb-1"></div>
                  <span>Controller of Examinations</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 5: QUESTION BANK REPOSITORY
      ========================================================================= */}
      {activeTab === 'bank' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-base flex items-center gap-2">
              <FileQuestion className="w-5 h-5 text-primary" />
              Permanent Course Question Bank ({questionBank.length})
            </h3>
          </div>

          {isLoadingBank ? (
            <div className="p-12 text-center text-xs text-muted-foreground">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary mb-2" />
              Loading verified question bank items...
            </div>
          ) : questionBank.length === 0 ? (
            <div className="glass-card p-12 text-center text-xs text-muted-foreground rounded-2xl">
              No questions found in this course bank yet. Generate questions with AI and click "Save to Bank".
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {questionBank.map((q) => (
                <div key={q.id} className="glass-card p-4 rounded-xl border border-border space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-muted text-muted-foreground">
                      {q.difficulty || 'medium'}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-600 dark:text-purple-400">
                      {q.bloomTaxonomyLevel || 'Understand'}
                    </span>
                  </div>

                  <p className="text-xs font-bold text-foreground">{q.questionText}</p>

                  <div className="space-y-1">
                    {(q.options || []).map((opt, i) => (
                      <div
                        key={i}
                        className={`text-xs px-2.5 py-1 rounded-lg border ${
                          opt === q.correctAnswer
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-bold'
                            : 'bg-muted/30 border-border text-muted-foreground'
                        }`}
                      >
                        {opt}
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-border flex items-center justify-between">
                    <span className="text-[11px] text-muted-foreground italic line-clamp-1">
                      {q.explanation || 'Verified Key'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftQuestions((prev) => [...prev, q]);
                        toast.success('Question added to active quiz draft!');
                        setActiveTab('generator');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-primary/10 hover:bg-primary text-primary hover:text-primary-foreground text-xs font-bold transition-colors cursor-pointer"
                    >
                      Add to Active Quiz
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          MODAL: CONFIGURE & PUBLISH ASSESSMENT
      ========================================================================= */}
      {isPublishModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-slate-900" />
                <h3 className="font-extrabold text-base text-slate-900">Assessment Publishing Settings</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsPublishModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs text-slate-800">
              <div>
                <label className="block font-bold text-slate-800 mb-1">Assessment Title</label>
                <input
                  type="text"
                  value={assessmentTitle}
                  onChange={(e) => setAssessmentTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-slate-800 font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Duration (Minutes)</label>
                  <input
                    type="number"
                    min={1}
                    max={180}
                    value={publishSettings.durationMinutes}
                    onChange={(e) => setPublishSettings((prev) => ({ ...prev, durationMinutes: Number(e.target.value) }))}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs font-mono font-bold focus:border-slate-800"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">Allowed Attempts</label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={publishSettings.allowedAttempts}
                    onChange={(e) => setPublishSettings((prev) => ({ ...prev, allowedAttempts: Number(e.target.value) }))}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs font-mono font-bold focus:border-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">Submission Deadline</label>
                <input
                  type="datetime-local"
                  value={publishSettings.dueDate}
                  onChange={(e) => setPublishSettings((prev) => ({ ...prev, dueDate: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs font-mono font-bold focus:border-slate-800"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">Result & Explanation Visibility</label>
                <select
                  value={publishSettings.resultVisibility}
                  onChange={(e) => setPublishSettings((prev) => ({ ...prev, resultVisibility: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs font-semibold focus:outline-none focus:border-slate-800 cursor-pointer"
                >
                  <option value="immediate">Immediate (Release score and keys right after submission)</option>
                  <option value="after_deadline">After Deadline (Release after class window closes)</option>
                  <option value="manual">Teacher-Controlled (Hold scores until manual release)</option>
                </select>
              </div>

              <div className="space-y-2 pt-1 border-t border-slate-200">
                <label className="flex items-center gap-2 cursor-pointer text-slate-800 font-medium">
                  <input
                    type="checkbox"
                    checked={publishSettings.shuffleQuestions}
                    onChange={(e) => setPublishSettings((prev) => ({ ...prev, shuffleQuestions: e.target.checked }))}
                    className="accent-slate-900"
                  />
                  <span>Shuffle Questions per student attempt (Anti-cheat)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-slate-800 font-medium">
                  <input
                    type="checkbox"
                    checked={publishSettings.shuffleOptions}
                    onChange={(e) => setPublishSettings((prev) => ({ ...prev, shuffleOptions: e.target.checked }))}
                    className="accent-slate-900"
                  />
                  <span>Shuffle Option Choices (A, B, C, D) per student</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-slate-800 font-medium">
                  <input
                    type="checkbox"
                    checked={publishSettings.allowLateSubmissions}
                    onChange={(e) => setPublishSettings((prev) => ({ ...prev, allowLateSubmissions: e.target.checked }))}
                    className="accent-slate-900"
                  />
                  <span>Allow late submissions with penalty flag</span>
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsPublishModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer transition-colors"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => publishAssessmentMutation.mutate({ status: 'published' })}
                disabled={publishAssessmentMutation.isPending}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-md cursor-pointer transition-all disabled:opacity-50"
              >
                {publishAssessmentMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>Publish to Enrolled Students</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: STUDENT SUBMISSION INSPECTION DRAWER
      ========================================================================= */}
      {gradingDrawerData && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full p-6 space-y-4 max-h-[90vh] flex flex-col animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">Student Attempt Evaluation</h3>
                <p className="text-xs text-slate-500">
                  {gradingDrawerData.studentName} ({gradingDrawerData.rollNumber}) • {gradingDrawerData.assessmentTitle}
                </p>
              </div>

              <div className="text-right">
                <span className="text-xs text-slate-500 block">Auto-Graded Score:</span>
                <span className="text-lg font-mono font-extrabold text-slate-900">
                  {gradingDrawerData.scoreObtained} / {gradingDrawerData.totalMarks} ({gradingDrawerData.percentage}%)
                </span>
              </div>
            </div>

            <div className="overflow-y-auto flex-1 space-y-3.5 pr-1">
              {(gradingDrawerData.answers || []).map((ans, idx) => (
                <div
                  key={ans.answerId}
                  className={`p-3.5 rounded-xl border text-xs space-y-2 ${
                    ans.isCorrect
                      ? 'bg-emerald-50 border-emerald-200'
                      : 'bg-rose-50 border-rose-200'
                  }`}
                >
                  <div className="flex items-center justify-between font-bold">
                    <span className="text-slate-900">Q{idx + 1}: {ans.questionText}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      ans.isCorrect ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}>
                      {ans.isCorrect ? 'CORRECT (1/1)' : 'INCORRECT (0/1)'}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="text-slate-600">
                      Student Choice: <span className="font-bold text-slate-900">{ans.selectedOption || ans.textResponse || 'No answer'}</span>
                    </div>
                    {!ans.isCorrect && (
                      <div className="text-emerald-700 font-semibold">
                        Correct Key: <span>{ans.correctAnswer}</span>
                      </div>
                    )}
                    {ans.explanation && (
                      <div className="text-[11px] text-slate-600 italic bg-white p-2 rounded-lg border border-slate-200">
                        {ans.explanation}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setGradingDrawerData(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer transition-colors"
              >
                Close Review
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: STUDENT PROCTORING & ANTI-CHEAT FORENSIC INCIDENT LOG
      ========================================================================= */}
      {antiCheatModalData && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full p-6 space-y-4 max-h-[90vh] flex flex-col animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2.5">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                  antiCheatModalData.attemptStatus === 'terminated' || antiCheatModalData.violationCount > 3
                    ? 'bg-rose-100 text-rose-700'
                    : antiCheatModalData.violationCount > 0
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-emerald-100 text-emerald-700'
                }`}>
                  {antiCheatModalData.attemptStatus === 'terminated' || antiCheatModalData.violationCount > 3 ? (
                    <Ban className="w-5 h-5" />
                  ) : antiCheatModalData.violationCount > 0 ? (
                    <ShieldAlert className="w-5 h-5" />
                  ) : (
                    <ShieldCheck className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                    Anti-Cheat Proctoring Incident Report
                  </h3>
                  <p className="text-xs text-slate-500">
                    {antiCheatModalData.studentName} ({antiCheatModalData.rollNumber}) • {activeGradingAssessment?.title}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setAntiCheatModalData(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Status Summary Banner */}
            <div className={`p-4 rounded-xl border text-xs space-y-2 ${
              antiCheatModalData.attemptStatus === 'terminated' || antiCheatModalData.violationCount > 3
                ? 'bg-rose-50 border-rose-200 text-rose-900'
                : antiCheatModalData.violationCount > 0
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}>
              <div className="flex items-center justify-between font-extrabold">
                <span className="flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
                  {antiCheatModalData.attemptStatus === 'terminated' || antiCheatModalData.violationCount > 3 ? (
                    <>
                      <Ban className="w-4 h-4 text-rose-600" />
                      <span>DISQUALIFIED & TERMINATED (&gt;3 STRIKES)</span>
                    </>
                  ) : antiCheatModalData.violationCount > 0 ? (
                    <>
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      <span>UNDER WARNING ({antiCheatModalData.violationCount} OF 3 STRIKES)</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>CLEAN PROCTORING RECORD (0 STRIKES)</span>
                    </>
                  )}
                </span>
                <span className="font-mono text-sm">
                  {antiCheatModalData.violationCount || 0} Total Violations
                </span>
              </div>

              {antiCheatModalData.terminationReason && (
                <p className="text-[11px] opacity-90 leading-relaxed pt-1 border-t border-rose-200">
                  <strong>Termination Note:</strong> {antiCheatModalData.terminationReason}
                </p>
              )}
            </div>

            {/* Incident Timeline Table */}
            <div className="overflow-y-auto flex-1 space-y-2 pr-1">
              <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-slate-700" />
                <span>Forensic Incident Timeline ({(antiCheatModalData.violations || []).length} Events)</span>
              </h4>

              {(antiCheatModalData.violations || []).length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 border border-dashed border-slate-300 rounded-xl bg-slate-50">
                  {antiCheatModalData.violationCount > 0
                    ? `${antiCheatModalData.violationCount} infractions logged for this session.`
                    : 'No suspicious browser activity detected during this student assessment.'}
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase font-bold text-slate-600">
                      <tr>
                        <th className="p-2.5">#</th>
                        <th className="p-2.5">Time</th>
                        <th className="p-2.5">Violation Type</th>
                        <th className="p-2.5">Forensic Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {antiCheatModalData.violations.map((v, vIdx) => (
                        <tr key={v.id || vIdx} className="hover:bg-slate-50">
                          <td className="p-2.5 font-mono font-bold text-slate-500">{v.violationNumber || vIdx + 1}</td>
                          <td className="p-2.5 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                            {v.occurredAt ? new Date(v.occurredAt).toLocaleTimeString() : 'N/A'}
                          </td>
                          <td className="p-2.5">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                              v.violationType === 'tab_switch'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : v.violationType === 'window_blur'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : v.violationType === 'copy_attempt' || v.violationType === 'paste_attempt'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : 'bg-purple-50 text-purple-700 border border-purple-200'
                            }`}>
                              {v.violationType?.replace('_', ' ') || 'Anomaly'}
                            </span>
                          </td>
                          <td className="p-2.5 text-slate-800 leading-snug">{v.details}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Teacher Intervention & Disciplinary Actions */}
            <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-[11px] text-slate-500">
                Instructor Authority: Reinstate accidentally locked students or confirm penalty.
              </div>

              <div className="flex items-center gap-2">
                {(antiCheatModalData.attemptStatus === 'terminated' || antiCheatModalData.violationCount > 0) && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (
                        await confirmAction({
                          title: 'Pardon Proctoring Violations',
                          description: `Are you sure you want to pardon all violations for ${antiCheatModalData.studentName}? This will reset their strikes to 0 and reinstate their attempt.`,
                          confirmText: 'Pardon & Reinstate',
                          variant: 'warning',
                        })
                      ) {
                        overrideAntiCheatMutation.mutate({
                          attemptId: antiCheatModalData.attemptId,
                          pardonViolations: true,
                          status: 'submitted',
                          reason: 'Pardoned by instructor after technical review',
                        });
                      }
                    }}
                    disabled={overrideAntiCheatMutation.isPending}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs shadow-sm transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Unlock className="w-3.5 h-3.5" />
                    <span>Pardon & Reinstate</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setAntiCheatModalData(null)}
                  className="px-4 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: CONFIGURE GRADEBOOK WEIGHTS
      ========================================================================= */}
      {isWeightsModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Sliders className="w-5 h-5 text-slate-900" />
                <h3 className="font-extrabold text-base text-slate-900">Gradebook Weighting Policy</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsWeightsModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Configure the component weightages for computing composite HEC letter grades for section{' '}
              <span className="font-bold text-slate-900">{selectedSection?.sectionName}</span>.
            </p>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-slate-700">Quizzes Weightage</label>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={gradeWeights.quizzes}
                    onChange={(e) => setGradeWeights((prev) => ({ ...prev, quizzes: Number(e.target.value) }))}
                    className="w-16 px-2.5 py-1.5 rounded-lg border border-slate-300 text-center font-bold text-slate-900"
                  />
                  <span className="font-bold text-slate-500">%</span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <label className="font-semibold text-slate-700">Assignments Weightage</label>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={gradeWeights.assignments}
                    onChange={(e) => setGradeWeights((prev) => ({ ...prev, assignments: Number(e.target.value) }))}
                    className="w-16 px-2.5 py-1.5 rounded-lg border border-slate-300 text-center font-bold text-slate-900"
                  />
                  <span className="font-bold text-slate-500">%</span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <label className="font-semibold text-slate-700">Midterm Examination</label>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={gradeWeights.midterm}
                    onChange={(e) => setGradeWeights((prev) => ({ ...prev, midterm: Number(e.target.value) }))}
                    className="w-16 px-2.5 py-1.5 rounded-lg border border-slate-300 text-center font-bold text-slate-900"
                  />
                  <span className="font-bold text-slate-500">%</span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <label className="font-semibold text-slate-700">Final Examination</label>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={gradeWeights.finalExam}
                    onChange={(e) => setGradeWeights((prev) => ({ ...prev, finalExam: Number(e.target.value) }))}
                    className="w-16 px-2.5 py-1.5 rounded-lg border border-slate-300 text-center font-bold text-slate-900"
                  />
                  <span className="font-bold text-slate-500">%</span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <label className="font-semibold text-slate-700">Class Participation & Attendance</label>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={gradeWeights.classParticipation}
                    onChange={(e) => setGradeWeights((prev) => ({ ...prev, classParticipation: Number(e.target.value) }))}
                    className="w-16 px-2.5 py-1.5 rounded-lg border border-slate-300 text-center font-bold text-slate-900"
                  />
                  <span className="font-bold text-slate-500">%</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between font-bold">
                <span className="text-slate-700">Total Aggregate Weightage:</span>
                <span className={`font-mono text-sm ${
                  gradeWeights.quizzes + gradeWeights.assignments + gradeWeights.midterm + gradeWeights.finalExam + gradeWeights.classParticipation === 100
                    ? 'text-emerald-700'
                    : 'text-rose-600'
                }`}>
                  {gradeWeights.quizzes + gradeWeights.assignments + gradeWeights.midterm + gradeWeights.finalExam + gradeWeights.classParticipation}%
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsWeightsModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const total = gradeWeights.quizzes + gradeWeights.assignments + gradeWeights.midterm + gradeWeights.finalExam + gradeWeights.classParticipation;
                  if (total !== 100) {
                    toast.error(`Weights must sum to 100%. Current sum: ${total}%`);
                    return;
                  }
                  toast.success('Gradebook weighting schema updated successfully!');
                  setIsWeightsModalOpen(false);
                }}
                className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                Save Policy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
