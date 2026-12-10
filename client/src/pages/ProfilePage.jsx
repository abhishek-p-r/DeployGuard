import { useState } from 'react';
import { Shield, User, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../services/api';
import { authService } from '../services/authService';
import { formatDateTime } from '../utils/formatters';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const { toast } = useToast();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    jobTitle: user?.jobTitle || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updated = await authService.updateProfile(profileForm);
      updateUser(updated);
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword.length < 8) {
      toast.error('New password must be at least 8 characters.');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await authService.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password updated successfully.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">User Profile</h1>
        <p className="mt-1 text-sm text-slate-400">
          Manage your DeployGuard identity, role details, and credentials.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="dg-card p-6">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-xl font-bold text-white">
              {user?.name?.[0]?.toUpperCase() || <User className="h-6 w-6" />}
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">{user?.name}</h2>
              <p className="text-sm text-slate-400">{user?.email}</p>
            </div>
          </div>

          <dl className="mt-6 space-y-3 border-t border-slate-800 pt-4 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-slate-400">Role</dt>
              <dd className="inline-flex items-center gap-1.5 font-medium text-blue-300">
                <Shield className="h-3.5 w-3.5" />
                {user?.role}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-400">Job Title</dt>
              <dd className="text-slate-200">{user?.jobTitle || 'Software Developer'}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-400">Last Login</dt>
              <dd className="text-slate-200">{formatDateTime(user?.lastLoginAt)}</dd>
            </div>
          </dl>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <form onSubmit={handleProfileSubmit} className="dg-card p-6">
            <h3 className="text-base font-semibold text-white">Profile Details</h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="profile-name" className="dg-label">
                  Full Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  value={profileForm.name}
                  onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                  className="dg-input"
                />
              </div>
              <div>
                <label htmlFor="profile-job" className="dg-label">
                  Job Title
                </label>
                <input
                  id="profile-job"
                  type="text"
                  value={profileForm.jobTitle}
                  onChange={(e) => setProfileForm((p) => ({ ...p, jobTitle: e.target.value }))}
                  className="dg-input"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <button type="submit" disabled={savingProfile} className="dg-btn-primary">
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>

          <form onSubmit={handlePasswordSubmit} className="dg-card p-6">
            <h3 className="flex items-center gap-2 text-base font-semibold text-white">
              <KeyRound className="h-4 w-4 text-blue-400" />
              Change Password
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="currentPassword" className="dg-label">
                  Current Password
                </label>
                <input
                  id="currentPassword"
                  type="password"
                  required
                  value={passwordForm.currentPassword}
                  onChange={(e) =>
                    setPasswordForm((p) => ({ ...p, currentPassword: e.target.value }))
                  }
                  className="dg-input"
                />
              </div>
              <div>
                <label htmlFor="newPassword" className="dg-label">
                  New Password
                </label>
                <input
                  id="newPassword"
                  type="password"
                  required
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))}
                  className="dg-input"
                />
              </div>
              <div>
                <label htmlFor="confirmPassword" className="dg-label">
                  Confirm New
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  required
                  value={passwordForm.confirmPassword}
                  onChange={(e) =>
                    setPasswordForm((p) => ({ ...p, confirmPassword: e.target.value }))
                  }
                  className="dg-input"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <button type="submit" disabled={savingPassword} className="dg-btn-secondary">
                {savingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
