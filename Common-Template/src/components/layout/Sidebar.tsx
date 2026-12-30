import { NavLink } from 'react-router-dom';
import {
  GraduationCap,
  Home,
  LayoutDashboard,
  LogOut,
  Package,
  PhoneCall,
  ShieldCheck,
  Siren,
  UsersRound,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Brand } from '../Brand';
import { Avatar } from '../ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { cn, roleLabel } from '../../lib/format';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  section: string;
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard, section: 'Overview' },
  { to: '/app/incidents', label: 'Incidents', icon: Siren, section: 'Response' },
  { to: '/app/shelters', label: 'Shelters', icon: Home, section: 'Response' },
  { to: '/app/resources', label: 'Relief Supplies', icon: Package, section: 'Response' },
  { to: '/app/teams', label: 'Response Teams', icon: UsersRound, section: 'Response' },
  { to: '/app/preparedness', label: 'Preparedness', icon: GraduationCap, section: 'Readiness' },
];

function SidebarContent({ onCloseMobile }: { onCloseMobile?: () => void }) {
  const { user, logout } = useAuth();
  if (!user) return null;

  const sections = Array.from(new Set(NAV_ITEMS.map((item) => item.section)));

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-20 shrink-0 items-center justify-between px-5">
        <Brand />
        {onCloseMobile && (
          <button type="button" onClick={onCloseMobile} className="dr-icon-btn lg:hidden" aria-label="Close navigation">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
        {sections.map((section) => (
          <div key={section} className="mb-5">
            <p className="mb-2 px-3 text-[10px] font-extrabold uppercase tracking-[0.2em] text-slate-400">{section}</p>
            <div className="space-y-1">
              {NAV_ITEMS.filter((item) => item.section === section).map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={onCloseMobile}
                    className={({ isActive }) =>
                      cn(
                        'group relative flex items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-bold transition-all duration-200',
                        isActive
                          ? 'bg-gradient-to-r from-ocean-600 to-aqua-500 text-white shadow-glow-blue'
                          : 'text-slate-600 hover:bg-ocean-50/70 hover:text-ocean-800'
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          className={cn(
                            'h-[18px] w-[18px] shrink-0 transition',
                            isActive ? 'text-white' : 'text-slate-400 group-hover:text-ocean-600'
                          )}
                          strokeWidth={2.2}
                        />
                        <span>{item.label}</span>
                        {item.label === 'Incidents' && (
                          <span
                            className={cn(
                              'ml-auto inline-flex h-2 w-2 rounded-full',
                              isActive ? 'bg-white/90' : 'bg-rose-500'
                            )}
                          />
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 space-y-3 px-4 pb-4">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-900 via-ocean-900 to-aqua-800 p-4 text-white shadow-lg">
          <div className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-aqua-400/25 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-10 -left-6 h-24 w-24 rounded-full bg-ocean-400/25 blur-2xl" />
          <div className="relative">
            <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-aqua-200">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-aqua-300 opacity-70" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-aqua-300" />
              </span>
              24/7 Emergency Desk
            </div>
            <p className="mt-2.5 text-sm font-extrabold leading-snug">Need urgent help?</p>
            <p className="mt-1 text-xs leading-relaxed text-ocean-100/80">Our control room is on standby, day and night.</p>
            <a
              href="tel:112"
              className="mt-3.5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-3 py-2.5 text-xs font-extrabold text-navy-900 transition hover:bg-aqua-50 active:scale-[0.98]"
            >
              <PhoneCall className="h-3.5 w-3.5" /> Call 112
            </a>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-2.5">
          <Avatar name={user.name} size="sm" className="h-9 w-9 text-xs" />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-sm font-extrabold text-navy-900">{user.name}</p>
            <p className="truncate text-[11px] font-semibold text-slate-500">{roleLabel(user.role)}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="dr-icon-btn h-9 w-9 shrink-0 hover:bg-rose-50 hover:text-rose-600"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function Sidebar({ mobileOpen, onCloseMobile }: { mobileOpen: boolean; onCloseMobile: () => void }) {
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] border-r border-slate-200/70 bg-white lg:block">
        <SidebarContent />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-[90] lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={onCloseMobile}
            className="absolute inset-0 h-full w-full cursor-default bg-navy-950/55 backdrop-blur-sm animate-fade-in"
          />
          <aside className="relative h-full w-[286px] max-w-[86vw] shadow-2xl animate-slide-in-left">
            <SidebarContent onCloseMobile={onCloseMobile} />
          </aside>
        </div>
      )}
    </>
  );
}

export function MobileNav({ onOpenMore }: { onOpenMore: () => void }) {
  const items = [
    { to: '/app/dashboard', label: 'Home', icon: LayoutDashboard },
    { to: '/app/incidents', label: 'Incidents', icon: Siren },
    { to: '/app/shelters', label: 'Shelters', icon: Home },
    { to: '/app/resources', label: 'Supplies', icon: Package },
  ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/80 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_30px_-12px_rgba(15,35,75,0.18)] backdrop-blur-xl lg:hidden">
      <div className="mx-auto grid max-w-lg grid-cols-5 px-2 py-2">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-1 rounded-2xl px-2 py-1.5 text-[10px] font-bold transition',
                  isActive ? 'text-ocean-700' : 'text-slate-500'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      'flex h-9 w-12 items-center justify-center rounded-xl transition',
                      isActive ? 'bg-gradient-to-r from-ocean-600 to-aqua-500 text-white shadow-md' : 'bg-transparent'
                    )}
                  >
                    <Icon className="h-[18px] w-[18px]" strokeWidth={2.2} />
                  </span>
                  {item.label}
                </>
              )}
            </NavLink>
          );
        })}
        <button
          type="button"
          onClick={onOpenMore}
          className="flex flex-col items-center gap-1 rounded-2xl px-2 py-1.5 text-[10px] font-bold text-slate-500"
        >
          <span className="flex h-9 w-12 items-center justify-center">
            <ShieldCheck className="h-[18px] w-[18px]" strokeWidth={2.2} />
          </span>
          More
        </button>
      </div>
    </nav>
  );
}
