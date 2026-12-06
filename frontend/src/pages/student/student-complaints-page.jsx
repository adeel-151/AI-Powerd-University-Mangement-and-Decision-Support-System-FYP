import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { toast } from 'sonner';
import { getErrorMessage } from '../../lib/error-utils';
import { safeFormatDateTime } from '../../lib/formatters';
import {
  Sparkles,
  Send,
  MessageSquare,
  Search,
  Plus,
  ChevronRight,
  Zap,
  Loader2,
  X,
  Upload,
  Paperclip,
  MapPin,
  Star,
  CheckCircle2,
} from 'lucide-react';

const CATEGORIES = [
  { id: 'academic', label: 'Academic & Curriculum' },
  { id: 'facilities', label: 'Campus Facilities & Labs' },
  { id: 'examination', label: 'Examination & Grading' },
  { id: 'administrative', label: 'Administrative & Registrar' },
  { id: 'library', label: 'Library & Online Access' },
  { id: 'harassment', label: 'Harassment & Safety (Urgent Priority)' },
  { id: 'other', label: 'Other General Inquiries' },
];

export default function StudentComplaintsPage() {
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState('tickets'); // 'tickets' | 'new'
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedTicket, setSelectedTicket] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    category: 'academic',
    priority: 'medium',
    title: '',
    description: '',
    location: '',
    evidenceUrl: '',
  });
  const [isUploadingEvidence, setIsUploadingEvidence] = useState(false);

  // Post-resolution feedback state
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');

  // AI Sentiment / Triage Preview State
  const [aiPreview, setAiPreview] = useState(null);

  // 1. Fetch Student Grievances
  const {
    data: complaintsData,
    isLoading: isLoadingComplaints,
    isError: isComplaintsError,
    error: complaintsError,
    refetch: refetchComplaints,
  } = useQuery({
    queryKey: ['student-complaints'],
    queryFn: async () => {
      const res = await api.get('/complaints');
      const raw = res?.data ?? res;
      return Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
        ? raw.data
        : Array.isArray(raw?.complaints)
        ? raw.complaints
        : [];
    },
  });

  const complaints = useMemo(() => complaintsData || [], [complaintsData]);

  // Submit Complaint Mutation
  const submitComplaintMutation = useMutation({
    mutationFn: async (payload) => {
      return api.post('/complaints', payload);
    },
    onSuccess: () => {
      toast.success('Grievance ticket registered and routed to student affairs.');
      queryClient.invalidateQueries({ queryKey: ['student-complaints'] });
      setFormData({
        category: 'academic',
        priority: 'medium',
        title: '',
        description: '',
        location: '',
        evidenceUrl: '',
      });
      setAiPreview(null);
      setActiveTab('tickets');
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Failed to submit grievance'));
    },
  });

  const submitFeedbackMutation = useMutation({
    mutationFn: async ({ id, rating, comment }) => {
      return api.post(`/complaints/${id}/feedback`, { rating, comment });
    },
    onSuccess: (res) => {
      const updated = res?.data || res;
      toast.success('Thank you! Your resolution feedback has been recorded.');
      setSelectedTicket((prev) => (prev ? { ...prev, ...updated } : null));
      setFeedbackComment('');
      queryClient.invalidateQueries({ queryKey: ['student-complaints'] });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Failed to submit feedback'));
    },
  });

  // AI Triage Preview Mutation
  const triageMutation = useMutation({
    mutationFn: async (payload) => {
      return api.post('/ai/triage-complaint', {
        title: payload.title,
        description: payload.description,
      });
    },
    onSuccess: (res) => {
      const data = res?.data ?? res;
      setAiPreview(data);
      toast.info('AI NLP triage ready — click "Apply AI Suggestions" if you wish to pre-fill.');
    },
    onError: () => {
      toast.error('AI Triage service temporarily unavailable.');
    },
  });

  const handleEvidenceUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const payload = new FormData();
    payload.append('file', file);
    setIsUploadingEvidence(true);
    try {
      const res = await api.post('/uploads', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res?.data?.url;
      if (url) {
        setFormData((prev) => ({ ...prev, evidenceUrl: url }));
        toast.success(`Attached evidence file: ${file.name}`);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Evidence upload failed.'));
    } finally {
      setIsUploadingEvidence(false);
    }
  };

  const handleApplyAiSuggestions = () => {
    if (!aiPreview) return;
    setFormData((prev) => ({
      ...prev,
      priority: aiPreview.priority || prev.priority,
      category:
        aiPreview.predictedCategory && CATEGORIES.some((c) => c.id === aiPreview.predictedCategory)
          ? aiPreview.predictedCategory
          : prev.category,
    }));
    toast.success('Applied AI suggested category & priority.');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.description.trim()) {
      toast.error('Please fill in both the title and detailed description.');
      return;
    }
    submitComplaintMutation.mutate(formData);
  };

  const handleRunAiAnalysis = () => {
    if (!formData.title.trim() || !formData.description.trim()) {
      toast.error('Please enter a title and description before analyzing.');
      return;
    }
    triageMutation.mutate(formData);
  };

  const filteredComplaints = useMemo(() => {
    return complaints.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        c.title?.toLowerCase().includes(q) ||
        String(c.id).includes(q) ||
        c.category?.toLowerCase().includes(q) ||
        c.departmentName?.toLowerCase().includes(q)
      );
    });
  }, [complaints, statusFilter, searchQuery]);

  const openCount = complaints.filter(
    (c) => c.status === 'open' || c.status === 'assigned' || c.status === 'in_progress'
  ).length;
  const resolvedCount = complaints.filter(
    (c) => c.status === 'resolved' || c.status === 'closed'
  ).length;

  return (
    <div className="space-y-6">
      {/* Page Title & Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20">
              Student Grievance Desk
            </span>
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              AI Automated Triage & Priority Routing
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Grievances & Administrative Support
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Lodge official student inquiries, track grievance resolution progress, and verify administrative response.
          </p>
        </div>

        <button
          onClick={() => setActiveTab('new')}
          className="btn-ai self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Lodge New Grievance</span>
        </button>
      </div>

      {/* Summary Bento Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass-card p-4 rounded-2xl">
          <span className="text-xs font-medium text-muted-foreground">Total Lodged</span>
          <p className="text-2xl font-black mt-2 tracking-tight text-foreground">
            {complaints.length}
          </p>
          <p className="text-[11px] text-muted-foreground mt-1">Official Tickets Registered</p>
        </div>

        <div className="glass-card p-4 rounded-2xl">
          <span className="text-xs font-medium text-muted-foreground">In Review</span>
          <p className="text-2xl font-black mt-2 tracking-tight text-amber-500">
            {openCount}
          </p>
          <p className="text-[11px] text-muted-foreground mt-1">Assigned to Department</p>
        </div>

        <div className="glass-card p-4 rounded-2xl">
          <span className="text-xs font-medium text-muted-foreground">Resolved</span>
          <p className="text-2xl font-black mt-2 tracking-tight text-emerald-500">
            {resolvedCount}
          </p>
          <p className="text-[11px] text-emerald-500 font-semibold mt-1">Action Complete</p>
        </div>

        <div className="glass-card p-4 rounded-2xl">
          <span className="text-xs font-medium text-muted-foreground">AI Triage SLA</span>
          <p className="text-2xl font-black mt-2 tracking-tight text-purple-600 dark:text-purple-400">
            &lt; 24h
          </p>
          <p className="text-[11px] text-muted-foreground mt-1">Standard Resolution Target</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-2">
        <button
          onClick={() => setActiveTab('tickets')}
          className={`btn-tab ${activeTab === 'tickets' ? 'btn-tab-active' : ''}`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>My Tickets ({complaints.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('new')}
          className={`btn-tab ${activeTab === 'new' ? 'btn-tab-active' : ''}`}
        >
          <Plus className="w-4 h-4" />
          <span>Lodge New Grievance</span>
        </button>
      </div>

      {activeTab === 'tickets' ? (
        /* My Tickets Tab */
        <div className="space-y-4">
          <div className="glass-card p-4 rounded-2xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search ticket by title, department, or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl bg-background/60 border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground font-semibold">Status:</span>
              <div className="flex items-center gap-1 p-1 rounded-xl bg-muted/60 border border-border">
                {['all', 'open', 'in_progress', 'resolved'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`btn-tab capitalize ${statusFilter === st ? 'btn-tab-active' : ''}`}
                  >
                    {st.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {isLoadingComplaints ? (
            <div className="glass-card rounded-2xl p-12 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
              <p className="text-sm text-muted-foreground">Loading grievance tickets...</p>
            </div>
          ) : isComplaintsError ? (
            <div className="glass-card rounded-2xl p-8 text-center space-y-2 border border-rose-500/30">
              <p className="text-sm font-bold text-foreground">Unable to load grievance tickets</p>
              <p className="text-xs text-muted-foreground">{getErrorMessage(complaintsError, 'Please try again.')}</p>
              <button onClick={() => refetchComplaints()} className="btn-secondary btn-sm mx-auto">
                Retry
              </button>
            </div>
          ) : filteredComplaints.length === 0 ? (
            <div className="glass-card rounded-2xl p-12 text-center text-xs text-muted-foreground">
              <MessageSquare className="w-10 h-10 text-muted-foreground/30 mx-auto mb-2" />
              No grievance tickets found matching this filter.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredComplaints.map((tkt) => {
                const isResolved = tkt.status === 'resolved' || tkt.status === 'closed';

                return (
                  <div
                    key={tkt.id}
                    onClick={() => setSelectedTicket(tkt)}
                    className="glass-card p-5 rounded-2xl space-y-3 hover:border-primary/40 transition-all cursor-pointer group"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold text-primary px-2.5 py-0.5 rounded-md bg-primary/10">
                          TKT-2026-{String(tkt.id).padStart(4, '0')}
                        </span>
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-muted capitalize text-foreground">
                          {tkt.category}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                            tkt.priority === 'urgent'
                              ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                              : tkt.priority === 'high'
                              ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                              : 'bg-blue-500/10 text-blue-500 border border-blue-500/20'
                          }`}
                        >
                          {tkt.priority} Priority
                        </span>
                      </div>

                      <span
                        className={`text-xs font-bold px-2.5 py-0.5 rounded-full capitalize self-start sm:self-auto ${
                          isResolved
                            ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                            : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                        }`}
                      >
                        {tkt.status?.replace('_', ' ')}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-bold text-sm text-foreground group-hover:text-primary transition-colors">
                        {tkt.title}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed line-clamp-2">
                        {tkt.description}
                      </p>
                    </div>

                    {tkt.resolutionNotes && (
                      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-700 dark:text-emerald-400">
                        <span className="font-bold">Official Resolution: </span>
                        {tkt.resolutionNotes}
                      </div>
                    )}

                    <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-2 border-t border-border/60">
                      <span>Lodged: {safeFormatDateTime(tkt.createdAt, 'Recently')}</span>
                      <span className="text-primary font-semibold flex items-center gap-1 group-hover:underline">
                        <span>View Details</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Lodge New Grievance Form */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 glass-card p-6 rounded-2xl space-y-4">
            <h3 className="font-bold text-base text-foreground">Grievance Particulars</h3>
            <p className="text-xs text-muted-foreground">
              Please provide comprehensive information. Our AI engine triages urgent student safety and
              academic issues for immediate executive escalation.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1 text-foreground">
                    Category <span className="text-destructive">*</span>
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1 text-foreground">
                    Priority Level <span className="text-destructive">*</span>
                  </label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
                  >
                    <option value="low">Low (General Query)</option>
                    <option value="medium">Medium (Standard Request)</option>
                    <option value="high">High (Academic/Grades)</option>
                    <option value="urgent">Urgent (Safety/Security)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1 text-foreground">
                  Subject / Summary <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Mid-term grade discrepancy for CS-301 Section A"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  maxLength={200}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1 text-foreground">
                  Detailed Description <span className="text-destructive">*</span>
                </label>
                <textarea
                  rows={4}
                  placeholder="Describe your inquiry, affected course, date, faculty member or venue..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1 text-foreground">
                    Location / Lab / Block (Optional)
                  </label>
                  <div className="relative">
                    <MapPin className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="e.g. CS Block Room 204"
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      className="w-full pl-8 pr-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1 text-foreground">
                    Supporting Evidence Attachment (Optional)
                  </label>
                  <div className="flex items-center gap-2">
                    <label className="btn-secondary btn-sm flex-1 justify-center cursor-pointer">
                      {isUploadingEvidence ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>{formData.evidenceUrl ? 'Replace File' : 'Upload PDF / Image'}</span>
                      <input
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.txt"
                        onChange={handleEvidenceUpload}
                        className="hidden"
                      />
                    </label>
                    {formData.evidenceUrl && (
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, evidenceUrl: '' })}
                        className="btn-icon-sm"
                        title="Remove attachment"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  {formData.evidenceUrl && (
                    <p className="text-[11px] text-emerald-500 mt-1 flex items-center gap-1 truncate">
                      <Paperclip className="w-3 h-3 shrink-0" />
                      <span className="truncate">{formData.evidenceUrl}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleRunAiAnalysis}
                  disabled={triageMutation.isPending}
                  className="btn-soft-primary w-full sm:w-auto"
                >
                  {triageMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Zap className="w-4 h-4" />
                  )}
                  <span>Run AI Smart Triage</span>
                </button>

                <button
                  type="submit"
                  disabled={submitComplaintMutation.isPending}
                  className="btn-ai w-full sm:flex-1"
                >
                  {submitComplaintMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>Submit Official Grievance</span>
                </button>
              </div>
            </form>
          </div>

          {/* AI Smart Triage Preview Card */}
          <div className="lg:col-span-5 space-y-4">
            <div className="glass-card p-6 rounded-2xl space-y-4 border-purple-500/20">
              <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400">
                <Sparkles className="w-5 h-5" />
                <h3 className="font-bold text-sm">AI Automated Triage Assistant</h3>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Our Natural Language Processing engine analyzes your grievance text to calculate urgency
                scores, predict classification, and expedite ticket routing to the appropriate university authority.
              </p>

              {aiPreview ? (
                <div className="space-y-3 pt-3 border-t border-border/60 text-xs">
                  <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Urgency Score:</span>
                      <strong className="text-purple-600 dark:text-purple-400 font-mono font-bold">
                        {((Number(aiPreview.urgencyScore) || 0.5) * 100).toFixed(0)}%
                      </strong>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Suggested Priority:</span>
                      <strong className="capitalize text-foreground font-bold">
                        {aiPreview.priority || 'medium'}
                      </strong>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Predicted Category:</span>
                      <strong className="capitalize text-foreground font-bold">
                        {aiPreview.predictedCategory}
                      </strong>
                    </div>

                    {aiPreview.actionableSummary && (
                      <p className="text-[11px] text-muted-foreground pt-1 border-t border-purple-500/20">
                        {aiPreview.actionableSummary}
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={handleApplyAiSuggestions}
                      className="btn-primary btn-xs w-full mt-2"
                    >
                      Apply AI Suggestions to Form
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-muted/40 border border-dashed border-border text-center text-xs text-muted-foreground">
                  Fill in your subject and description, then click "Run AI Smart Triage" to simulate live classification.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Ticket Details Modal */}
      {selectedTicket && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="modal-surface w-full max-w-xl rounded-2xl overflow-hidden p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-primary px-2.5 py-1 rounded-lg bg-primary/10">
                  TKT-2026-{String(selectedTicket.id).padStart(4, '0')}
                </span>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-secondary text-foreground capitalize border border-border">
                  {selectedTicket.category}
                </span>
              </div>
              <button
                onClick={() => setSelectedTicket(null)}
                className="btn-icon-sm"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <h3 className="font-bold text-base text-foreground">{selectedTicket.title}</h3>
              <p className="modal-well text-xs text-foreground mt-2 leading-relaxed p-3">
                {selectedTicket.description}
              </p>
              {(selectedTicket.location || selectedTicket.evidenceUrl) && (
                <div className="flex flex-wrap items-center gap-2 mt-2 text-xs">
                  {selectedTicket.location && (
                    <span className="px-2.5 py-1 rounded-lg bg-secondary border border-border text-foreground flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
                      <span>{selectedTicket.location}</span>
                    </span>
                  )}
                  {selectedTicket.evidenceUrl && (
                    <a
                      href={selectedTicket.evidenceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/30 text-primary font-semibold flex items-center gap-1 hover:underline"
                    >
                      <Paperclip className="w-3.5 h-3.5" />
                      <span>Open Attached Evidence</span>
                    </a>
                  )}
                </div>
              )}
            </div>

            {selectedTicket.resolutionNotes && (
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-700 dark:text-emerald-300 space-y-1">
                <span className="font-bold block text-foreground">Official University Resolution:</span>
                <p className="text-[11px] leading-relaxed">{selectedTicket.resolutionNotes}</p>
              </div>
            )}

            {/* Post-Resolution Feedback Section */}
            {['resolved', 'closed'].includes(selectedTicket.status) && (
              <div className="p-3.5 rounded-xl bg-secondary/40 border border-border space-y-2.5 text-xs">
                {selectedTicket.feedbackRating ? (
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-bold text-emerald-500 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Your Feedback Recorded: {selectedTicket.feedbackRating}/5 Stars
                      </span>
                      {selectedTicket.feedbackComment && (
                        <p className="text-muted-foreground mt-1 italic">
                          &ldquo;{selectedTicket.feedbackComment}&rdquo;
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-foreground">Rate Resolution Satisfaction</span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setFeedbackRating(star)}
                            className="p-0.5 cursor-pointer"
                            title={`${star} Star`}
                          >
                            <Star
                              className={`w-4 h-4 ${
                                star <= feedbackRating
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-muted-foreground'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={feedbackComment}
                        onChange={(e) => setFeedbackComment(e.target.value)}
                        placeholder="Optional comment about how this issue was resolved..."
                        className="input-pro text-xs flex-1"
                      />
                      <button
                        type="button"
                        disabled={submitFeedbackMutation.isPending}
                        onClick={() =>
                          submitFeedbackMutation.mutate({
                            id: selectedTicket.id,
                            rating: feedbackRating,
                            comment: feedbackComment,
                          })
                        }
                        className="btn-primary btn-xs shrink-0"
                      >
                        {submitFeedbackMutation.isPending ? 'Saving...' : 'Submit Rating'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground pt-2 border-t border-border">
              <div>
                <span>Assigned Authority: </span>
                <strong className="text-foreground">{selectedTicket.assignedToName || 'Student Affairs Office'}</strong>
              </div>
              <div>
                <span>Status: </span>
                <strong className="text-emerald-600 dark:text-emerald-400 capitalize font-bold">{selectedTicket.status?.replace('_', ' ')}</strong>
              </div>
            </div>

            <button
              onClick={() => setSelectedTicket(null)}
              className="btn-secondary w-full mt-2"
            >
              Close Ticket
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
