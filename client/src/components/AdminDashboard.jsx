import {
  Activity,
  BarChart3,
  Clock,
  Download,
  Filter,
  Globe,
  Laptop,
  Lock,
  LogOut,
  MessageSquare,
  MousePointerClick,
  RefreshCw,
  Send,
  ServerCrash,
  Settings,
  ShieldAlert,
  Smartphone,
  Trash2,
  Unlock,
  User,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ALLOWED_USERNAMES } from '../config/letterConfig';

function getApiBase() {
  const configured = import.meta.env?.VITE_VISITORIQ_API_URL;
  if (typeof configured === 'string' && configured.trim()) {
    return configured.trim().replace(/\/+$/, '');
  }
  return '/api/visitoriq';
}

function formatDuration(seconds = 0) {
  const total = Math.max(0, Math.round(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

function formatLocalTime(isoTimestamp) {
  if (!isoTimestamp) return 'Never';
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString();
}

function formatEventLabel(eventType) {
  const labels = {
    login: 'User Login',
    invalid_login: 'Invalid Login Attempt',
    page_view: 'Page View',
    section_view: 'Page / Section Visited',
    button_click: 'Button Clicked',
    continue_click: 'Continue Click',
    theme_select: 'Theme Selected',
    response_options_displayed: 'Response Options Displayed',
    response_select: 'Response Selected',
    response_submitted: 'Voluntary Response Submitted',
    contact_click: 'Contact Link Click',
    session_end: 'Session Ended',
  };
  return labels[eventType] || eventType;
}

function DistributionCard({ title, icon: Icon, items = [] }) {
  const total = items.reduce((sum, item) => sum + item.count, 0);

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="mb-4 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-zinc-400">
        {Icon && <Icon className="h-4 w-4 text-amber-300/80" />}
        <span>{title}</span>
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-zinc-500">No data recorded yet.</p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
            return (
              <div key={item.label}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="truncate text-zinc-200">{item.label}</span>
                  <span className="text-zinc-400">
                    {item.count} ({pct}%)
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-300/80 to-rose-300/80"
                    style={{ width: `${Math.max(pct, 4)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function DailyTrafficChart({ series = [] }) {
  if (series.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.02] text-xs text-zinc-500">
        No traffic recorded for the selected range.
      </div>
    );
  }

  const maxCount = Math.max(...series.map((d) => d.views), 1);

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-zinc-400">
          <BarChart3 className="h-4 w-4 text-amber-300/80" />
          <span>Daily Visits</span>
        </div>
        <div className="flex items-center gap-4 text-[11px] text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-300" />
            Page Views
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-300" />
            Sessions
          </span>
        </div>
      </div>

      <div className="flex h-44 items-end gap-2 overflow-x-auto pb-2 pt-4">
        {series.map((day) => {
          const viewPct = Math.max((day.views / maxCount) * 100, 4);
          const sessionPct = Math.max((day.sessions / maxCount) * 100, 4);
          return (
            <div
              key={day.date}
              className="flex min-w-[40px] flex-1 flex-col items-center gap-1.5"
              title={`${day.date}: ${day.views} views, ${day.sessions} sessions`}
            >
              <div className="flex h-32 w-full items-end justify-center gap-1">
                <div
                  className="w-2.5 rounded-t bg-amber-300/85 transition-all"
                  style={{ height: `${viewPct}%` }}
                />
                <div
                  className="w-2.5 rounded-t bg-rose-300/80 transition-all"
                  style={{ height: `${sessionPct}%` }}
                />
              </div>
              <span className="text-[10px] text-zinc-500">
                {day.date.slice(5)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const apiBase = useMemo(() => getApiBase(), []);

  const [authState, setAuthState] = useState('checking');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [submittingLogin, setSubmittingLogin] = useState(false);

  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [eventTypeFilter, setEventTypeFilter] = useState('all');

  const [usersList, setUsersList] = useState([]);
  const [selectedUser, setSelectedUser] = useState('all');
  const [userDetail, setUserDetail] = useState(null);

  const [overview, setOverview] = useState(null);
  const [events, setEvents] = useState([]);
  const [liveMessages, setLiveMessages] = useState([]);
  const [lockTargetUser, setLockTargetUser] = useState(ALLOWED_USERNAMES[0] || '');
  const [lockMinutes, setLockMinutes] = useState('15');
  const [lockReason, setLockReason] = useState('');
  const [popupTargetUser, setPopupTargetUser] = useState('*');
  const [popupText, setPopupText] = useState('');
  const [sendingPopup, setSendingPopup] = useState(false);
  const [retentionDays, setRetentionDays] = useState(30);
  const [loadingData, setLoadingData] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');
  const inFlightRef = useRef(false);

  const apiFetchJson = useCallback(
    async (path, options = {}) => {
      const response = await fetch(`${apiBase}${path}`, {
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {}),
        },
        ...options,
      });

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        const err = new Error('BACKEND_UNAVAILABLE');
        err.code = 'BACKEND_UNAVAILABLE';
        throw err;
      }

      const data = await response.json();
      if (!response.ok) {
        const err = new Error(data?.error || `HTTP ${response.status}`);
        err.status = response.status;
        throw err;
      }
      return data;
    },
    [apiBase]
  );

  const loadDashboardData = useCallback(
    async ({ silent = false } = {}) => {
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      if (!silent) {
        setLoadingData(true);
        setStatusMessage('');
      }
      try {
        const params = new URLSearchParams();
        if (fromDate) params.set('from', fromDate);
        if (toDate) params.set('to', toDate);
        if (eventTypeFilter && eventTypeFilter !== 'all') {
          params.set('eventType', eventTypeFilter);
        }
        if (selectedUser && selectedUser !== 'all') {
          params.set('username', selectedUser);
        }
        const query = params.toString() ? `?${params.toString()}` : '';
        const usersQuery = `?users=${encodeURIComponent(ALLOWED_USERNAMES.join(','))}`;

        const requests = [
          apiFetchJson(`/admin/users${usersQuery}`),
          apiFetchJson(`/admin/overview${query}`),
          apiFetchJson(`/admin/events${query}`),
          apiFetchJson('/admin/messages'),
        ];

        const includeUserDetail = selectedUser && selectedUser !== 'all';
        if (includeUserDetail) {
          requests.push(
            apiFetchJson(
              `/admin/users/${encodeURIComponent(selectedUser)}${query}`
            )
          );
        }

        if (!silent) {
          requests.push(apiFetchJson('/admin/settings'));
        }

        const results = await Promise.all(requests);
        const [usersRes, overviewRes, eventsRes, messagesRes] = results;
        const userDetailRes = includeUserDetail ? results[4] : null;
        const settingsRes = !silent ? results[results.length - 1] : null;

        setUsersList(usersRes.users || []);
        setOverview(overviewRes);
        setEvents(eventsRes.events || []);
        setLiveMessages(messagesRes.messages || []);
        setUserDetail(userDetailRes || null);
        setLastUpdated(new Date());
        if (settingsRes && typeof settingsRes.retentionDays === 'number') {
          setRetentionDays(settingsRes.retentionDays);
        }
      } catch (err) {
        if (err.status === 401) {
          setAuthState('unauthenticated');
        } else if (err.code === 'BACKEND_UNAVAILABLE') {
          setAuthState('unavailable');
        } else if (!silent) {
          setStatusMessage(err.message || 'Failed to load analytics data.');
        }
      } finally {
        inFlightRef.current = false;
        if (!silent) {
          setLoadingData(false);
        }
      }
    },
    [apiFetchJson, fromDate, toDate, eventTypeFilter, selectedUser]
  );

  useEffect(() => {
    document.title = 'Admin Dashboard';
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiFetchJson('/admin/me');
        if (!active) return;
        setAuthState(res.authenticated ? 'authenticated' : 'unauthenticated');
      } catch (err) {
        if (!active) return;
        setAuthState(err.status === 401 ? 'unauthenticated' : 'unavailable');
      }
    })();

    return () => {
      active = false;
    };
  }, [apiFetchJson]);

  useEffect(() => {
    if (authState === 'authenticated') {
      loadDashboardData({ silent: false });
    }
  }, [authState, loadDashboardData]);

  useEffect(() => {
    if (authState !== 'authenticated' || !autoRefresh) return undefined;

    const intervalId = window.setInterval(() => {
      if (!document.hidden) {
        loadDashboardData({ silent: true });
      }
    }, 1000);

    const handleVisibility = () => {
      if (!document.hidden) {
        loadDashboardData({ silent: true });
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [authState, autoRefresh, loadDashboardData]);

  const handleLogin = async (event) => {
    event.preventDefault();
    setLoginError('');
    setSubmittingLogin(true);
    try {
      await apiFetchJson('/admin/login', {
        method: 'POST',
        body: JSON.stringify({ password }),
      });
      setPassword('');
      setAuthState('authenticated');
    } catch (err) {
      if (err.code === 'BACKEND_UNAVAILABLE') {
        setAuthState('unavailable');
      } else {
        setLoginError(err.message || 'Invalid credentials.');
      }
    } finally {
      setSubmittingLogin(false);
    }
  };

  const handleLogout = async () => {
    try {
      await apiFetchJson('/admin/logout', { method: 'POST' });
    } catch {
      // Ignore logout errors
    }
    setOverview(null);
    setEvents([]);
    setUsersList([]);
    setUserDetail(null);
    setAuthState('unauthenticated');
  };

  const handleSaveRetention = async (event) => {
    event.preventDefault();
    setStatusMessage('');
    try {
      const res = await apiFetchJson('/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify({ retentionDays: Number(retentionDays) }),
      });
      setRetentionDays(res.retentionDays);
      setStatusMessage(`Retention updated to ${res.retentionDays} days.`);
      loadDashboardData();
    } catch (err) {
      setStatusMessage(err.message || 'Failed to update settings.');
    }
  };

  const handlePurgeAll = async () => {
    if (!window.confirm('Delete all stored analytics events?')) {
      return;
    }
    try {
      await apiFetchJson('/admin/events', { method: 'DELETE' });
      setStatusMessage('All records deleted.');
      loadDashboardData();
    } catch (err) {
      setStatusMessage(err.message || 'Failed to delete records.');
    }
  };

  const handleLockUser = async (username, minutesValue) => {
    if (!username) return;
    setStatusMessage('');
    try {
      const mins =
        minutesValue === null ? null : Math.max(1, Number(minutesValue) || 1);
      await apiFetchJson(
        `/admin/users/${encodeURIComponent(username)}/lock`,
        {
          method: 'POST',
          body: JSON.stringify({
            minutes: mins,
            reason: lockReason.trim(),
          }),
        }
      );
      setStatusMessage(
        mins
          ? `Locked ${username} for ${mins} minute(s).`
          : `Locked ${username} until manually unlocked.`
      );
      loadDashboardData({ silent: true });
    } catch (err) {
      setStatusMessage(err.message || 'Failed to lock user.');
    }
  };

  const handleUnlockUser = async (username) => {
    if (!username) return;
    setStatusMessage('');
    try {
      await apiFetchJson(
        `/admin/users/${encodeURIComponent(username)}/unlock`,
        { method: 'POST' }
      );
      setStatusMessage(`Unlocked ${username}.`);
      loadDashboardData({ silent: true });
    } catch (err) {
      setStatusMessage(err.message || 'Failed to unlock user.');
    }
  };

  const handleSendLivePopup = async (event) => {
    event.preventDefault();
    if (!popupText.trim()) return;
    setSendingPopup(true);
    setStatusMessage('');
    try {
      await apiFetchJson('/admin/messages', {
        method: 'POST',
        body: JSON.stringify({
          targetUsername: popupTargetUser || '*',
          message: popupText.trim(),
        }),
      });
      setPopupText('');
      setStatusMessage(
        `Live popup sent to ${popupTargetUser === '*' ? 'all users' : popupTargetUser}.`
      );
      loadDashboardData({ silent: true });
    } catch (err) {
      setStatusMessage(err.message || 'Failed to send live popup.');
    } finally {
      setSendingPopup(false);
    }
  };

  const handleDeleteLiveMessage = async (id) => {
    try {
      await apiFetchJson(`/admin/messages/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      loadDashboardData({ silent: true });
    } catch (err) {
      setStatusMessage(err.message || 'Failed to delete message.');
    }
  };

  const handleExport = async (format) => {
    try {
      const params = new URLSearchParams({ format });
      if (fromDate) params.set('from', fromDate);
      if (toDate) params.set('to', toDate);
      if (eventTypeFilter !== 'all') params.set('eventType', eventTypeFilter);
      if (selectedUser !== 'all') params.set('username', selectedUser);

      const response = await fetch(
        `${apiBase}/admin/export?${params.toString()}`,
        { credentials: 'include' }
      );
      if (!response.ok) throw new Error('Export failed');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `analytics-${selectedUser}.${format}`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setStatusMessage(err.message || 'Export failed.');
    }
  };

  const applyDatePreset = (days) => {
    if (!days) {
      setFromDate('');
      setToDate('');
      return;
    }
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - days);
    setFromDate(start.toISOString().slice(0, 10));
    setToDate(end.toISOString().slice(0, 10));
  };

  if (authState === 'checking') {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-[#07080d] px-4 text-zinc-200">
        <div className="flex items-center gap-3 text-sm text-zinc-400">
          <RefreshCw className="h-4 w-4 animate-spin text-amber-300" />
          <span>Connecting to backend...</span>
        </div>
      </main>
    );
  }

  if (authState === 'unavailable') {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-[#07080d] px-4 py-12 text-zinc-100">
        <div className="w-full max-w-lg rounded-3xl border border-white/10 bg-zinc-950/90 p-7 shadow-2xl sm:p-9">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-amber-300/30 bg-amber-300/10 text-amber-300">
              <ServerCrash className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-zinc-100">
                Backend Not Connected
              </h1>
              <p className="text-xs text-zinc-400">
                API endpoint <code className="text-amber-300">{apiBase}</code> is
                unreachable.
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-white/10 bg-black/50 p-4 font-mono text-[11px] text-zinc-300">
            <p className="text-zinc-500"># Start server on Lightsail</p>
            <p>cd /opt/visitoriq-server</p>
            <p>VISITORIQ_ADMIN_PASSWORD=&quot;strong-password&quot; \</p>
            <p>VISITORIQ_SESSION_SECRET=&quot;random-hex&quot; \</p>
            <p>node server.mjs</p>
          </div>

          <div className="mt-6 flex items-center justify-between gap-3">
            <a
              href="/"
              className="rounded-xl border border-white/10 px-4 py-2 text-xs text-zinc-300 transition hover:bg-white/5"
            >
              Back to site
            </a>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl bg-amber-300 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-amber-200"
            >
              Retry connection
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (authState === 'unauthenticated') {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-[#07080d] px-4 py-12 text-zinc-100">
        <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-zinc-950/90 p-7 shadow-2xl sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-amber-300/30 bg-amber-300/10 text-amber-300">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-zinc-100">
                Admin Sign In
              </h1>
              <p className="text-xs text-zinc-400">User activity dashboard</p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-xs font-medium text-zinc-300"
              >
                Admin Password
              </label>
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-300/60 focus:outline-none"
              />
            </div>

            {loginError && (
              <p role="alert" className="text-xs text-rose-300">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={submittingLogin}
              className="w-full rounded-xl bg-amber-300 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-amber-200 disabled:opacity-60"
            >
              {submittingLogin ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  const activeData = selectedUser !== 'all' && userDetail ? userDetail : overview;
  const summary = activeData?.summary || {};
  const pagesVisited = activeData?.pagesVisited || [];
  const buttonsClicked = activeData?.buttonsClicked || [];
  const sessions = activeData?.sessions || [];
  const invalidLoginAttempts = overview?.invalidLoginAttempts || [];
  const invalidUsernames = overview?.invalidUsernames || [];

  return (
    <div className="min-h-[100dvh] bg-[#07080d] text-zinc-100">
      <header className="border-b border-white/10 bg-zinc-950/75 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-300/30 bg-amber-300/10 text-amber-300">
              <Activity className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-zinc-100">
                Admin Analytics
              </h1>
              <p className="text-xs text-zinc-400">
                Selected users activity & sessions
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoRefresh((prev) => !prev)}
              aria-pressed={autoRefresh}
              className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl border px-3 py-1.5 text-xs transition ${
                autoRefresh
                  ? 'border-emerald-400/35 bg-emerald-400/10 text-emerald-200'
                  : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  autoRefresh ? 'animate-pulse bg-emerald-400' : 'bg-zinc-500'
                }`}
              />
              <span>{autoRefresh ? 'Live · 1s' : 'Paused'}</span>
              {lastUpdated && (
                <span className="hidden text-[10px] text-zinc-400 sm:inline">
                  {lastUpdated.toLocaleTimeString()}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => loadDashboardData({ silent: false })}
              disabled={loadingData}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-zinc-200 transition hover:bg-white/[0.07]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`}
              />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => handleExport('csv')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-zinc-200 transition hover:bg-white/[0.07]"
            >
              <Download className="h-3.5 w-3.5 text-amber-300" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={() => handleExport('json')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-zinc-200 transition hover:bg-white/[0.07]"
            >
              <Download className="h-3.5 w-3.5 text-rose-300" />
              <span>JSON</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-zinc-300 transition hover:border-rose-300/40 hover:text-rose-200"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {statusMessage && (
          <div className="rounded-xl border border-amber-300/30 bg-amber-300/10 px-4 py-2.5 text-xs text-amber-200">
            {statusMessage}
          </div>
        )}

        {/* Allowed Users List */}
        <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-zinc-400">
              <Users className="h-4 w-4 text-amber-300" />
              <span>Allowed Users ({usersList.length})</span>
            </div>
            {selectedUser !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedUser('all')}
                className="text-xs text-amber-300 hover:underline"
              >
                Show all users
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <button
              type="button"
              onClick={() => setSelectedUser('all')}
              className={`rounded-2xl border p-4 text-left transition ${
                selectedUser === 'all'
                  ? 'border-amber-300/60 bg-amber-300/10'
                  : 'border-white/10 bg-white/[0.02] hover:border-white/25'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-zinc-100">
                  All Users
                </span>
                <Users className="h-4 w-4 text-amber-300" />
              </div>
              <p className="mt-2 text-xs text-zinc-400">
                Combined activity overview
              </p>
            </button>

            {usersList.map((u) => {
              const isSelected =
                selectedUser.toLowerCase() === u.username.toLowerCase();
              const isLocked = Boolean(u.lockStatus?.locked);
              const lockRemainingMins =
                u.lockStatus?.remainingSeconds > 0
                  ? Math.ceil(u.lockStatus.remainingSeconds / 60)
                  : null;
              return (
                <button
                  key={u.username}
                  type="button"
                  onClick={() => {
                    setSelectedUser(u.username);
                    setLockTargetUser(u.username);
                    setPopupTargetUser(u.username);
                  }}
                  className={`rounded-2xl border p-4 text-left transition ${
                    isSelected
                      ? 'border-amber-300/60 bg-amber-300/10'
                      : isLocked
                        ? 'border-rose-400/35 bg-rose-500/[0.06] hover:border-rose-400/60'
                        : 'border-white/10 bg-white/[0.02] hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-100">
                      <User className="h-4 w-4 text-rose-300" />
                      <span>{u.username}</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      {isLocked && (
                        <span className="rounded-full border border-rose-400/40 bg-rose-500/20 px-2 py-0.5 text-[10px] font-medium text-rose-200">
                          {lockRemainingMins ? `Locked ${lockRemainingMins}m` : 'Locked'}
                        </span>
                      )}
                      <span className="rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] text-zinc-300">
                        {u.lastDevice}
                      </span>
                    </div>
                  </div>
                  <p className="mt-2 text-[11px] text-zinc-400">
                    Last login:{' '}
                    <span className="text-zinc-200">
                      {u.lastLoginUtc ? formatLocalTime(u.lastLoginUtc) : 'Never'}
                    </span>
                  </p>
                  <p className="mt-1 text-[11px] text-zinc-500">
                    {u.totalLogins} logins · {u.pagesVisitedCount} pages ·{' '}
                    {u.buttonsClickedCount} clicks
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* User Access Lock & Live Popup Controls */}
        <section className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
            <div className="mb-4 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-zinc-400">
              <Lock className="h-4 w-4 text-rose-300" />
              <span>Lock / Unlock User Access</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] uppercase tracking-wider text-zinc-400">
                  Target User
                </label>
                <select
                  value={lockTargetUser}
                  onChange={(e) => setLockTargetUser(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-zinc-200"
                >
                  {usersList.map((u) => (
                    <option key={u.username} value={u.username}>
                      {u.username}{' '}
                      {u.lockStatus?.locked ? '(Locked)' : '(Active)'}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] uppercase tracking-wider text-zinc-400">
                  Lock Duration (Minutes)
                </label>
                <input
                  type="number"
                  min={1}
                  max={43200}
                  value={lockMinutes}
                  onChange={(e) => setLockMinutes(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-zinc-200"
                />
              </div>
            </div>

            <div className="mt-3">
              <input
                type="text"
                value={lockReason}
                onChange={(e) => setLockReason(e.target.value)}
                placeholder="Optional lock message shown to user"
                maxLength={200}
                className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-zinc-200 placeholder:text-zinc-500"
              />
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {[5, 15, 30, 60].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => handleLockUser(lockTargetUser, mins)}
                  className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-200 transition hover:bg-rose-500/20"
                >
                  Lock {mins}m
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleLockUser(lockTargetUser, Number(lockMinutes))}
                className="rounded-xl bg-rose-500/80 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-500"
              >
                Lock Custom ({lockMinutes || 1}m)
              </button>
              <button
                type="button"
                onClick={() => handleLockUser(lockTargetUser, null)}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-400/40 bg-rose-950/60 px-3 py-1.5 text-xs text-rose-200 transition hover:bg-rose-900/60"
              >
                <Lock className="h-3 w-3" />
                <span>Lock Permanently</span>
              </button>
              <button
                type="button"
                onClick={() => handleUnlockUser(lockTargetUser)}
                className="ml-auto inline-flex items-center gap-1 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-1.5 text-xs font-medium text-emerald-200 transition hover:bg-emerald-500/25"
              >
                <Unlock className="h-3 w-3" />
                <span>Unlock</span>
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
            <div className="mb-4 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-zinc-400">
              <MessageSquare className="h-4 w-4 text-amber-300" />
              <span>Send Live Popup Message</span>
            </div>

            <form onSubmit={handleSendLivePopup} className="space-y-3">
              <div className="flex flex-wrap gap-3">
                <div className="min-w-[160px] flex-1">
                  <label className="mb-1 block text-[11px] uppercase tracking-wider text-zinc-400">
                    Recipient
                  </label>
                  <select
                    value={popupTargetUser}
                    onChange={(e) => setPopupTargetUser(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-zinc-200"
                  >
                    <option value="*">All Users (*)</option>
                    {usersList.map((u) => (
                      <option key={u.username} value={u.username}>
                        {u.username}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <textarea
                rows={2}
                maxLength={400}
                value={popupText}
                onChange={(e) => setPopupText(e.target.value)}
                placeholder="Type a live popup message to display immediately on their screen..."
                className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-zinc-200 placeholder:text-zinc-500"
              />

              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-zinc-500">
                  Appears live within ~1.5s while the user is online
                </span>
                <button
                  type="submit"
                  disabled={sendingPopup || !popupText.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-300 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-amber-200 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{sendingPopup ? 'Sending...' : 'Send Live Popup'}</span>
                </button>
              </div>
            </form>

            {liveMessages.length > 0 && (
              <div className="mt-4 max-h-28 space-y-1.5 overflow-y-auto border-t border-white/10 pt-3">
                {liveMessages.slice(0, 8).map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-black/30 px-2.5 py-1.5 text-[11px]"
                  >
                    <span className="truncate text-zinc-300">
                      <strong className="text-amber-200">
                        {m.targetUsername === '*' ? 'All' : m.targetUsername}:
                      </strong>{' '}
                      {m.message}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteLiveMessage(m.id)}
                      aria-label="Delete sent popup message"
                      className="shrink-0 text-zinc-500 hover:text-rose-300"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Filters */}
        <section className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.025] p-4">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-zinc-400">
                From
              </label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="rounded-xl border border-white/10 bg-black/40 px-3 py-1.5 text-xs text-zinc-200"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-zinc-400">
                To
              </label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="rounded-xl border border-white/10 bg-black/40 px-3 py-1.5 text-xs text-zinc-200"
              />
            </div>
            <div>
              <label className="mb-1 flex items-center gap-1 text-[11px] uppercase tracking-wider text-zinc-400">
                <Filter className="h-3 w-3" />
                <span>Event Type</span>
              </label>
              <select
                value={eventTypeFilter}
                onChange={(e) => setEventTypeFilter(e.target.value)}
                className="rounded-xl border border-white/10 bg-black/40 px-3 py-1.5 text-xs text-zinc-200"
              >
                <option value="all">All Events</option>
                <option value="login">Logins</option>
                <option value="invalid_login">Invalid Login Attempts</option>
                <option value="page_view">Page Views</option>
                <option value="section_view">Pages / Sections Visited</option>
                <option value="button_click">Buttons Clicked</option>
                <option value="theme_select">Theme Selections</option>
                <option value="response_select">Response Choices</option>
                <option value="contact_click">Contact Clicks</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { label: '24h', days: 1 },
              { label: '7d', days: 7 },
              { label: '30d', days: 30 },
              { label: 'All', days: 0 },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyDatePreset(preset.days)}
                className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/[0.08]"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </section>

        {/* Summary KPIs */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Last Login</span>
              <Clock className="h-4 w-4 text-amber-300" />
            </div>
            <p className="mt-3 text-sm font-semibold text-zinc-100">
              {summary.lastLoginUtc
                ? formatLocalTime(summary.lastLoginUtc)
                : 'Never'}
            </p>
            <p className="mt-1 text-[11px] text-zinc-500">
              Total logins: {summary.totalLogins ?? 0}
            </p>
          </div>

          <div className="rounded-2xl border border-rose-400/20 bg-rose-500/[0.05] p-5">
            <div className="flex items-center justify-between text-xs text-rose-200">
              <span>Invalid Logins</span>
              <ShieldAlert className="h-4 w-4 text-rose-300" />
            </div>
            <p className="mt-3 text-3xl font-semibold text-rose-100">
              {overview?.summary?.invalidLoginCount ?? 0}
            </p>
            <p className="mt-1 truncate text-[11px] text-rose-200/70">
              {invalidLoginAttempts[0]
                ? `Last: ${invalidLoginAttempts[0].attemptedUsername}`
                : 'None recorded'}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Sessions</span>
              <Users className="h-4 w-4 text-rose-300" />
            </div>
            <p className="mt-3 text-3xl font-semibold text-zinc-100">
              {summary.uniqueSessions ?? 0}
            </p>
            <p className="mt-1 text-[11px] text-zinc-500">
              Page views: {summary.totalPageViews ?? 0}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Avg / Total Time</span>
              <Clock className="h-4 w-4 text-sky-300" />
            </div>
            <p className="mt-3 text-2xl font-semibold text-zinc-100">
              {formatDuration(summary.avgSessionDurationSeconds ?? 0)}
            </p>
            <p className="mt-1 text-[11px] text-zinc-500">
              Total: {formatDuration(summary.totalTimeSpentSeconds ?? 0)}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Buttons Clicked</span>
              <MousePointerClick className="h-4 w-4 text-violet-300" />
            </div>
            <p className="mt-3 text-3xl font-semibold text-zinc-100">
              {summary.buttonClicks ?? 0}
            </p>
            <p className="mt-1 text-[11px] text-zinc-500">
              Unique buttons: {buttonsClicked.length}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Most Visited</span>
              <BarChart3 className="h-4 w-4 text-emerald-300" />
            </div>
            <p className="mt-3 truncate text-2xl font-semibold capitalize text-zinc-100">
              {summary.mostVisitedSection || '—'}
            </p>
            <p className="mt-1 text-[11px] text-zinc-500">
              Returning sessions: {summary.returningSessions ?? 0}
            </p>
          </div>
        </section>

        {/* Invalid Login Attempts */}
        <section className="grid gap-4 lg:grid-cols-3">
          <div className="rounded-2xl border border-rose-400/20 bg-rose-500/[0.04] p-5 lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-rose-200">
                <ShieldAlert className="h-4 w-4 text-rose-300" />
                <span>Invalid Login Attempts ({invalidLoginAttempts.length})</span>
              </div>
            </div>
            {invalidLoginAttempts.length === 0 ? (
              <p className="text-xs text-zinc-500">
                No invalid login attempts recorded.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-zinc-400">
                      <th className="pb-2 font-medium">Attempted Username</th>
                      <th className="pb-2 font-medium">Local Time</th>
                      <th className="pb-2 font-medium">Device / OS / Browser</th>
                      <th className="pb-2 font-medium">Screen</th>
                      <th className="pb-2 font-medium">Location</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05] text-zinc-300">
                    {invalidLoginAttempts.slice(0, 50).map((attempt) => (
                      <tr key={attempt.id}>
                        <td className="py-2 pr-3 font-medium text-rose-200">
                          {attempt.attemptedUsername}
                        </td>
                        <td className="whitespace-nowrap py-2 pr-3 text-zinc-400">
                          {formatLocalTime(attempt.timestamp)}
                        </td>
                        <td className="whitespace-nowrap py-2 pr-3 text-zinc-300">
                          {attempt.device} · {attempt.os} · {attempt.browser}
                        </td>
                        <td className="whitespace-nowrap py-2 pr-3 text-zinc-400">
                          {attempt.screen}
                        </td>
                        <td className="whitespace-nowrap py-2 text-zinc-400">
                          {attempt.location}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <DistributionCard
            title="Attempted Invalid Usernames"
            icon={ShieldAlert}
            items={invalidUsernames}
          />
        </section>

        {/* Pages Visited with Mobile vs PC & Buttons Clicked */}
        <section className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <div className="mb-4 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-zinc-400">
              <Laptop className="h-4 w-4 text-amber-300/80" />
              <span>Pages Visited (Mobile vs PC)</span>
            </div>
            {pagesVisited.length === 0 ? (
              <p className="text-xs text-zinc-500">No pages visited yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-zinc-400">
                      <th className="pb-2 font-medium">Page / Section</th>
                      <th className="pb-2 font-medium">Total</th>
                      <th className="pb-2 font-medium">Mobile</th>
                      <th className="pb-2 font-medium">PC</th>
                      <th className="pb-2 font-medium">Tablet</th>
                      <th className="pb-2 font-medium">Last Visited</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05] text-zinc-300">
                    {pagesVisited.map((p) => (
                      <tr key={p.page}>
                        <td className="py-2 pr-3 font-medium capitalize text-zinc-100">
                          {p.page}
                        </td>
                        <td className="py-2 pr-3">{p.views}</td>
                        <td className="py-2 pr-3 text-rose-200">{p.mobileViews}</td>
                        <td className="py-2 pr-3 text-sky-200">{p.pcViews}</td>
                        <td className="py-2 pr-3 text-zinc-400">{p.tabletViews}</td>
                        <td className="whitespace-nowrap py-2 text-zinc-400">
                          {formatLocalTime(p.lastVisitedUtc)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <div className="mb-4 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-zinc-400">
              <MousePointerClick className="h-4 w-4 text-rose-300/80" />
              <span>Buttons Clicked</span>
            </div>
            {buttonsClicked.length === 0 ? (
              <p className="text-xs text-zinc-500">No button clicks recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-zinc-400">
                      <th className="pb-2 font-medium">Button</th>
                      <th className="pb-2 font-medium">Clicks</th>
                      <th className="pb-2 font-medium">Mobile</th>
                      <th className="pb-2 font-medium">PC</th>
                      <th className="pb-2 font-medium">Last Clicked</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05] text-zinc-300">
                    {buttonsClicked.map((b) => (
                      <tr key={b.button}>
                        <td className="py-2 pr-3 font-medium text-amber-200">
                          {b.button}
                        </td>
                        <td className="py-2 pr-3">{b.count}</td>
                        <td className="py-2 pr-3 text-rose-200">{b.mobileCount}</td>
                        <td className="py-2 pr-3 text-sky-200">{b.pcCount}</td>
                        <td className="whitespace-nowrap py-2 text-zinc-400">
                          {formatLocalTime(b.lastClickedUtc)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {/* Traffic Charts */}
        <section className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <DailyTrafficChart series={activeData?.dailyTraffic || []} />
          </div>
          <DistributionCard
            title="Weekly Visits"
            icon={BarChart3}
            items={activeData?.weeklyTraffic || []}
          />
        </section>

        {/* Devices, Browsers, OS, Screens, Responses, Themes & Locations */}
        <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <DistributionCard
            title="Devices (Mobile / PC / Tablet)"
            icon={Smartphone}
            items={activeData?.devices || []}
          />
          <DistributionCard
            title="Response Choices"
            items={activeData?.responses || []}
          />
          <DistributionCard
            title="Theme Selections"
            items={activeData?.themes || []}
          />
          <DistributionCard
            title="Browsers & OS"
            items={[
              ...(activeData?.browsers || []).map((b) => ({
                label: `Browser: ${b.label}`,
                count: b.count,
              })),
              ...(activeData?.operatingSystems || []).map((o) => ({
                label: `OS: ${o.label}`,
                count: o.count,
              })),
            ]}
          />
          <DistributionCard
            title="Screen Sizes"
            items={activeData?.screens || []}
          />
          <DistributionCard
            title="Location & Sources"
            icon={Globe}
            items={[
              ...(activeData?.locations || []).map((l) => ({
                label: `Location: ${l.label}`,
                count: l.count,
              })),
              ...(activeData?.sources || []).map((s) => ({
                label: `Source: ${s.label}`,
                count: s.count,
              })),
            ]}
          />
        </section>

        {/* Sessions Breakdown */}
        <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
          <h2 className="mb-4 text-xs font-medium uppercase tracking-[0.18em] text-zinc-400">
            Session Details ({sessions.length})
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-zinc-400">
                  <th className="pb-2.5 font-medium">User</th>
                  <th className="pb-2.5 font-medium">Started (Local)</th>
                  <th className="pb-2.5 font-medium">Duration</th>
                  <th className="pb-2.5 font-medium">Device / OS / Browser</th>
                  <th className="pb-2.5 font-medium">Screen</th>
                  <th className="pb-2.5 font-medium">Pages Visited</th>
                  <th className="pb-2.5 font-medium">Buttons Clicked</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-zinc-300">
                {sessions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-zinc-500">
                      No sessions recorded yet.
                    </td>
                  </tr>
                ) : (
                  sessions.slice(0, 50).map((s) => (
                    <tr key={s.sessionId}>
                      <td className="whitespace-nowrap py-2.5 pr-4 font-medium text-amber-200">
                        {s.username || 'Guest'}
                      </td>
                      <td className="whitespace-nowrap py-2.5 pr-4 text-zinc-400">
                        {formatLocalTime(s.startedAtUtc)}
                      </td>
                      <td className="whitespace-nowrap py-2.5 pr-4">
                        {formatDuration(s.durationSeconds)}
                      </td>
                      <td className="whitespace-nowrap py-2.5 pr-4 text-zinc-300">
                        {s.device} · {s.os} · {s.browser}
                      </td>
                      <td className="whitespace-nowrap py-2.5 pr-4 text-zinc-400">
                        {s.screen}
                      </td>
                      <td className="py-2.5 pr-4 text-zinc-300">
                        {s.pages.length > 0 ? s.pages.join(', ') : '—'}
                      </td>
                      <td className="py-2.5 text-zinc-300">
                        {s.buttons.length > 0 ? s.buttons.join(', ') : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Chronological Activity Timeline */}
        <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
          <h2 className="mb-4 text-xs font-medium uppercase tracking-[0.18em] text-zinc-400">
            Activity Timeline ({events.length})
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-zinc-400">
                  <th className="pb-2.5 font-medium">Local Time</th>
                  <th className="pb-2.5 font-medium">User</th>
                  <th className="pb-2.5 font-medium">Event</th>
                  <th className="pb-2.5 font-medium">Details</th>
                  <th className="pb-2.5 font-medium">Device / Browser / OS</th>
                  <th className="pb-2.5 font-medium">Location</th>
                  <th className="pb-2.5 font-medium">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-zinc-300">
                {events.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-zinc-500">
                      No events recorded yet.
                    </td>
                  </tr>
                ) : (
                  events.slice(0, 100).map((item) => (
                    <tr key={item.id}>
                      <td className="whitespace-nowrap py-2.5 pr-4 text-zinc-400">
                        {formatLocalTime(item.timestamp)}
                      </td>
                      <td className="whitespace-nowrap py-2.5 pr-4 font-medium text-rose-200">
                        {item.username || 'Guest'}
                      </td>
                      <td className="whitespace-nowrap py-2.5 pr-4 font-medium text-amber-200">
                        {formatEventLabel(item.eventType)}
                      </td>
                      <td className="py-2.5 pr-4 text-zinc-300">
                        {Object.keys(item.metadata || {}).length > 0
                          ? Object.entries(item.metadata)
                              .map(([k, v]) => `${k}: ${v}`)
                              .join(', ')
                          : '—'}
                      </td>
                      <td className="whitespace-nowrap py-2.5 pr-4 text-zinc-400">
                        {item.environment?.deviceLabel || item.environment?.deviceCategory || '—'} ·{' '}
                        {item.environment?.browserFamily || '—'} ·{' '}
                        {item.environment?.osFamily || '—'}
                      </td>
                      <td className="whitespace-nowrap py-2.5 pr-4 text-zinc-400">
                        {item.city && item.city !== 'Unknown'
                          ? `${item.city}, ${item.country || 'Unknown'}`
                          : item.country || 'Unknown'}
                      </td>
                      <td className="whitespace-nowrap py-2.5 text-zinc-400">
                        {item.environment?.trafficSource || 'Direct'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Data Retention Controls */}
        <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <div className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-zinc-400">
            <Settings className="h-4 w-4 text-amber-300" />
            <span>Data Retention</span>
          </div>
          <form
            onSubmit={handleSaveRetention}
            className="flex flex-wrap items-center gap-3"
          >
            <label className="text-xs text-zinc-300">
              Keep events for (days):
              <input
                type="number"
                min={1}
                max={365}
                value={retentionDays}
                onChange={(e) => setRetentionDays(e.target.value)}
                className="ml-2 w-20 rounded-lg border border-white/15 bg-black/40 px-2.5 py-1.5 text-xs text-zinc-100"
              />
            </label>
            <button
              type="submit"
              className="rounded-xl bg-amber-300 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-amber-200"
            >
              Save
            </button>
            <button
              type="button"
              onClick={handlePurgeAll}
              className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-rose-400/30 bg-rose-400/10 px-3 py-1.5 text-xs text-rose-200 hover:bg-rose-400/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Purge All</span>
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
