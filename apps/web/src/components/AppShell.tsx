'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Bell,
  Briefcase,
  Compass,
  FileText,
  KanbanSquare,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { useAuth } from './AuthProvider';
import { useTheme } from './ThemeProvider';
import { api } from '@/lib/api';

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  actionUrl: string | null;
  readAt: string | null;
  createdAt: string;
}

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/jobs', label: 'Job Feed & Link Drop', icon: Briefcase },
  { href: '/applications', label: 'Application Tracker', icon: KanbanSquare },
  { href: '/profile', label: 'Master Profile', icon: FileText },
  { href: '/opportunities', label: 'Global Roadmaps', icon: Compass },
  { href: '/settings', label: 'Settings & Capture', icon: Settings },
];

export function AppShell({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, quota, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    if (!user) return;
    api
      .get<{ notifications: NotificationItem[] }>('/api/v1/notifications')
      .then((res) => setNotifications(res.notifications))
      .catch(() => {});
  }, [user]);

  const unreadCount = notifications.filter((n) => !n.readAt).length;

  const handleMarkAllRead = async () => {
    await api.post('/api/v1/notifications/mark-read');
    setNotifications((prev) => prev.map((n) => ({ ...n, readAt: new Date().toISOString() })));
  };

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row" style={{ backgroundColor: 'var(--bg-canvas)' }}>
      {/* Mobile Header */}
      <div
        className="lg:hidden flex items-center justify-between px-4 py-3 border-b"
        style={{ backgroundColor: 'var(--bg-rail)', borderColor: 'var(--border-hairline)' }}
      >
        <Link href="/" className="flex items-center gap-2 font-semibold text-base tracking-tight">
          <Compass className="h-5 w-5" style={{ color: 'var(--accent)' }} strokeWidth={1.75} />
          <span>ApplyAtlas</span>
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="btn-secondary rounded-md p-2"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" strokeWidth={1.75} /> : <Sun className="h-4 w-4" strokeWidth={1.75} />}
          </button>
          <button
            type="button"
            onClick={() => setMobileNavOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            className="btn-secondary rounded-md p-2"
          >
            {mobileNavOpen ? <X className="h-4 w-4" strokeWidth={1.75} /> : <Menu className="h-4 w-4" strokeWidth={1.75} />}
          </button>
        </div>
      </div>

      {/* Left Navigation Rail */}
      <aside
        className={`${
          mobileNavOpen ? 'flex' : 'hidden'
        } lg:flex lg:w-64 lg:shrink-0 flex-col justify-between border-b lg:border-b-0 lg:border-r`}
        style={{
          backgroundColor: 'var(--bg-rail)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div>
          <div
            className="hidden lg:flex items-center justify-between px-5 h-14 border-b"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <Link href="/" className="flex items-center gap-2 font-semibold text-base tracking-tight">
              <Compass className="h-5 w-5" style={{ color: 'var(--accent)' }} strokeWidth={1.75} />
              <span>ApplyAtlas</span>
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="rounded-md p-1.5 transition-colors hover:opacity-80"
              style={{ color: 'var(--ink-secondary)' }}
            >
              {theme === 'light' ? <Moon className="h-4 w-4" strokeWidth={1.75} /> : <Sun className="h-4 w-4" strokeWidth={1.75} />}
            </button>
          </div>

          <nav className="p-3 space-y-1" aria-label="Workspace navigation">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileNavOpen(false)}
                  className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                    color: active ? 'var(--accent)' : 'var(--ink-secondary)',
                    border: active ? '1px solid var(--accent-border)' : '1px solid transparent',
                  }}
                >
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Quota Meter & Account Footer */}
        <div
          className="p-4 border-t space-y-3"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          {quota && (
            <div
              className="rounded-md p-3 space-y-2"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <div className="flex items-center justify-between text-xs font-medium">
                <span style={{ color: 'var(--ink-secondary)' }}>Daily Quota</span>
                <span className="font-data" style={{ color: 'var(--accent)' }}>
                  {quota.planTier}
                </span>
              </div>
              <div className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span style={{ color: 'var(--ink-muted)' }}>AI Tailoring</span>
                  <span className="font-data">
                    {quota.aiTailoringUsed}/{quota.aiTailoringLimit}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--ink-muted)' }}>URL Extracts</span>
                  <span className="font-data">
                    {quota.urlExtractionsUsed}/{quota.urlExtractionsLimit}
                  </span>
                </div>
              </div>
            </div>
          )}

          {user ? (
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">{user.name}</p>
                <p className="text-xs truncate" style={{ color: 'var(--ink-muted)' }}>
                  {user.email}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
                className="btn-secondary rounded-md p-1.5"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <Link href="/login" className="btn-secondary flex-1 rounded-md py-1.5 text-center text-xs font-medium">
                Sign in
              </Link>
              <Link href="/register" className="btn-primary flex-1 rounded-md py-1.5 text-center text-xs font-medium">
                Sign up
              </Link>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header
          className="border-b px-5 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
            {description && (
              <p className="mt-0.5 text-sm" style={{ color: 'var(--ink-secondary)' }}>
                {description}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {actions}
            {user && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  aria-label="Notifications"
                  className="btn-secondary relative rounded-md p-2"
                >
                  <Bell className="h-4 w-4" strokeWidth={1.75} />
                  {unreadCount > 0 && (
                    <span
                      className="font-data absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold"
                      style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-ink)' }}
                    >
                      {unreadCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div
                    className="fixed right-5 top-16 z-50 w-80 max-w-[calc(100vw-2.5rem)] rounded-lg shadow-lg p-3 space-y-2"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-strong)',
                    }}
                  >
                    <div className="flex items-center justify-between pb-1 border-b" style={{ borderColor: 'var(--border-hairline)' }}>
                      <span className="text-xs font-semibold">Reminders & Alerts</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="text-xs font-medium underline"
                          style={{ color: 'var(--accent)' }}
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs" style={{ color: 'var(--ink-muted)' }}>
                        No follow-up or deadline alerts right now.
                      </p>
                    ) : (
                      <div className="max-h-72 overflow-y-auto space-y-2">
                        {notifications.map((n) => (
                          <Link
                            key={n.id}
                            href={n.actionUrl || '/dashboard'}
                            onClick={() => setNotifOpen(false)}
                            className="block rounded-md p-2.5 text-xs transition-colors"
                            style={{
                              backgroundColor: n.readAt ? 'transparent' : 'var(--accent-soft)',
                              border: '1px solid var(--border-hairline)',
                            }}
                          >
                            <p className="font-semibold">{n.title}</p>
                            <p className="mt-0.5" style={{ color: 'var(--ink-secondary)' }}>
                              {n.message}
                            </p>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 px-5 sm:px-8 py-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
