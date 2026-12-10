import { useState } from 'react';
import { Sliders } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../services/api';
import { authService } from '../services/authService';

export default function SettingsPage() {
  const { user, updateUser } = useAuth();
  const { toast } = useToast();

  const [prefs, setPrefs] = useState({
    notificationsEnabled: user?.preferences?.notificationsEnabled ?? true,
    riskThreshold: user?.preferences?.riskThreshold ?? 75,
    compactView: user?.preferences?.compactView ?? false,
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await authService.updateProfile({ preferences: prefs });
      updateUser(updated);
      toast.success('Workspace preferences saved.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Settings</h1>
        <p className="mt-1 text-sm text-slate-400">
          Configure release policy preferences and in-app alert thresholds.
        </p>
      </div>

      <form onSubmit={handleSave} className="dg-card max-w-2xl p-6 space-y-6">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <Sliders className="h-4 w-4 text-blue-400" />
          <h2 className="text-base font-semibold text-white">Risk & Notification Preferences</h2>
        </div>

        <label className="flex items-start justify-between gap-4 rounded-lg border border-slate-800 bg-navy-900/60 p-4">
          <div>
            <span className="text-sm font-medium text-slate-100">In-App Notifications</span>
            <p className="mt-0.5 text-xs text-slate-400">
              Receive alerts for simulated deployments, critical risks, rollbacks, and incidents.
            </p>
          </div>
          <input
            type="checkbox"
            checked={prefs.notificationsEnabled}
            onChange={(e) =>
              setPrefs((p) => ({ ...p, notificationsEnabled: e.target.checked }))
            }
            className="mt-1 h-4 w-4 rounded border-slate-600 bg-navy-900 text-blue-600 focus:ring-blue-500"
          />
        </label>

        <div>
          <label htmlFor="riskThreshold" className="dg-label">
            Risk Alert Threshold ({prefs.riskThreshold}/100)
          </label>
          <input
            id="riskThreshold"
            type="range"
            min="25"
            max="100"
            step="5"
            value={prefs.riskThreshold}
            onChange={(e) =>
              setPrefs((p) => ({ ...p, riskThreshold: Number(e.target.value) }))
            }
            className="w-full accent-blue-500"
          />
          <p className="mt-1 text-xs text-slate-400">
            Configurations scoring at or above this threshold are flagged for review.
          </p>
        </div>

        <label className="flex items-start justify-between gap-4 rounded-lg border border-slate-800 bg-navy-900/60 p-4">
          <div>
            <span className="text-sm font-medium text-slate-100">Compact Table Density</span>
            <p className="mt-0.5 text-xs text-slate-400">
              Display denser rows across deployment history and incident tables.
            </p>
          </div>
          <input
            type="checkbox"
            checked={prefs.compactView}
            onChange={(e) => setPrefs((p) => ({ ...p, compactView: e.target.checked }))}
            className="mt-1 h-4 w-4 rounded border-slate-600 bg-navy-900 text-blue-600 focus:ring-blue-500"
          />
        </label>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="dg-btn-primary">
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </form>
    </div>
  );
}
