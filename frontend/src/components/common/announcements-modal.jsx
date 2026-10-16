import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import { toast } from 'sonner';
import {
  Megaphone,
  Plus,
  Calendar,
  Clock,
  Sparkles,
  AlertCircle,
  X,
  Trash2,
  Users,
  Search,
  CheckCircle2,
  Loader2,
  Pin,
} from 'lucide-react';

export default function AnnouncementsModal({ isOpen, onClose }) {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  const userRoles = user?.roles || [];
  const canPublish =
    userRoles.includes('super_admin') ||
    userRoles.includes('department_admin') ||
    userRoles.includes('teacher');

  const [isPublishing, setIsPublishing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPriority, setSelectedPriority] = useState('all');

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    targetAudience: 'all',
    priority: 'standard',
  });

  // 1. Fetch Announcements
  const { data: announcementsData, isLoading } = useQuery({
    queryKey: ['announcements-list'],
    queryFn: async () => {
      try {
        const res = await api.get('/announcements?limit=30');
        return Array.isArray(res.data) ? res.data : (res.data?.data || res || []);
      } catch (err) {
        return [
          {
            id: 1,
            title: 'Mid-term Examination Datesheet Fall 2026',
            content:
              'The Office of the Controller of Examinations has finalized the schedule for Fall 2026 midterm examinations. Students can download their verified Admit Cards directly from the student dashboard.',
            priority: 'urgent',
            targetAudience: 'all',
            publisherName: 'Office of Registrar',
            createdAt: new Date().toISOString(),
          },
          {
            id: 2,
            title: 'HEC Digital Library Access Renewal',
            content:
              'All faculty members and enrolled students now have institutional access to IEEE Xplore, ACM Digital Library, and SpringerNature journals via university single sign-on.',
            priority: 'standard',
            targetAudience: 'all',
            publisherName: 'Library Services',
            createdAt: new Date(Date.now() - 86400000).toISOString(),
          },
          {
            id: 3,
            title: 'Final Year Project (FYP) Mid-Review Viva Evaluation',
            content:
              'All 7th and 8th semester cohorts must upload their project milestones, architecture diagrams, and test suites by the scheduled deadline for departmental presentation.',
            priority: 'high',
            targetAudience: 'students',
            publisherName: 'FYP Committee Chair',
            createdAt: new Date(Date.now() - 172800000).toISOString(),
          },
        ];
      }
    },
  });

  const announcements = announcementsData || [];

  // Create Announcement Mutation
  const createMutation = useMutation({
    mutationFn: async (payload) => {
      return api.post('/announcements', payload);
    },
    onSuccess: () => {
      toast.success('Campus announcement published successfully to all portals!');
      queryClient.invalidateQueries({ queryKey: ['announcements-list'] });
      setIsPublishing(false);
      setFormData({
        title: '',
        content: '',
        targetAudience: 'all',
        priority: 'standard',
      });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to publish announcement');
    },
  });

  // Delete Announcement Mutation
  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      return api.delete(`/announcements/${id}`);
    },
    onSuccess: () => {
      toast.success('Announcement removed.');
      queryClient.invalidateQueries({ queryKey: ['announcements-list'] });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to delete announcement');
    },
  });

  const handlePublishSubmit = (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.content.trim()) {
      toast.error('Please enter both a title and notice content.');
      return;
    }
    createMutation.mutate(formData);
  };

  const filteredAnnouncements = announcements.filter((a) => {
    if (selectedPriority !== 'all' && a.priority !== selectedPriority) return false;
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return a.title?.toLowerCase().includes(q) || a.content?.toLowerCase().includes(q);
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150 overflow-y-auto">
      <div
        className="glass-card bg-card border border-border rounded-2xl w-full max-w-3xl shadow-2xl p-6 relative my-8 max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-foreground">
                Campus Bulletin & Official Notices
              </h3>
              <p className="text-xs text-muted-foreground">
                Institutional circulars, academic calendar alerts, and official releases.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {canPublish && !isPublishing && (
              <button
                onClick={() => setIsPublishing(true)}
                className="px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold flex items-center gap-1.5 shadow-sm hover:opacity-90 transition-opacity cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Publish Notice</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Publish Notice Form */}
        {isPublishing && (
          <form
            onSubmit={handlePublishSubmit}
            className="p-4 rounded-xl bg-muted/40 border border-border mt-4 space-y-3 animate-in slide-in-from-top-2"
          >
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <span className="font-bold text-xs text-foreground flex items-center gap-1.5">
                <Pin className="w-3.5 h-3.5 text-primary" /> Draft Official Circular
              </span>
              <button
                type="button"
                onClick={() => setIsPublishing(false)}
                className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-foreground mb-1">
                  Target Audience
                </label>
                <select
                  value={formData.targetAudience}
                  onChange={(e) => setFormData({ ...formData, targetAudience: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs focus:outline-none focus:ring-1 focus:ring-primary/40"
                >
                  <option value="all">All University (Campus-wide)</option>
                  <option value="students">All Enrolled Students</option>
                  <option value="teachers">All Faculty Members</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-foreground mb-1">
                  Urgency / Priority
                </label>
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs focus:outline-none focus:ring-1 focus:ring-primary/40"
                >
                  <option value="standard">Standard (General Update)</option>
                  <option value="high">High (Action Required)</option>
                  <option value="urgent">Urgent (Crucial Deadline)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-foreground mb-1">
                Notice Title <span className="text-destructive">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Schedule for Final Exam Form Submission"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-3 py-1.5 rounded-lg bg-background border border-border text-xs focus:outline-none focus:ring-1 focus:ring-primary/40"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-foreground mb-1">
                Content / Body <span className="text-destructive">*</span>
              </label>
              <textarea
                rows={3}
                required
                placeholder="Detail official instructions, circular number, dates, and department contacts..."
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                className="w-full px-3 py-1.5 rounded-lg bg-background border border-border text-xs focus:outline-none focus:ring-1 focus:ring-primary/40"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="px-4 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
              >
                {createMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Post Announcement</span>
              </button>
            </div>
          </form>
        )}

        {/* Filter and Search Bar */}
        <div className="flex items-center justify-between gap-3 my-3">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Filter circulars..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-1 focus:ring-primary/40"
            />
          </div>

          <div className="flex items-center gap-1">
            {['all', 'urgent', 'high', 'standard'].map((p) => (
              <button
                key={p}
                onClick={() => setSelectedPriority(p)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize transition-all cursor-pointer ${
                  selectedPriority === p
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* Announcements List Container */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {isLoading ? (
            <div className="p-12 text-center text-xs text-muted-foreground">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary mb-2" />
              Loading campus bulletins...
            </div>
          ) : filteredAnnouncements.length === 0 ? (
            <div className="p-12 text-center text-xs text-muted-foreground">
              No notices matching your filter.
            </div>
          ) : (
            filteredAnnouncements.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-xl border border-border/80 bg-background/50 hover:bg-card hover:border-primary/40 space-y-2 transition-all relative group"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase border ${
                        item.priority === 'urgent'
                          ? 'bg-rose-500/10 text-rose-500 border-rose-500/20 animate-pulse'
                          : item.priority === 'high'
                          ? 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                          : 'bg-blue-500/10 text-blue-500 border-blue-500/20'
                      }`}
                    >
                      {item.priority}
                    </span>
                    <span className="text-[10px] text-muted-foreground capitalize">
                      Audience: {item.targetAudience}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                    {canPublish && (
                      <button
                        onClick={() => {
                          if (confirm('Delete this circular?')) deleteMutation.mutate(item.id);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-destructive/10 text-muted-foreground hover:text-destructive rounded transition-all cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <h4 className="font-bold text-sm text-foreground">{item.title}</h4>
                <p className="text-xs text-muted-foreground leading-relaxed">{item.content}</p>

                <div className="text-[10px] text-muted-foreground pt-1 border-t border-border/60 flex items-center justify-between">
                  <span>Issued by: {item.publisherName || 'Registrar Secretariat'}</span>
                  <span className="text-emerald-500 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Official Circular
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
