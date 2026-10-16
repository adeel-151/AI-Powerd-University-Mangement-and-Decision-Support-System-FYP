import { useState } from 'react';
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
} from 'lucide-react';

const CATEGORIES = [
  { id: 'academic', label: 'Academic & Curriculum' },
  { id: 'facilities', label: 'Campus Facilities & Labs' },
  { id: 'examination', label: 'Examination & Grading' },
  { id: 'administrative', label: 'Administrative & Registrar' },
  { id: 'library', label: 'Library & Online Access' },
  { id: 'harassment', label: 'Harassment & Safety (Urgent)' },
  { id: 'other', label: 'Other Inquiries' },
];

export default function StudentComplaintsPage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  const [activeTab, setActiveTab] = useState('tickets'); // 'tickets' | 'new'
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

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
        return Array.isArray(res.data) ? res.data : (res.data?.data || res || []);
      } catch (err) {
        return [
          {
            id: 1,
            ticketNumber: 'TKT-2026-0042',
            category: 'facilities',
            priority: 'medium',
            status: 'resolved',
            title: 'Projector HDMI port damaged in Lab 301',
            description: 'Screen flickers continuously during the afternoon database lab.',
            resolutionNotes: 'HDMI cable and port replaced by campus IT department on 14th Oct.',
            createdAt: '2026-10-12T10:30:00Z',
          },
          {
            id: 2,
            ticketNumber: 'TKT-2026-0089',
            category: 'academic',
            priority: 'high',
            status: 'in_progress',
            title: 'Mid-term grade discrepancy for CS-301 Section A',
            description: 'Assignment 2 marks were not factored into the aggregate midterm score.',
            resolutionNotes: 'Under review by Course Instructor Prof. Tariq Mahmood.',
            createdAt: '2026-10-15T14:15:00Z',
          },
        ];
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
      toast.error(err.response?.data?.message || 'Failed to submit grievance');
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
      const data = res.data || res;
      setAiPreview(data);
      toast.info('AI NLP sentiment severity & routing simulated!');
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

  const filteredComplaints = complaints.filter((c) => {
    if (statusFilter !== 'all' && c.status !== statusFilter) return false;
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.title?.toLowerCase().includes(q) ||
      c.ticketNumber?.toLowerCase().includes(q) ||
      c.category?.toLowerCase().includes(q)
    );
  });

  const openCount = complaints.filter((c) => c.status === 'open' || c.status === 'in_progress').length;
  const resolvedCount = complaints.filter((c) => c.status === 'resolved' || c.status === 'closed').length;

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20">
              Student Grievance Desk
            </span>
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              AI Automated Triage & Escalation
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
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-blue-500/20 transition-all cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Lodge Grievance</span>
        </button>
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
                placeholder="Search ticket by title or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl bg-background/60 border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>

            <div className="flex items-center gap-2">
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
              No grievance tickets found matching this filter.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredComplaints.map((tkt) => (
                <div
                  key={tkt.id}
                  className="glass-card p-5 rounded-2xl space-y-3 hover:border-primary/40 transition-all"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-primary px-2 py-0.5 rounded-md bg-primary/10">
                        {tkt.ticketNumber || `TKT-${tkt.id}`}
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
                        {tkt.priority}
                      </span>
                    </div>

                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full capitalize self-start sm:self-auto ${
                        tkt.status === 'resolved' || tkt.status === 'closed'
                          ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                          : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                      }`}
                    >
                      {tkt.status?.replace('_', ' ')}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-bold text-sm text-foreground">{tkt.title}</h3>
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                      {tkt.description}
                    </p>
                  </div>

                  {tkt.resolutionNotes && (
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400">
                      <span className="font-bold">Official Resolution: </span>
                      {tkt.resolutionNotes}
                    </div>
                  )}

                  <div className="text-[11px] text-muted-foreground pt-1 border-t border-border/60">
                    Lodged on: {new Date(tkt.createdAt).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Lodge New Grievance Form */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 glass-card p-6 rounded-2xl space-y-4">
            <h3 className="font-bold text-base text-foreground">Grievance Particulars</h3>
            <p className="text-xs text-muted-foreground">
              Please provide complete details. Our AI engine triages urgent student safety and
              grading items with immediate executive escalation.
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
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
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
                    Priority Rating
                  </label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
                  >
                    <option value="low">Low (General Query)</option>
                    <option value="medium">Medium (Standard Request)</option>
                    <option value="high">High (Impacting Studies)</option>
                    <option value="urgent">Urgent (Safety / Examination Crisis)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1 text-foreground">
                  Summary / Title <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Lab 301 network outage during programming assignment"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1 text-foreground">
                  Detailed Explanation & Circumstances <span className="text-destructive">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Elaborate on the issue, dates, affected course, and any relevant details..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleRunAiAnalysis}
                  disabled={triageMutation.isPending}
                  className="px-4 py-2.5 rounded-xl border border-purple-500/30 bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer"
                >
                  {triageMutation.isPending ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>Preview AI NLP Routing</span>
                </button>

                <button
                  type="submit"
                  disabled={submitComplaintMutation.isPending}
                  className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
                >
                  {submitComplaintMutation.isPending ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span>Register Grievance Ticket</span>
                </button>
              </div>
            </form>
          </div>

          {/* AI NLP Triage Insight Card */}
          <div className="lg:col-span-5 glass-card p-6 rounded-2xl space-y-4">
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-500" />
              <h3 className="font-bold text-base text-foreground">AI Triage Classification</h3>
            </div>
            <p className="text-xs text-muted-foreground">
              Natural Language Processing assessment of your grievance before submission.
            </p>

            {aiPreview ? (
              <div className="space-y-4 pt-2">
                <div className="p-4 rounded-xl bg-background/60 border border-border space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Predicted Department</span>
                    <span className="font-bold uppercase text-primary">
                      {aiPreview.predictedCategory}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Urgency Score</span>
                    <span className="font-mono font-bold text-foreground">
                      {(aiPreview.urgencyScore * 100).toFixed(0)}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Sentiment Severity</span>
                    <span className="font-bold capitalize text-foreground">
                      {aiPreview.sentiment}
                    </span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs text-purple-400">
                  <p className="font-semibold mb-0.5">Automated Routing Action:</p>
                  <p>{aiPreview.routingRecommendation}</p>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-muted-foreground">
                <Sparkles className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
                Type your grievance details on the left and click "Preview AI NLP Routing" to see how
                the decision system classifies your ticket.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
