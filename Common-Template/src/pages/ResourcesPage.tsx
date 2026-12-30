import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Boxes,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Droplets,
  HeartPulse,
  Home,
  LifeBuoy,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Trash2,
  TrendingDown,
  Utensils,
  X,
  type LucideIcon,
} from 'lucide-react';
import { api, getErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { RequestStatus, Resource, ResourceCategory, ResourceRequest } from '../types';
import {
  cn,
  formatNumber,
  getResourceStatus,
  isManagerRole,
  timeAgo,
} from '../lib/format';
import { RequestStatusBadge } from '../components/domain/Badges';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { EmptyState, ErrorState, PageHeader, ProgressBar, Skeleton, Spinner } from '../components/ui/Primitives';

const CATEGORIES: ResourceCategory[] = ['Food', 'Water', 'Medical', 'Shelter', 'Rescue', 'Sanitation'];
const REQUEST_STATUSES: RequestStatus[] = ['Pending', 'Approved', 'Rejected', 'Cancelled'];

const CATEGORY_META: Record<ResourceCategory, { icon: LucideIcon; tile: string; chip: string }> = {
  Food: { icon: Utensils, tile: 'bg-amber-50 text-amber-600', chip: 'bg-amber-50 text-amber-700' },
  Water: { icon: Droplets, tile: 'bg-ocean-50 text-ocean-600', chip: 'bg-ocean-50 text-ocean-700' },
  Medical: { icon: HeartPulse, tile: 'bg-rose-50 text-rose-600', chip: 'bg-rose-50 text-rose-700' },
  Shelter: { icon: Home, tile: 'bg-violet-50 text-violet-600', chip: 'bg-violet-50 text-violet-700' },
  Rescue: { icon: LifeBuoy, tile: 'bg-aqua-50 text-aqua-700', chip: 'bg-aqua-50 text-aqua-700' },
  Sanitation: { icon: Sparkles, tile: 'bg-teal-50 text-teal-700', chip: 'bg-teal-50 text-teal-700' },
};

interface ResourceForm {
  name: string;
  category: ResourceCategory;
  quantity: string;
  unit: string;
  zone: string;
  minThreshold: string;
}

const EMPTY_RESOURCE_FORM: ResourceForm = {
  name: '',
  category: 'Food',
  quantity: '0',
  unit: 'units',
  zone: 'Central Depot, Guindy',
  minThreshold: '0',
};

export function ResourcesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const isManager = isManagerRole(user?.role);

  const [tab, setTab] = useState<'inventory' | 'requests'>('inventory');
  const [resources, setResources] = useState<Resource[]>([]);
  const [requests, setRequests] = useState<ResourceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | ResourceCategory>('All');
  const [stockFilter, setStockFilter] = useState<'All' | 'Low' | 'Out'>('All');

  const [requestQuery, setRequestQuery] = useState('');
  const [requestStatus, setRequestStatus] = useState<'All' | RequestStatus>('All');

  const [requestTarget, setRequestTarget] = useState<Resource | null>(null);
  const [requestQty, setRequestQty] = useState('1');
  const [requestNote, setRequestNote] = useState('');
  const [requestError, setRequestError] = useState<string | null>(null);
  const [requesting, setRequesting] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Resource | null>(null);
  const [form, setForm] = useState<ResourceForm>(EMPTY_RESOURCE_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Resource | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true);
    else setLoading(true);
    setError(null);
    setActionError(null);
    try {
      const [resourceData, requestData] = await Promise.all([
        api.get<{ resources: Resource[] }>('/resources'),
        api.get<{ requests: ResourceRequest[] }>('/resource-requests'),
      ]);
      setResources(resourceData.resources);
      setRequests(requestData.requests);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const stats = useMemo(() => {
    const low = resources.filter((item) => item.quantity > 0 && item.quantity <= item.minThreshold).length;
    const out = resources.filter((item) => item.quantity <= 0).length;
    const pending = requests.filter((item) => item.status === 'Pending').length;
    const approved = requests.filter((item) => item.status === 'Approved').length;
    return { total: resources.length, low, out, pending, approved, healthy: resources.length - low - out };
  }, [resources, requests]);

  const filteredResources = useMemo(() => {
    const q = query.trim().toLowerCase();
    return resources.filter((resource) => {
      if (category !== 'All' && resource.category !== category) return false;
      if (stockFilter === 'Low' && !(resource.quantity > 0 && resource.quantity <= resource.minThreshold)) return false;
      if (stockFilter === 'Out' && resource.quantity > 0) return false;
      if (!q) return true;
      return [resource.name, resource.category, resource.unit, resource.zone, resource.updatedBy || '']
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [resources, query, category, stockFilter]);

  const filteredRequests = useMemo(() => {
    const q = requestQuery.trim().toLowerCase();
    return requests.filter((request) => {
      if (requestStatus !== 'All' && request.status !== requestStatus) return false;
      if (!q) return true;
      return [
        request.resource.name,
        request.resource.category,
        request.resource.zone,
        request.requestedBy.name,
        request.requestedBy.email,
        request.note,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [requests, requestQuery, requestStatus]);

  const inventoryHasFilters = query.trim() !== '' || category !== 'All' || stockFilter !== 'All';
  const requestsHasFilters = requestQuery.trim() !== '' || requestStatus !== 'All';

  const openRequestModal = (resource: Resource) => {
    setRequestTarget(resource);
    setRequestQty('1');
    setRequestNote('');
    setRequestError(null);
  };

  const closeRequestModal = () => {
    if (requesting) return;
    setRequestTarget(null);
    setRequestError(null);
  };

  const handleRequest = async (event: FormEvent) => {
    event.preventDefault();
    if (!requestTarget) return;
    const qty = Math.round(Number(requestQty));
    if (!Number.isFinite(qty) || qty < 1) return setRequestError('Request at least one unit.');
    if (qty > requestTarget.quantity) {
      return setRequestError(`Only ${formatNumber(requestTarget.quantity)} ${requestTarget.unit} available in stock.`);
    }

    setRequesting(true);
    setRequestError(null);
    try {
      const data = await api.post<{ request: ResourceRequest }>(`/resources/${requestTarget.id}/requests`, {
        quantity: qty,
        note: requestNote.trim(),
      });
      setRequests((prev) => [data.request, ...prev]);
      toast(`Request sent for ${qty} ${requestTarget.unit} of ${requestTarget.name}.`);
      setRequestTarget(null);
    } catch (err) {
      setRequestError(getErrorMessage(err));
    } finally {
      setRequesting(false);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_RESOURCE_FORM);
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (resource: Resource) => {
    setEditing(resource);
    setForm({
      name: resource.name,
      category: resource.category,
      quantity: String(resource.quantity),
      unit: resource.unit,
      zone: resource.zone,
      minThreshold: String(resource.minThreshold),
    });
    setFormError(null);
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
    setFormError(null);
  };

  const updateField = <K extends keyof ResourceForm>(key: K, value: ResourceForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSaveResource = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const quantity = Math.round(Number(form.quantity));
    const minThreshold = Math.max(0, Math.round(Number(form.minThreshold)));
    if (form.name.trim().length < 2) return setFormError('Please enter a resource name.');
    if (!Number.isFinite(quantity) || quantity < 0) return setFormError('Quantity cannot be negative.');
    if (!Number.isFinite(minThreshold)) return setFormError('Enter a valid minimum threshold.');
    if (form.unit.trim().length < 1) return setFormError('Please add a unit (for example litres, kits or packs).');

    const payload = {
      name: form.name.trim(),
      category: form.category,
      quantity,
      unit: form.unit.trim(),
      zone: form.zone.trim() || 'Central Depot',
      minThreshold,
    };

    setSaving(true);
    try {
      if (editing) {
        const data = await api.patch<{ resource: Resource }>(`/resources/${editing.id}`, payload);
        setResources((prev) => prev.map((item) => (item.id === editing.id ? data.resource : item)));
        toast(`${data.resource.name} stock updated.`);
      } else {
        const data = await api.post<{ resource: Resource }>('/resources', payload);
        setResources((prev) => [...prev, data.resource].sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name)));
        toast(`${data.resource.name} added to relief inventory.`);
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteResource = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/resources/${deleteTarget.id}`);
      setResources((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setRequests((prev) =>
        prev.map((request) =>
          request.resource.id === deleteTarget.id && request.status === 'Pending'
            ? { ...request, status: 'Rejected', reviewedByName: 'Stock item removed' }
            : request
        )
      );
      toast('Resource removed from relief inventory.');
      setDeleteTarget(null);
    } catch (err) {
      toast(getErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleReview = async (request: ResourceRequest, status: 'Approved' | 'Rejected' | 'Cancelled') => {
    setReviewingId(request.id);
    setActionError(null);
    try {
      const data = await api.patch<{ request: ResourceRequest }>(`/resource-requests/${request.id}`, { status });
      setRequests((prev) => prev.map((item) => (item.id === request.id ? data.request : item)));
      if (status === 'Approved') {
        setResources((prev) =>
          prev.map((item) =>
            item.id === request.resource.id
              ? {
                  ...item,
                  quantity: Math.max(0, item.quantity - request.quantity),
                  updatedBy: user?.name || item.updatedBy,
                }
              : item
          )
        );
        toast(`Request approved. Stock updated for ${request.resource.name}.`);
      } else if (status === 'Rejected') {
        toast('Request declined.', 'info');
      } else {
        toast('Request cancelled.');
      }
    } catch (err) {
      const message = getErrorMessage(err);
      setActionError(message);
      toast(message, 'error');
    } finally {
      setReviewingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Relief logistics"
        title="Relief supplies"
        subtitle="Track emergency stock levels, request essential supplies for your community and approve relief requests."
        actions={
          <>
            <button
              type="button"
              onClick={() => void load(true)}
              className="dr-btn-secondary !px-3.5"
              disabled={refreshing}
              aria-label="Refresh supplies"
            >
              <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            {isManager && (
              <button type="button" onClick={openCreate} className="dr-btn-primary">
                <Plus className="h-4 w-4" /> Add stock
              </button>
            )}
          </>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Stock items tracked" value={stats.total} hint={`${stats.healthy} at healthy levels`} icon={Boxes} tile="bg-ocean-50 text-ocean-600" />
        <StatTile label="Needs replenishment" value={stats.low + stats.out} hint={`${stats.low} low · ${stats.out} out of stock`} icon={TrendingDown} tile="bg-amber-50 text-amber-600" />
        <StatTile label="Pending requests" value={stats.pending} hint={isManager ? 'Waiting for your review' : 'Awaiting coordinator review'} icon={Clock} tile="bg-rose-50 text-rose-600" />
        <StatTile label="Requests fulfilled" value={stats.approved} hint="Approved and dispatched" icon={CheckCircle2} tile="bg-aqua-50 text-aqua-700" />
      </section>

      <div className="flex flex-col gap-3 rounded-3xl border border-slate-200/70 bg-white p-2 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-2 gap-1 sm:flex">
          <button
            type="button"
            onClick={() => setTab('inventory')}
            className={cn(
              'inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold transition',
              tab === 'inventory' ? 'bg-gradient-to-r from-ocean-600 to-aqua-500 text-white shadow-glow-blue' : 'text-slate-600 hover:bg-slate-50'
            )}
          >
            <Package className="h-4 w-4" /> Inventory
            <span className={cn('rounded-full px-1.5 py-0.5 text-[10px] font-extrabold', tab === 'inventory' ? 'bg-white/20' : 'bg-slate-100 text-slate-500')}>
              {resources.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setTab('requests')}
            className={cn(
              'inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold transition',
              tab === 'requests' ? 'bg-gradient-to-r from-ocean-600 to-aqua-500 text-white shadow-glow-blue' : 'text-slate-600 hover:bg-slate-50'
            )}
          >
            <ClipboardList className="h-4 w-4" /> Requests
            {stats.pending > 0 && (
              <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-950">{stats.pending}</span>
            )}
          </button>
        </div>
        <p className="hidden px-3 text-xs font-medium text-slate-400 sm:block">
          {isManager ? 'You can manage stock and approve or decline relief requests.' : 'Request supplies and follow the status of your requests.'}
        </p>
      </div>

      {actionError && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 animate-fade-in">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="flex-1">{actionError}</span>
          <button type="button" onClick={() => setActionError(null)} aria-label="Dismiss error">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="dr-card p-5">
              <div className="flex items-center gap-3">
                <Skeleton className="h-12 w-12 rounded-2xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </div>
              <Skeleton className="mt-5 h-8 w-28" />
              <Skeleton className="mt-3 h-2 w-full" />
              <Skeleton className="mt-5 h-10 w-full" />
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : tab === 'inventory' ? (
        <>
          <section className="dr-card p-4 sm:p-5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="dr-input !pl-11"
                placeholder="Search supplies by name, zone or category…"
                aria-label="Search inventory"
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {(['All', ...CATEGORIES] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCategory(item)}
                  className={cn('dr-chip !px-3 !py-1.5 !text-[11px]', category === item && 'dr-chip-active')}
                >
                  {item === 'All' ? 'All categories' : item}
                </button>
              ))}
              <span className="mx-1 hidden h-5 w-px bg-slate-200 sm:block" />
              {(
                [
                  { key: 'All', label: 'All stock' },
                  { key: 'Low', label: 'Low stock' },
                  { key: 'Out', label: 'Out of stock' },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setStockFilter(item.key)}
                  className={cn(
                    'rounded-full px-3 py-1.5 text-[11px] font-bold transition',
                    stockFilter === item.key
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-slate-50 text-slate-500 hover:bg-slate-100'
                  )}
                >
                  {item.label}
                </button>
              ))}
              {inventoryHasFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setCategory('All');
                    setStockFilter('All');
                  }}
                  className="dr-btn-ghost !py-1.5 !text-[11px]"
                >
                  <X className="h-3.5 w-3.5" /> Clear
                </button>
              )}
            </div>
          </section>

          {filteredResources.length === 0 ? (
            <div className="dr-card">
              <EmptyState
                variant="search"
                title={inventoryHasFilters ? 'No supplies match these filters' : 'No relief supplies yet'}
                description={
                  inventoryHasFilters
                    ? 'Try a different category or clear the stock filter.'
                    : 'Add relief stock so coordinators can start fulfilling community requests.'
                }
                action={
                  inventoryHasFilters ? (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        setCategory('All');
                        setStockFilter('All');
                      }}
                      className="dr-btn-secondary"
                    >
                      Clear all filters
                    </button>
                  ) : isManager ? (
                    <button type="button" onClick={openCreate} className="dr-btn-primary">
                      <Plus className="h-4 w-4" /> Add stock
                    </button>
                  ) : undefined
                }
              />
            </div>
          ) : (
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredResources.map((resource, index) => {
                const status = getResourceStatus(resource);
                const meta = CATEGORY_META[resource.category] || CATEGORY_META.Food;
                const Icon = meta.icon;
                const target = Math.max(resource.minThreshold * 2, 1);
                const percent = Math.min(100, Math.round((resource.quantity / target) * 100));
                return (
                  <article
                    key={resource.id}
                    className="dr-card dr-card-hover flex min-w-0 flex-col p-5 animate-fade-up"
                    style={{ animationDelay: `${Math.min(index, 8) * 0.04}s` }}
                  >
                    <div className="flex items-start gap-3.5">
                      <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl', meta.tile)}>
                        <Icon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={cn('dr-badge', meta.chip)}>{resource.category}</span>
                          <span className={cn('dr-badge', status.badge)}>{status.label}</span>
                        </div>
                        <h3 className="mt-2 text-[15px] font-extrabold leading-snug text-navy-900">{resource.name}</h3>
                        <p className="mt-1 text-xs font-medium text-slate-500">{resource.zone}</p>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="flex items-end justify-between gap-3">
                        <p className="text-[28px] font-extrabold leading-none tracking-tight text-navy-900">
                          {formatNumber(resource.quantity)}
                          <span className="ml-1.5 text-xs font-bold text-slate-400">{resource.unit}</span>
                        </p>
                        <span className="text-[11px] font-bold text-slate-400">
                          Min {formatNumber(resource.minThreshold)} {resource.unit}
                        </span>
                      </div>
                      <ProgressBar value={percent} barClassName={status.bar} className="mt-3 h-2" />
                      <p className="mt-2 text-[11px] font-medium text-slate-400">
                        Stock health {percent}% of the 2× safety target
                      </p>
                    </div>

                    <div className="mt-4 flex flex-1 flex-col justify-end">
                      <div className="mb-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] font-medium text-slate-400">
                        <span>{resource.updatedBy ? `Updated by ${resource.updatedBy}` : 'Stock record'}</span>
                        <span>{timeAgo(resource.updatedAt)}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openRequestModal(resource)}
                          disabled={resource.quantity <= 0}
                          className="dr-btn-primary !flex-1 !px-3 !py-2.5 !text-xs"
                        >
                          <Send className="h-3.5 w-3.5" /> Request supplies
                        </button>
                        {isManager && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEdit(resource)}
                              className="dr-icon-btn border border-slate-200"
                              aria-label={`Edit ${resource.name}`}
                              title="Edit stock"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(resource)}
                              className="dr-icon-btn border border-slate-200 hover:bg-rose-50 hover:text-rose-600"
                              aria-label={`Delete ${resource.name}`}
                              title="Delete stock item"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>
          )}
        </>
      ) : (
        <>
          <section className="dr-card p-4 sm:p-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={requestQuery}
                  onChange={(event) => setRequestQuery(event.target.value)}
                  className="dr-input !pl-11"
                  placeholder="Search requests by item, requester or note…"
                  aria-label="Search requests"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(['All', ...REQUEST_STATUSES] as const).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setRequestStatus(item)}
                    className={cn('dr-chip !px-3 !py-1.5 !text-[11px]', requestStatus === item && 'dr-chip-active')}
                  >
                    {item}
                  </button>
                ))}
                {requestsHasFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setRequestQuery('');
                      setRequestStatus('All');
                    }}
                    className="dr-btn-ghost !py-1.5 !text-[11px]"
                  >
                    <X className="h-3.5 w-3.5" /> Clear
                  </button>
                )}
              </div>
            </div>
          </section>

          {filteredRequests.length === 0 ? (
            <div className="dr-card">
              <EmptyState
                variant="search"
                title={requestsHasFilters ? 'No requests match these filters' : 'No relief requests yet'}
                description={
                  requestsHasFilters
                    ? 'Try another status or clear the search to see every request.'
                    : isManager
                    ? 'Community requests for food, water and medical supplies will appear here.'
                    : 'Browse the inventory and request the supplies your family or neighbourhood needs.'
                }
                action={
                  requestsHasFilters ? (
                    <button
                      type="button"
                      onClick={() => {
                        setRequestQuery('');
                        setRequestStatus('All');
                      }}
                      className="dr-btn-secondary"
                    >
                      Clear all filters
                    </button>
                  ) : (
                    <button type="button" onClick={() => setTab('inventory')} className="dr-btn-primary">
                      <Package className="h-4 w-4" /> Browse inventory
                    </button>
                  )
                }
              />
            </div>
          ) : (
            <section className="space-y-3">
              {filteredRequests.map((request, index) => {
                const meta = CATEGORY_META[request.resource.category] || CATEGORY_META.Food;
                const Icon = meta.icon;
                const isMine = request.requestedBy.id === user?.id;
                const busy = reviewingId === request.id;
                return (
                  <article
                    key={request.id}
                    className="dr-card p-4 animate-fade-up sm:p-5"
                    style={{ animationDelay: `${Math.min(index, 8) * 0.04}s` }}
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="flex min-w-0 flex-1 items-start gap-3.5">
                        <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl', meta.tile)}>
                          <Icon className="h-5 w-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <RequestStatusBadge status={request.status} />
                            <span className="text-[11px] font-bold text-slate-400">{timeAgo(request.createdAt)}</span>
                            {isMine && (
                              <span className="rounded-full bg-ocean-50 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-ocean-700">
                                Your request
                              </span>
                            )}
                          </div>
                          <h3 className="mt-2 text-[15px] font-extrabold leading-snug text-navy-900">
                            {formatNumber(request.quantity)} {request.resource.unit} of {request.resource.name}
                          </h3>
                          <p className="mt-1 text-xs font-semibold text-slate-500">
                            {request.requestedBy.name} · {request.requestedBy.email} · {request.resource.zone}
                          </p>
                          {request.note && (
                            <p className="mt-2.5 rounded-2xl bg-slate-50 px-3.5 py-2.5 text-[13px] leading-relaxed text-slate-600">
                              “{request.note}”
                            </p>
                          )}
                          {request.reviewedByName && (
                            <p className="mt-2 text-[11px] font-semibold text-slate-400">
                              {request.status === 'Approved' ? 'Approved' : request.status === 'Rejected' ? 'Reviewed' : 'Handled'} by {request.reviewedByName}
                            </p>
                          )}
                        </div>
                      </div>

                      {request.status === 'Pending' && (isManager || isMine) && (
                        <div className="flex shrink-0 flex-wrap items-center gap-2 lg:justify-end">
                          {isManager && (
                            <>
                              <button
                                type="button"
                                onClick={() => void handleReview(request, 'Approved')}
                                disabled={busy}
                                className="dr-btn-primary !px-3.5 !py-2.5 !text-xs"
                              >
                                {busy ? <Spinner className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />} Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleReview(request, 'Rejected')}
                                disabled={busy}
                                className="dr-btn-secondary !px-3.5 !py-2.5 !text-xs !text-rose-600 hover:!bg-rose-50"
                              >
                                <X className="h-3.5 w-3.5" /> Decline
                              </button>
                            </>
                          )}
                          {!isManager && isMine && (
                            <button
                              type="button"
                              onClick={() => void handleReview(request, 'Cancelled')}
                              disabled={busy}
                              className="dr-btn-secondary !px-3.5 !py-2.5 !text-xs"
                            >
                              {busy ? <Spinner className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />} Cancel request
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </section>
          )}
        </>
      )}

      <Modal
        open={Boolean(requestTarget)}
        onClose={closeRequestModal}
        title={requestTarget ? `Request ${requestTarget.name}` : 'Request supplies'}
        description="Tell coordinators how much you need and where it should be delivered. Requests are reviewed before stock is released."
        headerIcon={<Send className="h-5 w-5" />}
        size="sm"
      >
        {requestTarget && (
          <form onSubmit={handleRequest} className="space-y-4">
            {requestError && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 animate-fade-in">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{requestError}</span>
              </div>
            )}

            <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 text-sm">
              <p className="font-extrabold text-navy-900">{requestTarget.name}</p>
              <p className="mt-1 text-xs text-slate-500">
                {requestTarget.category} · {requestTarget.zone}
              </p>
              <div className="mt-3 flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Available in stock</span>
                <span className="font-extrabold text-aqua-700">
                  {formatNumber(requestTarget.quantity)} {requestTarget.unit}
                </span>
              </div>
            </div>

            <div>
              <label className="dr-label" htmlFor="request-quantity">
                Quantity ({requestTarget.unit})
              </label>
              <input
                id="request-quantity"
                type="number"
                min={1}
                max={requestTarget.quantity}
                value={requestQty}
                onChange={(event) => setRequestQty(event.target.value)}
                className="dr-input"
              />
            </div>

            <div>
              <label className="dr-label" htmlFor="request-note">
                Note for coordinators <span className="font-medium normal-case tracking-normal text-slate-400">(optional)</span>
              </label>
              <textarea
                id="request-note"
                className="dr-input min-h-[92px] resize-y"
                value={requestNote}
                onChange={(event) => setRequestNote(event.target.value)}
                placeholder="Where it is needed, how many people it supports, nearest landmark…"
                maxLength={400}
              />
            </div>

            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
              <button type="button" onClick={closeRequestModal} className="dr-btn-secondary" disabled={requesting}>
                Cancel
              </button>
              <button type="submit" className="dr-btn-primary" disabled={requesting}>
                {requesting ? <Spinner className="h-4 w-4" /> : <Send className="h-4 w-4" />}
                {requesting ? 'Sending request…' : 'Send request'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={formOpen}
        onClose={closeForm}
        title={editing ? `Edit ${editing.name}` : 'Add relief stock'}
        description="Keep quantities accurate so requests can be approved without delays."
        headerIcon={<Package className="h-5 w-5" />}
        size="md"
      >
        <form onSubmit={handleSaveResource} className="space-y-4" noValidate>
          {formError && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 animate-fade-in">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="dr-label" htmlFor="resource-name">
                Item name
              </label>
              <input
                id="resource-name"
                className="dr-input"
                value={form.name}
                onChange={(event) => updateField('name', event.target.value)}
                placeholder="e.g. Emergency Food Kits"
                maxLength={120}
              />
            </div>
            <div>
              <label className="dr-label" htmlFor="resource-category">
                Category
              </label>
              <select
                id="resource-category"
                className="dr-input"
                value={form.category}
                onChange={(event) => updateField('category', event.target.value as ResourceCategory)}
              >
                {CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="dr-label" htmlFor="resource-quantity">
                Quantity
              </label>
              <input
                id="resource-quantity"
                type="number"
                min={0}
                className="dr-input"
                value={form.quantity}
                onChange={(event) => updateField('quantity', event.target.value)}
              />
            </div>
            <div>
              <label className="dr-label" htmlFor="resource-unit">
                Unit
              </label>
              <input
                id="resource-unit"
                className="dr-input"
                value={form.unit}
                onChange={(event) => updateField('unit', event.target.value)}
                placeholder="litres, kits, packs"
                maxLength={24}
              />
            </div>
            <div>
              <label className="dr-label" htmlFor="resource-threshold">
                Low-stock alert at
              </label>
              <input
                id="resource-threshold"
                type="number"
                min={0}
                className="dr-input"
                value={form.minThreshold}
                onChange={(event) => updateField('minThreshold', event.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="dr-label" htmlFor="resource-zone">
              Storage location / zone
            </label>
            <input
              id="resource-zone"
              className="dr-input"
              value={form.zone}
              onChange={(event) => updateField('zone', event.target.value)}
              placeholder="Central Depot, Guindy"
              maxLength={80}
            />
          </div>

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={closeForm} className="dr-btn-secondary" disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="dr-btn-primary" disabled={saving}>
              {saving ? <Spinner className="h-4 w-4" /> : <Check className="h-4 w-4" />}
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Add stock'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove this stock item?"
        message={
          deleteTarget
            ? `"${deleteTarget.name}" will be removed from relief inventory and any pending requests for it will be declined.`
            : ''
        }
        confirmLabel="Remove stock item"
        loading={deleting}
        onConfirm={() => void handleDeleteResource()}
        onClose={() => (deleting ? undefined : setDeleteTarget(null))}
      />
    </div>
  );
}

function StatTile({
  label,
  value,
  hint,
  icon: Icon,
  tile,
}: {
  label: string;
  value: number;
  hint: string;
  icon: LucideIcon;
  tile: string;
}) {
  return (
    <div className="dr-card flex items-center gap-4 p-5 animate-fade-up">
      <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl', tile)}>
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="text-2xl font-extrabold leading-none tracking-tight text-navy-900">{value}</p>
        <p className="mt-1.5 text-[13px] font-bold text-slate-700">{label}</p>
        <p className="mt-0.5 truncate text-[11px] font-medium text-slate-400">{hint}</p>
      </div>
    </div>
  );
}
