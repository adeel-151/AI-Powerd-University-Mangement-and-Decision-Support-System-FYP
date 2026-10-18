import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import { printElementById } from '../../lib/print-document';
import {
  Award,
  GraduationCap,
  BookOpen,
  Calendar,
  Printer,
  Sparkles,
  TrendingUp,
  ShieldCheck,
  CheckCircle2,
  FileText,
  Loader2,
  ChevronDown,
  ChevronUp,
  X,
  FileSpreadsheet,
  AlertCircle,
  HelpCircle,
  Percent,
} from 'lucide-react';

export default function StudentResultsPage() {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState('transcript'); // 'transcript' | 'exams'
  const [selectedSemester, setSelectedSemester] = useState('all');
  const [showTranscriptModal, setShowTranscriptModal] = useState(false);

  // 1. Fetch Student Profile
  const { data: studentProfile } = useQuery({
    queryKey: ['student-me'],
    queryFn: async () => {
      try {
        const res = await api.get('/students/me');
        return res?.data ?? res ?? {};
      } catch (err) {
        return {
          id: user?.studentId || user?.id || 1,
          rollNumber: user?.rollNumber || 'US-2022-CS-00001',
          registrationNo: 'REG-2022-CS-01',
          fullName: user?.name || 'Adeel Ahmad',
          programName: 'Bachelor of Science in Computer Science',
          programTotalCredits: 136,
          currentSemester: 8,
          cgpa: '3.65',
        };
      }
    },
  });

  const studentId = studentProfile?.id || user?.studentId || user?.id || 1;

  // 2. Fetch Full Academic Summary (Transcript by Course & Semester)
  const { data: academicSummaryData, isLoading: isLoadingSummary } = useQuery({
    queryKey: ['student-academic-summary', studentId],
    queryFn: async () => {
      try {
        const res = await api.get(`/students/${studentId}/academic-summary`);
        return res?.data ?? res ?? {};
      } catch (err) {
        return {
          studentId,
          cgpa: '3.65',
          totalEnrollments: 0,
          completedCourses: 0,
          earnedCredits: 0,
          enrollments: [],
        };
      }
    },
    enabled: Boolean(studentId),
  });

  // 3. Fetch Exam Component Results History
  const { data: examResultsData = [], isLoading: isLoadingExams } = useQuery({
    queryKey: ['student-exam-results', studentId],
    queryFn: async () => {
      try {
        const res = await api.get(`/results/student/${studentId}`);
        const raw = res?.data ?? res;
        return Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.data)
          ? raw.data
          : Array.isArray(raw?.results)
          ? raw.results
          : [];
      } catch (err) {
        return [];
      }
    },
    enabled: Boolean(studentId),
  });

  const enrollments = useMemo(() => {
    return academicSummaryData?.enrollments || [];
  }, [academicSummaryData]);

  // Group enrollments by academic session / semester
  const semesterGroups = useMemo(() => {
    const map = new Map();
    enrollments.forEach((enr) => {
      const session = enr.sessionName || 'Fall 2026';
      if (!map.has(session)) {
        map.set(session, {
          sessionName: session,
          sessionCode: enr.sessionCode,
          courses: [],
          totalCredits: 0,
          earnedCredits: 0,
          qualityPoints: 0,
        });
      }
      const grp = map.get(session);
      grp.courses.push(enr);

      const ch = Number(enr.creditHours) || 3;
      grp.totalCredits += ch;

      if (enr.status === 'completed' && enr.grade && enr.grade !== 'F' && enr.grade !== 'W') {
        grp.earnedCredits += ch;
        const gp = Number(enr.gradePoints) || 0;
        grp.qualityPoints += gp * ch;
      }
    });

    const list = Array.from(map.values()).map((grp) => ({
      ...grp,
      sgpa:
        grp.earnedCredits > 0
          ? (grp.qualityPoints / grp.earnedCredits).toFixed(2)
          : grp.courses.every((c) => c.status === 'enrolled')
          ? 'In Progress'
          : '0.00',
    }));

    return list;
  }, [enrollments]);

  // Distinct sessions for filter
  const sessionOptions = useMemo(() => {
    return ['all', ...semesterGroups.map((g) => g.sessionName)];
  }, [semesterGroups]);

  // Filtered semester groups for view
  const filteredSemesterGroups = useMemo(() => {
    if (selectedSemester === 'all') return semesterGroups;
    return semesterGroups.filter((g) => g.sessionName === selectedSemester);
  }, [semesterGroups, selectedSemester]);

  // Summary Metrics
  const totalEarnedCredits = Number(academicSummaryData?.earnedCredits) || 0;
  const programTotalCredits = Number(studentProfile?.programTotalCredits || 136);
  const degreeProgressPercent = Math.min(100, Math.round((totalEarnedCredits / programTotalCredits) * 100));
  const cgpaValue = Number(studentProfile?.cgpa ?? academicSummaryData?.cgpa ?? 3.65).toFixed(2);

  const handlePrintTranscript = () => {
    printElementById('student-official-transcript-print-area', `Transcript_${studentProfile?.rollNumber || 'Student'}`);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20">
              Official Academic Records
            </span>
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              Verified Controller of Examinations
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Academic Grades & Examination Transcript
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Cumulative GPA audit, semester grade points, and component examination scores.
          </p>
        </div>

        <button
          onClick={() => setShowTranscriptModal(true)}
          className="px-4 py-2.5 rounded-xl border border-border bg-card/60 hover:bg-muted text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-sm self-start sm:self-auto"
        >
          <Printer className="w-4 h-4 text-purple-400" />
          <span>View & Print Official Transcript</span>
        </button>
      </div>

      {/* Metric Bento Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass-card p-4 rounded-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/10 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Cumulative CGPA</span>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black mt-2 tracking-tight text-purple-400">
            {cgpaValue}{' '}
            <span className="text-xs text-muted-foreground font-normal">/ 4.00</span>
          </p>
          <p className="text-[11px] text-emerald-500 font-semibold mt-1">
            {Number(cgpaValue) >= 3.5 ? 'First Class Distinction' : 'Good Academic Standing'}
          </p>
        </div>

        <div className="glass-card p-4 rounded-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/10 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Earned Credits</span>
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black mt-2 tracking-tight text-foreground">
            {totalEarnedCredits}{' '}
            <span className="text-xs text-muted-foreground font-normal">/ {programTotalCredits} CH</span>
          </p>
          <p className="text-[11px] text-muted-foreground mt-1">
            Degree Completion: <strong className="text-foreground">{degreeProgressPercent}%</strong>
          </p>
        </div>

        <div className="glass-card p-4 rounded-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/10 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Completed Courses</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black mt-2 tracking-tight text-emerald-500">
            {academicSummaryData?.completedCourses ?? 0} Courses
          </p>
          <p className="text-[11px] text-muted-foreground mt-1">
            {enrollments.filter((e) => e.status === 'enrolled').length} Courses In Progress
          </p>
        </div>

        <div className="glass-card p-4 rounded-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/10 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Academic Status</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <p className="text-base font-extrabold mt-2 tracking-tight text-amber-400">
            {Number(cgpaValue) >= 3.7 ? "Dean's Honor List" : 'Active Regular'}
          </p>
          <p className="text-[11px] text-muted-foreground mt-1">Fall 2026 Academic Term</p>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex items-center gap-2 border-b border-border pb-2">
        <button
          onClick={() => setActiveTab('transcript')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'transcript'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Semester-wise Official Transcript ({semesterGroups.length} Terms)</span>
        </button>

        <button
          onClick={() => setActiveTab('exams')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'exams'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Exam Assessments & Component Scores ({examResultsData.length})</span>
        </button>
      </div>

      {activeTab === 'transcript' ? (
        /* Semester-wise Transcript View */
        <div className="space-y-6">
          {/* Filter Bar */}
          <div className="glass-card p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-muted-foreground">Filter by Academic Term:</span>
              <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-muted/60 border border-border">
                {sessionOptions.slice(0, 6).map((term) => (
                  <button
                    key={term}
                    onClick={() => setSelectedSemester(term)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      selectedSemester === term
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {term === 'all' ? 'All Semesters' : term}
                  </button>
                ))}
              </div>
            </div>

            <span className="text-xs text-muted-foreground">
              Total Course Records: <strong className="text-foreground">{enrollments.length}</strong>
            </span>
          </div>

          {isLoadingSummary ? (
            <div className="glass-card rounded-2xl p-12 text-center text-xs text-muted-foreground">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary mb-2" />
              Loading academic transcript data...
            </div>
          ) : filteredSemesterGroups.length === 0 ? (
            <div className="glass-card rounded-2xl p-12 text-center text-xs text-muted-foreground">
              No academic results recorded yet for this selection.
            </div>
          ) : (
            filteredSemesterGroups.map((group, grpIdx) => (
              <div key={grpIdx} className="glass-card rounded-2xl overflow-hidden border border-border">
                {/* Semester Group Header */}
                <div className="p-4 bg-muted/30 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="px-2.5 py-1 rounded-lg bg-primary/10 text-primary font-bold text-xs font-mono">
                      {group.sessionName}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {group.courses.length} Registered Courses
                    </span>
                  </div>

                  <div className="flex items-center gap-4 text-xs">
                    <div>
                      <span className="text-muted-foreground">Credits: </span>
                      <strong className="text-foreground">{group.totalCredits} CH</strong>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Term SGPA: </span>
                      <strong className={`font-mono font-bold ${group.sgpa === 'In Progress' ? 'text-blue-500' : 'text-emerald-500'}`}>
                        {group.sgpa}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* Course Records Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/10 text-muted-foreground border-b border-border">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Course Code & Title</th>
                        <th className="px-4 py-3 font-semibold text-center">Credit Hours</th>
                        <th className="px-4 py-3 font-semibold text-center">Score</th>
                        <th className="px-4 py-3 font-semibold text-center">Letter Grade</th>
                        <th className="px-4 py-3 font-semibold text-center">Grade Points</th>
                        <th className="px-4 py-3 font-semibold text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {group.courses.map((course, cIdx) => (
                        <tr key={cIdx} className="hover:bg-muted/20 transition-colors">
                          <td className="px-4 py-3">
                            <span className="font-mono font-bold text-primary mr-2">
                              {course.courseCode}
                            </span>
                            <span className="font-semibold text-foreground">{course.courseTitle}</span>
                            <span className="text-[11px] text-muted-foreground block">
                              Section: {course.sectionName || 'A'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center font-medium">
                            {course.creditHours || 3}
                          </td>
                          <td className="px-4 py-3 text-center font-mono">
                            {course.finalNumericScore !== null ? `${course.finalNumericScore}%` : '—'}
                          </td>
                          <td className="px-4 py-3 text-center">
                            {course.grade ? (
                              <span className="font-bold text-xs px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                                {course.grade}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-center font-mono font-semibold">
                            {course.gradePoints !== null ? Number(course.gradePoints).toFixed(2) : '—'}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${
                                course.status === 'completed'
                                  ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                                  : 'bg-blue-500/10 text-blue-500 border border-blue-500/20'
                              }`}
                            >
                              {course.status === 'completed' ? 'Passed' : 'In Progress'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        /* Continuous Assessments & Exam Component Scores */
        <div className="glass-card rounded-2xl overflow-hidden border border-border">
          <div className="p-4 bg-muted/30 border-b border-border flex items-center justify-between">
            <div>
              <h3 className="font-bold text-sm text-foreground">Continuous Assessment Performance</h3>
              <p className="text-xs text-muted-foreground">Individual exam scores, weightages, and faculty remarks</p>
            </div>
            <span className="text-xs text-muted-foreground">
              {examResultsData.length} Component Records
            </span>
          </div>

          {isLoadingExams ? (
            <div className="p-12 text-center text-xs text-muted-foreground">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary mb-2" />
              Loading exam records...
            </div>
          ) : examResultsData.length === 0 ? (
            <div className="p-12 text-center text-xs text-muted-foreground">
              No continuous assessment scores recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/10 text-muted-foreground border-b border-border">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Course</th>
                    <th className="px-4 py-3 font-semibold">Assessment / Exam</th>
                    <th className="px-4 py-3 font-semibold text-center">Marks Obtained</th>
                    <th className="px-4 py-3 font-semibold text-center">Percentage</th>
                    <th className="px-4 py-3 font-semibold text-center">Weightage</th>
                    <th className="px-4 py-3 font-semibold text-right">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {examResultsData.slice(0, 50).map((resItem, idx) => {
                    const marks = Number(resItem.marksObtained || 0);
                    const total = Number(resItem.totalMarks || 100);
                    const pct = Number(resItem.percentage ?? (total > 0 ? (marks / total) * 100 : 0));

                    return (
                      <tr key={idx} className="hover:bg-muted/20 transition-colors">
                        <td className="px-4 py-3">
                          <span className="font-mono font-bold text-primary mr-1">
                            {resItem.courseCode}
                          </span>
                          <span className="text-muted-foreground block text-[11px]">
                            {resItem.courseTitle}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <strong className="text-foreground">{resItem.examTitle}</strong>
                          <span className="text-[11px] text-muted-foreground block capitalize">
                            Type: {resItem.examType}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center font-mono font-bold">
                          {marks.toFixed(1)} / {total.toFixed(0)}
                        </td>
                        <td className="px-4 py-3 text-center font-mono">
                          <span
                            className={`px-2 py-0.5 rounded-md font-bold text-[11px] ${
                              pct >= 75
                                ? 'bg-emerald-500/10 text-emerald-500'
                                : pct >= 50
                                ? 'bg-blue-500/10 text-blue-500'
                                : 'bg-rose-500/10 text-rose-500'
                            }`}
                          >
                            {pct.toFixed(1)}%
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center font-mono text-muted-foreground">
                          {resItem.weightagePercent ? `${resItem.weightagePercent}%` : '—'}
                        </td>
                        <td className="px-4 py-3 text-right text-muted-foreground text-[11px]">
                          {resItem.remarks || 'Graded'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Official Printable Academic Transcript Modal */}
      {showTranscriptModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden my-auto flex flex-col max-h-[92vh] text-slate-900 dark:text-slate-100">
            {/* Modal Controls Bar */}
            <div className="p-4 border-b border-border bg-muted/40 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Printer className="w-4 h-4 text-primary" />
                <h3 className="font-bold text-sm text-foreground">Official Academic Transcript Print Preview</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrintTranscript}
                  className="px-3.5 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-90 transition-all cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Document</span>
                </button>
                <button
                  onClick={() => setShowTranscriptModal(false)}
                  className="p-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Transcript Document Container */}
            <div className="p-6 overflow-y-auto flex-1 bg-white text-slate-900" id="student-official-transcript-print-area">
              {/* University Header */}
              <div className="text-center pb-4 border-b-2 border-slate-900">
                <h2 className="text-xl font-black tracking-wider uppercase text-slate-950">
                  UNISMART UNIVERSITY OF SCIENCE & TECHNOLOGY
                </h2>
                <p className="text-xs text-slate-600 uppercase font-semibold tracking-widest mt-0.5">
                  Office of the Controller of Examinations • Official Academic Record
                </p>
                <div className="mt-2 inline-block px-3 py-0.5 bg-slate-900 text-white text-[11px] font-bold tracking-widest uppercase rounded">
                  Official Cumulative Transcript
                </div>
              </div>

              {/* Student Metadata Box */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-4 text-xs border-b border-slate-300">
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">Student Name</span>
                  <strong className="text-slate-900 text-sm font-black">{studentProfile?.fullName || 'Student'}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">Roll Number</span>
                  <strong className="text-slate-900 font-mono font-bold">{studentProfile?.rollNumber}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">Registration No</span>
                  <strong className="text-slate-900 font-mono font-bold">{studentProfile?.registrationNo || 'REG-2022-001'}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">Academic Degree</span>
                  <strong className="text-slate-900 font-bold">{studentProfile?.programName || 'BS Computer Science'}</strong>
                </div>
              </div>

              {/* Semester Summaries & Course Tables */}
              <div className="space-y-4 py-4">
                {semesterGroups.map((grp, i) => (
                  <div key={i} className="border border-slate-300 rounded overflow-hidden">
                    <div className="bg-slate-100 px-3 py-1.5 flex items-center justify-between text-xs font-bold border-b border-slate-300">
                      <span>{grp.sessionName}</span>
                      <span>Credits: {grp.totalCredits} CH • SGPA: {grp.sgpa}</span>
                    </div>
                    <table className="w-full text-[11px] text-left">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <tr>
                          <th className="px-3 py-1 font-bold">Course Code</th>
                          <th className="px-3 py-1 font-bold">Course Title</th>
                          <th className="px-3 py-1 font-bold text-center">Credit Hours</th>
                          <th className="px-3 py-1 font-bold text-center">Marks</th>
                          <th className="px-3 py-1 font-bold text-center">Grade</th>
                          <th className="px-3 py-1 font-bold text-center">Grade Points</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {grp.courses.map((c, j) => (
                          <tr key={j}>
                            <td className="px-3 py-1 font-mono font-bold text-slate-900">{c.courseCode}</td>
                            <td className="px-3 py-1 text-slate-800">{c.courseTitle}</td>
                            <td className="px-3 py-1 text-center text-slate-700">{c.creditHours || 3}</td>
                            <td className="px-3 py-1 text-center font-mono text-slate-700">
                              {c.finalNumericScore !== null ? `${c.finalNumericScore}%` : '—'}
                            </td>
                            <td className="px-3 py-1 text-center font-bold text-slate-900">
                              {c.grade || (c.status === 'enrolled' ? 'In Progress' : '—')}
                            </td>
                            <td className="px-3 py-1 text-center font-mono text-slate-700">
                              {c.gradePoints !== null ? Number(c.gradePoints).toFixed(2) : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>

              {/* Cumulative Summary Footer */}
              <div className="border-t-2 border-slate-900 pt-3 mt-2 flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-3">
                <div className="space-y-1">
                  <div>
                    <span className="text-slate-600">Total Credits Earned: </span>
                    <strong className="text-slate-900 font-bold">{totalEarnedCredits} Credit Hours</strong>
                  </div>
                  <div>
                    <span className="text-slate-600">Cumulative GPA (CGPA): </span>
                    <strong className="text-slate-950 font-black text-sm">{cgpaValue} / 4.00</strong>
                  </div>
                </div>

                <div className="text-right border-t sm:border-t-0 pt-2 sm:pt-0">
                  <div className="h-10 border-b border-dashed border-slate-400 w-44 ml-auto mb-1" />
                  <span className="text-[10px] text-slate-600 uppercase font-bold block">
                    Controller of Examinations
                  </span>
                  <span className="text-[9px] text-slate-400">UniSmart AI Academic Certification System</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
