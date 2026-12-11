import { useCallback, useEffect, useState } from 'react';
import { Search, Shield, ShieldCheck, UserCheck, Users, UserX } from 'lucide-react';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import DataTable from '../components/ui/DataTable';
import ErrorState from '../components/ui/ErrorState';
import LoadingState from '../components/ui/LoadingState';
import StatusBadge from '../components/ui/StatusBadge';
import SummaryCard from '../components/ui/SummaryCard';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../services/api';
import { authService } from '../services/authService';
import { formatDateTime } from '../utils/formatters';

export default function AdminPage() {
  const { user: currentUser } = useAuth();
  const { toast } = useToast();

  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({ search: '', role: '', page: 1 });
  const [confirmAction, setConfirmAction] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await authService.listUsers({
        page: filters.page,
        limit: 10,
        role: filters.role || undefined,
        search: filters.search.trim() || undefined,
      });
      setUsers(res.data.users || []);
      setMeta(res.meta || null);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load user accounts.'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleConfirmUpdate = async () => {
    if (!confirmAction) return;
    const { targetUser, payload, successMessage } = confirmAction;
    setUpdatingId(targetUser._id);
    try {
      await authService.updateUserByAdmin(targetUser._id, payload);
      toast.success(successMessage);
      setConfirmAction(null);
      loadUsers();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setUpdatingId(null);
    }
  };

  const activeCount = users.filter((u) => u.isActive).length;
  const adminCount = users.filter((u) => u.role === 'Admin').length;

  const columns = [
    {
      key: 'name',
      label: 'User',
      render: (u) => (
        <div>
          <div className="flex items-center gap-2">
            <span className="font-medium text-white">{u.name}</span>
            {u._id === currentUser?._id && (
              <span className="rounded bg-blue-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-blue-300">
                You
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400">{u.email}</p>
        </div>
      ),
    },
    {
      key: 'jobTitle',
      label: 'Job Title',
      render: (u) => (
        <span className="text-xs text-slate-300">{u.jobTitle || 'Software Developer'}</span>
      ),
    },
    {
      key: 'role',
      label: 'Role',
      render: (u) => (
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
            u.role === 'Admin'
              ? 'border-violet-500/30 bg-violet-500/15 text-violet-300'
              : 'border-blue-500/30 bg-blue-500/15 text-blue-300'
          }`}
        >
          <Shield className="h-3 w-3" />
          {u.role}
        </span>
      ),
    },
    {
      key: 'isActive',
      label: 'Status',
      render: (u) => <StatusBadge label={u.isActive ? 'Active' : 'Archived'} />,
    },
    {
      key: 'lastLoginAt',
      label: 'Last Login',
      render: (u) => <span className="text-xs text-slate-400">{formatDateTime(u.lastLoginAt)}</span>,
    },
    {
      key: 'actions',
      label: 'Admin Actions',
      render: (u) => {
        const isSelf = u._id === currentUser?._id;
        const nextRole = u.role === 'Admin' ? 'Developer' : 'Admin';
        const nextActive = !u.isActive;

        return (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isSelf || updatingId === u._id}
              onClick={() =>
                setConfirmAction({
                  targetUser: u,
                  payload: { role: nextRole },
                  title: `Change Role to ${nextRole}`,
                  description: `Update ${u.name} (${u.email}) from ${u.role} to ${nextRole}?`,
                  confirmLabel: `Set ${nextRole}`,
                  variant: 'primary',
                  successMessage: `Updated ${u.name}'s role to ${nextRole}.`,
                })
              }
              className="dg-btn-secondary px-2.5 py-1 text-xs disabled:opacity-40"
              title={isSelf ? 'Cannot change your own role here' : `Switch role to ${nextRole}`}
            >
              Make {nextRole}
            </button>

            <button
              type="button"
              disabled={isSelf || updatingId === u._id}
              onClick={() =>
                setConfirmAction({
                  targetUser: u,
                  payload: { isActive: nextActive },
                  title: nextActive ? 'Activate User Account' : 'Deactivate User Account',
                  description: nextActive
                    ? `Restore sign-in access for ${u.name} (${u.email})?`
                    : `Deactivate ${u.name} (${u.email})? They will no longer be able to sign in or access APIs.`,
                  confirmLabel: nextActive ? 'Activate' : 'Deactivate',
                  variant: nextActive ? 'primary' : 'danger',
                  successMessage: nextActive
                    ? `Activated account for ${u.name}.`
                    : `Deactivated account for ${u.name}.`,
                })
              }
              className={
                u.isActive
                  ? 'dg-btn-danger px-2.5 py-1 text-xs disabled:opacity-40'
                  : 'dg-btn-primary px-2.5 py-1 text-xs disabled:opacity-40'
              }
              title={
                isSelf
                  ? 'Administrators cannot deactivate their own account'
                  : u.isActive
                    ? 'Deactivate user'
                    : 'Activate user'
              }
            >
              {u.isActive ? (
                <>
                  <UserX className="h-3.5 w-3.5" />
                  Deactivate
                </>
              ) : (
                <>
                  <UserCheck className="h-3.5 w-3.5" />
                  Activate
                </>
              )}
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-2xl font-bold tracking-tight text-white">Admin Management</h1>
          <StatusBadge label="Simulated" />
        </div>
        <p className="mt-1 text-sm text-slate-400">
          Manage platform users, assign Admin or Developer roles, and control account access.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryCard
          title="Total Matching Users"
          value={meta?.total ?? users.length}
          subtitle="Registered DeployGuard accounts"
          icon={Users}
          accent="blue"
        />
        <SummaryCard
          title="Admins (Current Page)"
          value={adminCount}
          subtitle="Privileged platform administrators"
          icon={ShieldCheck}
          accent="violet"
        />
        <SummaryCard
          title="Active (Current Page)"
          value={activeCount}
          subtitle="Accounts permitted to sign in"
          icon={UserCheck}
          accent="emerald"
        />
      </div>

      <div className="dg-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-3">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search users by name or email..."
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))}
            className="dg-input py-2 pl-10"
            aria-label="Search users"
          />
        </div>

        <select
          value={filters.role}
          onChange={(e) => setFilters((f) => ({ ...f, role: e.target.value, page: 1 }))}
          className="dg-input py-2"
          aria-label="Filter users by role"
        >
          <option value="">All Roles</option>
          <option value="Admin">Admin</option>
          <option value="Developer">Developer</option>
        </select>
      </div>

      {loading ? (
        <LoadingState message="Loading platform user accounts..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadUsers} />
      ) : (
        <DataTable
          columns={columns}
          rows={users}
          pagination={meta}
          onPageChange={(nextPage) => setFilters((f) => ({ ...f, page: nextPage }))}
          emptyMessage="No user accounts match your search or role filter."
        />
      )}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction?.title || 'Confirm User Update'}
        description={confirmAction?.description || ''}
        confirmLabel={confirmAction?.confirmLabel || 'Confirm'}
        variant={confirmAction?.variant || 'primary'}
        loading={Boolean(updatingId)}
        onCancel={() => setConfirmAction(null)}
        onConfirm={handleConfirmUpdate}
      />
    </div>
  );
}
