import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api';
import {
  UserCog,
  UserPlus,
  Search,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  X,
  RefreshCw,
  KeyRound,
  Mail,
  Phone,
} from 'lucide-react';
import { toast } from 'sonner';

const AVAILABLE_ROLES = [
  { key: 'super_admin', label: 'Super Admin', badge: 'bg-purple-500/15 text-purple-400 border-purple-500/30' },
  { key: 'department_admin', label: 'Department Admin', badge: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
  { key: 'teacher', label: 'Teacher / Faculty', badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
  { key: 'student', label: 'Student', badge: 'bg-sky-500/15 text-sky-400 border-sky-500/30' },
];

export default function UsersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    password: 'Password123!',
    roles: ['teacher'],
  });

  const [editingRolesUser, setEditingRolesUser] = useState(null);
  const [selectedRoles, setSelectedRoles] = useState([]);

  const { data: usersResponse, isLoading, refetch } = useQuery({
    queryKey: ['admin-users', page, search, roleFilter, statusFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '12');
      if (search.trim()) params.set('search', search.trim());
      if (roleFilter) params.set('role', roleFilter);
      if (statusFilter !== '') params.set('isActive', statusFilter);
      const res = await api.get(`/users?${params.toString()}`);
      return {
        users: Array.isArray(res?.data) ? res.data : [],
        pagination: res?.meta?.pagination || res?.pagination || { page: 1, totalPages: 1, total: 0 },
      };
    },
  });

  const createUserMutation = useMutation({
    mutationFn: async (payload) => api.post('/users', payload),
    onSuccess: (res) => {
      toast.success(res.message || 'Institutional account provisioned successfully.');
      setShowCreateModal(false);
      setCreateForm({
        firstName: '',
        lastName: '',
        email: '',
        phoneNumber: '',
        password: 'Password123!',
        roles: ['teacher'],
      });
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err) => toast.error(err.message || 'Failed to create user account.'),
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async ({ id, isActive }) => api.patch(`/users/${id}`, { isActive }),
    onSuccess: (_res, vars) => {
      toast.success(`User account ${vars.isActive ? 'activated' : 'deactivated'}.`);
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err) => toast.error(err.message || 'Failed to update account status.'),
  });

  const assignRolesMutation = useMutation({
    mutationFn: async ({ id, roles }) => api.post(`/users/${id}/roles`, { roles }),
    onSuccess: () => {
      toast.success('Role assignments updated and audited.');
      setEditingRolesUser(null);
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err) => toast.error(err.message || 'Failed to update role assignments.'),
  });

  const users = usersResponse?.users || [];
  const pagination = usersResponse?.pagination || { page: 1, totalPages: 1, total: 0 };

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    if (!createForm.roles.length) {
      toast.error('Select at least one role.');
      return;
    }
    createUserMutation.mutate(createForm);
  };

  const toggleCreateRole = (roleKey) => {
    setCreateForm((prev) => {
      const exists = prev.roles.includes(roleKey);
      return {
        ...prev,
        roles: exists ? prev.roles.filter((r) => r !== roleKey) : [...prev.roles, roleKey],
      };
    });
  };

  const openRoleEditor = (userRow) => {
    setEditingRolesUser(userRow);
    setSelectedRoles(Array.isArray(userRow.roles) ? [...userRow.roles] : []);
  };

  const toggleEditRole = (roleKey) => {
    setSelectedRoles((prev) =>
      prev.includes(roleKey) ? prev.filter((r) => r !== roleKey) : [...prev, roleKey]
    );
  };

  const getRoleBadgeClass = (roleKey) =>
    AVAILABLE_ROLES.find((r) => r.key === roleKey)?.badge || 'bg-secondary text-foreground border-border';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2.5">
            <UserCog className="w-7 h-7 text-primary" />
            <span>Users &amp; <span className="text-gradient-primary">Role Governance</span></span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Provision institutional user accounts, enforce RBAC role assignments, and control account activation.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => refetch()}
            className="btn-icon"
            title="Refresh user directory"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="btn-primary btn-md"
          >
            <UserPlus className="w-4 h-4" />
            <span>Provision User</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bento-card p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-6 relative">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by institutional email or full name..."
            className="input-pro pl-9"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="input-pro"
          >
            <option value="">All Roles</option>
            {AVAILABLE_ROLES.map((r) => (
              <option key={r.key} value={r.key}>{r.label}</option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="input-pro"
          >
            <option value="">All Statuses</option>
            <option value="true">Active Accounts</option>
            <option value="false">Deactivated Accounts</option>
          </select>
        </div>
      </div>

      {/* Directory Table */}
      <div className="bento-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-secondary/40 text-left text-xs uppercase text-muted-foreground">
                <th className="py-3.5 px-4 font-semibold">User</th>
                <th className="py-3.5 px-4 font-semibold">Contact</th>
                <th className="py-3.5 px-4 font-semibold">Assigned Roles</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-muted-foreground text-xs">
                    Loading institutional directory...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-muted-foreground text-xs">
                    No matching accounts found.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-secondary/25 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-foreground">
                        {u.firstName} {u.lastName}
                      </div>
                      <div className="text-xs text-muted-foreground font-mono flex items-center gap-1 mt-0.5">
                        <Mail className="w-3 h-3" />
                        <span>{u.email}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Phone className="w-3 h-3" />
                        {u.phoneNumber || '—'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1.5">
                        {(u.roles || []).map((roleKey) => (
                          <span
                            key={roleKey}
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${getRoleBadgeClass(roleKey)}`}
                          >
                            {roleKey}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      {u.isActive ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-500">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-500">
                          <XCircle className="w-3.5 h-3.5" />
                          Suspended
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openRoleEditor(u)}
                          className="btn-secondary btn-xs"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Roles</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            toggleStatusMutation.mutate({ id: u.id, isActive: !u.isActive })
                          }
                          disabled={toggleStatusMutation.isPending}
                          className={u.isActive ? 'btn-danger btn-xs' : 'btn-primary btn-xs'}
                        >
                          {u.isActive ? 'Suspend' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Page {pagination.page || 1} of {pagination.totalPages || 1} ({pagination.total ?? pagination.totalItems ?? users.length} accounts)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="btn-secondary btn-xs disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= (pagination.totalPages || 1)}
              onClick={() => setPage((p) => p + 1)}
              className="btn-secondary btn-xs disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Create User Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="modal-surface w-full max-w-lg overflow-hidden">
            <div className="modal-header px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold">Provision Institutional Account</h3>
                  <p className="text-xs text-muted-foreground">Create account with initial RBAC roles</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">First Name</label>
                  <input
                    type="text"
                    required
                    value={createForm.firstName}
                    onChange={(e) => setCreateForm({ ...createForm, firstName: e.target.value })}
                    className="input-pro"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Last Name</label>
                  <input
                    type="text"
                    required
                    value={createForm.lastName}
                    onChange={(e) => setCreateForm({ ...createForm, lastName: e.target.value })}
                    className="input-pro"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Institutional Email</label>
                  <input
                    type="email"
                    required
                    value={createForm.email}
                    onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                    placeholder="name@unismart.edu"
                    className="input-pro"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Phone Number</label>
                  <input
                    type="text"
                    value={createForm.phoneNumber}
                    onChange={(e) => setCreateForm({ ...createForm, phoneNumber: e.target.value })}
                    placeholder="+92-300-0000000"
                    className="input-pro"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold">Initial Password (min 8 chars)</label>
                <input
                  type="text"
                  required
                  minLength={8}
                  value={createForm.password}
                  onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                  className="input-pro font-mono text-xs"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold">Assign RBAC Roles</label>
                <div className="grid grid-cols-2 gap-2">
                  {AVAILABLE_ROLES.map((r) => {
                    const checked = createForm.roles.includes(r.key);
                    return (
                      <button
                        key={r.key}
                        type="button"
                        onClick={() => toggleCreateRole(r.key)}
                        className={`p-2.5 rounded-xl border text-left text-xs font-semibold transition-all cursor-pointer ${
                          checked
                            ? 'bg-primary/15 border-primary text-primary'
                            : 'bg-secondary/40 border-border text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {r.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="modal-footer pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn-secondary btn-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createUserMutation.isPending}
                  className="btn-primary btn-md"
                >
                  {createUserMutation.isPending ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Roles Modal */}
      {editingRolesUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="modal-surface w-full max-w-md overflow-hidden">
            <div className="modal-header px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold">Manage RBAC Role Assignments</h3>
                  <p className="text-xs text-muted-foreground">{editingRolesUser.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingRolesUser(null)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="space-y-2">
                {AVAILABLE_ROLES.map((r) => {
                  const active = selectedRoles.includes(r.key);
                  return (
                    <label
                      key={r.key}
                      className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                        active
                          ? 'bg-primary/10 border-primary/40 text-foreground'
                          : 'bg-secondary/30 border-border text-muted-foreground'
                      }`}
                    >
                      <span className="text-xs font-semibold">{r.label}</span>
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={() => toggleEditRole(r.key)}
                        className="accent-primary w-4 h-4 cursor-pointer"
                      />
                    </label>
                  );
                })}
              </div>

              <div className="modal-footer pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingRolesUser(null)}
                  className="btn-secondary btn-md"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={selectedRoles.length === 0 || assignRolesMutation.isPending}
                  onClick={() =>
                    assignRolesMutation.mutate({ id: editingRolesUser.id, roles: selectedRoles })
                  }
                  className="btn-primary btn-md"
                >
                  {assignRolesMutation.isPending ? 'Saving...' : 'Save Role Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
