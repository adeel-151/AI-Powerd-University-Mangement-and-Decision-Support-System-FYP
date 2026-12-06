import { useState, useEffect, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { toast } from 'sonner';
import { printElementById } from '../../lib/print-document';
import { openAiCopilot } from '../../lib/copilot';
import { BrandLogo } from '../../components/common/brand-logo';
import { confirmAction } from '../../components/common/confirm-dialog';
import { BLOOM_LEVELS } from '../../lib/teacher-constants';
import { getErrorMessage } from '../../lib/error-utils';
import { QUERY_KEYS } from '../../lib/query-keys';
import {
  FileQuestion,
  Sparkles,
  BrainCircuit,
  Plus,
  Search,
  CheckCircle2,
  Trash2,
  Copy,
  Printer,
  Loader2,
  Zap,
  SlidersHorizontal,
} from 'lucide-react';

export default function TeacherQuestionsPage() {
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState('generator'); // 'generator' | 'bank' | 'paper'
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [selectedBloomFilter, setSelectedBloomFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Official Exam Paper Settings
  const [examSettings, setExamSettings] = useState({
    examTitle: 'Midterm Examination — Fall 2026',
    departmentName: 'Department of Computer Science & Information Technology',
    durationMinutes: 90,
    totalMarks: 50,
    term: 'Fall 2026',
    questionSource: 'all', // 'batch' | 'bank' | 'all'
  });

  // AI Generator Form
  const [aiForm, setAiForm] = useState({
    courseId: '',
    topic: 'Binary Search Trees and AVL Rotations',
    bloomLevel: 'Apply',
    difficulty: 'medium',
    count: 3,
  });

  // Generated Items Container
  const [generatedBatch, setGeneratedBatch] = useState(null);

  // 1. Fetch Courses for Select
  const { data: coursesData } = useQuery({
    queryKey: ['courses-list-all'],
    queryFn: async () => {
      const res = await api.get('/courses?limit=100');
      const list = res.data?.data || res.data || res;
      return Array.isArray(list) ? list : [];
    },
  });

  const courses = useMemo(() => (Array.isArray(coursesData) ? coursesData : []), [coursesData]);

  // Set default course once loaded
  useEffect(() => {
    if (courses.length > 0 && !aiForm.courseId) {
      setAiForm((prev) => ({ ...prev, courseId: String(courses[0].id) }));
    }
  }, [courses, aiForm.courseId]);

  // 2. Fetch Question Bank Items
  const { data: questionsData, isLoading: isLoadingQuestions } = useQuery({
    queryKey: [QUERY_KEYS.QUESTIONS_BANK, selectedCourseId, selectedBloomFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append('limit', '100');
      if (selectedCourseId) params.append('courseId', selectedCourseId);
      if (selectedBloomFilter !== 'all') params.append('bloomTaxonomyLevel', selectedBloomFilter);
      const res = await api.get(`/questions?${params.toString()}`);
      const list = res?.data ?? res;
      return Array.isArray(list) ? list : [];
    },
  });

  const questions = Array.isArray(questionsData) ? questionsData : [];

  // Mutation: Generate Questions via AI
  const generateQuestionsMutation = useMutation({
    mutationFn: async (payload) => {
      const body = {
        courseId: Number(payload.courseId),
        topic: payload.topic,
        bloomLevel: payload.bloomLevel,
        difficulty: payload.difficulty,
        count: Number(payload.count),
      };
      return api.post('/ai/generate-questions', body);
    },
    onSuccess: (res) => {
      const resultData = res.data?.data || res.data || res;
      setGeneratedBatch(resultData);
      toast.success(
        `Generated ${resultData.totalGenerated || resultData.questions?.length || 3} questions according to Bloom's taxonomy!`
      );
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Failed to generate questions via AI'));
    },
  });

  // Mutation: Save Generated Question to Bank
  const saveToBankMutation = useMutation({
    mutationFn: async (q) => {
      const body = {
        courseId: Number(generatedBatch?.courseId || aiForm.courseId),
        questionText: q.questionText,
        questionType: q.questionType || 'mcq',
        bloomTaxonomyLevel: q.bloomTaxonomyLevel || aiForm.bloomLevel,
        difficulty: q.difficulty || aiForm.difficulty,
        options: q.options || null,
        correctAnswer: q.correctAnswer || null,
        explanation: q.explanation || null,
        isAiGenerated: true,
        approvalStatus: q.approvalStatus || 'pending_review',
      };
      return api.post('/questions', body);
    },
    onSuccess: () => {
      toast.success('Question added to institutional question bank!');
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.QUESTIONS_BANK] });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Failed to add question to bank'));
    },
  });

  // Mutation: Approve / Reject Question Draft
  const approveQuestionMutation = useMutation({
    mutationFn: async ({ id, approvalStatus }) => {
      return api.patch(`/questions/${id}/approve`, { approvalStatus });
    },
    onSuccess: (_res, vars) => {
      toast.success(`Question marked as ${vars.approvalStatus.replace('_', ' ')}`);
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.QUESTIONS_BANK] });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Failed to update approval status'));
    },
  });

  // Mutation: Delete Question
  const deleteQuestionMutation = useMutation({
    mutationFn: async (id) => {
      return api.delete(`/questions/${id}`);
    },
    onSuccess: () => {
      toast.success('Question deleted from bank.');
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.QUESTIONS_BANK] });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Failed to delete question'));
    },
  });

  const handleGenerateSubmit = (e) => {
    e.preventDefault();
    if (!aiForm.courseId) {
      toast.error('Please select a course.');
      return;
    }
    generateQuestionsMutation.mutate(aiForm);
  };

  const filteredQuestions = questions.filter((q) => {
    if (!searchQuery) return true;
    const term = searchQuery.toLowerCase();
    return (
      q.questionText?.toLowerCase().includes(term) ||
      q.courseCode?.toLowerCase().includes(term) ||
      q.bloomTaxonomyLevel?.toLowerCase().includes(term)
    );
  });

  const generatedQuestions = useMemo(() => {
    if (!generatedBatch) return [];
    if (Array.isArray(generatedBatch.questions)) return generatedBatch.questions;
    if (Array.isArray(generatedBatch)) return generatedBatch;
    return [];
  }, [generatedBatch]);

  const activeExamQuestions = useMemo(() => {
    if (examSettings.questionSource === 'batch') {
      return generatedQuestions;
    }
    if (examSettings.questionSource === 'bank') {
      return filteredQuestions;
    }
    const seen = new Set();
    const combined = [];
    [...generatedQuestions, ...filteredQuestions].forEach((q) => {
      const key = q.id ? `id:${q.id}` : `txt:${(q.questionText || '').trim().toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        combined.push(q);
      }
    });
    return combined;
  }, [examSettings.questionSource, generatedQuestions, filteredQuestions]);

  const bloomDistribution = useMemo(() => {
    const counts = {};
    BLOOM_LEVELS.forEach((b) => (counts[b.id] = 0));
    activeExamQuestions.forEach((q) => {
      const lvl = q.bloomTaxonomyLevel || q.bloomLevel || 'Apply';
      if (counts[lvl] !== undefined) counts[lvl]++;
      else counts['Apply'] = (counts['Apply'] || 0) + 1;
    });
    return counts;
  }, [activeExamQuestions]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              Cognitive AI Engine
            </span>
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              Bloom's Revised Taxonomy
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Bloom's Taxonomy AI Question Generator
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Synthesize balanced examination items categorized by cognitive hierarchy from Knowledge to Creation.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <button
            type="button"
            onClick={() => {
              const selectedCourse = courses.find(c => String(c.id) === String(aiForm.courseId));
              const courseLabel = selectedCourse ? selectedCourse.courseCode : 'CS101';
              openAiCopilot(`Generate 5 MCQs on ${aiForm.topic || 'Data Structures'} for ${courseLabel}`);
            }}
            className="btn-ai"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Chat Copilot Generator</span>
          </button>

          <button
            onClick={() => printElementById('printable-exam-question-paper', 'Official_Examination_Paper')}
            className="btn-primary"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Question Paper</span>
          </button>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex items-center gap-2 border-b border-border pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('generator')}
          className={`btn-tab ${activeTab === 'generator' ? 'btn-tab-active' : ''}`}
        >
          <BrainCircuit className="w-4 h-4" />
          <span>AI Synthesis Studio</span>
        </button>

        <button
          onClick={() => setActiveTab('bank')}
          className={`btn-tab ${activeTab === 'bank' ? 'btn-tab-active' : ''}`}
        >
          <FileQuestion className="w-4 h-4" />
          <span>Question Bank Catalog ({questions.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('paper')}
          className={`btn-tab ${activeTab === 'paper' ? 'btn-tab-active' : ''}`}
        >
          <Printer className="w-4 h-4" />
          <span>Official Exam Paper Studio ({activeExamQuestions.length})</span>
        </button>
      </div>

      {activeTab === 'generator' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Config Panel (5 cols) */}
          <div className="lg:col-span-5 glass-card p-6 rounded-2xl space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-border">
              <Zap className="w-5 h-5 text-purple-400" />
              <h3 className="font-bold text-base text-foreground">Synthesis Parameters</h3>
            </div>

            <form onSubmit={handleGenerateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Target Course <span className="text-destructive">*</span>
                </label>
                <select
                  required
                  value={aiForm.courseId}
                  onChange={(e) => setAiForm({ ...aiForm, courseId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-purple-500/40"
                >
                  <option value="">-- Select Course --</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.courseCode || c.code} — {c.title || c.courseTitle || c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Curriculum Topic or Concept <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Asymptotic Complexity, Amortized Analysis"
                  value={aiForm.topic}
                  onChange={(e) => setAiForm({ ...aiForm, topic: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-purple-500/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Cognitive Target (Bloom's Revised Taxonomy)
                </label>
                <select
                  value={aiForm.bloomLevel}
                  onChange={(e) => setAiForm({ ...aiForm, bloomLevel: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-purple-500/40"
                >
                  {BLOOM_LEVELS.map((lvl) => (
                    <option key={lvl.id} value={lvl.id}>
                      {lvl.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Difficulty Level
                  </label>
                  <select
                    value={aiForm.difficulty}
                    onChange={(e) => setAiForm({ ...aiForm, difficulty: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-purple-500/40"
                  >
                    <option value="easy">Easy (Foundational)</option>
                    <option value="medium">Medium (Moderate)</option>
                    <option value="hard">Hard (Rigorous)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Number of Items
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="5"
                    value={aiForm.count}
                    onChange={(e) => setAiForm({ ...aiForm, count: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-purple-500/40 font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={generateQuestionsMutation.isPending}
                className="btn-ai w-full"
              >
                {generateQuestionsMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>Synthesize Questions</span>
              </button>
            </form>
          </div>

          {/* Right Results Panel (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            {generateQuestionsMutation.isPending ? (
              <div className="glass-card rounded-2xl p-16 flex flex-col items-center justify-center gap-3">
                <Loader2 className="w-10 h-10 text-purple-400 animate-spin" />
                <p className="text-sm font-semibold text-foreground">
                  AI Cognitive Engine is formulating question items...
                </p>
                <p className="text-xs text-muted-foreground">
                  Applying pedagogical constraints for {aiForm.bloomLevel} evaluation.
                </p>
              </div>
            ) : !generatedBatch ? (
              <div className="glass-card rounded-2xl p-16 text-center space-y-3">
                <BrainCircuit className="w-12 h-12 text-muted-foreground/30 mx-auto" />
                <h3 className="font-bold text-base text-foreground">Awaiting Synthesis Query</h3>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  Configure your course, syllabus topic, and Bloom's cognitive target on the left to
                  generate structured examination items.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-muted-foreground">
                    Generated {generatedBatch.questions?.length} Items for{' '}
                    <span className="text-foreground">{generatedBatch.topic}</span>
                  </span>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20 font-semibold">
                    Cognitive: {aiForm.bloomLevel}
                  </span>
                </div>

                {generatedBatch.questions?.map((q, idx) => (
                  <div
                    key={idx}
                    className="glass-card p-5 rounded-2xl space-y-3 hover:border-purple-500/40 transition-all"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="text-xs font-black px-2 py-0.5 rounded-md bg-muted font-mono">
                        Q{idx + 1}
                      </span>
                      <div className="flex-1">
                        <p className="text-xs font-bold text-foreground leading-relaxed">
                          {q.questionText}
                        </p>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase border shrink-0 ${
                          BLOOM_LEVELS.find((b) => b.id === q.bloomTaxonomyLevel)?.color ||
                          'text-purple-400 bg-purple-500/10'
                        }`}
                      >
                        {q.bloomTaxonomyLevel}
                      </span>
                    </div>

                    {/* MCQ Options */}
                    {Array.isArray(q.options) && (
                      <div className="space-y-1.5 pl-6 pt-1">
                        {q.options.map((opt, oIdx) => (
                          <div
                            key={oIdx}
                            className={`p-2 rounded-xl text-xs border ${
                              opt === q.correctAnswer
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500 font-semibold'
                                : 'bg-background/40 border-border text-muted-foreground'
                            }`}
                          >
                            {opt}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Explanation */}
                    {q.explanation && (
                      <div className="text-[11px] text-muted-foreground bg-muted/40 p-2.5 rounded-xl border border-border/60">
                        <span className="font-semibold text-foreground">Rationale: </span>
                        {q.explanation}
                      </div>
                    )}

                    <div className="flex items-center justify-end gap-2 pt-1 border-t border-border/60">
                      <button
                        onClick={() => saveToBankMutation.mutate({ ...q, approvalStatus: 'pending_review' })}
                        disabled={saveToBankMutation.isPending}
                        className="btn-secondary btn-sm"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Save Draft for Review</span>
                      </button>
                      <button
                        onClick={() => saveToBankMutation.mutate({ ...q, approvalStatus: 'approved' })}
                        disabled={saveToBankMutation.isPending}
                        className="btn-primary btn-sm"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve &amp; Add to Bank</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'bank' && (
        /* Question Bank Catalog View */
        <div className="space-y-4">
          <div className="glass-card p-4 rounded-2xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search question bank by keyword..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl bg-background/60 border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                <option value="">All Courses</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.courseCode} - {c.title}
                  </option>
                ))}
              </select>

              <select
                value={selectedBloomFilter}
                onChange={(e) => setSelectedBloomFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                <option value="all">All Bloom Levels</option>
                {BLOOM_LEVELS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isLoadingQuestions ? (
            <div className="glass-card rounded-2xl p-12 text-center text-xs text-muted-foreground">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary mb-2" />
              Loading question bank items...
            </div>
          ) : filteredQuestions.length === 0 ? (
            <div className="glass-card rounded-2xl p-12 text-center">
              <FileQuestion className="w-12 h-12 text-muted-foreground/30 mx-auto mb-2" />
              <h3 className="text-base font-bold text-foreground">No Questions Found</h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1">
                Synthesize questions with the AI generator tab or adjust the filter parameters.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredQuestions.map((q) => (
                <div
                  key={q.id}
                  className="glass-card p-4 rounded-2xl space-y-2 hover:border-primary/40 transition-all"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-primary">{q.courseCode}</span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase border ${
                          BLOOM_LEVELS.find((b) => b.id === q.bloomTaxonomyLevel)?.color ||
                          'text-purple-400 bg-purple-500/10'
                        }`}
                      >
                        {q.bloomTaxonomyLevel}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-muted uppercase text-muted-foreground">
                        {q.difficulty}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase border ${
                          q.approvalStatus === 'approved'
                            ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                            : q.approvalStatus === 'rejected'
                            ? 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                            : 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                        }`}
                      >
                        {(q.approvalStatus || 'approved').replace('_', ' ')}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {q.approvalStatus !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => approveQuestionMutation.mutate({ id: q.id, approvalStatus: 'approved' })}
                          disabled={approveQuestionMutation.isPending}
                          className="btn-primary btn-xs"
                        >
                          Approve
                        </button>
                      )}
                      {q.approvalStatus !== 'rejected' && (
                        <button
                          type="button"
                          onClick={() => approveQuestionMutation.mutate({ id: q.id, approvalStatus: 'rejected' })}
                          disabled={approveQuestionMutation.isPending}
                          className="btn-secondary btn-xs"
                        >
                          Reject
                        </button>
                      )}
                      <button
                        onClick={async () => {
                          if (
                            await confirmAction({
                              title: 'Delete Question Item',
                              description: 'Delete this question permanently from the institutional Question Bank?',
                              confirmText: 'Delete Question',
                              variant: 'danger',
                            })
                          ) {
                            deleteQuestionMutation.mutate(q.id);
                          }
                        }}
                        className="btn-icon-sm hover:!text-destructive hover:!bg-destructive/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs font-semibold text-foreground">{q.questionText}</p>

                  {q.correctAnswer && (
                    <div className="text-[11px] text-emerald-500 font-semibold bg-emerald-500/5 p-2 rounded-lg border border-emerald-500/20">
                      Answer: {q.correctAnswer}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: LIVE OFFICIAL EXAM PAPER STUDIO */}
      {activeTab === 'paper' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Paper Settings & Cognitive Distribution (4 cols) */}
          <div className="lg:col-span-4 space-y-5">
            {/* Paper Metadata Card */}
            <div className="glass-card p-5 rounded-2xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-primary" />
                  <h3 className="font-bold text-sm text-foreground">Exam Specifications</h3>
                </div>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                  {examSettings.term}
                </span>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-muted-foreground font-semibold mb-1">
                    Exam Title / Term
                  </label>
                  <input
                    type="text"
                    value={examSettings.examTitle}
                    onChange={(e) => setExamSettings({ ...examSettings, examTitle: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-foreground font-medium outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div>
                  <label className="block text-muted-foreground font-semibold mb-1">
                    Course Selection
                  </label>
                  <select
                    value={selectedCourseId}
                    onChange={(e) => setSelectedCourseId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-foreground font-medium outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
                  >
                    <option value="">All Course Questions</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.courseCode || c.code} — {c.title || c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-muted-foreground font-semibold mb-1">
                      Time (Minutes)
                    </label>
                    <input
                      type="number"
                      value={examSettings.durationMinutes}
                      onChange={(e) => setExamSettings({ ...examSettings, durationMinutes: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl bg-background border border-border text-foreground font-medium outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-muted-foreground font-semibold mb-1">
                      Total Marks
                    </label>
                    <input
                      type="number"
                      value={examSettings.totalMarks}
                      onChange={(e) => setExamSettings({ ...examSettings, totalMarks: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl bg-background border border-border text-foreground font-medium outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-muted-foreground font-semibold mb-1">
                    Question Selection Source
                  </label>
                  <select
                    value={examSettings.questionSource}
                    onChange={(e) => setExamSettings({ ...examSettings, questionSource: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-foreground font-medium outline-none cursor-pointer"
                  >
                    <option value="all">Combined (AI Batch + Question Bank)</option>
                    <option value="batch">AI Generated Batch Only ({generatedQuestions.length})</option>
                    <option value="bank">Catalog Bank Items Only ({filteredQuestions.length})</option>
                  </select>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 space-y-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => printElementById('printable-exam-question-paper', 'Official_Examination_Paper')}
                  className="w-full btn-primary"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print / Save Official PDF</span>
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    const text = activeExamQuestions
                      .map(
                        (q, i) =>
                          `Q${i + 1}. [${q.bloomTaxonomyLevel || q.bloomLevel || 'Apply'}] ${q.questionText}\n${(
                            q.options || []
                          )
                            .map((o, idx) => `  (${String.fromCharCode(65 + idx)}) ${String(o).replace(/^[A-Da-d][).:]\s*/, '')}`)
                            .join('\n')}`
                      )
                      .join('\n\n');
                    try {
                      await navigator.clipboard?.writeText(text);
                      toast.success('Exam paper text copied to clipboard!');
                    } catch {
                      toast.error('Clipboard copy unavailable.');
                    }
                  }}
                  className="w-full btn-secondary"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Questions to Clipboard</span>
                </button>
              </div>
            </div>

            {/* Bloom's Revised Taxonomy Cognitive Distribution Card */}
            <div className="glass-card p-5 rounded-2xl space-y-3">
              <div className="flex items-center gap-2 pb-2 border-b border-border">
                <BrainCircuit className="w-4 h-4 text-purple-400" />
                <h4 className="font-bold text-xs uppercase tracking-wider text-muted-foreground">
                  Cognitive Weightage Distribution
                </h4>
              </div>

              <div className="space-y-2">
                {BLOOM_LEVELS.map((lvl) => {
                  const count = bloomDistribution[lvl.id] || 0;
                  const total = activeExamQuestions.length || 1;
                  const pct = Math.round((count / total) * 100);
                  return (
                    <div key={lvl.id} className="space-y-1 text-xs">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-foreground">{lvl.label}</span>
                        <span className="font-mono text-muted-foreground">{count} Qs ({pct}%)</span>
                      </div>
                      <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-teal-500 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Live Printable Exam Paper Sheet (8 cols) */}
          <div className="lg:col-span-8 bg-card rounded-2xl border border-border p-3 shadow-lg overflow-hidden">
            <div
              id="printable-exam-question-paper"
              className="bg-white text-slate-900 rounded-xl p-8 sm:p-12 space-y-6 font-serif shadow-sm border border-slate-200 select-text"
            >
              {/* Official University Header */}
              <div className="text-center pb-5 border-b-2 border-slate-900 space-y-1.5">
                <div className="flex justify-center mb-1">
                  <BrandLogo theme="light" className="h-10 w-auto" />
                </div>
                <h2 className="text-base sm:text-lg font-black uppercase tracking-wider text-slate-900">
                  {examSettings.departmentName}
                </h2>
                <h3 className="text-xs sm:text-sm font-bold uppercase tracking-widest text-teal-800">
                  {examSettings.examTitle}
                </h3>

                <div className="grid grid-cols-2 text-xs font-sans text-slate-800 pt-3 border-t border-slate-300 gap-y-1 text-left">
                  <div>
                    <strong>Course:</strong>{' '}
                    {courses.find((c) => String(c.id) === String(selectedCourseId))?.courseCode || 'CS-301'} -{' '}
                    {courses.find((c) => String(c.id) === String(selectedCourseId))?.title || 'Data Structures & Algorithms'}
                  </div>
                  <div><strong>Time Allowed:</strong> {examSettings.durationMinutes} Minutes</div>
                  <div><strong>Total Marks:</strong> {examSettings.totalMarks} Marks</div>
                  <div><strong>Term:</strong> {examSettings.term}</div>
                  <div className="col-span-2 pt-2 border-t border-dashed border-slate-300">
                    <strong>Student Roll No:</strong> ______________________ &nbsp;&nbsp;&nbsp;&nbsp;{' '}
                    <strong>Student Name:</strong> ______________________
                  </div>
                </div>
              </div>

              {/* Instructions */}
              <div className="text-[11px] font-sans bg-slate-50 border border-slate-200 p-3.5 rounded-lg space-y-1">
                <div className="font-bold text-slate-900 uppercase">Instructions for Candidates:</div>
                <ul className="list-disc pl-5 space-y-0.5 text-slate-600">
                  <li>Read each question carefully before attempting.</li>
                  <li>Calculators are permitted where specified. Mobile devices are strictly prohibited.</li>
                  <li>Mark the correct response clearly for each multiple-choice question.</li>
                </ul>
              </div>

              {/* Questions List */}
              <div className="space-y-4 font-sans text-xs">
                {activeExamQuestions.length === 0 ? (
                  <div className="py-12 text-center text-slate-500 font-sans italic">
                    No questions selected. Add questions via the AI Synthesis Studio or Question Bank tab.
                  </div>
                ) : (
                  activeExamQuestions.map((q, idx) => (
                    <div key={q.id || idx} className="space-y-1.5 pb-3 border-b border-slate-200">
                      <div className="flex items-start justify-between font-bold text-slate-900">
                        <span>Q{idx + 1}. {q.questionText}</span>
                        <span className="font-mono text-[10px] text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-300 uppercase shrink-0 ml-2">
                          [{q.bloomTaxonomyLevel || q.bloomLevel || 'Apply'}] ({Math.round(examSettings.totalMarks / Math.max(activeExamQuestions.length, 1)) || 5} M)
                        </span>
                      </div>
                      {q.options && q.options.length > 0 && (
                        <div className="grid grid-cols-2 gap-2 pl-4 pt-1 text-slate-700 text-[11px]">
                          {q.options.map((opt, optIdx) => (
                            <div key={`${q.id || idx}-${optIdx}`} className="flex items-center gap-1.5">
                              <span className="font-bold font-mono">({String.fromCharCode(65 + optIdx)})</span>
                              <span>{String(opt).replace(/^[A-Da-d][).:]\s*/, '')}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              {/* Official Signatures */}
              <div className="pt-8 flex justify-between text-xs font-sans text-slate-600 border-t border-slate-300">
                <div className="text-center">
                  <div className="w-36 border-b border-slate-400 mb-1"></div>
                  <span>Examiner Signature</span>
                </div>
                <div className="text-center">
                  <div className="w-36 border-b border-slate-400 mb-1"></div>
                  <span>Head of Department</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Fallback Hidden Printable Paper if user is on other tabs */}
      {activeTab !== 'paper' && (
        <div className="hidden">
          <div
            id="printable-exam-question-paper"
            className="bg-white text-slate-900 p-8 space-y-6 font-serif select-text"
          >
            <div className="text-center pb-4 border-b-2 border-slate-900 space-y-1">
              <BrandLogo theme="light" className="h-10 w-auto mx-auto" />
              <h2 className="text-lg font-black uppercase tracking-wider text-slate-900">
                {examSettings.departmentName}
              </h2>
              <h3 className="text-sm font-bold uppercase tracking-widest text-slate-700">
                {examSettings.examTitle}
              </h3>
            </div>
            <div className="space-y-4 font-sans text-xs">
              {activeExamQuestions.slice(0, 20).map((q, idx) => (
                <div key={q.id || idx} className="space-y-1 pb-3 border-b border-slate-200">
                  <div className="font-bold text-slate-900">
                    Q{idx + 1}. {q.questionText}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
