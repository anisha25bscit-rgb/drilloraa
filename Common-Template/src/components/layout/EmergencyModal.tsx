import { useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Flame, Home, LifeBuoy, PhoneCall, ShieldAlert, Siren } from 'lucide-react';
import { Modal } from '../ui/Modal';

const HELPLINES = [
  { number: '1078', label: 'Disaster Helpline', icon: LifeBuoy, tint: 'bg-ocean-50 text-ocean-700' },
  { number: '108', label: 'Ambulance', icon: ShieldAlert, tint: 'bg-aqua-50 text-aqua-700' },
  { number: '101', label: 'Fire & Rescue', icon: Flame, tint: 'bg-orange-50 text-orange-600' },
];

export function EmergencyModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();

  const go = (path: string) => {
    onClose();
    navigate(path);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Emergency SOS"
      description="Help is one tap away. Stay calm and choose the option that fits your situation."
      headerIcon={<Siren className="h-5 w-5 text-rose-500" />}
      size="md"
    >
      <a
        href="tel:112"
        className="group relative flex items-center gap-4 overflow-hidden rounded-3xl bg-gradient-to-r from-rose-500 via-red-500 to-orange-500 p-4 text-white shadow-[0_16px_35px_-16px_rgba(239,68,68,0.9)] transition hover:brightness-105 active:scale-[0.99]"
      >
        <span className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-white/15 blur-xl" />
        <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20">
          <PhoneCall className="h-6 w-6" />
        </span>
        <span className="relative flex-1">
          <span className="block text-[10px] font-extrabold uppercase tracking-[0.16em] text-rose-100">
            National emergency response
          </span>
          <span className="mt-0.5 block text-2xl font-extrabold leading-none">Call 112</span>
          <span className="mt-1.5 block text-xs font-semibold text-rose-50/90">Police · Fire · Ambulance</span>
        </span>
        <ArrowUpRight className="relative h-5 w-5 opacity-80 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </a>

      <div className="mt-3 grid grid-cols-3 gap-2.5">
        {HELPLINES.map((item) => {
          const Icon = item.icon;
          return (
            <a
              key={item.number}
              href={`tel:${item.number}`}
              className="rounded-2xl border border-slate-200 bg-white p-3 text-center transition hover:-translate-y-0.5 hover:border-ocean-200 hover:shadow-card"
            >
              <span className={`mx-auto flex h-8 w-8 items-center justify-center rounded-xl ${item.tint}`}>
                <Icon className="h-4 w-4" />
              </span>
              <span className="mt-2 block text-base font-extrabold text-navy-900">{item.number}</span>
              <span className="mt-0.5 block text-[11px] font-semibold leading-tight text-slate-500">{item.label}</span>
            </a>
          );
        })}
      </div>

      <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
        <button type="button" onClick={() => go('/app/incidents?new=1')} className="dr-btn-primary w-full">
          <Siren className="h-4 w-4" /> Report an emergency
        </button>
        <button type="button" onClick={() => go('/app/shelters')} className="dr-btn-secondary w-full">
          <Home className="h-4 w-4" /> Find a shelter <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      <p className="mt-4 rounded-2xl bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-500">
        If you are in immediate danger, call <span className="font-extrabold text-slate-700">112</span> first. Share your
        exact landmark and the number of people with you so responders can reach you faster.
      </p>
    </Modal>
  );
}
