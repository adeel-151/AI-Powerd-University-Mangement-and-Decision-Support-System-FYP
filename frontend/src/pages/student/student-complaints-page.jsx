import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import { toast } from 'sonner';
import {
  HelpCircle,
  AlertCircle,
  CheckCircle2,
  Clock,
  Sparkles,
  Send,
  MessageSquare,
  Search,
  Filter,
  Plus,
  Zap,
  ShieldAlert,
  Loader2,
  X,
  FileText,
  UserCheck,
  ChevronRight,
  Info,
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
  const { user } = useAuthStore();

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
  });

  // AI Sentiment / Triage Preview State
  const [aiPreview, setAiPreview] = useState(null);

  // 1. Fetch Student Grievances
  const { data: complaintsData, isLoading: isLoadingComplaints } = useQuery({
    queryKey: ['student-complaints'],
    queryFn: async () => {
      try {
        const res = await api.get('/complaints');
        const raw = res?.data ?? res;
        return Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.data)
          ? raw.data
          : Array.isArray(raw?.complaints)
          ? raw.complaints
          : [];
      } catch (err) {
        return [];
      }
    },
  });

  const complaints = complaintsData || [];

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
      });
      setAiPreview(null);
      setActiveTab('tickets');
    },
    onError: (err) => {
      const msg = err.response?.data?.message || err.message || 'Failed to submit grievance';
      toast.error(msg);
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
      if (data?.priority) {
        setFormData((prev) => ({ ...prev, priority: data.priority }));
      }
      if (data?.predictedCategory && CATEGORIES.some((c) => c.id === data.predictedCategory)) {
        setFormData((prev) => ({ ...prev, category: data.predictedCategory }));
      }
      toast.info('AI NLP sentiment severity & routing analysis completed!');
    },
    onError: () => {
      toast.error('AI Triage service temporarily unavailable.');
    },
  });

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
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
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
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#10A6A6] to-[#16345C] hover:opacity-95 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-teal-500/20 transition-all cursor-pointer self-start sm:self-auto"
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
          <p className="text-2xl font-black mt-2 tracking-tight text-purple-400">
            &lt; 24h
          </p>
          <p className="text-[11px] text-muted-foreground mt-1">Standard Resolution Target</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-2">
        <button
          onClick={() => setActiveTab('tickets')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'tickets'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>My Tickets ({complaints.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('new')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'new'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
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
              <div className="flex items-center p-1 rounded-xl bg-muted/60 border border-border">
                {['all', 'open', 'in_progress', 'resolved'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer ${
                      statusFilter === st
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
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
                      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400">
                        <span className="font-bold">Official Resolution: </span>
                        {tkt.resolutionNotes}
                      </div>
                    )}

                    <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-2 border-t border-border/60">
                      <span>Lodged: {new Date(tkt.createdAt).toLocaleString()}</span>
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
                  rows={5}
                  placeholder="Describe your inquiry, affected course, date, faculty member or venue..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
                  required
                />
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleRunAiAnalysis}
                  disabled={triageMutation.isPending}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-purple-500/30 bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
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
                  className="w-full sm:flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#10A6A6] to-[#16345C] hover:opacity-95 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-teal-500/20 transition-all cursor-pointer disabled:opacity-50"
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
              <div className="flex items-center gap-2 text-purple-400">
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
                      <strong className="text-purple-400 font-mono font-bold">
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
          <div className="bg-white border border-slate-200 w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden p-6 space-y-4 text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-primary px-2.5 py-1 rounded-lg bg-primary/10">
                  TKT-2026-{String(selectedTicket.id).padStart(4, '0')}
                </span>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 capitalize border border-slate-200">
                  {selectedTicket.category}
                </span>
              </div>
              <button
                onClick={() => setSelectedTicket(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <h3 className="font-bold text-base text-slate-900">{selectedTicket.title}</h3>
              <p className="text-xs text-slate-700 mt-2 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-200">
                {selectedTicket.description}
              </p>
            </div>

            {selectedTicket.resolutionNotes && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 space-y-1">
                <span className="font-bold block text-emerald-950">Official University Resolution:</span>
                <p className="text-[11px] leading-relaxed text-emerald-900">{selectedTicket.resolutionNotes}</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 pt-2 border-t border-slate-200">
              <div>
                <span>Assigned Authority: </span>
                <strong className="text-slate-900">{selectedTicket.assignedToName || 'Student Affairs Office'}</strong>
              </div>
              <div>
                <span>Status: </span>
                <strong className="text-emerald-700 capitalize font-bold">{selectedTicket.status?.replace('_', ' ')}</strong>
              </div>
            </div>

            <button
              onClick={() => setSelectedTicket(null)}
              className="w-full py-2.5 rounded-xl border border-slate-300 bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 transition-colors cursor-pointer mt-2"
            >
              Close Ticket
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
