import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FastForward,
  Flag,
  Menu,
  ReceiptText,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import {
  AREA_LABELS,
  AreaKey,
  CurrencyCode,
  formatMoney,
  INITIAL_COMPLAINTS,
  PlatformComplaint,
  Reservation,
  SurplusMeal,
  VendorApplication,
  VendorAssignedConfig,
} from '../data/surplusMeals';

export type AdminTab =
  | 'overview'
  | 'users'
  | 'vendors'
  | 'listings'
  | 'reservations'
  | 'reports'
  | 'settings';

interface AdminDashboardPageProps {
  meals: SurplusMeal[];
  reservations: Reservation[];
  applications: VendorApplication[];
  currency?: CurrencyCode;
  initialTab?: AdminTab;
  initialFocusAppId?: string | null;
  onUpdateApplication: (id: string, patch: Partial<VendorApplication>) => void;
  onActivateVendorAsPartner?: (app: VendorApplication) => void;
  onRemoveMeal: (mealId: string) => void;
  onBackToLanding: () => void;
  onOpenPartnerPortal: () => void;
}

const SAMPLE_USERS = [
  { id: 'u1', name: 'Amina Tariq', campus: 'University Gate Road', mealsSaved: 12, status: 'Active' },
  { id: 'u2', name: 'Bilal Ahmed', campus: 'North Campus Gate', mealsSaved: 9, status: 'Active' },
  { id: 'u3', name: 'Zainab Khan', campus: 'Gulberg Main Boulevard', mealsSaved: 17, status: 'Active' },
  { id: 'u4', name: 'Hamza Raza', campus: 'Hostel Block B', mealsSaved: 4, status: '24h Cooldown' },
];

const COORDINATOR_OPTIONS = [
  'Self (Primary Admin)',
  'Campus Ops · Sara N.',
  'City Center Ops · Omar K.',
  'Market Zone Ops · Farhan R.',
];

const DISCOUNT_POLICY_OPTIONS = [
  '50–70% Standard Surplus',
  'Student Budget Cap (≤ 220 PKR)',
  '50% + Mandatory Free Last-15m',
];

function buildDraftConfig(app: VendorApplication): VendorAssignedConfig {
  if (app.assignedConfig) {
    return {
      ...app.assignedConfig,
      checklist: { ...app.assignedConfig.checklist },
    };
  }
  const derivedArea: AreaKey =
    app.areaKey ||
    (app.zone.toLowerCase().includes('campus') ||
    app.zone.toLowerCase().includes('hostel') ||
    app.zone.toLowerCase().includes('university')
      ? 'campus'
      : app.zone.toLowerCase().includes('market') ||
        app.zone.toLowerCase().includes('gulberg') ||
        app.zone.toLowerCase().includes('bakery')
      ? 'market'
      : 'central');

  const reqs = app.requestedRequirements || [];
  return {
    assignedHandler: 'Self (Primary Admin)',
    assignedZone: app.zone,
    areaKey: derivedArea,
    discountPolicy: reqs.some((r) => r.includes('Free'))
      ? '50% + Mandatory Free Last-15m'
      : DISCOUNT_POLICY_OPTIONS[0],
    pickupWindowAssigned: app.closingTime
      ? `8:30 PM – ${app.closingTime}`
      : '8:30 PM – 9:30 PM',
    maxDailyBatches: 20,
    checklist: {
      fssaiVerified: app.docStatus === 'FSSAI Verified',
      pinKitIssued: true,
      freeDonationEnabled: reqs.some((r) => r.includes('Free')),
      mapPinActive: true,
    },
    adminInstructions: 'Pack surplus portions 30 mins before closing and verify 4-digit PIN at counter.',
  };
}

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  meals,
  reservations,
  applications,
  currency = 'PKR',
  initialTab = 'overview',
  initialFocusAppId = null,
  onUpdateApplication,
  onActivateVendorAsPartner,
  onRemoveMeal,
  onBackToLanding,
  onOpenPartnerPortal,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [selectedAppId, setSelectedAppId] = useState<string | null>(initialFocusAppId);
  const [draftConfig, setDraftConfig] = useState<VendorAssignedConfig | null>(() => {
    if (!initialFocusAppId) return null;
    const found = applications.find((a) => a.id === initialFocusAppId);
    return found ? buildDraftConfig(found) : null;
  });

  const [complaints, setComplaints] = useState<PlatformComplaint[]>(INITIAL_COMPLAINTS);
  const [activeComplaintId, setActiveComplaintId] = useState<string | null>(null);
  const [cooldownEnabled, setCooldownEnabled] = useState(true);
  const [autoDonateMins, setAutoDonateMins] = useState('15');
  const [toastMsg, setToastMsg] = useState('');

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (initialFocusAppId) {
      const target = applications.find((a) => a.id === initialFocusAppId);
      if (target) {
        setSelectedAppId(target.id);
        setDraftConfig(buildDraftConfig(target));
        setActiveTab('vendors');
      }
    }
  }, [initialFocusAppId, applications]);

  const pendingApplications = useMemo(
    () => applications.filter((a) => a.decision === 'pending' || a.decision === 'doc_requested'),
    [applications]
  );

  const openComplaints = useMemo(
    () => complaints.filter((c) => c.status === 'open'),
    [complaints]
  );

  const selectedApp = useMemo(
    () => applications.find((a) => a.id === selectedAppId) || null,
    [applications, selectedAppId]
  );

  const openAssignPanel = (app: VendorApplication) => {
    setSelectedAppId(app.id);
    setDraftConfig(buildDraftConfig(app));
  };

  const handleSaveAssignmentAndApprove = (approveNow: boolean) => {
    if (!selectedApp || !draftConfig) return;
    const savedConfig: VendorAssignedConfig = {
      ...draftConfig,
      assignedAt: 'Just now',
    };
    const nextDocStatus: VendorApplication['docStatus'] = draftConfig.checklist.fssaiVerified
      ? 'FSSAI Verified'
      : selectedApp.docStatus;

    onUpdateApplication(selectedApp.id, {
      zone: draftConfig.assignedZone.trim() || selectedApp.zone,
      areaKey: draftConfig.areaKey,
      docStatus: nextDocStatus,
      decision: approveNow ? 'approved' : selectedApp.decision,
      assignedConfig: savedConfig,
    });

    setToastMsg(
      approveNow
        ? `${selectedApp.partnerName} assigned to ${savedConfig.assignedHandler} and approved for Partner Portal.`
        : `Saved setup requirements for ${selectedApp.partnerName}.`
    );
  };

  const handleDecision = (id: string, decision: VendorApplication['decision']) => {
    const target = applications.find((a) => a.id === id);
    if (!target) return;
    const nextDocStatus: VendorApplication['docStatus'] =
      decision === 'doc_requested'
        ? 'Doc Requested'
        : decision === 'approved'
        ? 'FSSAI Verified'
        : target.docStatus;

    const ensuredConfig =
      decision === 'approved' && !target.assignedConfig
        ? { ...buildDraftConfig(target), assignedAt: 'Just now' }
        : target.assignedConfig;

    onUpdateApplication(id, {
      decision,
      docStatus: nextDocStatus,
      assignedConfig: ensuredConfig,
    });

    const label =
      decision === 'approved'
        ? 'approved with default assignment'
        : decision === 'rejected'
        ? 'marked rejected'
        : 'sent a document verification request';
    setToastMsg(`${target.partnerName} ${label}.`);
  };

  const handleResolveComplaint = (id: string) => {
    setComplaints((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status: 'resolved' } : c))
    );
    setActiveComplaintId(null);
    setToastMsg('Complaint ticket resolved and vendor notified.');
  };

  const handleExportCsv = () => {
    const rows = [
      ['Type', 'Name', 'Zone/Vendor', 'Status', 'Coordinator', 'Detail'],
      ...applications.map((a) => [
        'VendorApplication',
        a.partnerName,
        a.zone,
        a.decision,
        a.assignedConfig?.assignedHandler || 'Unassigned',
        `${a.docStatus} | ${a.contactName || ''} ${a.phone || ''} | ${
          a.assignedConfig?.discountPolicy || 'Pending policy'
        }`,
      ]),
      ...complaints.map((c) => [
        'Complaint',
        c.code,
        c.vendorName,
        c.status,
        'Admin Triage',
        c.title,
      ]),
      ...meals.map((m) => [
        'SurplusListing',
        m.dishName,
        m.vendorName,
        m.platesLeft > 0 ? 'Active' : 'SoldOut',
        'Live Feed',
        `${formatMoney(m.replatePrice, currency)} (${m.platesLeft} left)`,
      ]),
    ];

    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'replate_daily_audit.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setToastMsg('Downloaded replate_daily_audit.csv');
  };

  const navItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    badgeTone?: 'blue' | 'coral';
  }> = [
    { id: 'overview', label: 'Admin Overview', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'users', label: 'User Management', icon: <Users className="h-4 w-4" /> },
    {
      id: 'vendors',
      label: 'Vendor Approvals',
      icon: <ShieldCheck className="h-4 w-4" />,
      badge: pendingApplications.length,
      badgeTone: 'blue',
    },
    { id: 'listings', label: 'Food Listings', icon: <Utensils className="h-4 w-4" /> },
    { id: 'reservations', label: 'Reservations', icon: <ReceiptText className="h-4 w-4" /> },
    {
      id: 'reports',
      label: 'Reports',
      icon: <Flag className="h-4 w-4" />,
      badge: openComplaints.length,
      badgeTone: 'coral',
    },
    { id: 'settings', label: 'Admin Settings', icon: <Settings className="h-4 w-4" /> },
  ];

  const renderSidebar = () => (
    <div className="flex h-full flex-col justify-between gap-6 p-6">
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="flex items-center gap-2 text-left"
          >
            <span className="font-archivo text-xl tracking-tight text-[#214B38]">replate</span>
            <span className="rounded-full border border-[#214B38] bg-[#214B38] px-2 py-0.5 text-[11px] font-bold text-[#E3FF78] uppercase">
              ADMIN
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close admin menu"
            className="rounded-full border border-[#214B38] p-1 text-[#214B38] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Admin primary navigation" className="flex flex-col gap-1">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileNavOpen(false);
                  window.scrollTo({ top: 0, behavior: 'instant' });
                }}
                aria-current={active ? 'page' : undefined}
                className={`flex w-full items-center justify-between rounded-full px-4 py-2 text-left text-sm font-bold whitespace-nowrap transition-colors ${
                  active
                    ? 'border-2 border-[#214B38] bg-[#E3FF78] text-[#214B38]'
                    : 'border-2 border-transparent text-[#214B38] hover:bg-[#F4EFDF]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full border border-[#214B38] px-1.5 text-xs font-bold tabular-nums ${
                      item.badgeTone === 'coral'
                        ? 'bg-[#ED8668] text-[#0A3826]'
                        : 'bg-[#3567D6] text-white'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1 rounded-[16px] border-2 border-[#214B38] bg-[#F4EFDF] p-4">
          <span className="text-[11px] font-bold tracking-wide text-[#002B74] uppercase">
            Onboarding Queue
          </span>
          <p className="font-display text-base font-extrabold text-[#214B38] tabular-nums">
            {pendingApplications.length} Pending Vendors
          </p>
          <p className="text-xs text-[#49473B]">Assign zone, PIN kit &amp; pricing</p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs font-bold">
          <button
            type="button"
            onClick={onOpenPartnerPortal}
            className="text-[#3567D6] hover:underline"
          >
            Partner Portal
          </button>
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-1 text-[#214B38] hover:underline"
          >
            <ArrowLeft className="h-3 w-3" />
            <span>Home</span>
          </button>
        </div>
      </div>
    </div>
  );

  const renderAssignmentPanel = () => {
    if (!selectedApp || !draftConfig) return null;

    return (
      <section
        aria-label={`Assign requirements for ${selectedApp.partnerName}`}
        className="rounded-[20px] border-2 border-[#214B38] bg-white"
      >
        {/* Panel Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#214B38] bg-[#FAF7EE] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#214B38] bg-[#E3FF78] text-[#214B38]">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="font-mono text-[11px] font-bold tracking-wide text-[#3567D6] uppercase">
                ADMIN SELF-ASSIGNMENT &amp; SETUP PROVISIONING
              </p>
              <h3 className="font-display text-lg font-extrabold text-[#214B38]">
                {selectedApp.partnerName} · {selectedApp.vendorType}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedAppId(null);
              setDraftConfig(null);
            }}
            className="inline-flex items-center gap-1 rounded-full border border-[#214B38] bg-white px-3.5 py-1.5 text-xs font-bold text-[#214B38] hover:bg-[#F4EFDF]"
          >
            <X className="h-3.5 w-3.5" />
            <span>Close Panel</span>
          </button>
        </header>

        {/* Vendor Contact Summary Row */}
        <div className="grid grid-cols-1 gap-4 border-b border-[#CBC6B7] bg-[#F4EFDF] px-6 py-4 sm:grid-cols-4">
          <div>
            <p className="text-[11px] font-bold text-[#49473B] uppercase">Vendor Contact</p>
            <p className="mt-0.5 text-sm font-bold text-[#214B38]">
              {selectedApp.contactName || 'Kitchen Manager'}
            </p>
            <p className="text-xs text-[#49473B] tabular-nums">
              {selectedApp.phone || '+92 300 0000000'}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-bold text-[#49473B] uppercase">Email &amp; Closing</p>
            <p className="mt-0.5 truncate text-xs font-bold text-[#214B38]">
              {selectedApp.email || 'vendor@replate.co'}
            </p>
            <p className="text-xs text-[#49473B] tabular-nums">
              Closes {selectedApp.closingTime || '9:30 PM'} ·{' '}
              {selectedApp.dailyPlatesEstimate || '10–15 plates'}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-bold text-[#49473B] uppercase">FSSAI / Docs</p>
            <p className="mt-0.5 font-mono text-xs font-bold text-[#214B38]">
              {selectedApp.fssaiNumber || selectedApp.docStatus}
            </p>
            <p className="text-xs text-[#49473B]">{selectedApp.submittedAt || 'Recent'}</p>
          </div>
          <div>
            <p className="text-[11px] font-bold text-[#49473B] uppercase">Vendor Requested</p>
            <p className="mt-0.5 text-xs font-bold text-[#214B38]">
              {(selectedApp.requestedRequirements || ['Counter 4-Digit PIN Kit']).join(', ')}
            </p>
          </div>
        </div>

        {selectedApp.vendorNotes && (
          <div className="border-b border-[#CBC6B7] px-6 py-3 text-xs text-[#49473B]">
            <strong className="text-[#214B38]">Vendor Note:</strong> {selectedApp.vendorNotes}
          </div>
        )}

        {/* Admin Assignment Controls */}
        <div className="flex flex-col gap-5 p-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-[#214B38]">Assign Coordinator</span>
              <select
                value={draftConfig.assignedHandler}
                onChange={(e) =>
                  setDraftConfig({ ...draftConfig, assignedHandler: e.target.value })
                }
                className="rounded-[12px] border-2 border-[#214B38] bg-[#F4EFDF] px-3.5 py-2.5 text-sm font-bold text-[#214B38] focus:border-[#3567D6] focus:outline-none"
              >
                {COORDINATOR_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-[#214B38]">Assign Area Bucket</span>
              <select
                value={draftConfig.areaKey}
                onChange={(e) =>
                  setDraftConfig({ ...draftConfig, areaKey: e.target.value as AreaKey })
                }
                className="rounded-[12px] border-2 border-[#214B38] bg-[#F4EFDF] px-3.5 py-2.5 text-sm font-bold text-[#214B38] focus:border-[#3567D6] focus:outline-none"
              >
                {(['campus', 'central', 'market'] as AreaKey[]).map((k) => (
                  <option key={k} value={k}>
                    {AREA_LABELS[k]}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-[#214B38]">Assign Pickup Zone / Landmark</span>
              <input
                type="text"
                value={draftConfig.assignedZone}
                onChange={(e) =>
                  setDraftConfig({ ...draftConfig, assignedZone: e.target.value })
                }
                className="rounded-[12px] border-2 border-[#214B38] bg-white px-4 py-2.5 text-sm text-[#214B38] focus:border-[#3567D6] focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-[#214B38]">Assign Discount Policy</span>
              <select
                value={draftConfig.discountPolicy}
                onChange={(e) =>
                  setDraftConfig({ ...draftConfig, discountPolicy: e.target.value })
                }
                className="rounded-[12px] border-2 border-[#214B38] bg-[#F4EFDF] px-3.5 py-2.5 text-sm font-bold text-[#214B38] focus:border-[#3567D6] focus:outline-none"
              >
                {DISCOUNT_POLICY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-[#214B38]">Approved Pickup Window</span>
              <input
                type="text"
                value={draftConfig.pickupWindowAssigned}
                onChange={(e) =>
                  setDraftConfig({ ...draftConfig, pickupWindowAssigned: e.target.value })
                }
                placeholder="8:30 PM – 9:30 PM"
                className="rounded-[12px] border-2 border-[#214B38] bg-white px-4 py-2.5 text-sm text-[#214B38] tabular-nums focus:border-[#3567D6] focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-[#214B38]">Max Daily Surplus Plates</span>
              <input
                type="number"
                min={5}
                max={200}
                value={draftConfig.maxDailyBatches}
                onChange={(e) =>
                  setDraftConfig({
                    ...draftConfig,
                    maxDailyBatches: Math.max(1, Number(e.target.value) || 10),
                  })
                }
                className="rounded-[12px] border-2 border-[#214B38] bg-white px-4 py-2.5 text-sm text-[#214B38] tabular-nums focus:border-[#3567D6] focus:outline-none"
              />
            </label>
          </div>

          {/* Required Checklist Toggles */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-bold text-[#214B38] uppercase">
              Required Setup Checklist (Assign Before Activating)
            </span>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              <label className="flex cursor-pointer items-center gap-2.5 rounded-[12px] border border-[#214B38] bg-[#FAF7EE] px-3.5 py-2.5 text-xs font-bold text-[#214B38]">
                <input
                  type="checkbox"
                  checked={draftConfig.checklist.fssaiVerified}
                  onChange={(e) =>
                    setDraftConfig({
                      ...draftConfig,
                      checklist: { ...draftConfig.checklist, fssaiVerified: e.target.checked },
                    })
                  }
                  className="h-4 w-4 accent-[#214B38]"
                />
                <span>FSSAI Hygiene Verified</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-[12px] border border-[#214B38] bg-[#FAF7EE] px-3.5 py-2.5 text-xs font-bold text-[#214B38]">
                <input
                  type="checkbox"
                  checked={draftConfig.checklist.pinKitIssued}
                  onChange={(e) =>
                    setDraftConfig({
                      ...draftConfig,
                      checklist: { ...draftConfig.checklist, pinKitIssued: e.target.checked },
                    })
                  }
                  className="h-4 w-4 accent-[#214B38]"
                />
                <span>Issue 4-Digit PIN Kit</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-[12px] border border-[#214B38] bg-[#FAF7EE] px-3.5 py-2.5 text-xs font-bold text-[#214B38]">
                <input
                  type="checkbox"
                  checked={draftConfig.checklist.freeDonationEnabled}
                  onChange={(e) =>
                    setDraftConfig({
                      ...draftConfig,
                      checklist: {
                        ...draftConfig.checklist,
                        freeDonationEnabled: e.target.checked,
                      },
                    })
                  }
                  className="h-4 w-4 accent-[#214B38]"
                />
                <span>Final 15m Free Rescue</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-[12px] border border-[#214B38] bg-[#FAF7EE] px-3.5 py-2.5 text-xs font-bold text-[#214B38]">
                <input
                  type="checkbox"
                  checked={draftConfig.checklist.mapPinActive}
                  onChange={(e) =>
                    setDraftConfig({
                      ...draftConfig,
                      checklist: { ...draftConfig.checklist, mapPinActive: e.target.checked },
                    })
                  }
                  className="h-4 w-4 accent-[#214B38]"
                />
                <span>Activate Map Pin</span>
              </label>
            </div>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-[#214B38]">
              Instructions Visible in Vendor&apos;s Partner Portal
            </span>
            <input
              type="text"
              value={draftConfig.adminInstructions || ''}
              onChange={(e) =>
                setDraftConfig({ ...draftConfig, adminInstructions: e.target.value })
              }
              className="rounded-[12px] border-2 border-[#214B38] bg-white px-4 py-2.5 text-sm text-[#214B38] focus:border-[#3567D6] focus:outline-none"
            />
          </label>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#CBC6B7] pt-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleSaveAssignmentAndApprove(true)}
                className="inline-flex items-center gap-2 rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-6 py-2.5 text-xs font-extrabold text-[#214B38] hover:bg-[#D9FF54]"
              >
                <ClipboardCheck className="h-4 w-4" />
                <span>Assign Requirements &amp; Approve Vendor</span>
              </button>

              <button
                type="button"
                onClick={() => handleSaveAssignmentAndApprove(false)}
                className="rounded-full border-2 border-[#214B38] bg-white px-5 py-2.5 text-xs font-bold text-[#214B38] hover:bg-[#F4EFDF]"
              >
                Save Assignment Draft
              </button>

              {selectedApp.decision === 'approved' && onActivateVendorAsPartner && (
                <button
                  type="button"
                  onClick={() => onActivateVendorAsPartner(selectedApp)}
                  className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#214B38] bg-[#3567D6] px-5 py-2.5 text-xs font-bold text-white hover:opacity-95"
                >
                  <span>Open in Partner Portal</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleDecision(selectedApp.id, 'doc_requested')}
                className="rounded-full border border-[#214B38] bg-[#EEF0FF] px-4 py-2 text-xs font-bold text-[#002B74]"
              >
                Request Missing Docs
              </button>
              <button
                type="button"
                onClick={() => handleDecision(selectedApp.id, 'rejected')}
                className="rounded-full border border-[#99452C] bg-[#FFEDE8] px-4 py-2 text-xs font-bold text-[#99452C]"
              >
                Reject
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  };

  const renderVendorQueueTable = (showAllDecisions: boolean) => {
    const visibleApps = showAllDecisions ? applications : applications.slice(0, 4);
    return (
      <div className="flex flex-col gap-6">
        {renderAssignmentPanel()}

        <section
          aria-labelledby="vendor-queue-title"
          className="overflow-hidden rounded-[16px] border-2 border-[#214B38] bg-white"
        >
          <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#214B38] bg-[#FAF7EE] px-5 py-4">
            <div>
              <h2 id="vendor-queue-title" className="font-display text-lg font-extrabold text-[#214B38]">
                Vendor Contact &amp; Assignment Queue
              </h2>
              <p className="text-xs text-[#49473B]">
                Review incoming vendor requests and assign zone, discount policy, and PIN kit.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-bold text-[#3567D6] tabular-nums">
                {pendingApplications.length} pending requests
              </span>
            </div>
          </header>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-[#CBC6B7] bg-[#F4EFDF]">
                <tr>
                  <th className="p-4 text-xs font-bold text-[#214B38] uppercase">
                    Vendor &amp; Contact
                  </th>
                  <th className="p-4 text-xs font-bold text-[#214B38] uppercase">Type &amp; Zone</th>
                  <th className="p-4 text-xs font-bold text-[#214B38] uppercase">
                    Docs &amp; Assignment
                  </th>
                  <th className="p-4 text-right text-xs font-bold text-[#214B38] uppercase">
                    Admin Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#CBC6B7]">
                {visibleApps.map((app) => {
                  const isSelected = app.id === selectedAppId;
                  return (
                    <tr
                      key={app.id}
                      className={isSelected ? 'bg-[#FAFFE3]' : 'hover:bg-[#FAF7EE]'}
                    >
                      <td className="p-4">
                        <p className="text-sm font-bold text-[#214B38]">{app.partnerName}</p>
                        <p className="mt-0.5 text-xs text-[#49473B] tabular-nums">
                          {app.contactName || 'Manager'} · {app.phone || 'Contact on file'}
                        </p>
                        {app.submittedAt && (
                          <p className="mt-0.5 text-[11px] font-medium text-[#49473B]">
                            {app.submittedAt}
                            {app.dailyPlatesEstimate ? ` · ${app.dailyPlatesEstimate}` : ''}
                          </p>
                        )}
                      </td>
                      <td className="p-4">
                        <p className="text-sm font-bold text-[#214B38]">{app.vendorType}</p>
                        <p className="text-xs text-[#49473B]">{app.zone}</p>
                      </td>
                      <td className="p-4">
                        <div className="flex flex-col items-start gap-1.5">
                          <span
                            className={`rounded-full border border-[#214B38] px-3 py-0.5 text-xs font-bold ${
                              app.docStatus === 'FSSAI Verified'
                                ? 'bg-[#E3FF78] text-[#214B38]'
                                : app.docStatus === 'Doc Requested'
                                ? 'bg-[#EEF0FF] text-[#002B74]'
                                : 'bg-[#F58DB8] text-[#0A3826]'
                            }`}
                          >
                            {app.docStatus}
                          </span>
                          {app.assignedConfig ? (
                            <span className="text-[11px] font-bold text-[#3567D6]">
                              {app.assignedConfig.assignedHandler} · {app.assignedConfig.pickupWindowAssigned}
                            </span>
                          ) : (
                            <span className="text-[11px] text-[#49473B]">
                              {(app.requestedRequirements || []).length || 1} setup items requested
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-4 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-2">
                          {app.decision === 'approved' && (
                            <span className="rounded-full border border-[#214B38] bg-[#CDFBE1] px-3 py-1 text-xs font-bold text-[#0A3826]">
                              Approved ✓
                            </span>
                          )}
                          {app.decision === 'rejected' && (
                            <span className="rounded-full border border-[#99452C] bg-[#FFEDE8] px-3 py-1 text-xs font-bold text-[#99452C]">
                              Rejected
                            </span>
                          )}
                          {app.decision === 'doc_requested' && (
                            <span className="rounded-full border border-[#3567D6] bg-[#EEF0FF] px-3 py-1 text-xs font-bold text-[#002B74]">
                              Doc Requested
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => openAssignPanel(app)}
                            className={`rounded-full border-2 border-[#214B38] px-4 py-1 text-xs font-bold whitespace-nowrap ${
                              isSelected
                                ? 'bg-[#214B38] text-white'
                                : 'bg-[#E3FF78] text-[#214B38] hover:bg-[#D9FF54]'
                            }`}
                          >
                            {app.assignedConfig ? 'Edit Assignment' : 'Assign & Setup'}
                          </button>

                          {app.decision === 'approved' && onActivateVendorAsPartner && (
                            <button
                              type="button"
                              onClick={() => onActivateVendorAsPartner(app)}
                              className="rounded-full border border-[#214B38] bg-white px-3 py-1 text-xs font-bold text-[#3567D6] whitespace-nowrap hover:bg-[#EEF0FF]"
                            >
                              Open Kitchen ↗
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  };

  const reviewedComplaint = complaints.find((c) => c.id === activeComplaintId);

  return (
    <div className="bg-explore-grid flex min-h-screen text-[#214B38]">
      {/* Desktop Left Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 self-start overflow-y-auto border-r-2 border-[#214B38] bg-white lg:block">
        {renderSidebar()}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#214B38]/60"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 overflow-y-auto border-r-2 border-[#214B38] bg-white">
            {renderSidebar()}
          </aside>
        </div>
      )}

      {/* Main Console */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#214B38] bg-[#F4EFDF] px-4 py-3.5 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open admin navigation"
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#214B38] bg-white px-3 py-1.5 text-xs font-bold text-[#214B38] lg:hidden"
            >
              <Menu className="h-4 w-4" />
              <span>Menu</span>
            </button>
            <div>
              <span className="inline-flex items-center rounded-full border border-[#3567D6] bg-white px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-[#3567D6] uppercase">
                PLATFORM OPERATIONS
              </span>
              <h1 className="mt-1 font-archivo text-xl leading-none text-[#214B38] uppercase sm:text-2xl">
                ADMIN CONTROL CENTER
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-full bg-[#214B38] px-5 py-2.5 text-xs font-bold text-white whitespace-nowrap transition-transform hover:-translate-y-0.5"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Daily Audit</span>
          </button>
        </header>

        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-7 px-4 py-6 sm:px-8 sm:py-8">
          {toastMsg && (
            <div
              role="status"
              className="flex items-center justify-between gap-3 rounded-[14px] border-2 border-[#214B38] bg-[#E3FF78] px-4 py-3 text-xs font-bold text-[#214B38]"
            >
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {toastMsg}
              </span>
              <button
                type="button"
                onClick={() => setToastMsg('')}
                className="shrink-0 text-xs underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeTab === 'overview' && (
            <>
              {/* 4-Column Platform Stats */}
              <section
                aria-label="Platform statistics"
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
              >
                <article className="flex flex-col gap-1.5 rounded-[16px] border-2 border-[#214B38] bg-white p-5">
                  <span className="text-xs font-bold text-[#49473B] uppercase">
                    Active Listings
                  </span>
                  <p className="font-archivo text-4xl leading-none text-[#214B38] tabular-nums">
                    {139 + meals.length}
                  </p>
                  <span className="text-xs font-bold text-[#3567D6]">Across 34 vendors</span>
                </article>

                <article className="flex flex-col gap-1.5 rounded-[16px] border-2 border-[#214B38] bg-white p-5">
                  <span className="text-xs font-bold text-[#49473B] uppercase">
                    Meals Rescued (30d)
                  </span>
                  <p className="font-archivo text-4xl leading-none text-[#214B38] tabular-nums">
                    3,420
                  </p>
                  <span className="inline-flex self-start rounded-full border border-[#214B38] bg-[#E3FF78] px-2.5 py-0.5 text-xs font-bold text-[#214B38] tabular-nums">
                    +24% MoM
                  </span>
                </article>

                <article className="flex flex-col gap-1.5 rounded-[16px] border-2 border-[#214B38] bg-white p-5">
                  <span className="text-xs font-bold text-[#49473B] uppercase">
                    Pending Vendors
                  </span>
                  <p className="font-archivo text-4xl leading-none text-[#214B38] tabular-nums">
                    {pendingApplications.length}
                  </p>
                  <span className="text-xs text-[#49473B]">Awaiting admin assignment</span>
                </article>

                <article className="flex flex-col gap-1.5 rounded-[16px] border-2 border-[#214B38] bg-white p-5">
                  <span className="text-xs font-bold text-[#49473B] uppercase">
                    Open Complaints
                  </span>
                  <p className="font-archivo text-4xl leading-none text-[#214B38] tabular-nums">
                    {openComplaints.length}
                  </p>
                  <span className="inline-flex self-start rounded-full border border-[#214B38] bg-[#ED8668] px-2.5 py-0.5 text-xs font-bold text-[#0A3826]">
                    {openComplaints.length > 0 ? 'Needs triage' : 'All clear'}
                  </span>
                </article>
              </section>

              {/* Vendor Verification Queue Table + Assignment Panel */}
              {renderVendorQueueTable(false)}

              {/* Reports & No-Show Monitoring */}
              <section
                aria-label="Reports and expiry monitoring"
                className="grid grid-cols-1 gap-6 md:grid-cols-2"
              >
                <div className="flex flex-col gap-3 rounded-[16px] border-2 border-[#214B38] bg-white p-6">
                  <h2 className="font-display text-lg font-extrabold text-[#214B38]">
                    Recent Complaints ({openComplaints.length})
                  </h2>

                  {openComplaints.length === 0 ? (
                    <p className="text-sm text-[#49473B]">
                      All customer complaints have been reviewed and closed.
                    </p>
                  ) : (
                    openComplaints.slice(0, 2).map((cmp) => (
                      <div
                        key={cmp.id}
                        className="flex items-center justify-between gap-3 rounded-[10px] border border-[#214B38] bg-[#FFEDE8] p-3.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#214B38]">
                            {cmp.code} • {cmp.title}
                          </p>
                          <p className="truncate text-xs text-[#49473B]">
                            {cmp.vendorName} • {cmp.timeAgo}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveComplaintId(activeComplaintId === cmp.id ? null : cmp.id)
                          }
                          className="shrink-0 rounded-full bg-[#214B38] px-4 py-1 text-xs font-bold text-white"
                        >
                          {activeComplaintId === cmp.id ? 'Close' : 'Review'}
                        </button>
                      </div>
                    ))
                  )}

                  {reviewedComplaint && (
                    <div className="rounded-[12px] border-2 border-[#214B38] bg-[#FAF7EE] p-4 text-xs">
                      <p className="font-bold text-[#214B38]">
                        Reviewing {reviewedComplaint.code} — {reviewedComplaint.vendorName}
                      </p>
                      <p className="mt-1 text-[#49473B]">{reviewedComplaint.details}</p>
                      <button
                        type="button"
                        onClick={() => handleResolveComplaint(reviewedComplaint.id)}
                        className="mt-3 rounded-full border border-[#214B38] bg-[#E3FF78] px-4 py-1.5 font-bold text-[#214B38]"
                      >
                        Mark Resolved ✓
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-3 rounded-[16px] border-2 border-[#214B38] bg-white p-6">
                  <h2 className="font-display text-lg font-extrabold text-[#214B38]">
                    24h No-Show Restrictions
                  </h2>
                  <div className="flex items-center justify-between gap-3 rounded-[10px] border border-[#214B38] bg-[#F4EFDF] p-3.5">
                    <div>
                      <p className="text-sm font-bold text-[#214B38]">
                        14 Accounts Currently Restricted
                      </p>
                      <p className="text-xs text-[#49473B]">
                        Auto-lifted 24 hours after missed pickup
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCooldownEnabled((v) => !v)}
                      className={`shrink-0 rounded-full border px-3 py-0.5 text-xs font-bold ${
                        cooldownEnabled
                          ? 'border-[#3567D6] bg-[#EEF0FF] text-[#002B74]'
                          : 'border-[#CBC6B7] bg-white text-[#49473B]'
                      }`}
                    >
                      {cooldownEnabled ? 'Policy Active' : 'Paused'}
                    </button>
                  </div>
                </div>
              </section>
            </>
          )}

          {activeTab === 'vendors' && renderVendorQueueTable(true)}

          {activeTab === 'users' && (
            <section className="overflow-hidden rounded-[16px] border-2 border-[#214B38] bg-white">
              <header className="border-b-2 border-[#214B38] bg-[#FAF7EE] px-5 py-4">
                <h2 className="font-display text-lg font-extrabold text-[#214B38]">
                  Student &amp; Customer Accounts
                </h2>
              </header>
              <div className="divide-y divide-[#CBC6B7]">
                {SAMPLE_USERS.map((u) => (
                  <div
                    key={u.id}
                    className="flex flex-wrap items-center justify-between gap-4 p-4"
                  >
                    <div>
                      <p className="font-bold text-[#214B38]">{u.name}</p>
                      <p className="text-xs text-[#49473B]">
                        {u.campus} · {u.mealsSaved} meals rescued
                      </p>
                    </div>
                    <span
                      className={`rounded-full border px-3 py-0.5 text-xs font-bold ${
                        u.status === 'Active'
                          ? 'border-[#214B38] bg-[#E3FF78] text-[#214B38]'
                          : 'border-[#99452C] bg-[#FFEDE8] text-[#99452C]'
                      }`}
                    >
                      {u.status}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeTab === 'listings' && (
            <section className="overflow-hidden rounded-[16px] border-2 border-[#214B38] bg-white">
              <header className="flex items-center justify-between border-b-2 border-[#214B38] bg-[#FAF7EE] px-5 py-4">
                <h2 className="font-display text-lg font-extrabold text-[#214B38]">
                  Live Platform Food Listings ({meals.length})
                </h2>
              </header>
              <div className="divide-y divide-[#CBC6B7]">
                {meals.map((meal) => (
                  <div
                    key={meal.id}
                    className="flex flex-wrap items-center justify-between gap-4 p-4"
                  >
                    <div>
                      <p className="font-bold text-[#214B38]">{meal.dishName}</p>
                      <p className="text-xs text-[#49473B]">
                        {meal.vendorName} · {formatMoney(meal.replatePrice, currency, { showFreeLabel: true })} ({meal.platesLeft} left)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveMeal(meal.id)}
                      className="rounded-full border border-[#214B38] bg-[#FAF7EE] px-3.5 py-1 text-xs font-bold text-[#214B38] hover:bg-[#FFEDE8] hover:text-[#99452C]"
                    >
                      Takedown
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeTab === 'reservations' && (
            <section className="overflow-hidden rounded-[16px] border-2 border-[#214B38] bg-white">
              <header className="border-b-2 border-[#214B38] bg-[#FAF7EE] px-5 py-4">
                <h2 className="font-display text-lg font-extrabold text-[#214B38]">
                  Live Pickup Passes ({reservations.length})
                </h2>
              </header>
              <div className="divide-y divide-[#CBC6B7]">
                {reservations.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-4 p-4"
                  >
                    <div>
                      <p className="font-bold text-[#214B38]">
                        {r.code} · {r.dishName} (x{r.quantity})
                      </p>
                      <p className="text-xs text-[#49473B]">
                        {r.vendorName} · {formatMoney(r.totalPrice, currency, { showFreeLabel: true })} · {r.pickupWindow}
                      </p>
                    </div>
                    <span
                      className={`rounded-full border px-3 py-0.5 text-xs font-bold ${
                        r.status === 'collected'
                          ? 'border-[#214B38] bg-[#E3FF78] text-[#214B38]'
                          : 'border-[#3567D6] bg-[#EEF0FF] text-[#002B74]'
                      }`}
                    >
                      {r.status === 'collected' ? 'Collected' : 'Awaiting Pickup'}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeTab === 'reports' && (
            <section className="flex flex-col gap-4">
              {complaints.map((cmp) => (
                <div
                  key={cmp.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-[16px] border-2 border-[#214B38] bg-white p-5"
                >
                  <div>
                    <p className="font-display text-base font-extrabold text-[#214B38]">
                      {cmp.code} · {cmp.title}
                    </p>
                    <p className="text-xs text-[#49473B]">
                      {cmp.vendorName} · {cmp.timeAgo}
                    </p>
                    <p className="mt-1 text-sm text-[#49473B]">{cmp.details}</p>
                  </div>
                  {cmp.status === 'resolved' ? (
                    <span className="rounded-full border border-[#214B38] bg-[#CDFBE1] px-4 py-1 text-xs font-bold text-[#0A3826]">
                      Resolved ✓
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleResolveComplaint(cmp.id)}
                      className="rounded-full bg-[#214B38] px-5 py-2 text-xs font-bold text-white"
                    >
                      Resolve Complaint
                    </button>
                  )}
                </div>
              ))}
            </section>
          )}

          {activeTab === 'settings' && (
            <section className="flex max-w-xl flex-col gap-5 rounded-[20px] border-2 border-[#214B38] bg-white p-6">
              <h2 className="font-display text-lg font-extrabold text-[#214B38]">
                Auto-Expiry &amp; No-Show Rules
              </h2>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-[#214B38]">
                  Final-Minutes Free Food Prompt Window (mins before close)
                </span>
                <input
                  type="number"
                  min="5"
                  max="60"
                  value={autoDonateMins}
                  onChange={(e) => setAutoDonateMins(e.target.value)}
                  className="rounded-[12px] border-2 border-[#214B38] bg-white px-4 py-2 text-sm text-[#214B38] tabular-nums"
                />
              </label>
              <label className="flex items-center justify-between rounded-[14px] border border-[#214B38] bg-[#F4EFDF] p-4">
                <span className="text-sm font-bold text-[#214B38]">
                  Enforce 24h cooldown on uncollected reservations
                </span>
                <input
                  type="checkbox"
                  checked={cooldownEnabled}
                  onChange={(e) => setCooldownEnabled(e.target.checked)}
                  className="h-5 w-5 accent-[#214B38]"
                />
              </label>
              <button
                type="button"
                onClick={() =>
                  setToastMsg(
                    `Saved rules: ${autoDonateMins}m donation nudge, 24h cooldown ${
                      cooldownEnabled ? 'enabled' : 'disabled'
                    }.`
                  )
                }
                className="inline-flex items-center gap-2 self-start rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-6 py-2.5 text-xs font-bold text-[#214B38]"
              >
                <FastForward className="h-4 w-4" />
                <span>Save Policy Settings</span>
              </button>
            </section>
          )}
        </main>
      </div>
    </div>
  );
};
