import { useEffect, useState, type FormEvent } from 'react';
import { Mail, MapPin, Phone, Save, UserRound } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Avatar, Spinner } from '../ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api, getErrorMessage } from '../../lib/api';
import { formatDate, roleLabel } from '../../lib/format';
import type { User } from '../../types';

export function ProfileModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, updateUser } = useAuth();
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && user) {
      setName(user.name);
      setPhone(user.phone || '');
      setLocation(user.location || '');
    }
  }, [open, user]);

  if (!user) return null;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (name.trim().length < 2) {
      toast('Please enter your full name.', 'error');
      return;
    }
    setSaving(true);
    try {
      const data = await api.patch<{ user: User }>('/auth/me', {
        name: name.trim(),
        phone: phone.trim(),
        location: location.trim(),
      });
      updateUser(data.user);
      toast('Profile updated successfully.');
      onClose();
    } catch (error) {
      toast(getErrorMessage(error), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={saving ? () => undefined : onClose}
      title="Profile settings"
      description="Keep your contact details current so coordinators can reach you during an emergency."
      headerIcon={<UserRound className="h-5 w-5" />}
      size="md"
    >
      <div className="mb-5 flex items-center gap-4 rounded-3xl bg-gradient-to-r from-ocean-50 via-white to-aqua-50 p-4">
        <Avatar name={user.name} size="lg" />
        <div className="min-w-0">
          <p className="truncate text-base font-extrabold text-navy-900">{user.name}</p>
          <p className="mt-0.5 text-xs font-bold text-ocean-700">{roleLabel(user.role)}</p>
          <p className="mt-1 text-[11px] font-medium text-slate-400">
            With Drillora since {formatDate(user.createdAt, { month: 'long', year: 'numeric' })}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="dr-label" htmlFor="profile-name">
            Full name
          </label>
          <input
            id="profile-name"
            className="dr-input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Your full name"
            maxLength={80}
            required
          />
        </div>

        <div>
          <label className="dr-label" htmlFor="profile-email">
            Email address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input id="profile-email" className="dr-input !pl-11" value={user.email} disabled />
          </div>
          <p className="mt-1.5 text-[11px] text-slate-400">Your sign-in email cannot be changed here.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="dr-label" htmlFor="profile-phone">
              Phone number
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="profile-phone"
                className="dr-input !pl-11"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="+91 98400 00000"
                maxLength={24}
              />
            </div>
          </div>
          <div>
            <label className="dr-label" htmlFor="profile-location">
              Area / city
            </label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="profile-location"
                className="dr-input !pl-11"
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                placeholder="Velachery, Chennai"
                maxLength={120}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <button type="button" className="dr-btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="dr-btn-primary" disabled={saving}>
            {saving ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />}
            Save changes
          </button>
        </div>
      </form>
    </Modal>
  );
}
