import { useMemo, useState } from 'react';
import { useLocation } from 'wouter';
import {
  Activity,
  Archive,
  BadgeCheck,
  BarChart3,
  Bell,
  Bookmark,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  HelpCircle,
  Info,
  Lock,
  LogOut,
  MapPin,
  MessageSquareLock,
  Music,
  Search,
  Shield,
  ShieldAlert,
  Sparkles,
  Trash2,
  User,
  UserPen,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface TogglePreference {
  id: string;
  label: string;
  description: string;
  icon: LucideIcon;
  defaultEnabled: boolean;
  group: 'privacy' | 'notifications';
}

interface NavSettingItem {
  id: string;
  label: string;
  description: string;
  value?: string;
  icon: LucideIcon;
  group: 'account' | 'content' | 'support' | 'actions';
  destructive?: boolean;
}

const TOGGLE_PREFERENCES: TogglePreference[] = [
  {
    id: 'private-account',
    label: 'Private account',
    description: 'Only approved followers can view your posts and stories.',
    icon: Lock,
    defaultEnabled: false,
    group: 'privacy',
  },
  {
    id: 'activity-status',
    label: 'Activity status',
    description: 'Show friends when you were recently active on Oldtime.',
    icon: Activity,
    defaultEnabled: true,
    group: 'privacy',
  },
  {
    id: 'read-receipts',
    label: 'Read receipts',
    description: 'Let people see when you have read their direct messages.',
    icon: CheckCheck,
    defaultEnabled: true,
    group: 'privacy',
  },
  {
    id: 'show-city',
    label: 'Show city on profile',
    description: 'Display your city underneath your profile bio.',
    icon: MapPin,
    defaultEnabled: true,
    group: 'privacy',
  },
  {
    id: 'show-interests',
    label: 'Show interests on profile',
    description: 'Highlight your selected topics for people who visit your profile.',
    icon: Sparkles,
    defaultEnabled: true,
    group: 'privacy',
  },
  {
    id: 'push-notifications',
    label: 'Push notifications',
    description: 'Receive alerts for likes, comments, replies, and new followers.',
    icon: Bell,
    defaultEnabled: true,
    group: 'notifications',
  },
  {
    id: 'auto-archive-stories',
    label: 'Auto-archive stories',
    description: 'Save expired 24-hour stories privately in your archive.',
    icon: Clock,
    defaultEnabled: true,
    group: 'notifications',
  },
  {
    id: 'allow-sound-reuse',
    label: 'Allow sound reuse',
    description: 'Let other members create posts with original audio from your videos.',
    icon: Music,
    defaultEnabled: true,
    group: 'notifications',
  },
];

const NAV_ITEMS: NavSettingItem[] = [
  {
    id: 'edit-profile',
    label: 'Edit profile',
    description: 'Update your photo, cover, bio, and interests.',
    icon: UserPen,
    group: 'account',
  },
  {
    id: 'account-type',
    label: 'Account type',
    description: 'Personal · Switch to Creator or Business tools anytime.',
    value: 'Personal',
    icon: User,
    group: 'account',
  },
  {
    id: 'analytics',
    label: 'Analytics',
    description: 'Recorded profile visits, post views, and engagement.',
    icon: BarChart3,
    group: 'account',
  },
  {
    id: 'blue-badge',
    label: 'Blue Badge',
    description: 'Verification status and membership benefits.',
    icon: BadgeCheck,
    group: 'account',
  },
  {
    id: 'password',
    label: 'Password & security',
    description: 'Change your password and manage sign-in sessions.',
    icon: Shield,
    group: 'account',
  },
  {
    id: 'saved',
    label: 'Saved',
    description: 'Posts, videos, collections, and saved sounds.',
    icon: Bookmark,
    group: 'content',
  },
  {
    id: 'archive',
    label: 'Archive',
    description: 'Private stories, archived posts, and memories.',
    icon: Archive,
    group: 'content',
  },
  {
    id: 'close-friends',
    label: 'Close Friends',
    description: 'Choose who sees your Close Friends stories.',
    value: '4',
    icon: Users,
    group: 'content',
  },
  {
    id: 'chat-privacy',
    label: 'Chat privacy',
    description: 'Disappearing messages and message request rules.',
    icon: MessageSquareLock,
    group: 'support',
  },
  {
    id: 'blocked-accounts',
    label: 'Blocked accounts',
    description: 'Accounts that cannot find or message you.',
    value: '0',
    icon: ShieldAlert,
    group: 'support',
  },
  {
    id: 'privacy-center',
    label: 'Privacy Center',
    description: 'Review how your data and visibility settings work.',
    icon: Eye,
    group: 'support',
  },
  {
    id: 'help-support',
    label: 'Help & Support',
    description: 'Quick answers, guides, and reporting tools.',
    icon: HelpCircle,
    group: 'support',
  },
  {
    id: 'about',
    label: 'About Oldtime',
    description: 'Terms of Service, Privacy Policy, and app info.',
    icon: Info,
    group: 'support',
  },
  {
    id: 'log-out',
    label: 'Log out',
    description: 'Sign out of @kiki on this device.',
    icon: LogOut,
    group: 'actions',
    destructive: true,
  },
  {
    id: 'delete-account',
    label: 'Delete account',
    description: 'Permanently delete your account and all content.',
    icon: Trash2,
    group: 'actions',
    destructive: true,
  },
];

export default function Settings() {
  const [, navigate] = useLocation();
  const [query, setQuery] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [toggles, setToggles] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(TOGGLE_PREFERENCES.map((item) => [item.id, item.defaultEnabled])),
  );

  const normalizedQuery = query.trim().toLowerCase();

  const matchesQuery = (label: string, description: string) => {
    if (!normalizedQuery) return true;
    return (
      label.toLowerCase().includes(normalizedQuery) ||
      description.toLowerCase().includes(normalizedQuery)
    );
  };

  const filteredPrivacyToggles = useMemo(
    () =>
      TOGGLE_PREFERENCES.filter(
        (item) => item.group === 'privacy' && matchesQuery(item.label, item.description),
      ),
    [normalizedQuery],
  );

  const filteredNotificationToggles = useMemo(
    () =>
      TOGGLE_PREFERENCES.filter(
        (item) => item.group === 'notifications' && matchesQuery(item.label, item.description),
      ),
    [normalizedQuery],
  );

  const filteredAccountNav = useMemo(
    () =>
      NAV_ITEMS.filter(
        (item) => item.group === 'account' && matchesQuery(item.label, item.description),
      ),
    [normalizedQuery],
  );

  const filteredContentNav = useMemo(
    () =>
      NAV_ITEMS.filter(
        (item) => item.group === 'content' && matchesQuery(item.label, item.description),
      ),
    [normalizedQuery],
  );

  const filteredSupportNav = useMemo(
    () =>
      NAV_ITEMS.filter(
        (item) => item.group === 'support' && matchesQuery(item.label, item.description),
      ),
    [normalizedQuery],
  );

  const filteredActionNav = useMemo(
    () =>
      NAV_ITEMS.filter(
        (item) => item.group === 'actions' && matchesQuery(item.label, item.description),
      ),
    [normalizedQuery],
  );

  const hasAnyResults =
    filteredPrivacyToggles.length +
      filteredNotificationToggles.length +
      filteredAccountNav.length +
      filteredContentNav.length +
      filteredSupportNav.length +
      filteredActionNav.length >
    0;

  const showFeedback = (message: string) => {
    setStatusMessage(message);
  };

  const handleToggle = (pref: TogglePreference) => {
    setToggles((prev) => {
      const nextValue = !prev[pref.id];
      showFeedback(`${pref.label} ${nextValue ? 'enabled' : 'disabled'}`);
      return { ...prev, [pref.id]: nextValue };
    });
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-white via-[#f6f7fb] to-[#f2f3f7] text-[#111318] antialiased">
      {/* Frosted iOS / Shazam Top Header */}
      <header className="sticky top-0 z-20 border-b border-black/[0.06] bg-white/88 backdrop-blur-xl">
        <div className="mx-auto flex h-15 max-w-xl items-center justify-between px-4">
          <button
            type="button"
            onClick={() => navigate('/')}
            aria-label="Back"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[#007aff] transition-colors hover:bg-[#007aff]/10 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007aff]"
          >
            <ChevronLeft className="h-6 w-6" strokeWidth={2} />
          </button>

          <div className="text-center">
            <h1 className="text-[18px] font-bold tracking-[-0.025em] text-[#111318]">Settings</h1>
            <p className="text-xs font-medium text-[#6c727f]">@kiki</p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex h-11 min-w-11 items-center justify-center rounded-full px-3 text-[15px] font-semibold text-[#007aff] transition-colors hover:bg-[#007aff]/10 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007aff]"
          >
            Done
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 pb-16 pt-4">
        {/* Shazam Rounded Search Input */}
        <label className="group flex min-h-11 items-center gap-2.5 rounded-[16px] border border-black/[0.065] bg-white px-4 shadow-[0_2px_12px_rgba(15,23,42,0.04)] transition-all focus-within:border-[#007aff] focus-within:ring-3 focus-within:ring-[#007aff]/12">
          <Search className="h-[18px] w-[18px] shrink-0 text-[#6c727f]" strokeWidth={1.85} />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search settings"
            aria-label="Search settings"
            className="w-full bg-transparent py-2.5 text-[15px] text-[#111318] placeholder:text-[#7c8390] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="rounded-full px-2.5 py-1 text-xs font-semibold text-[#007aff] hover:bg-[#007aff]/10"
            >
              Clear
            </button>
          )}
        </label>

        {/* Live Feedback Banner */}
        {statusMessage && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-between gap-3 rounded-[16px] bg-[#0066ff] px-4 py-3 text-sm font-medium text-white shadow-[0_6px_20px_rgba(0,102,255,0.24)]"
          >
            <span>{statusMessage}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="text-xs font-semibold text-white/80 transition-colors hover:text-white"
            >
              Dismiss
            </button>
          </div>
        )}

        {!hasAnyResults ? (
          <div className="rounded-[22px] border-[1.5px] border-dashed border-black/[0.15] bg-[#f2f4f9]/85 px-6 py-12 text-center">
            <p className="text-[15.5px] font-semibold text-[#111318]">No settings found</p>
            <p className="mt-1 text-sm text-[#6c727f]">
              Try searching for privacy, notifications, profile, or archive.
            </p>
          </div>
        ) : (
          <>
            {filteredPrivacyToggles.length > 0 && (
              <SettingsCard title="Account preferences">
                {filteredPrivacyToggles.map((pref, index) => (
                  <ToggleListRow
                    key={pref.id}
                    item={pref}
                    checked={Boolean(toggles[pref.id])}
                    showDivider={index > 0}
                    onToggle={() => handleToggle(pref)}
                  />
                ))}
              </SettingsCard>
            )}

            {filteredNotificationToggles.length > 0 && (
              <SettingsCard title="Notifications & media">
                {filteredNotificationToggles.map((pref, index) => (
                  <ToggleListRow
                    key={pref.id}
                    item={pref}
                    checked={Boolean(toggles[pref.id])}
                    showDivider={index > 0}
                    onToggle={() => handleToggle(pref)}
                  />
                ))}
              </SettingsCard>
            )}

            {filteredAccountNav.length > 0 && (
              <SettingsCard title="Your account">
                {filteredAccountNav.map((item, index) => (
                  <NavListRow
                    key={item.id}
                    item={item}
                    showDivider={index > 0}
                    onSelect={() => showFeedback(`Opened ${item.label}`)}
                  />
                ))}
              </SettingsCard>
            )}

            {filteredContentNav.length > 0 && (
              <SettingsCard title="Your content">
                {filteredContentNav.map((item, index) => (
                  <NavListRow
                    key={item.id}
                    item={item}
                    showDivider={index > 0}
                    onSelect={() => showFeedback(`Opened ${item.label}`)}
                  />
                ))}
              </SettingsCard>
            )}

            {filteredSupportNav.length > 0 && (
              <SettingsCard title="Safety & support">
                {filteredSupportNav.map((item, index) => (
                  <NavListRow
                    key={item.id}
                    item={item}
                    showDivider={index > 0}
                    onSelect={() => showFeedback(`Opened ${item.label}`)}
                  />
                ))}
              </SettingsCard>
            )}

            {filteredActionNav.length > 0 && (
              <SettingsCard title="Account actions">
                {filteredActionNav.map((item, index) => (
                  <NavListRow
                    key={item.id}
                    item={item}
                    showDivider={index > 0}
                    onSelect={() => showFeedback(`${item.label} requires confirmation`)}
                  />
                ))}
              </SettingsCard>
            )}
          </>
        )}
      </main>
    </div>
  );
}

function SettingsCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section
      aria-label={title}
      className="overflow-hidden rounded-[22px] border border-black/[0.065] bg-white py-2 shadow-[0_2px_14px_rgba(15,23,42,0.045)]"
    >
      <h2 className="px-4 pb-2 pt-2 text-[12px] font-bold uppercase tracking-[0.04em] text-[#6c727f]">
        {title}
      </h2>
      <div>{children}</div>
    </section>
  );
}

function ToggleListRow({
  item,
  checked,
  showDivider,
  onToggle,
}: {
  item: TogglePreference;
  checked: boolean;
  showDivider: boolean;
  onToggle: () => void;
}) {
  const Icon = item.icon;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className="relative flex min-h-[60px] w-full items-center gap-3.5 px-4 py-2.5 text-left transition-colors hover:bg-[#f7f8fc] active:bg-[#eff1f6] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#007aff]"
    >
      {showDivider && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-[66px] right-4 top-0 h-px bg-black/[0.065]"
        />
      )}
      <span className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[11px] bg-[#eff1f6] text-[#007aff]">
        <Icon className="h-5 w-5" strokeWidth={1.85} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold leading-snug text-[#111318]">
          {item.label}
        </span>
        <span className="mt-0.5 block text-[12.5px] leading-snug text-[#6c727f]">
          {item.description}
        </span>
      </span>
      <span
        aria-hidden="true"
        className={`relative inline-flex h-[28px] w-[48px] shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ${
          checked ? 'bg-[#34c759]' : 'bg-[#d5d8e0]'
        }`}
      >
        <span
          className={`h-[24px] w-[24px] rounded-full bg-white shadow-[0_2px_6px_rgba(15,23,42,0.22)] transition-transform duration-200 ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </span>
    </button>
  );
}

function NavListRow({
  item,
  showDivider,
  onSelect,
}: {
  item: NavSettingItem;
  showDivider: boolean;
  onSelect: () => void;
}) {
  const Icon = item.icon;
  return (
    <button
      type="button"
      onClick={onSelect}
      className="relative flex min-h-[58px] w-full items-center gap-3.5 px-4 py-2.5 text-left transition-colors hover:bg-[#f7f8fc] active:bg-[#eff1f6] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#007aff]"
    >
      {showDivider && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-[66px] right-4 top-0 h-px bg-black/[0.065]"
        />
      )}
      <span
        className={`flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[11px] ${
          item.destructive
            ? 'bg-[#ff3b30]/10 text-[#ff3b30]'
            : 'bg-[#eff1f6] text-[#007aff]'
        }`}
      >
        <Icon className="h-5 w-5" strokeWidth={1.85} />
      </span>
      <span className="min-w-0 flex-1">
        <span
          className={`block text-[15px] font-semibold leading-snug ${
            item.destructive ? 'text-[#ff3b30]' : 'text-[#111318]'
          }`}
        >
          {item.label}
        </span>
        <span className="mt-0.5 block text-[12.5px] leading-snug text-[#6c727f]">
          {item.description}
        </span>
      </span>
      {item.value && (
        <span className="shrink-0 text-[13.5px] font-medium tabular-nums text-[#6c727f]">
          {item.value}
        </span>
      )}
      <ChevronRight className="h-4 w-4 shrink-0 text-[#9ca3af]" strokeWidth={2} />
    </button>
  );
}
