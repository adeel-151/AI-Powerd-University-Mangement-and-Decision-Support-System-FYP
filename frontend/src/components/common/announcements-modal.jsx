import { useState, useMemo, useEffect } from 'react';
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
  AlertTriangle,
  X,
  Trash2,
  Users,
  Search,
  CheckCircle2,
  Loader2,
  Pin,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  GraduationCap,
  Briefcase,
  AlertCircle,
  Filter,
  RefreshCw,
} from 'lucide-react';

// Format relative timestamps
function formatRelativeTime(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);

  if (diffInSeconds < 60) return 'Just now';
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) return `${diffInDays}d ago`;

  return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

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
  const [selectedAudience, setSelectedAudience] = useState('all');
  const [expandedNoticeId, setExpandedNoticeId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    targetAudience: 'all',
    priority: 'standard',
  });

  // 1. Fetch Real-time Announcements directly from PostgreSQL database
  const {
    data: announcementsResponse,
    isLoading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ['announcements-list'],
    queryFn: async () => {
      const res = await api.get('/announcements?limit=50');
      // Axios interceptor returns response.data
      const list = Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res)
        ? res
        : res?.data?.data || [];
      return list;
    },
    enabled: isOpen,
    refetchInterval: isOpen ? 12000 : false, // Poll every 12 seconds when open
  });

  const announcements = announcementsResponse || [];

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
      toast.error(err.message || 'Failed to publish announcement.');
    },
  });

  // Delete Announcement Mutation
  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      return api.delete(`/announcements/${id}`);
    },
    onSuccess: () => {
      toast.success('Announcement removed.');
      setConfirmDeleteId(null);
      queryClient.invalidateQueries({ queryKey: ['announcements-list'] });
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to delete announcement.');
    },
  });

  const handlePublishSubmit = (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.content.trim()) {
      toast.error('Please enter both a title and notice content.');
      return;
    }
    createMutation.mutate({
      title: formData.title.trim(),
      content: formData.content.trim(),
      targetAudience: formData.targetAudience,
      priority: formData.priority,
    });
  };

  // Keyboard shortcut: Escape to close
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Filter announcements
  const filteredAnnouncements = useMemo(() => {
    return announcements.filter((a) => {
      if (selectedPriority !== 'all' && a.priority !== selectedPriority) return false;
      if (selectedAudience !== 'all' && a.targetAudience !== 'all' && a.targetAudience !== selectedAudience) return false;
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        a.title?.toLowerCase().includes(q) ||
        a.content?.toLowerCase().includes(q) ||
        a.authorName?.toLowerCase().includes(q)
      );
    });
  }, [announcements, selectedPriority, selectedAudience, searchQuery]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-md animate-in fade-in duration-150 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="glass-card bg-card/95 border border-border/80 rounded-2xl w-full max-w-4xl shadow-2xl flex flex-col max-h-[88vh] overflow-hidden relative animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-border/80 bg-muted/30 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary/10 text-primary border border-primary/20 shadow-xs">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-foreground tracking-tight">
                  Campus Bulletin & Official Notices
                </h3>
                <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-semibold text-emerald-500 font-mono">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live Sync
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Official institutional circulars, academic notices, and departmental alerts.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => refetch()}
              className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted border border-transparent hover:border-border transition-all cursor-pointer"
              title="Refresh bulletins"
            >
              <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin text-primary' : ''}`} />
            </button>

            {canPublish && !isPublishing && (
              <button
                type="button"
                onClick={() => setIsPublishing(true)}
                className="px-3.5 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold flex items-center gap-1.5 shadow-sm hover:opacity-90 transition-opacity cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Publish Notice</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted border border-transparent hover:border-border transition-all cursor-pointer"
              title="Close dialog"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Publish Notice Form Drawer */}
        {isPublishing && (
          <form
            onSubmit={handlePublishSubmit}
            className="p-4 sm:p-5 rounded-none border-b border-border/80 bg-muted/40 space-y-3.5 animate-in slide-in-from-top-2 duration-200 shrink-0"
          >
            <div className="flex items-center justify-between pb-2 border-b border-border/60">
              <span className="font-bold text-xs text-foreground flex items-center gap-1.5">
                <Pin className="w-4 h-4 text-primary" /> Draft Campus Circular
              </span>
              <button
                type="button"
                onClick={() => setIsPublishing(false)}
                className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-foreground mb-1">
                  Target Audience
                </label>
                <select
                  value={formData.targetAudience}
                  onChange={(e) => setFormData({ ...formData, targetAudience: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 text-foreground cursor-pointer"
                >
                  <option value="all">Campus-wide (All Students & Faculty)</option>
                  <option value="students">Enrolled Students Only</option>
                  <option value="teachers">Faculty & Staff Members Only</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-foreground mb-1">
                  Notice Urgency / Priority
                </label>
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 text-foreground cursor-pointer"
                >
                  <option value="standard">Standard (General Campus Notice)</option>
                  <option value="high">High (Action Required / Deadline)</option>
                  <option value="urgent">Urgent (Critical Examination / Policy)</option>
                  <option value="low">Low (General Information)</option>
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
                maxLength={250}
                placeholder="e.g., Final Examination Datesheet Fall 2026 Notification"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 text-foreground placeholder:text-muted-foreground"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-foreground mb-1">
                Circular Content & Body <span className="text-destructive">*</span>
              </label>
              <textarea
                rows={3}
                required
                placeholder="Detail official instructions, circular numbers, relevant academic policies, and department contact info..."
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 text-foreground placeholder:text-muted-foreground resize-y min-h-[75px]"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsPublishing(false)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                Discard
              </button>
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="px-4 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50 shadow-sm"
              >
                {createMutation.isPending ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Pin className="w-3.5 h-3.5" />
                )}
                <span>Broadcast Announcement</span>
              </button>
            </div>
          </form>
        )}

        {/* Filter and Search Bar */}
        <div className="p-3.5 sm:px-5 border-b border-border/60 bg-muted/20 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          {/* Search Box */}
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search circulars, topics, authors..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8.5 pr-8 py-1.5 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 text-foreground placeholder:text-muted-foreground"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Priority & Audience Filters */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <div className="flex items-center gap-1 bg-background/80 p-0.5 rounded-xl border border-border text-xs">
              {['all', 'urgent', 'high', 'standard'].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setSelectedPriority(p)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium capitalize transition-all cursor-pointer ${
                    selectedPriority === p
                      ? 'bg-primary text-primary-foreground shadow-xs font-semibold'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 bg-background/80 p-0.5 rounded-xl border border-border text-xs">
              {[
                { id: 'all', label: 'All Portals' },
                { id: 'students', label: 'Students' },
                { id: 'teachers', label: 'Faculty' },
              ].map((aud) => (
                <button
                  key={aud.id}
                  type="button"
                  onClick={() => setSelectedAudience(aud.id)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
                    selectedAudience === aud.id
                      ? 'bg-muted text-foreground font-semibold border border-border'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {aud.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Announcements List Container */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 dashboard-scrollbar">
          {isLoading ? (
            <div className="p-16 text-center text-xs text-muted-foreground space-y-2">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" />
              <p>Fetching verified announcements from live database...</p>
            </div>
          ) : filteredAnnouncements.length === 0 ? (
            <div className="p-16 text-center text-xs text-muted-foreground space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-muted/60 flex items-center justify-center mx-auto text-muted-foreground">
                <Megaphone className="w-6 h-6" />
              </div>
              <p className="font-semibold text-foreground text-sm">No announcements found</p>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                {searchQuery || selectedPriority !== 'all' || selectedAudience !== 'all'
                  ? 'Try broadening your search term or clearing active filters.'
                  : 'There are no active official bulletins posted at this time.'}
              </p>
            </div>
          ) : (
            filteredAnnouncements.map((item) => {
              const isUrgent = item.priority === 'urgent';
              const isHigh = item.priority === 'high';
              const isExpanded = expandedNoticeId === item.id;
              const isLongContent = (item.content || '').length > 220;

              const isAuthor =
                user && parseInt(item.authorId, 10) === parseInt(user.id, 10);
              const canDeleteThis =
                userRoles.includes('super_admin') ||
                userRoles.includes('department_admin') ||
                isAuthor;

              return (
                <div
                  key={item.id}
                  className={`p-4 sm:p-4.5 rounded-2xl border transition-all relative group bg-card/60 hover:bg-card/90 ${
                    isUrgent
                      ? 'border-l-4 border-l-rose-500 border-border/80 bg-rose-500/[0.02]'
                      : isHigh
                      ? 'border-l-4 border-l-amber-500 border-border/80 bg-amber-500/[0.02]'
                      : 'border-l-4 border-l-primary/60 border-border/80'
                  }`}
                >
                  {/* Top Meta Header */}
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      {/* Priority Chip */}
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase border flex items-center gap-1 ${
                          isUrgent
                            ? 'bg-rose-500/10 text-rose-500 border-rose-500/25 ring-2 ring-rose-500/10 animate-pulse'
                            : isHigh
                            ? 'bg-amber-500/10 text-amber-500 border-amber-500/25'
                            : 'bg-primary/10 text-primary border-primary/25'
                        }`}
                      >
                        {isUrgent && <AlertTriangle className="w-2.5 h-2.5" />}
                        {item.priority}
                      </span>

                      {/* Target Audience Pill */}
                      <span className="text-[10px] text-muted-foreground px-2 py-0.5 rounded-full bg-muted/60 border border-border/60 flex items-center gap-1 font-medium capitalize">
                        {item.targetAudience === 'students' ? (
                          <GraduationCap className="w-3 h-3 text-primary" />
                        ) : item.targetAudience === 'teachers' ? (
                          <Briefcase className="w-3 h-3 text-amber-500" />
                        ) : (
                          <Users className="w-3 h-3 text-muted-foreground" />
                        )}
                        <span>
                          {item.targetAudience === 'all'
                            ? 'All University'
                            : item.targetAudience}
                        </span>
                      </span>
                    </div>

                    {/* Timestamp & Actions */}
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                      <span className="flex items-center gap-1 text-[10px] font-mono">
                        <Clock className="w-3 h-3" />
                        {formatRelativeTime(item.publishedAt || item.createdAt)}
                      </span>

                      {canDeleteThis && (
                        confirmDeleteId === item.id ? (
                          <div className="flex items-center gap-1 bg-destructive/10 px-2 py-0.5 rounded-lg border border-destructive/20 animate-in fade-in">
                            <span className="text-[10px] text-destructive font-medium">Delete?</span>
                            <button
                              type="button"
                              onClick={() => deleteMutation.mutate(item.id)}
                              disabled={deleteMutation.isPending}
                              className="text-[10px] font-bold text-destructive hover:underline cursor-pointer"
                            >
                              Yes
                            </button>
                            <span className="text-muted-foreground text-[10px]">•</span>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="text-[10px] text-muted-foreground hover:text-foreground cursor-pointer"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="opacity-0 group-hover:opacity-100 p-1 hover:bg-destructive/10 text-muted-foreground hover:text-destructive rounded-lg transition-all cursor-pointer"
                            title="Delete announcement"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  {/* Title */}
                  <h4 className="font-bold text-sm text-foreground leading-snug">
                    {item.title}
                  </h4>

                  {/* Content Body */}
                  <p
                    className={`text-xs text-muted-foreground leading-relaxed whitespace-pre-line mt-1.5 ${
                      !isExpanded && isLongContent ? 'line-clamp-3' : ''
                    }`}
                  >
                    {item.content}
                  </p>

                  {/* Read More / Less Toggle */}
                  {isLongContent && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedNoticeId(isExpanded ? null : item.id)
                      }
                      className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-1 pt-1 cursor-pointer"
                    >
                      <span>{isExpanded ? 'Show less' : 'Read full circular'}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-3 h-3" />
                      ) : (
                        <ChevronDown className="w-3 h-3" />
                      )}
                    </button>
                  )}

                  {/* Footer Meta */}
                  <div className="text-[10px] text-muted-foreground pt-2.5 mt-2 border-t border-border/60 flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-1.5">
                      <div className="w-4 h-4 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-[9px]">
                        {(item.authorName || 'U').charAt(0)}
                      </div>
                      <span>
                        Issued by:{' '}
                        <strong className="text-foreground font-semibold">
                          {item.authorName || 'Registrar Secretariat'}
                        </strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-1 text-emerald-500 font-medium">
                      <ShieldCheck className="w-3 h-3" />
                      <span>Verified Official Notice</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-3 sm:px-5 border-t border-border/80 bg-muted/30 flex items-center justify-between text-[11px] text-muted-foreground shrink-0">
          <span>
            Showing <strong className="text-foreground">{filteredAnnouncements.length}</strong> notice{filteredAnnouncements.length === 1 ? '' : 's'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 rounded-lg bg-card border border-border text-foreground hover:bg-muted text-xs font-semibold cursor-pointer transition-colors"
          >
            Close Bulletin
          </button>
        </div>
      </div>
    </div>
  );
}
