import { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import { toast } from 'sonner';
import { confirmAction } from '../../components/common/confirm-dialog';
import { safeFormatDateTime } from '../../lib/formatters';
import { QUERY_KEYS } from '../../lib/query-keys';
import {
  Megaphone,
  Plus,
  Search,
  Trash2,
  RefreshCw,
  Send,
  X,
  Users,
} from 'lucide-react';

export default function TeacherAnnouncementsPage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [audienceFilter, setAudienceFilter] = useState('all');
  const [showPublishModal, setShowPublishModal] = useState(false);

  useEffect(() => {
    if (!showPublishModal) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setShowPublishModal(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showPublishModal]);

  const [formData, setFormData] = useState({
    title: '',
    content: '',
    targetAudience: 'students',
    priority: 'standard',
  });

  const { data: announcements = [], isLoading, refetch } = useQuery({
    queryKey: ['teacher-announcements-page'],
    queryFn: async () => {
      const res = await api.get('/announcements?limit=50');
      const items = Array.isArray(res?.data) ? res.data : (res?.data?.data || []);
      return items;
    },
  });

  const publishMutation = useMutation({
    mutationFn: async (payload) => api.post('/announcements', payload),
    onSuccess: () => {
      toast.success('Course announcement published successfully.');
      setShowPublishModal(false);
      setFormData({ title: '', content: '', targetAudience: 'students', priority: 'standard' });
      queryClient.invalidateQueries({ queryKey: ['teacher-announcements-page'] });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.ANNOUNCEMENTS_LIST] });
    },
    onError: (err) => toast.error(err.response?.data?.message || err.message || 'Failed to publish announcement.'),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => api.delete(`/announcements/${id}`),
    onSuccess: () => {
      toast.success('Announcement removed.');
      queryClient.invalidateQueries({ queryKey: ['teacher-announcements-page'] });
      queryClient.invalidateQueries({ queryKey: ['announcements-list'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || err.message || 'Cannot delete announcement.'),
  });

  const filtered = useMemo(() => {
    return announcements.filter((a) => {
      if (audienceFilter !== 'all' && a.targetAudience !== audienceFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        a.title?.toLowerCase().includes(q) ||
        a.content?.toLowerCase().includes(q) ||
        a.authorName?.toLowerCase().includes(q)
      );
    });
  }, [announcements, audienceFilter, searchQuery]);

  const handlePublish = (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.content.trim()) {
      toast.error('Title and announcement content are required.');
      return;
    }
    publishMutation.mutate(formData);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2.5">
            <Megaphone className="w-7 h-7 text-primary" />
            <span>Course &amp; Campus <span className="text-gradient-primary">Announcements</span></span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Publish lecture notices, exam reminders, and department broadcasts directly to enrolled students.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={() => refetch()} className="btn-icon" title="Refresh notices">
            <RefreshCw className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => setShowPublishModal(true)} className="btn-primary">
            <Plus className="w-4 h-4" />
            <span>Publish Notice</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bento-card p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search announcements by keyword or author..."
            className="input-pro pl-9"
          />
        </div>
        <select
          value={audienceFilter}
          onChange={(e) => setAudienceFilter(e.target.value)}
          className="input-pro sm:w-52"
        >
          <option value="all">All Audiences</option>
          <option value="students">Students Only</option>
          <option value="teachers">Faculty Only</option>
          <option value="department">Department</option>
        </select>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="bento-card p-12 text-center text-xs text-muted-foreground">Loading notices...</div>
      ) : filtered.length === 0 ? (
        <div className="bento-card p-12 text-center text-xs text-muted-foreground">
          No announcements match the current filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((notice) => (
            <div key={notice.id} className="bento-card p-5 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase border ${
                        notice.priority === 'urgent' || notice.priority === 'high'
                          ? 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                          : 'bg-primary/10 text-primary border-primary/20'
                      }`}
                    >
                      {notice.priority || 'standard'}
                    </span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-secondary text-muted-foreground flex items-center gap-1 capitalize">
                      <Users className="w-3 h-3" />
                      {notice.targetAudience || 'all'}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      Posted {safeFormatDateTime(notice.createdAt, 'Recently')}
                      {notice.authorName ? ` · by ${notice.authorName}` : ''}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-foreground">{notice.title}</h3>
                </div>

                {(String(notice.authorId) === String(user?.id) ||
                  user?.roles?.some((r) => ['super_admin', 'department_admin'].includes(r))) && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (
                        await confirmAction({
                          title: 'Delete Announcement',
                          description: 'Permanently delete this announcement from the noticeboard?',
                          confirmText: 'Delete',
                          variant: 'danger',
                        })
                      ) {
                        deleteMutation.mutate(notice.id);
                      }
                    }}
                    className="btn-icon-sm hover:!text-destructive hover:!bg-destructive/10"
                    aria-label="Delete announcement"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <p className="text-xs text-muted-foreground whitespace-pre-wrap leading-relaxed">
                {notice.content}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Publish Modal */}
      {showPublishModal && (
        <div
          onClick={() => setShowPublishModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Publish Official Announcement"
            className="modal-surface w-full max-w-lg overflow-hidden"
          >
            <div className="modal-header px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center">
                  <Megaphone className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold">Publish Official Announcement</h3>
                  <p className="text-xs text-muted-foreground">Broadcast course or schedule updates to students</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPublishModal(false)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePublish} className="p-5 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">Subject Title</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Quiz 2 Rescheduled for Section A"
                  className="input-pro"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Audience</label>
                  <select
                    value={formData.targetAudience}
                    onChange={(e) => setFormData({ ...formData, targetAudience: e.target.value })}
                    className="input-pro"
                  >
                    <option value="students">Students</option>
                    <option value="all">Entire Campus</option>
                    <option value="department">Department Only</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Priority</label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    className="input-pro"
                  >
                    <option value="low">Low</option>
                    <option value="standard">Standard (Normal)</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold">Announcement Details</label>
                <textarea
                  rows={4}
                  required
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  placeholder="Write detailed instructions, schedule changes, or syllabus updates..."
                  className="input-pro h-auto py-2 resize-y"
                />
              </div>

              <div className="modal-footer pt-3 flex items-center justify-end gap-2">
                <button type="button" onClick={() => setShowPublishModal(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={publishMutation.isPending} className="btn-primary">
                  <Send className="w-3.5 h-3.5" />
                  <span>{publishMutation.isPending ? 'Publishing...' : 'Publish Now'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
