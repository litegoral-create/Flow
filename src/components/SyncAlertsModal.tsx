import { useEffect, useState } from 'react';
import { Bell, Download, LogOut, RefreshCw, RotateCcw, Upload, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { GoogleCalendarMeta, NotificationPrefs } from '../types/academic';
import type { BrowserNotificationPermission } from '../services/notifications';

interface SyncAlertsModalProps {
  open: boolean;
  initialSection?: 'google' | 'alerts';
  googleUser: User | null;
  googleConnected: boolean;
  googleBusy: boolean;
  googleError: string | null;
  calendars: GoogleCalendarMeta[];
  selectedCalendarId: string;
  lastSyncedLabel: string | null;
  importedEventCount: number;
  unsyncedPendingCount: number;
  onSelectCalendar: (id: string) => void;
  onGoogleSignIn: () => void;
  onGoogleSignOut: () => void;
  onPullGoogleEvents: () => void;
  onRequestBulkPush: () => void;
  notificationPrefs: NotificationPrefs;
  browserPermission: BrowserNotificationPermission;
  onUpdatePrefs: (prefs: NotificationPrefs) => void;
  onRequestPermission: () => void;
  onSendTestAlert: () => void;
  onDownloadIcs: () => void;
  onRequestResetData: () => void;
  onClose: () => void;
}

export function SyncAlertsModal({
  open,
  initialSection = 'google',
  googleUser,
  googleConnected,
  googleBusy,
  googleError,
  calendars,
  selectedCalendarId,
  lastSyncedLabel,
  importedEventCount,
  unsyncedPendingCount,
  onSelectCalendar,
  onGoogleSignIn,
  onGoogleSignOut,
  onPullGoogleEvents,
  onRequestBulkPush,
  notificationPrefs,
  browserPermission,
  onUpdatePrefs,
  onRequestPermission,
  onSendTestAlert,
  onDownloadIcs,
  onRequestResetData,
  onClose,
}: SyncAlertsModalProps) {
  const [section, setSection] = useState<'google' | 'alerts'>(initialSection);

  useEffect(() => {
    if (open) setSection(initialSection);
  }, [open, initialSection]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-[2px] pt-[var(--sat)] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sync-alerts-title"
    >
      <div className="w-full sm:max-w-lg max-h-[calc(100dvh-var(--sat)-0.75rem)] sm:max-h-[90vh] flex flex-col bg-white border border-slate-200 rounded-t-2xl sm:rounded-xl shadow-lg overflow-hidden pb-[var(--sab)] sm:pb-0">
        <div className="sm:hidden w-10 h-1 bg-slate-300 rounded-full mx-auto mt-2.5" aria-hidden="true" />
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h2 id="sync-alerts-title" className="text-base font-semibold text-slate-900">
            Calendar Sync & Push Alerts
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sync and alerts dialog"
            className="min-h-[40px] min-w-[40px] -mr-2 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pt-4">
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={section === 'google'}
              onClick={() => setSection('google')}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                section === 'google'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Google Calendar
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={section === 'alerts'}
              onClick={() => setSection('alerts')}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                section === 'alerts'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Push Alerts & Export
            </button>
          </div>
        </div>

        <div className="overflow-y-auto px-5 py-4 space-y-5">
          {section === 'google' ? (
            <>
              {googleError && (
                <div role="alert" className="px-3 py-2.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
                  {googleError}
                </div>
              )}

              {!googleConnected ? (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Connect your Google Calendar
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Pull your existing events into the semester calendar and push upcoming exams and project deadlines directly to Google Calendar with popup reminders.
                    </p>
                  </div>

                  {/* Official Google Sign-In Material Button */}
                  <button
                    type="button"
                    onClick={onGoogleSignIn}
                    disabled={googleBusy}
                    className="gsi-material-button"
                  >
                    <div className="gsi-material-button-content-wrapper">
                      <div className="gsi-material-button-icon" aria-hidden="true">
                        <svg
                          version="1.1"
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 48 48"
                          style={{ display: 'block' }}
                        >
                          <path
                            fill="#EA4335"
                            d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                          />
                          <path
                            fill="#4285F4"
                            d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                          />
                          <path
                            fill="#34A853"
                            d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                          />
                          <path fill="none" d="M0 0h48v48H0z" />
                        </svg>
                      </div>
                      <span className="gsi-material-button-contents">
                        {googleBusy ? 'Connecting...' : 'Sign in with Google'}
                      </span>
                    </div>
                  </button>

                  <p className="text-xs text-slate-500">
                    Your access token is held only in memory for the current session and cleared immediately when you sign out.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {googleUser?.displayName || 'Google Account Connected'}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {googleUser?.email}
                        {lastSyncedLabel ? ` · Synced ${lastSyncedLabel}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onGoogleSignOut}
                      className="min-h-[38px] px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Disconnect
                    </button>
                  </div>

                  {calendars.length > 0 && (
                    <div>
                      <label htmlFor="gcal-select" className="block text-xs font-medium text-slate-700 mb-1.5">
                        Target Google Calendar
                      </label>
                      <select
                        id="gcal-select"
                        value={selectedCalendarId}
                        onChange={(e) => onSelectCalendar(e.target.value)}
                        className="w-full h-11 px-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                      >
                        {calendars.map((cal) => (
                          <option key={cal.id} value={cal.id}>
                            {cal.summary}
                            {cal.primary ? ' (Primary)' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={onPullGoogleEvents}
                      disabled={googleBusy}
                      className="min-h-[44px] px-4 py-2 inline-flex items-center justify-center gap-2 text-sm font-medium text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-60 whitespace-nowrap"
                    >
                      <RefreshCw className={`w-4 h-4 ${googleBusy ? 'animate-spin' : ''}`} />
                      Pull Events ({importedEventCount})
                    </button>
                    <button
                      type="button"
                      onClick={onRequestBulkPush}
                      disabled={googleBusy || unsyncedPendingCount === 0}
                      className="min-h-[44px] px-4 py-2 inline-flex items-center justify-center gap-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 whitespace-nowrap"
                    >
                      <Upload className="w-4 h-4" />
                      Push Pending ({unsyncedPendingCount})
                    </button>
                  </div>

                  <p className="text-xs text-slate-500">
                    Every change pushed to Google Calendar asks for your explicit confirmation first.
                  </p>
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-900">Universal Calendar Export (.ics)</p>
                  <p className="text-xs text-slate-500">Import into Apple Calendar, Outlook, or offline backups.</p>
                </div>
                <button
                  type="button"
                  onClick={onDownloadIcs}
                  className="min-h-[40px] px-3.5 py-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download .ics
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">Browser Push Notifications</h3>
                    <p className="text-xs text-slate-500">
                      Status:{' '}
                      <span className="font-medium text-slate-700">
                        {browserPermission === 'granted'
                          ? 'Allowed by browser'
                          : browserPermission === 'denied'
                          ? 'Blocked in browser settings (using in-app alerts)'
                          : browserPermission === 'unsupported'
                          ? 'In-app alerts active'
                          : 'Not yet enabled'}
                      </span>
                    </p>
                  </div>
                  {browserPermission === 'default' && (
                    <button
                      type="button"
                      onClick={onRequestPermission}
                      className="min-h-[40px] px-3.5 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
                    >
                      Enable Browser Alerts
                    </button>
                  )}
                </div>

                <label className="flex items-center justify-between gap-3 py-2.5 border-y border-slate-100 cursor-pointer">
                  <div>
                    <span className="block text-sm font-medium text-slate-900">Automatic deadline alerts</span>
                    <span className="block text-xs text-slate-500">Monitor approaching exams and due dates while open</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={notificationPrefs.enabled}
                    onChange={(e) =>
                      onUpdatePrefs({ ...notificationPrefs, enabled: e.target.checked })
                    }
                    className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
                  <div>
                    <span className="block text-sm font-medium text-slate-900">Exams & major projects only</span>
                    <span className="block text-xs text-slate-500">Reduce noise by muting routine homework reminders</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={notificationPrefs.examsAndProjectsOnly}
                    onChange={(e) =>
                      onUpdatePrefs({
                        ...notificationPrefs,
                        examsAndProjectsOnly: e.target.checked,
                      })
                    }
                    className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                  />
                </label>

                <div>
                  <label htmlFor="lead-hours" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Notify me before deadline
                  </label>
                  <select
                    id="lead-hours"
                    value={notificationPrefs.leadHours}
                    onChange={(e) =>
                      onUpdatePrefs({
                        ...notificationPrefs,
                        leadHours: Number(e.target.value),
                      })
                    }
                    className="w-full h-11 px-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  >
                    <option value={2}>2 hours before</option>
                    <option value={24}>24 hours before (1 day)</option>
                    <option value={48}>48 hours before (2 days)</option>
                    <option value={72}>72 hours before (3 days)</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={onSendTestAlert}
                  className="w-full min-h-[44px] px-4 py-2 inline-flex items-center justify-center gap-2 text-sm font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors"
                >
                  <Bell className="w-4 h-4" />
                  Send Test Push Alert
                </button>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-900">Clear Local Data</p>
                  <p className="text-xs text-slate-500">Remove all saved courses and deadlines from this browser.</p>
                </div>
                <button
                  type="button"
                  onClick={onRequestResetData}
                  className="min-h-[40px] px-3.5 py-2 inline-flex items-center gap-1.5 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Clear All
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
