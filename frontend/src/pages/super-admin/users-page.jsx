import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import api, { unwrapApiData, unwrapPaginatedResponse } from '../../lib/api';
import { getErrorMessage } from '../../lib/error-utils';
import { confirmAction } from '../../components/common/confirm-dialog';
import { TableSkeleton } from '../../components/common/skeleton-loaders';
import {
  UserCog,
  UserPlus,
  Search,
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  X,
  RefreshCw,
  KeyRound,
  Mail,
  Phone,
  Building2,
} from 'lucide-react';
import { toast } from 'sonner';

const AVAILABLE_ROLES = [
  { key: 'super_admin', label: 'Super Admin', badge: 'bg-purple-500/15 text-purple-500 dark:text-purple-400 border-purple-500/30' },
  { key: 'department_admin', label: 'Department Admin', badge: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30' },
  { key: 'teacher', label: 'Teacher / Faculty', badge: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' },
  { key: 'student', label: 'Student', badge: 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30' },
];

const INITIAL_CREATE_FORM = {
  firstName: '',
  lastName: '',
  email: '',
  phoneNumber: '',
  password: 'Password123!',
  departmentId: '',
  roles: ['teacher'],
};

export default function UsersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [togglingUserId, setTogglingUserId] = useState(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState(INITIAL_CREATE_FORM);

  const [editingRolesUser, setEditingRolesUser] = useState(null);
  const [selectedRoles, setSelectedRoles] = useState([]);
  const [editDepartmentId, setEditDepartmentId] = useState('');

  useEffect(() => {
    if (!showCreateModal && !editingRolesUser) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowCreateModal(false);
        setEditingRolesUser(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showCreateModal, editingRolesUser]);

  const { data: departments = [] } = useQuery({
    queryKey: ['departments-list'],
    queryFn: async () => {
      const res = await api.get('/departments');
      const items = unwrapApiData(res, []);
      return Array.isArray(items) ? items : items?.items || [];
    },
    staleTime: 60000,
  });

  const {
    data: usersResponse,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['admin-users', page, search, roleFilter, statusFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '12');
      if (search.trim()) params.set('search', search.trim());
      if (roleFilter) params.set('role', roleFilter);
      if (statusFilter !== '') params.set('isActive', statusFilter);
      const res = await api.get(`/users?${params.toString()}`);
      const unwrapped = unwrapPaginatedResponse(res, 12);
      return {
        users: unwrapped.items,
        pagination: res?.meta?.pagination || unwrapped.pagination,
      };
    },
    placeholderData: keepPreviousData,
  });

  const closeCreateModal = () => {
    setShowCreateModal(false);
    setCreateForm(INITIAL_CREATE_FORM);
  };

  const createUserMutation = useMutation({
    mutationFn: async (payload) => api.post('/users', payload),
    onSuccess: (res) => {
      toast.success(res.message || 'Institutional account provisioned successfully.');
      closeCreateModal();
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to create user account.')),
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async ({ id, isActive }) => {
      setTogglingUserId(id);
      return api.patch(`/users/${id}`, { isActive });
    },
    onSuccess: (_res, vars) => {
      toast.success(`User account ${vars.isActive ? 'activated' : 'deactivated'}.`);
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to update account status.')),
    onSettled: () => setTogglingUserId(null),
  });

  const assignRolesMutation = useMutation({
    mutationFn: async ({ id, roles, departmentId }) =>
      api.post(`/users/${id}/roles`, {
        roles,
        departmentId: roles.includes('department_admin')
          ? (departmentId ? Number(departmentId) : null)
          : undefined,
      }),
    onSuccess: () => {
      toast.success('Role assignments updated and audited.');
      setEditingRolesUser(null);
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to update role assignments.')),
  });

  const users = usersResponse?.users || [];
  const pagination = usersResponse?.pagination || { page: 1, totalPages: 1, total: 0 };

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    if (!createForm.roles.length) {
      toast.error('Select at least one role.');
      return;
    }
    if (createForm.roles.includes('department_admin') && !createForm.departmentId) {
      toast.error('Please select a target department for the Department Admin role.');
      return;
    }
    const payload = {
      firstName: createForm.firstName.trim(),
      lastName: createForm.lastName.trim(),
      email: createForm.email.trim(),
      password: createForm.password,
      roles: createForm.roles,
    };
    if (createForm.phoneNumber.trim()) {
      payload.phoneNumber = createForm.phoneNumber.trim();
    }
    if (createForm.roles.includes('department_admin') && createForm.departmentId) {
      payload.departmentId = Number(createForm.departmentId);
    }
    createUserMutation.mutate(payload);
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
    setEditDepartmentId(userRow.departmentId ? String(userRow.departmentId) : '');
  };

  const handleToggleUserStatus = async (userRow) => {
    const nextActive = !userRow.isActive;
    const confirmed = await confirmAction({
      title: nextActive ? 'Activate User Account' : 'Suspend User Account',
      description: nextActive
        ? `Restore login access for ${userRow.firstName} ${userRow.lastName} (${userRow.email})?`
        : `Suspend ${userRow.firstName} ${userRow.lastName} (${userRow.email})? They will be unable to sign in until reactivated.`,
      confirmText: nextActive ? 'Activate Account' : 'Suspend Account',
      variant: nextActive ? 'default' : 'danger',
    });
    if (confirmed) {
      toggleStatusMutation.mutate({ id: userRow.id, isActive: nextActive });
    }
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
            className="btn-primary"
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
      {isLoading ? (
        <TableSkeleton rows={6} cols={5} />
      ) : isError ? (
        <div className="bento-card p-10 text-center space-y-3 border border-destructive/30">
          <ShieldAlert className="w-8 h-8 text-destructive mx-auto" />
          <p className="text-sm font-bold text-foreground">Unable to Load User Directory</p>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            {getErrorMessage(error, 'Failed to fetch institutional user accounts.')}
          </p>
          <button type="button" onClick={() => refetch()} className="btn-secondary btn-sm">
            Retry
          </button>
        </div>
      ) : (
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
              {users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-muted-foreground text-xs">
                    No matching accounts found.
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isRowToggling = togglingUserId === u.id;
                  return (
                  <tr key={u.id} className="hover:bg-secondary/25 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-foreground">
                        {u.firstName} {u.lastName}
                      </div>
                      <div className="text-xs text-muted-foreground font-mono flex items-center gap-1 mt-0.5">
                        <Mail className="w-3 h-3" />
                        <span>{u.email}</span>
                      </div>
                      {u.departmentName && (
                        <div className="text-[11px] text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1 mt-0.5">
                          <Building2 className="w-3 h-3" />
                          <span>{u.departmentName}</span>
                        </div>
                      )}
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
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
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
                          className="btn-secondary btn-sm"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Roles</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleUserStatus(u)}
                          disabled={isRowToggling}
                          className={u.isActive ? 'btn-danger btn-sm' : 'btn-primary btn-sm'}
                        >
                          {isRowToggling
                            ? 'Updating...'
                            : u.isActive
                            ? 'Suspend'
                            : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })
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
              className="btn-secondary btn-sm disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= (pagination.totalPages || 1)}
              onClick={() => setPage((p) => p + 1)}
              className="btn-secondary btn-sm disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
      )}

      {/* Create User Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={closeCreateModal}
        >
          <div
            className="modal-surface w-full max-w-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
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
                onClick={closeCreateModal}
                className="btn-icon-sm"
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

              {createForm.roles.includes('department_admin') && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Assigned Department Scope *</label>
                  <select
                    required
                    value={createForm.departmentId}
                    onChange={(e) => setCreateForm({ ...createForm, departmentId: e.target.value })}
                    className="input-pro text-xs"
                  >
                    <option value="">Select Department...</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.code} - {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="modal-footer pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={closeCreateModal}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createUserMutation.isPending}
                  className="btn-primary"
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
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setEditingRolesUser(null)}
        >
          <div
            className="modal-surface w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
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
                className="btn-icon-sm"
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

              {selectedRoles.includes('department_admin') && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Department Admin Jurisdiction</label>
                  <select
                    value={editDepartmentId}
                    onChange={(e) => setEditDepartmentId(e.target.value)}
                    className="input-pro text-xs"
                  >
                    <option value="">Select Department...</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.code} - {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="modal-footer pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingRolesUser(null)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={
                    selectedRoles.length === 0 ||
                    (selectedRoles.includes('department_admin') && !editDepartmentId) ||
                    assignRolesMutation.isPending
                  }
                  onClick={() =>
                    assignRolesMutation.mutate({
                      id: editingRolesUser.id,
                      roles: selectedRoles,
                      departmentId: editDepartmentId || null,
                    })
                  }
                  className="btn-primary"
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
