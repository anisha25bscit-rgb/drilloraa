import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  CheckCheck,
  ChevronDown,
  GraduationCap,
  Home,
  LogOut,
  MapPin,
  Menu,
  Package,
  Radio,
  Siren,
  UserCog,
  UserPlus,
  UsersRound,
  type LucideIcon,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { ACTIVITY_STYLES, cn, roleLabel, timeAgo } from '../../lib/format';
import type { ActivityItem } from '../../types';
import { Avatar } from '../ui/Primitives';

const SEEN_KEY = 'drillora_last_seen_activity';

const ACTIVITY_ICONS: Record<ActivityItem['type'], LucideIcon> = {
  incident: Siren,
  shelter: Home,
  resource: Package,
  team: UsersRound,
  drill: GraduationCap,
  auth: UserPlus,
  system: Radio,
};

interface TopbarProps {
  onOpenMobile: () => void;
  onOpenSOS: () => void;
  onOpenProfile: () => void;
}

export function Topbar({ onOpenMobile, onOpenSOS, onOpenProfile }: TopbarProps) {
  const { user, logout } = useAuth();
  const [bellOpen, setBellOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [lastSeen, setLastSeen] = useState<string>(() => {
    try {
      return localStorage.getItem(SEEN_KEY) || '';
    } catch {
      return '';
    }
  });

  const loadActivities = useCallback(() => {
    api
      .get<{ activities: ActivityItem[] }>('/activity?limit=7')
      .then((data) => setActivities(data.activities))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    loadActivities();
    const interval = window.setInterval(loadActivities, 60_000);
    return () => window.clearInterval(interval);
  }, [loadActivities]);

  const unread = useMemo(() => {
    if (!activities.length) return false;
    if (!lastSeen) return true;
    return new Date(activities[0].createdAt).getTime() > new Date(lastSeen).getTime();
  }, [activities, lastSeen]);

  const closeMenus = () => {
    setBellOpen(false);
    setProfileOpen(false);
  };

  const toggleBell = () => {
    const next = !bellOpen;
    setBellOpen(next);
    setProfileOpen(false);
    if (next) {
      const now = new Date().toISOString();
      setLastSeen(now);
      try {
        localStorage.setItem(SEEN_KEY, now);
      } catch {
        // ignore storage errors
      }
      loadActivities();
    }
  };

  const toggleProfile = () => {
    setProfileOpen((value) => !value);
    setBellOpen(false);
  };

  if (!user) return null;

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/60 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex h-[72px] w-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2.5">
          <button type="button" onClick={onOpenMobile} className="dr-icon-btn -ml-1 lg:hidden" aria-label="Open navigation">
            <Menu className="h-5 w-5" />
          </button>
          <div className="hidden items-center gap-2 rounded-full border border-slate-200/80 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 shadow-sm sm:flex">
            <MapPin className="h-4 w-4 text-aqua-600" />
            <span className="truncate">Chennai Coast, Tamil Nadu</span>
          </div>
          <div className="hidden items-center gap-1.5 rounded-full bg-aqua-50 px-3 py-2 text-[11px] font-extrabold text-aqua-700 xl:flex">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-aqua-400 opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-aqua-500" />
            </span>
            Live · synced
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <div className="relative">
            <button
              type="button"
              onClick={toggleBell}
              className={cn('dr-icon-btn relative', bellOpen && 'bg-ocean-50 text-ocean-700')}
              aria-label="Notifications"
              aria-expanded={bellOpen}
            >
              <Bell className={cn('h-[19px] w-[19px]', unread && 'animate-bell-ring')} />
              {unread && (
                <span className="absolute right-2 top-2 flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-70" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full border-2 border-white bg-rose-500" />
                </span>
              )}
            </button>

            {bellOpen && (
              <div className="fixed left-4 right-4 top-[80px] z-40 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-lift animate-scale-in sm:absolute sm:left-auto sm:right-0 sm:top-[calc(100%+12px)] sm:w-[370px]">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
                  <div>
                    <p className="text-sm font-extrabold text-navy-900">Control room feed</p>
                    <p className="text-[11px] font-semibold text-slate-400">Latest updates across Drillora</p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-aqua-50 px-2 py-1 text-[10px] font-extrabold text-aqua-700">
                    <CheckCheck className="h-3 w-3" /> All caught up
                  </span>
                </div>
                <div className="max-h-[360px] overflow-y-auto p-2">
                  {activities.length === 0 ? (
                    <p className="px-3 py-8 text-center text-sm text-slate-400">No updates yet.</p>
                  ) : (
                    activities.map((item) => {
                      const Icon = ACTIVITY_ICONS[item.type] || Radio;
                      return (
                        <div key={item.id} className="flex gap-3 rounded-2xl px-3 py-2.5 transition hover:bg-slate-50">
                          <span
                            className={cn(
                              'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                              ACTIVITY_STYLES[item.severity].tile
                            )}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[13px] font-semibold leading-snug text-slate-700">{item.message}</p>
                            <p className="mt-1 text-[11px] font-medium text-slate-400">
                              {item.actorName} · {timeAgo(item.createdAt)}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenSOS}
            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-rose-500 to-red-500 px-3 py-2.5 text-sm font-extrabold text-white shadow-[0_10px_22px_-10px_rgba(244,63,94,0.8)] transition hover:from-rose-600 hover:to-red-600 active:scale-[0.97] sm:px-4"
          >
            <Siren className="h-[18px] w-[18px]" />
            <span className="hidden sm:inline">Emergency SOS</span>
            <span className="sm:hidden">SOS</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={toggleProfile}
              className="flex items-center gap-2 rounded-2xl border border-slate-200/80 bg-white py-1.5 pl-1.5 pr-2 shadow-sm transition hover:border-ocean-200 hover:bg-ocean-50/40"
              aria-expanded={profileOpen}
              aria-label="Account menu"
            >
              <Avatar name={user.name} size="sm" className="h-8 w-8" />
              <span className="hidden max-w-[110px] truncate text-left text-xs font-extrabold text-navy-900 md:block">
                {user.name.split(' ')[0]}
              </span>
              <ChevronDown className={cn('hidden h-4 w-4 text-slate-400 transition md:block', profileOpen && 'rotate-180')} />
            </button>

            {profileOpen && (
              <div className="absolute right-0 top-[calc(100%+12px)] z-40 w-64 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-2 shadow-lift animate-scale-in">
                <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
                  <Avatar name={user.name} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold text-navy-900">{user.name}</p>
                    <p className="truncate text-[11px] font-semibold text-slate-500">{roleLabel(user.role)}</p>
                  </div>
                </div>
                <div className="mt-1.5 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      closeMenus();
                      onOpenProfile();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-ocean-50 hover:text-ocean-700"
                  >
                    <UserCog className="h-4 w-4" /> Profile settings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      closeMenus();
                      logout();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold text-rose-600 transition hover:bg-rose-50"
                  >
                    <LogOut className="h-4 w-4" /> Sign out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {(bellOpen || profileOpen) && (
        <button
          type="button"
          aria-label="Close menus"
          tabIndex={-1}
          onClick={closeMenus}
          className="fixed inset-0 z-30 h-full w-full cursor-default"
        />
      )}
    </header>
  );
}
