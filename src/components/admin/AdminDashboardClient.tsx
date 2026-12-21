'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BedDouble,
  Bell,
  BookOpen,
  Calendar,
  CalendarCheck,
  Check,
  Cookie,
  Copy,
  CloudRain,
  Database,
  Download,
  Eye,
  ExternalLink,
  Flower2,
  Images,
  Leaf,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Sun,
  Trash2,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type { LiveMenuItem } from '@/data/dining/live-menu';
import type { AdminDashboardData } from '@/lib/admin-data';
import {
  getGalleryCategoryLabel,
  getMediaCategoryId,
} from '@/lib/gallery-categories';
import type { AdminRole, PublicAdminUser } from '@/lib/admin-users';
import type {
  BlogPostIndexItem,
  CookieConfig,
  SocialLinksMap,
} from '@/lib/cms-overrides';
import type { SiteEffectsConfig, SiteSeason } from '@/lib/site-effects-config';
import {
  BOOKING_STATUSES,
  ENQUIRY_STATUSES,
  NEWSLETTER_STATUSES,
  type AdminBookingRecord,
  type AdminEnquiryRecord,
  type AdminNewsletterRecord,
  type BookingStatus,
  type BookingStorageMode,
  type CloudflareDbInfo,
  type EnquiryStatus,
  type NewsletterSubscriberStatus,
} from '@/lib/booking-types';
import type {
  GalleryPlacement,
  Property,
  VerificationStatus,
} from '@/types/content';
import { AdminContentModals, type ContentModalState } from './AdminContentModals';
import { AdminUserModal, type UserModalState } from './AdminUserModal';
import styles from './AdminDashboard.module.css';

type AdminTab =
  | 'overview'
  | 'bookings'
  | 'database'
  | 'properties'
  | 'gallery'
  | 'venues'
  | 'dining'
  | 'blog'
  | 'seasonal'
  | 'users';

const TAB_META: Record<AdminTab, { title: string; subtitle: string }> = {
  overview: {
    title: 'Executive Overview',
    subtitle:
      'Bookings pulse, Cloudflare D1 health, and verification metrics across Bodhgaya & Dhanbad.',
  },
  bookings: {
    title: 'Bookings & Enquiries',
    subtitle:
      'Manage guest reservations, venue enquiries, and check-in statuses from Cloudflare D1.',
  },
  database: {
    title: 'Consent Audit',
    subtitle:
      'Every saved cookie choice, with a masked IP and the SHA-256 of the notice shown.',
  },
  properties: {
    title: 'Properties & Rooms',
    subtitle:
      'Room tariffs, capacities, amenities, and verified contact records for both estates.',
  },
  gallery: {
    title: 'Photography Gallery CMS',
    subtitle:
      'Manage the 9-image Dome Arch and 3 Horizontal Marquee sections for Bodhgaya and Dhanbad.',
  },
  venues: {
    title: 'Event Venues & Experiences',
    subtitle:
      'Banquet halls, wedding lawns, convention centers, and curated guest experiences.',
  },
  dining: {
    title: 'Dining & Live Menu',
    subtitle: 'On-site restaurants and full searchable digital menu catalog.',
  },
  blog: {
    title: 'Journal & Content',
    subtitle: 'Published editorial articles, tags, and legacy ASPX route mappings.',
  },
  seasonal: {
    title: 'Seasonal Effects',
    subtitle: 'Choose the ambient seasonal effect shown across the public website.',
  },
  users: {
    title: 'User Management',
    subtitle: 'Manage staff Admin IDs, roles, account status, and login passwords.',
  },
};

const SITE_SEASONS: Array<{ value: SiteSeason; label: string; description: string }> = [
  {
    value: 'spring',
    label: 'Spring blossoms',
    description: 'Soft blossom petals drift gently across the site.',
  },
  {
    value: 'summer',
    label: 'Summer sunlight',
    description: 'Warm sunlight motes float through the page.',
  },
  {
    value: 'autumn',
    label: 'Autumn leaves',
    description: 'Deciduous leaves turn slowly as they fall.',
  },
  {
    value: 'rain',
    label: 'Monsoon rain',
    description: 'Fine rain streaks sweep down across the site.',
  },
  {
    value: 'winter',
    label: 'Winter snow',
    description: 'Quiet snow flurries drift across the page.',
  },
];

const ROLE_PROFILES: Record<
  AdminRole,
  {
    label: string;
    workspaceTitle: string;
    allowedTabs: AdminTab[];
    canEditContent: boolean;
    canManageBookings: boolean;
  }
> = {
  super_admin: {
    label: 'Super Admin',
    workspaceTitle: 'Executive Command',
    allowedTabs: [
      'overview',
      'bookings',
      'database',
      'properties',
      'gallery',
      'venues',
      'dining',
      'blog',
      'seasonal',
      'users',
    ],
    canEditContent: true,
    canManageBookings: true,
  },
  manager: {
    label: 'Operations Manager',
    workspaceTitle: 'Operations & Estates',
    allowedTabs: ['overview', 'bookings', 'properties', 'gallery', 'venues', 'dining', 'blog', 'seasonal'],
    canEditContent: true,
    canManageBookings: true,
  },
  front_desk: {
    label: 'Front Desk',
    workspaceTitle: 'Concierge & Arrivals',
    allowedTabs: ['overview', 'bookings', 'properties', 'dining'],
    canEditContent: false,
    canManageBookings: true,
  },
  editor: {
    label: 'Content Editor',
    workspaceTitle: 'Editorial & Menu Studio',
    allowedTabs: ['overview', 'properties', 'gallery', 'venues', 'dining', 'blog', 'seasonal'],
    canEditContent: true,
    canManageBookings: false,
  },
};

function getStorageLabel(mode: BookingStorageMode): {
  label: string;
  tone: 'success' | 'warning' | 'neutral';
} {
  switch (mode) {
    case 'd1-binding':
      return { label: 'Cloudflare D1 Bound', tone: 'success' };
    case 'worker':
      return { label: 'Cloudflare Worker API', tone: 'success' };
    case 'd1-rest':
      return { label: 'Cloudflare D1 REST', tone: 'success' };
    case 'prisma-local':
      return { label: 'Local Prisma SQLite', tone: 'neutral' };
    case 'unconfigured':
      return { label: 'D1 Not Configured', tone: 'warning' };
  }
}

function getBookingStatusClass(status: BookingStatus): string {
  switch (status) {
    case 'confirmed':
    case 'completed':
      return styles.badgeSuccess ?? '';
    case 'checked_in':
    case 'pending':
      return styles.badgeWarning ?? '';
    case 'cancelled':
      return styles.badgeError ?? '';
  }
}

function getVerificationClass(status: VerificationStatus): string {
  switch (status) {
    case 'verified':
      return styles.badgeSuccess ?? '';
    case 'placeholder':
      return styles.badgeWarning ?? '';
    case 'external-pending':
      return styles.badgeError ?? '';
  }
}

function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function getNights(checkIn: string | null, checkOut: string | null): number | null {
  if (!checkIn || !checkOut) return null;
  const diff = Math.round(
    (new Date(checkOut).getTime() - new Date(checkIn).getTime()) / 86_400_000
  );
  return diff > 0 ? diff : null;
}

const READ_NOTIFICATIONS_KEY = 'sambodhi_admin_read_notifications_v1';

function csvEscape(value: string | null | undefined): string {
  const safe = (value ?? '').replace(/"/g, '""');
  return `"${safe}"`;
}

export function AdminDashboardClient({
  data,
  adminUsername,
  adminRole = 'super_admin',
}: {
  data: AdminDashboardData;
  adminUsername: string;
  adminRole?: AdminRole;
}) {
  const router = useRouter();
  const effectiveRole: AdminRole = adminRole;
  const roleProfile = ROLE_PROFILES[effectiveRole];

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const [bookings, setBookings] = useState<AdminBookingRecord[]>(data.initialBookings);
  const [enquiries, setEnquiries] = useState<AdminEnquiryRecord[]>(data.initialEnquiries);
  const [newsletter, setNewsletter] = useState<AdminNewsletterRecord[]>(
    data.initialNewsletter
  );
  const [users, setUsers] = useState<PublicAdminUser[]>(data.initialUsers);
  const [userModal, setUserModal] = useState<UserModalState>(null);
  const [isSavingUser, setIsSavingUser] = useState(false);
  const [properties, setProperties] = useState<Property[]>(data.properties);
  const [menuItems, setMenuItems] = useState<LiveMenuItem[]>(data.menuItems);
  const [blogPosts, setBlogPosts] = useState<BlogPostIndexItem[]>(data.blogPosts);
  const [socialLinks, setSocialLinks] = useState<SocialLinksMap>(data.socialLinks);
  const [cookieConfig, setCookieConfig] = useState<CookieConfig>(data.cookieConfig);
  const [siteEffects, setSiteEffects] = useState<SiteEffectsConfig>(data.siteEffects);
  const [isSavingSiteEffects, setIsSavingSiteEffects] = useState(false);
  const [isSavingCookieConfig, setIsSavingCookieConfig] = useState(false);
  const [contentModal, setContentModal] = useState<ContentModalState>(null);
  const [isSavingContent, setIsSavingContent] = useState(false);
  const [cmsNotice, setCmsNotice] = useState<string | null>(null);
  const [dbInfo, setDbInfo] = useState<CloudflareDbInfo>(data.dbInfo);
  const [storageMode, setStorageMode] = useState<BookingStorageMode>(
    data.system.storageMode
  );
  const [bookingsError, setBookingsError] = useState<string | null>(data.bookingsError);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [updatingBookingId, setUpdatingBookingId] = useState<string | null>(null);
  const [deletingBookingId, setDeletingBookingId] = useState<string | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<AdminBookingRecord | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [unreadBookingIds, setUnreadBookingIds] = useState<string[]>(() =>
    data.initialBookings.filter((b) => b.status === 'pending').map((b) => b.id)
  );
  const knownBookingIdsRef = useRef<Set<string>>(
    new Set(data.initialBookings.map((b) => b.id))
  );
  const knownEnquiryIdsRef = useRef<Set<string>>(
    new Set(data.initialEnquiries.map((e) => e.id))
  );
  const knownNewsletterIdsRef = useRef<Set<string>>(
    new Set(data.initialNewsletter.map((n) => n.id))
  );
  const readIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    try {
      const raw = localStorage.getItem(READ_NOTIFICATIONS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        const readSet = new Set(parsed.filter((v): v is string => typeof v === 'string'));
        readIdsRef.current = readSet;
        setUnreadBookingIds((prev) => prev.filter((id) => !readSet.has(id)));
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const markNotificationsRead = (ids: string[]) => {
    if (ids.length === 0) return;
    for (const id of ids) {
      readIdsRef.current.add(id);
    }
    try {
      const serialized = JSON.stringify(Array.from(readIdsRef.current).slice(-500));
      localStorage.setItem(READ_NOTIFICATIONS_KEY, serialized);
    } catch {
      // Ignore storage quota errors
    }
    setUnreadBookingIds((prev) => prev.filter((id) => !ids.includes(id)));
  };

  // Lock background page & sidebar scroll while an overlay modal is open
  useEffect(() => {
    if (!selectedBooking && !contentModal && !userModal) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [selectedBooking, contentModal, userModal]);

  // Automatic background polling for new bookings / enquiries (every 15s)
  useEffect(() => {
    const pollBookings = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const [res, enqRes, nlRes] = await Promise.all([
          fetch('/api/admin/bookings?limit=100', { cache: 'no-store' }),
          fetch('/api/admin/enquiries?limit=100', { cache: 'no-store' }),
          fetch('/api/admin/newsletter?limit=200', { cache: 'no-store' }),
        ]);
        if (res.ok) {
          const payload = (await res.json()) as {
            ok?: boolean;
            mode?: BookingStorageMode;
            bookings?: AdminBookingRecord[];
          };
          if (payload.ok && payload.bookings) {
            const incoming = payload.bookings;
            const newlyArrived = incoming.filter(
              (b) => !knownBookingIdsRef.current.has(b.id)
            );
            if (newlyArrived.length > 0) {
              for (const item of newlyArrived) {
                knownBookingIdsRef.current.add(item.id);
              }
              setUnreadBookingIds((prev) => [
                ...newlyArrived.map((b) => b.id),
                ...prev.filter((id) => !newlyArrived.some((n) => n.id === id)),
              ]);
              const latest = newlyArrived[0]!;
              setCmsNotice(
                `New ${latest.stayType === 'venues' ? 'venue enquiry' : 'booking'} from ${latest.guestName} (${latest.selectedName} · ${latest.property}).`
              );
            }
            setBookings(incoming);
            if (payload.mode) setStorageMode(payload.mode);
          }
        }

        if (enqRes.ok) {
          const enqPayload = (await enqRes.json()) as {
            ok?: boolean;
            enquiries?: AdminEnquiryRecord[];
          };
          if (enqPayload.ok && enqPayload.enquiries) {
            const incomingEnq = enqPayload.enquiries;
            const newEnq = incomingEnq.filter(
              (e) => !knownEnquiryIdsRef.current.has(e.id)
            );
            if (newEnq.length > 0) {
              for (const item of newEnq) {
                knownEnquiryIdsRef.current.add(item.id);
              }
              const latestEnq = newEnq[0]!;
              setCmsNotice(
                `New ${latestEnq.source} enquiry from ${latestEnq.name} (${latestEnq.property}).`
              );
            }
            setEnquiries(incomingEnq);
          }
        }

        if (nlRes.ok) {
          const nlPayload = (await nlRes.json()) as {
            ok?: boolean;
            subscribers?: AdminNewsletterRecord[];
          };
          if (nlPayload.ok && nlPayload.subscribers) {
            const incomingNl = nlPayload.subscribers;
            const newNl = incomingNl.filter(
              (n) => !knownNewsletterIdsRef.current.has(n.id)
            );
            if (newNl.length > 0) {
              for (const item of newNl) {
                knownNewsletterIdsRef.current.add(item.id);
              }
              const latestNl = newNl[0]!;
              setCmsNotice(`New newsletter subscriber: ${latestNl.email}.`);
            }
            setNewsletter(incomingNl);
          }
        }
      } catch {
        // Silent background poll retry on next interval
      }
    };

    const timer = window.setInterval(() => {
      void pollBookings();
    }, 15_000);
    return () => window.clearInterval(timer);
  }, []);

  // Booking filters
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingPropertyFilter, setBookingPropertyFilter] = useState<
    'all' | 'bodhgaya' | 'dhanbad'
  >('all');
  const [bookingTypeFilter, setBookingTypeFilter] = useState<'all' | 'rooms' | 'venues'>(
    'all'
  );
  const [bookingStatusFilter, setBookingStatusFilter] = useState<'all' | BookingStatus>(
    'all'
  );

  // Property filter for rooms/venues
  const [propertyFilter, setPropertyFilter] = useState<'all' | 'bodhgaya' | 'dhanbad'>(
    'all'
  );
  const [draggedGalleryKey, setDraggedGalleryKey] = useState<string | null>(null);
  const [gallerySectionFilter, setGallerySectionFilter] = useState<string>('all');
  const [confirmDeleteGalleryKey, setConfirmDeleteGalleryKey] = useState<string | null>(
    null
  );

  // Consent Audit filters
  const [consentRange, setConsentRange] = useState<'today' | '7d' | '30d' | 'all'>('all');
  const [consentFrom, setConsentFrom] = useState('');
  const [consentTo, setConsentTo] = useState('');
  const [consentActionFilter, setConsentActionFilter] = useState<
    'all' | 'accept_all' | 'essential' | 'custom'
  >('all');
  const [consentLangFilter, setConsentLangFilter] = useState<'all' | 'en' | 'hi'>('all');
  const [consentIdSearch, setConsentIdSearch] = useState('');
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // Dining menu filters
  const [menuSearch, setMenuSearch] = useState('');
  const [menuGroupFilter, setMenuGroupFilter] = useState<string>('all');
  const [menuDietFilter, setMenuDietFilter] = useState<
    'all' | 'veg' | 'non-veg' | 'both'
  >('all');

  const allRooms = useMemo(() => properties.flatMap((p) => p.rooms), [properties]);
  const allVenues = useMemo(() => properties.flatMap((p) => p.eventVenues), [properties]);
  const allExperiences = useMemo(
    () => properties.flatMap((p) => p.experiences),
    [properties]
  );

  const bookingStats = useMemo(() => {
    const pending = bookings.filter((b) => b.status === 'pending').length;
    const confirmed = bookings.filter(
      (b) => b.status === 'confirmed' || b.status === 'checked_in'
    ).length;
    const checkedIn = bookings.filter((b) => b.status === 'checked_in').length;
    const checkedInRooms = bookings.filter(
      (b) => b.stayType === 'rooms' && b.status === 'checked_in'
    ).length;
    const bodhgayaCount = bookings.filter((b) => b.property === 'bodhgaya').length;
    const dhanbadCount = bookings.filter((b) => b.property === 'dhanbad').length;
    return {
      total: bookings.length,
      pending,
      confirmed,
      checkedIn,
      checkedInRooms,
      bodhgayaCount,
      dhanbadCount,
    };
  }, [bookings]);

  const freeRooms = useMemo(
    () => Math.max(0, allRooms.length - bookingStats.checkedInRooms),
    [allRooms.length, bookingStats.checkedInRooms]
  );

  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      if (bookingPropertyFilter !== 'all' && b.property !== bookingPropertyFilter) {
        return false;
      }
      if (bookingTypeFilter !== 'all' && b.stayType !== bookingTypeFilter) {
        return false;
      }
      if (bookingStatusFilter !== 'all' && b.status !== bookingStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        b.referenceCode.toLowerCase().includes(q) ||
        b.guestName.toLowerCase().includes(q) ||
        b.guestEmail.toLowerCase().includes(q) ||
        b.guestPhone.toLowerCase().includes(q) ||
        b.selectedName.toLowerCase().includes(q)
      );
    });
  }, [
    bookings,
    bookingSearch,
    bookingPropertyFilter,
    bookingTypeFilter,
    bookingStatusFilter,
  ]);

  const filteredMenu = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    return menuItems
      .map((item, originalIndex) => ({ item, originalIndex }))
      .filter(({ item }) => {
        if (menuGroupFilter !== 'all' && item.group !== menuGroupFilter) return false;
        if (menuDietFilter !== 'all' && item.diet !== menuDietFilter) return false;
        if (!q) return true;
        return (
          item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q)
        );
      });
  }, [menuItems, menuSearch, menuGroupFilter, menuDietFilter]);

  const handleSaveContent = async (payload: Record<string, unknown>) => {
    setIsSavingContent(true);
    setBookingsError(null);
    setCmsNotice(null);
    try {
      const res = await fetch('/api/admin/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = (await res.json()) as {
        ok?: boolean;
        error?: string;
        backend?: string;
        properties?: Property[];
        menuItems?: LiveMenuItem[];
        blogPosts?: BlogPostIndexItem[];
        socialLinks?: SocialLinksMap;
      };
      if (!res.ok || !result.ok) {
        setBookingsError(result.error || 'Unable to save content changes.');
        return;
      }
      if (result.properties) setProperties(result.properties);
      if (result.menuItems) setMenuItems(result.menuItems);
      if (result.blogPosts) setBlogPosts(result.blogPosts);
      if (result.socialLinks) setSocialLinks(result.socialLinks);
      setContentModal(null);
      setCmsNotice(`Changes saved to ${result.backend || 'storage'}.`);
    } catch {
      setBookingsError('Network error while saving content changes.');
    } finally {
      setIsSavingContent(false);
    }
  };

  const handleSaveUser = async (payload: {
    mode: 'create' | 'edit';
    userId?: string;
    data: {
      username?: string;
      fullName: string;
      email: string;
      role: PublicAdminUser['role'];
      status: PublicAdminUser['status'];
      password?: string;
    };
  }) => {
    setIsSavingUser(true);
    setBookingsError(null);
    setCmsNotice(null);
    try {
      const endpoint =
        payload.mode === 'create'
          ? '/api/admin/users'
          : `/api/admin/users/${encodeURIComponent(payload.userId || '')}`;
      const method = payload.mode === 'create' ? 'POST' : 'PATCH';
      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload.data),
      });
      const result = (await res.json()) as {
        ok?: boolean;
        error?: string;
        users?: PublicAdminUser[];
      };
      if (!res.ok || !result.ok) {
        setBookingsError(result.error || 'Unable to save user.');
        return;
      }
      if (result.users) setUsers(result.users);
      setUserModal(null);
      setCmsNotice(
        payload.mode === 'create' ? 'Admin user created.' : 'Admin user updated.'
      );
    } catch {
      setBookingsError('Network error while saving user.');
    } finally {
      setIsSavingUser(false);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    setBookingsError(null);
    setCmsNotice(null);
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}`, {
        method: 'DELETE',
      });
      const result = (await res.json()) as {
        ok?: boolean;
        error?: string;
        users?: PublicAdminUser[];
      };
      if (!res.ok || !result.ok) {
        setBookingsError(result.error || 'Unable to delete user.');
        return;
      }
      if (result.users) setUsers(result.users);
      setCmsNotice('Admin user removed.');
    } catch {
      setBookingsError('Network error while deleting user.');
    }
  };

  const handleRefreshBookings = async () => {
    setIsRefreshing(true);
    setBookingsError(null);
    try {
      const [bookingsRes, dbRes] = await Promise.all([
        fetch('/api/admin/bookings?limit=200', { cache: 'no-store' }),
        fetch('/api/admin/db-info', { cache: 'no-store' }),
      ]);
      const payload = (await bookingsRes.json()) as {
        ok?: boolean;
        mode?: BookingStorageMode;
        bookings?: AdminBookingRecord[];
        error?: string;
      };
      if (!bookingsRes.ok || !payload.ok) {
        setBookingsError(payload.error || 'Failed to refresh bookings.');
      } else {
        setBookings(payload.bookings ?? []);
        if (payload.mode) setStorageMode(payload.mode);
      }

      if (dbRes.ok) {
        const dbPayload = (await dbRes.json()) as {
          ok?: boolean;
          dbInfo?: CloudflareDbInfo;
        };
        if (dbPayload.ok && dbPayload.dbInfo) {
          setDbInfo(dbPayload.dbInfo);
        }
      }
    } catch {
      setBookingsError('Network error while refreshing data.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleEnquiryStatusChange = async (id: string, nextStatus: EnquiryStatus) => {
    setBookingsError(null);
    try {
      const res = await fetch('/api/admin/enquiries', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: nextStatus }),
      });
      if (!res.ok) {
        setBookingsError('Unable to update enquiry status.');
        return;
      }
      setEnquiries((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item))
      );
    } catch {
      setBookingsError('Network error while updating enquiry status.');
    }
  };

  const handleNewsletterStatusChange = async (
    id: string,
    nextStatus: NewsletterSubscriberStatus
  ) => {
    setBookingsError(null);
    try {
      const res = await fetch('/api/admin/newsletter', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: nextStatus }),
      });
      if (!res.ok) {
        setBookingsError('Unable to update newsletter subscriber status.');
        return;
      }
      setNewsletter((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, status: nextStatus, updatedAt: new Date().toISOString() }
            : item
        )
      );
    } catch {
      setBookingsError('Network error while updating newsletter subscriber status.');
    }
  };

  const handleSaveCookieConfig = async () => {
    setIsSavingCookieConfig(true);
    setBookingsError(null);
    try {
      const res = await fetch('/api/admin/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_cookie_config',
          data: {
            bannerEnabled: cookieConfig.bannerEnabled,
            bannerTitle: cookieConfig.bannerTitle,
            bannerMessage: cookieConfig.bannerMessage,
            cookieMaxAgeDays: Number(cookieConfig.cookieMaxAgeDays) || 180,
            defaultAnalytics: cookieConfig.defaultAnalytics,
            defaultPersonalization: cookieConfig.defaultPersonalization,
            collectDeviceInfo: cookieConfig.collectDeviceInfo,
            privacyPolicyUrl: cookieConfig.privacyPolicyUrl,
          },
        }),
      });
      const payload = (await res.json()) as {
        ok?: boolean;
        error?: string;
        cookieConfig?: CookieConfig;
      };
      if (!res.ok || !payload.ok) {
        setBookingsError(payload.error || 'Unable to save cookie configuration.');
        return;
      }
      if (payload.cookieConfig) {
        setCookieConfig(payload.cookieConfig);
      }
      setCmsNotice(
        `Cookie configuration updated (v${payload.cookieConfig?.version ?? cookieConfig.version + 1}). Main site cookies and device telemetry will sync automatically.`
      );
    } catch {
      setBookingsError('Network error while saving cookie configuration.');
    } finally {
      setIsSavingCookieConfig(false);
    }
  };

  const handleSaveSiteEffects = async () => {
    setIsSavingSiteEffects(true);
    setBookingsError(null);
    try {
      const res = await fetch('/api/admin/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update_site_effects', data: siteEffects }),
      });
      const payload = (await res.json()) as {
        ok?: boolean;
        error?: string;
        siteEffects?: SiteEffectsConfig;
      };
      if (!res.ok || !payload.ok) {
        setBookingsError(payload.error || 'Unable to save seasonal effects.');
        return;
      }
      if (payload.siteEffects) setSiteEffects(payload.siteEffects);
      setCmsNotice('Seasonal effects saved. Public pages will update shortly.');
    } catch {
      setBookingsError('Network error while saving seasonal effects.');
    } finally {
      setIsSavingSiteEffects(false);
    }
  };

  const handleStatusChange = async (id: string, nextStatus: BookingStatus) => {
    setUpdatingBookingId(id);
    setBookingsError(null);
    try {
      const res = await fetch(`/api/admin/bookings/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const payload = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !payload.ok) {
        setBookingsError(payload.error || 'Unable to update booking status.');
        return;
      }
      setBookings((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item))
      );
      setSelectedBooking((prev) =>
        prev && prev.id === id ? { ...prev, status: nextStatus } : prev
      );
    } catch {
      setBookingsError('Network error while updating booking status.');
    } finally {
      setUpdatingBookingId(null);
    }
  };

  const handleDeleteBooking = async (booking: AdminBookingRecord) => {
    if (!window.confirm(`Delete booking ${booking.referenceCode}? This cannot be undone.`)) {
      return;
    }

    setDeletingBookingId(booking.id);
    setBookingsError(null);
    try {
      const res = await fetch(`/api/admin/bookings/${encodeURIComponent(booking.id)}`, {
        method: 'DELETE',
      });
      const payload = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !payload.ok) {
        setBookingsError(payload.error || 'Unable to delete booking.');
        return;
      }

      setBookings((prev) => prev.filter((item) => item.id !== booking.id));
      setSelectedBooking((prev) => (prev?.id === booking.id ? null : prev));
      setUnreadBookingIds((prev) => prev.filter((id) => id !== booking.id));
      knownBookingIdsRef.current.delete(booking.id);
      setCmsNotice(`Booking ${booking.referenceCode} deleted.`);
    } catch {
      setBookingsError('Network error while deleting booking.');
    } finally {
      setDeletingBookingId(null);
    }
  };

  const downloadCsv = (
    filenamePrefix: string,
    headers: string[],
    rows: Array<Array<string | null | undefined>>
  ) => {
    const headerLine = headers.map((h) => csvEscape(h)).join(',');
    const bodyLines = rows.map((row) => row.map((cell) => csvEscape(cell)).join(','));
    const csv = [headerLine, ...bodyLines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filenamePrefix}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    downloadCsv(
      'sambodhi-bookings',
      [
        'Reference Code',
        'Property',
        'Stay Type',
        'Selection',
        'Check In',
        'Check Out',
        'Guests',
        'Guest Name',
        'Guest Email',
        'Guest Phone',
        'Status',
        'Notes',
        'Created At',
      ],
      filteredBookings.map((b) => [
        b.referenceCode,
        b.property,
        b.stayType,
        b.selectedName,
        b.checkIn,
        b.checkOut,
        b.guests,
        b.guestName,
        b.guestEmail,
        b.guestPhone,
        b.status,
        b.notes,
        b.createdAt,
      ])
    );
  };

  const handleExportEnquiriesCsv = () => {
    downloadCsv(
      'sambodhi-enquiries',
      [
        'Reference Code',
        'Source',
        'Property',
        'Guest Name',
        'Email',
        'Phone',
        'Subject',
        'Message',
        'Status',
        'Created At',
      ],
      enquiries.map((e) => [
        e.referenceCode,
        e.source,
        e.property,
        e.name,
        e.email,
        e.phone,
        e.subject,
        e.message,
        e.status,
        e.createdAt,
      ])
    );
  };

  const handleExportNewsletterCsv = () => {
    downloadCsv(
      'sambodhi-newsletter',
      ['Email', 'Source', 'Status', 'Subscribed At', 'Updated At'],
      newsletter.map((sub) => [
        sub.email,
        sub.source,
        sub.status,
        sub.createdAt,
        sub.updatedAt,
      ])
    );
  };

  const storageBadge = getStorageLabel(storageMode);

  // Keep activeTab valid when switching role previews
  useEffect(() => {
    if (!roleProfile.allowedTabs.includes(activeTab)) {
      setActiveTab('overview');
    }
  }, [activeTab, roleProfile]);

  const baseNavGroups: Array<{
    label: string;
    items: Array<{
      id: AdminTab;
      label: string;
      icon: typeof LayoutDashboard;
    }>;
  }> = [
    {
      label: 'Operations',
      items: [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        { id: 'bookings', label: 'Bookings', icon: CalendarCheck },
        { id: 'database', label: 'Consent Audit', icon: ShieldCheck },
      ],
    },
    {
      label: 'Catalog & Content',
      items: [
        { id: 'properties', label: 'Properties & Rooms', icon: BedDouble },
        { id: 'gallery', label: 'Gallery Images', icon: Images },
        { id: 'venues', label: 'Venues & Experiences', icon: Sparkles },
        { id: 'dining', label: 'Dining & Menu', icon: UtensilsCrossed },
        { id: 'blog', label: 'Blog & Content', icon: BookOpen },
        { id: 'seasonal', label: 'Seasonal Effects', icon: Leaf },
      ],
    },
    {
      label: 'Administration',
      items: [
        { id: 'users', label: 'User Management', icon: Users },
      ],
    },
  ];

  const navGroups = baseNavGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        roleProfile.allowedTabs.includes(item.id)
      ),
    }))
    .filter((group) => group.items.length > 0);

  const selectTab = (tab: AdminTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await fetch('/api/admin/logout', { method: 'POST' });
    } finally {
      router.refresh();
    }
  };

  const isModalOpen = Boolean(selectedBooking || contentModal || userModal);

  return (
    <div
      className={`${styles.shell} ${sidebarCollapsed ? styles.shellCollapsed : ''} ${
        isModalOpen ? styles.shellModalOpen : ''
      }`}
    >
      {mobileMenuOpen ? (
        <div
          className={styles.mobileBackdrop}
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      ) : null}

      <aside
        className={`${styles.sidebar} ${
          sidebarCollapsed ? styles.sidebarCollapsed : ''
        } ${mobileMenuOpen ? styles.sidebarOpen : ''}`}
        aria-label="Admin navigation"
        data-lenis-prevent
      >
        <div>
          <div className={styles.brandBlock}>
            <div className={styles.brandIdentity}>
              <Image
                src="/images/logo.webp"
                alt="Sambodhi Retreat"
                width={38}
                height={38}
                className={styles.brandLogo}
              />
              {!sidebarCollapsed ? (
                <div>
                  <div className={styles.brandTitle}>Sambodhi Retreat</div>
                  <div className={styles.brandSub}>Admin Portal</div>
                </div>
              ) : null}
            </div>
          </div>

          <nav className={styles.navList}>
            {navGroups.map((group) => (
              <div key={group.label}>
                {!sidebarCollapsed ? (
                  <div className={styles.navGroupLabel}>{group.label}</div>
                ) : null}
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectTab(item.id)}
                      title={sidebarCollapsed ? item.label : undefined}
                      className={`${styles.navButton} ${
                        isActive ? styles.navButtonActive : ''
                      }`}
                    >
                      <span className={styles.navButtonLeft}>
                        <Icon size={17} />
                        {!sidebarCollapsed ? <span>{item.label}</span> : null}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        <div className={styles.sidebarFooter}>
          <div className={styles.sidebarUserInfo}>
            <span className={styles.sidebarAvatar}>
              {adminUsername.slice(0, 2).toUpperCase()}
            </span>
            {!sidebarCollapsed ? (
              <div style={{ minWidth: 0 }}>
                <div className={styles.sidebarUserName}>{adminUsername}</div>
                <div className={styles.sidebarUserRole}>{roleProfile.label}</div>
              </div>
            ) : null}
          </div>
          <button
            type="button"
            className={styles.sidebarLogoutBtn}
            onClick={handleLogout}
            disabled={isLoggingOut}
            title="Sign Out"
            aria-label="Sign Out"
          >
            <LogOut size={15} />
          </button>
        </div>
      </aside>

      <div className={styles.mainArea}>
        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <button
              type="button"
              className={styles.collapseBtn}
              onClick={() => setSidebarCollapsed((v) => !v)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen size={15} />
              ) : (
                <PanelLeftClose size={15} />
              )}
            </button>
            <button
              type="button"
              className={styles.mobileMenuBtn}
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <div className={styles.topbarTitleGroup}>
              <h1 className={styles.topbarTitle}>{TAB_META[activeTab].title}</h1>
              <div className={styles.topbarBreadcrumb}>
                Sambodhi Retreat / {TAB_META[activeTab].title}
              </div>
            </div>
          </div>

          <div className={styles.topbarActions}>
            <div className={styles.searchShell}>
              <Search size={15} />
              <input
                type="search"
                className={styles.searchInput}
                placeholder="Search bookings by ref, guest, or room…"
                value={bookingSearch}
                onChange={(e) => {
                  setBookingSearch(e.target.value);
                  if (activeTab !== 'bookings' && e.target.value.trim()) {
                    setActiveTab('bookings');
                  }
                }}
              />
            </div>
            <span
              className={styles.badge}
              style={{
                background: '#ffffff',
                border: '1px solid rgba(18, 36, 30, 0.14)',
                color: '#12241e',
                padding: '0.45rem 0.85rem',
                fontSize: '0.82rem',
                fontWeight: 600,
              }}
            >
              <Calendar size={14} aria-hidden="true" />
              <span>
                {new Intl.DateTimeFormat('en-GB', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                }).format(new Date())}
              </span>
            </span>
            <div className={styles.notificationWrap}>
              <button
                type="button"
                className={styles.iconCircleBtn}
                onClick={() => setNotificationsOpen((v) => !v)}
                aria-label="Notifications"
                title="Booking & enquiry notifications"
              >
                <Bell size={16} />
              </button>
              {unreadBookingIds.length > 0 ? (
                <span className={styles.notificationBadge}>
                  {unreadBookingIds.length > 99 ? '99+' : unreadBookingIds.length}
                </span>
              ) : null}

              {notificationsOpen ? (
                <div className={styles.notificationPopover} data-lenis-prevent>
                  <div className={styles.notificationHeader}>
                    <span>Incoming Bookings ({unreadBookingIds.length} unread)</span>
                    {unreadBookingIds.length > 0 ? (
                      <button
                        type="button"
                        className={`${styles.btn} ${styles.btnCompact}`}
                        onClick={() => markNotificationsRead(unreadBookingIds)}
                      >
                        Mark all read
                      </button>
                    ) : null}
                  </div>
                  <div className={styles.notificationList}>
                    {bookings.length === 0 ? (
                      <div
                        className={styles.emptyState}
                        style={{ padding: '1.5rem 1rem' }}
                      >
                        No bookings or enquiries yet.
                      </div>
                    ) : (
                      bookings.slice(0, 8).map((b) => {
                        const isUnread = unreadBookingIds.includes(b.id);
                        return (
                          <button
                            key={b.id}
                            type="button"
                            className={`${styles.notificationItem} ${
                              isUnread ? styles.notificationUnread : ''
                            }`}
                            onClick={() => {
                              setNotificationsOpen(false);
                              setSelectedBooking(b);
                              markNotificationsRead([b.id]);
                            }}
                          >
                            <div className={styles.notificationTitle}>
                              {b.guestName} · {b.selectedName}
                            </div>
                            <div className={styles.notificationMeta}>
                              <span style={{ textTransform: 'capitalize' }}>
                                {b.property}
                              </span>{' '}
                              · {b.referenceCode} · {formatDate(b.createdAt)}
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              ) : null}
            </div>
            <button
              type="button"
              className={styles.iconCircleBtn}
              onClick={handleRefreshBookings}
              disabled={isRefreshing}
              title="Refresh bookings & D1 info"
              aria-label="Refresh bookings and database info"
            >
              <RefreshCw size={16} />
            </button>
            <Link href="/" className={styles.viewSiteBtn}>
              <span>View Public Site</span>
              <ExternalLink size={14} />
            </Link>
          </div>
        </header>

        <main className={styles.content}>
          <div className={styles.heroHeader}>
            <div>
              <h2 className={styles.pageTitle}>
                {activeTab === 'overview'
                  ? `Welcome back, ${adminUsername}`
                  : TAB_META[activeTab].title}
              </h2>
              <p className={styles.pageSubtitle}>{TAB_META[activeTab].subtitle}</p>
            </div>
            <div className={styles.filterGroup}>
              {roleProfile.canManageBookings ? (
                <>
                  <button
                    type="button"
                    className={`${styles.btn} ${styles.btnSky}`}
                    onClick={handleExportCsv}
                  >
                    <Download size={15} />
                    <span>Export Bookings (.csv)</span>
                  </button>
                  <button
                    type="button"
                    className={`${styles.btn} ${styles.btnPrimary}`}
                    onClick={() => setActiveTab('bookings')}
                  >
                    <CalendarCheck size={15} />
                    <span>Manage All Bookings</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className={`${styles.btn} ${styles.btnPrimary}`}
                  onClick={() => setActiveTab('blog')}
                >
                  <Plus size={15} />
                  <span>Editorial Studio</span>
                </button>
              )}
            </div>
          </div>
          {storageMode === 'unconfigured' ? (
            <div className={styles.banner}>
              <div>
                <div className={styles.bannerTitle}>
                  Cloudflare D1 booking storage is not connected in this environment
                </div>
                <div>
                  Property, room, venue, menu, and blog records are loaded live from the
                  codebase. To view and update live guest bookings, configure{' '}
                  <span className={styles.mono}>CLOUDFLARE_BOOKING_WORKER_URL</span> +{' '}
                  <span className={styles.mono}>CLOUDFLARE_ADMIN_API_TOKEN</span> or
                  Cloudflare D1 credentials in{' '}
                  <span className={styles.mono}>.env.local</span>.
                </div>
              </div>
              <button
                type="button"
                className={styles.btn}
                onClick={() => setActiveTab('database')}
              >
                View Consent Audit
              </button>
            </div>
          ) : null}

          {bookingsError ? (
            <div className={`${styles.banner} ${styles.bannerError}`}>
              <div>
                <div className={styles.bannerTitle}>Notice</div>
                <div>{bookingsError}</div>
              </div>
            </div>
          ) : null}

          {cmsNotice ? (
            <div className={styles.banner}>
              <div>
                <div className={styles.bannerTitle}>Content Updated</div>
                <div>{cmsNotice}</div>
              </div>
              <button
                type="button"
                className={styles.btn}
                onClick={() => setCmsNotice(null)}
              >
                Dismiss
              </button>
            </div>
          ) : null}

          {activeTab === 'overview' && effectiveRole === 'front_desk' ? (
            <>
              <section className={styles.kpiGrid} aria-label="Front Desk metrics">
                <div className={`${styles.kpiCard} ${styles.kpiCardFeatured}`}>
                  <div className={styles.kpiHeader}>
                    <span>Pending Arrivals</span>
                    <button
                      type="button"
                      className={styles.kpiArrowBtn}
                      onClick={() => setActiveTab('bookings')}
                      aria-label="Open arrivals queue"
                    >
                      <ArrowUpRight size={15} />
                    </button>
                  </div>
                  <div className={styles.kpiValue}>{bookingStats.pending}</div>
                  <div className={styles.kpiMeta}>
                    <span className={styles.kpiPill}>Action needed</span>
                    <span>Awaiting confirmation</span>
                  </div>
                </div>

                <div className={styles.kpiCard}>
                  <div className={styles.kpiHeader}>
                    <span>Confirmed &amp; In-House</span>
                    <button
                      type="button"
                      className={styles.kpiArrowBtn}
                      onClick={() => setActiveTab('bookings')}
                      aria-label="View active stays"
                    >
                      <ArrowUpRight size={15} />
                    </button>
                  </div>
                  <div className={styles.kpiValue}>{bookingStats.confirmed}</div>
                  <div className={styles.kpiMeta}>
                    <span className={styles.kpiPill}>Active</span>
                    <span>Bodhgaya &amp; Dhanbad</span>
                  </div>
                </div>

                <div className={styles.kpiCard}>
                  <div className={styles.kpiHeader}>
                    <span>Open Enquiries</span>
                    <button
                      type="button"
                      className={styles.kpiArrowBtn}
                      onClick={() => setActiveTab('bookings')}
                      aria-label="View guest enquiries"
                    >
                      <ArrowUpRight size={15} />
                    </button>
                  </div>
                  <div className={styles.kpiValue}>
                    {enquiries.filter((e) => e.status === 'new').length}
                  </div>
                  <div className={styles.kpiMeta}>
                    <span className={styles.kpiPill}>{enquiries.length} total</span>
                    <span>Concierge desk</span>
                  </div>
                </div>

                <div className={styles.kpiCard}>
                  <div className={styles.kpiHeader}>
                    <span>Room Categories</span>
                    <button
                      type="button"
                      className={styles.kpiArrowBtn}
                      onClick={() => setActiveTab('properties')}
                      aria-label="View room tariffs"
                    >
                      <ArrowUpRight size={15} />
                    </button>
                  </div>
                  <div className={styles.kpiValue}>{allRooms.length}</div>
                  <div className={styles.kpiMeta}>
                    <span className={styles.kpiPill}>Tariffs</span>
                    <span>Live room lookup</span>
                  </div>
                </div>
              </section>

              <section className={styles.card}>
                <div className={styles.cardHeader}>
                  <div>
                    <h2 className={styles.cardTitle}>Concierge Check-In &amp; Arrivals Queue</h2>
                    <p className={styles.cardDesc}>
                      Confirm pending requests or check guests in with one click
                    </p>
                  </div>
                  <button
                    type="button"
                    className={styles.btn}
                    onClick={() => setActiveTab('bookings')}
                  >
                    Full Bookings Desk
                  </button>
                </div>
                {bookings.length === 0 ? (
                  <div className={styles.emptyState}>No guest reservations in queue.</div>
                ) : (
                  <div className={styles.tableWrap}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th>Reference</th>
                          <th>Guest</th>
                          <th>Property &amp; Room</th>
                          <th>Check-in</th>
                          <th>Status</th>
                          <th>Quick Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bookings.slice(0, 8).map((b) => (
                          <tr key={b.id}>
                            <td className={styles.mono}>{b.referenceCode}</td>
                            <td>
                              <div style={{ fontWeight: 600 }}>{b.guestName}</div>
                              <div className={styles.cardDesc}>{b.guestPhone}</div>
                            </td>
                            <td>
                              <div style={{ textTransform: 'capitalize', fontWeight: 600 }}>
                                {b.property}
                              </div>
                              <div className={styles.cardDesc}>{b.selectedName}</div>
                            </td>
                            <td>{formatDate(b.checkIn)}</td>
                            <td>
                              <span
                                className={`${styles.badge} ${getBookingStatusClass(
                                  b.status
                                )}`}
                              >
                                {b.status.replace('_', ' ')}
                              </span>
                            </td>
                            <td>
                              <div className={styles.rowActions}>
                                {b.status === 'pending' ? (
                                  <button
                                    type="button"
                                    className={`${styles.btn} ${styles.btnCompact} ${styles.btnPrimary}`}
                                    disabled={updatingBookingId === b.id}
                                    onClick={() =>
                                      void handleStatusChange(b.id, 'confirmed')
                                    }
                                  >
                                    Confirm
                                  </button>
                                ) : null}
                                {b.status === 'confirmed' ? (
                                  <button
                                    type="button"
                                    className={`${styles.btn} ${styles.btnCompact} ${styles.btnPrimary}`}
                                    disabled={updatingBookingId === b.id}
                                    onClick={() =>
                                      void handleStatusChange(b.id, 'checked_in')
                                    }
                                  >
                                    Check In
                                  </button>
                                ) : null}
                                <button
                                  type="button"
                                  className={`${styles.btn} ${styles.btnCompact}`}
                                  onClick={() => setSelectedBooking(b)}
                                >
                                  Inspect
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          ) : null}

          {activeTab === 'overview' && effectiveRole === 'editor' ? (
            <>
              <section className={styles.kpiGrid} aria-label="Editorial metrics">
                <div className={`${styles.kpiCard} ${styles.kpiCardFeatured}`}>
                  <div className={styles.kpiHeader}>
                    <span>Published Articles</span>
                    <button
                      type="button"
                      className={styles.kpiArrowBtn}
                      onClick={() => setActiveTab('blog')}
                      aria-label="Manage blog"
                    >
                      <ArrowUpRight size={15} />
                    </button>
                  </div>
                  <div className={styles.kpiValue}>{blogPosts.length}</div>
                  <div className={styles.kpiMeta}>
                    <span className={styles.kpiPill}>Live</span>
                    <span>Editorial journal</span>
                  </div>
                </div>

                <div className={styles.kpiCard}>
                  <div className={styles.kpiHeader}>
                    <span>Live Menu Dishes</span>
                    <button
                      type="button"
                      className={styles.kpiArrowBtn}
                      onClick={() => setActiveTab('dining')}
                      aria-label="Manage dining menu"
                    >
                      <ArrowUpRight size={15} />
                    </button>
                  </div>
                  <div className={styles.kpiValue}>{menuItems.length}</div>
                  <div className={styles.kpiMeta}>
                    <span className={styles.kpiPill}>{data.menuGroups.length} groups</span>
                    <span>On-site dining</span>
                  </div>
                </div>

                <div className={styles.kpiCard}>
                  <div className={styles.kpiHeader}>
                    <span>Estates &amp; Rooms</span>
                    <button
                      type="button"
                      className={styles.kpiArrowBtn}
                      onClick={() => setActiveTab('properties')}
                      aria-label="Edit properties and rooms"
                    >
                      <ArrowUpRight size={15} />
                    </button>
                  </div>
                  <div className={styles.kpiValue}>{allRooms.length}</div>
                  <div className={styles.kpiMeta}>
                    <span className={styles.kpiPill}>{properties.length} properties</span>
                    <span>Copy &amp; imagery</span>
                  </div>
                </div>

                <div className={styles.kpiCard}>
                  <div className={styles.kpiHeader}>
                    <span>Event Venues</span>
                    <button
                      type="button"
                      className={styles.kpiArrowBtn}
                      onClick={() => setActiveTab('venues')}
                      aria-label="View venues"
                    >
                      <ArrowUpRight size={15} />
                    </button>
                  </div>
                  <div className={styles.kpiValue}>{allVenues.length}</div>
                  <div className={styles.kpiMeta}>
                    <span className={styles.kpiPill}>{allExperiences.length} exp</span>
                    <span>Weddings &amp; banquets</span>
                  </div>
                </div>
              </section>

              <section className={styles.twoCol}>
                <div className={styles.card}>
                  <div className={styles.cardHeader}>
                    <div>
                      <h2 className={styles.cardTitle}>Quick Content Studio</h2>
                      <p className={styles.cardDesc}>
                        Publish updates directly to the live website
                      </p>
                    </div>
                  </div>
                  <div className={styles.filterGroup}>
                    <button
                      type="button"
                      className={`${styles.btn} ${styles.btnPrimary}`}
                      onClick={() =>
                        setContentModal({
                          type: 'blog_post',
                          index: -1,
                          post: {
                            slug: '',
                            title: '',
                            excerpt: '',
                            legacyAspxPath: '',
                            coverSrc: '/images/bodhgaya/dining/food.webp',
                            coverAlt: '',
                            tags: ['Bodhgaya'],
                          },
                        })
                      }
                    >
                      <Plus size={14} />
                      <span>New Blog Article</span>
                    </button>
                    <button
                      type="button"
                      className={styles.btn}
                      onClick={() =>
                        setContentModal({
                          type: 'menu_item',
                          index: -1,
                          item: {
                            name: '',
                            category: 'Special Menu',
                            group: 'special-asian',
                            price: '₹0',
                            image: '/images/menu-images/gulab-jamun.webp',
                            diet: 'veg',
                            bestseller: false,
                          },
                        })
                      }
                    >
                      <Plus size={14} />
                      <span>Add Menu Dish</span>
                    </button>
                    {properties.map((p) => (
                      <button
                        key={p.slug}
                        type="button"
                        className={styles.btn}
                        onClick={() => setContentModal({ type: 'property', property: p })}
                      >
                        <Pencil size={16} />
                        <span style={{ textTransform: 'capitalize' }}>Edit {p.slug}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className={styles.card}>
                  <div className={styles.cardHeader}>
                    <div>
                      <h2 className={styles.cardTitle}>Latest Journal Posts</h2>
                      <p className={styles.cardDesc}>Recent editorial stories</p>
                    </div>
                    <button
                      type="button"
                      className={styles.btn}
                      onClick={() => setActiveTab('blog')}
                    >
                      All Posts
                    </button>
                  </div>
                  <div className={styles.detailList}>
                    {blogPosts.slice(0, 4).map((post) => (
                      <div key={post.slug} className={styles.detailItem}>
                        <div className={styles.detailLabel}>
                          {post.tags.join(' · ')}
                        </div>
                        <div className={styles.detailValue}>{post.title}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </>
          ) : null}

          {activeTab === 'overview' &&
          (effectiveRole === 'super_admin' || effectiveRole === 'manager') ? (
            <>
              <section className={styles.kpiGrid} aria-label="Key metrics">
                <div className={styles.kpiCard}>
                  <div className={styles.kpiHeader}>
                    <span>Total Bookings</span>
                    <button
                      type="button"
                      className={`${styles.kpiIconChip} ${styles.kpiIconSky}`}
                      onClick={() => setActiveTab('bookings')}
                      aria-label="View bookings"
                      style={{ border: 'none', cursor: 'pointer' }}
                    >
                      <CalendarCheck size={17} />
                    </button>
                  </div>
                  <div className={styles.kpiValue}>{bookingStats.total}</div>
                  <div className={styles.kpiMeta}>
                    <span>
                      <strong style={{ color: '#145235' }}>{bookingStats.pending} pending</strong> ·{' '}
                      {bookingStats.confirmed} active stays
                    </span>
                  </div>
                </div>

                <div className={styles.kpiCard}>
                  <div className={styles.kpiHeader}>
                    <span>Pending Booking</span>
                    <button
                      type="button"
                      className={`${styles.kpiIconChip} ${styles.kpiIconAmber}`}
                      onClick={() => {
                        setBookingStatusFilter('pending');
                        setActiveTab('bookings');
                      }}
                      aria-label="View pending bookings"
                      style={{ border: 'none', cursor: 'pointer' }}
                    >
                      <Bell size={17} />
                    </button>
                  </div>
                  <div className={styles.kpiValue}>{bookingStats.pending}</div>
                  <div className={styles.kpiMeta}>
                    <span>
                      <strong style={{ color: '#b45309' }}>Action needed</strong> · Awaiting
                      confirmation
                    </span>
                  </div>
                </div>

                <div className={styles.kpiCard}>
                  <div className={styles.kpiHeader}>
                    <span>Total Checked-In</span>
                    <button
                      type="button"
                      className={`${styles.kpiIconChip} ${styles.kpiIconGreen}`}
                      onClick={() => {
                        setBookingStatusFilter('checked_in');
                        setActiveTab('bookings');
                      }}
                      aria-label="View checked-in guests"
                      style={{ border: 'none', cursor: 'pointer' }}
                    >
                      <Users size={17} />
                    </button>
                  </div>
                  <div className={styles.kpiValue}>{bookingStats.checkedIn}</div>
                  <div className={styles.kpiMeta}>
                    <span>
                      <strong style={{ color: '#145235' }}>In-house</strong> ·{' '}
                      {bookingStats.checkedInRooms} rooms occupied
                    </span>
                  </div>
                </div>

                <div className={styles.kpiCard}>
                  <div className={styles.kpiHeader}>
                    <span>Total Free Rooms</span>
                    <button
                      type="button"
                      className={`${styles.kpiIconChip} ${styles.kpiIconPurple}`}
                      onClick={() => setActiveTab('properties')}
                      aria-label="View properties and rooms"
                      style={{ border: 'none', cursor: 'pointer' }}
                    >
                      <BedDouble size={17} />
                    </button>
                  </div>
                  <div className={styles.kpiValue}>{freeRooms}</div>
                  <div className={styles.kpiMeta}>
                    <span>
                      <strong style={{ color: '#15803d' }}>{allRooms.length} total</strong> ·{' '}
                      {properties.length} estates
                    </span>
                  </div>
                </div>
              </section>

              <section className={styles.analyticsGrid}>
                <div className={styles.card}>
                  <div className={styles.cardHeader}>
                    <div>
                      <h2 className={styles.cardTitle}>Recent Bookings</h2>
                      <p className={styles.cardDesc}>
                        Latest reservation &amp; venue requests across Bodhgaya &amp; Dhanbad
                      </p>
                    </div>
                    <button
                      type="button"
                      className={styles.btn}
                      onClick={() => setActiveTab('bookings')}
                    >
                      View All ({bookings.length}) →
                    </button>
                  </div>

                  {bookings.length === 0 ? (
                    <div className={styles.emptyState}>
                      No bookings recorded yet in the connected storage.
                    </div>
                  ) : (
                    <div className={styles.tableWrap}>
                      <table className={styles.table}>
                        <thead>
                          <tr>
                            <th>Reference</th>
                            <th>Guest</th>
                            <th>Property</th>
                            <th>Selection</th>
                            <th>Dates</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {bookings.slice(0, 6).map((b) => (
                            <tr
                              key={b.id}
                              onClick={() => setSelectedBooking(b)}
                              style={{ cursor: 'pointer' }}
                            >
                              <td className={styles.mono}>{b.referenceCode}</td>
                              <td>
                                <div style={{ fontWeight: 600 }}>{b.guestName}</div>
                                <div className={styles.cardDesc}>{b.guestPhone}</div>
                              </td>
                              <td style={{ textTransform: 'capitalize' }}>{b.property}</td>
                              <td>{b.selectedName}</td>
                              <td>
                                {formatDate(b.checkIn)} → {formatDate(b.checkOut)}
                              </td>
                              <td>
                                <span
                                  className={`${styles.badge} ${getBookingStatusClass(
                                    b.status
                                  )}`}
                                >
                                  {b.status.replace('_', ' ')}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className={styles.card}>
                  <div className={styles.cardHeader}>
                    <div>
                      <h2 className={styles.cardTitle}>Estate &amp; Consent Pulse</h2>
                      <p className={styles.cardDesc}>Demand distribution &amp; quick actions</p>
                    </div>
                  </div>

                  {(() => {
                    const bgCount =
                      bookings.filter((b) => b.property === 'bodhgaya').length +
                      enquiries.filter((e) => e.property === 'bodhgaya').length;
                    const dhCount =
                      bookings.filter((b) => b.property === 'dhanbad').length +
                      enquiries.filter((e) => e.property === 'dhanbad').length;
                    const totalDemand = Math.max(1, bgCount + dhCount);
                    const totalConsents = Math.max(1, dbInfo.consentSummary.total);
                    const acceptPct = Math.round(
                      (dbInfo.consentSummary.acceptAll / totalConsents) * 100
                    );
                    return (
                      <div className={styles.trafficMiniList}>
                        {[
                          {
                            label: 'Bodhgaya Estate',
                            count: bgCount,
                            pct: Math.round((bgCount / totalDemand) * 100),
                          },
                          {
                            label: 'Dhanbad Estate',
                            count: dhCount,
                            pct: Math.round((dhCount / totalDemand) * 100),
                          },
                          {
                            label: 'Analytics Consents',
                            count: dbInfo.consentSummary.acceptAll,
                            pct: acceptPct,
                          },
                        ].map((row) => (
                          <div key={row.label}>
                            <div className={styles.trafficMiniHead}>
                              <span>{row.label}</span>
                              <span>
                                {row.count} ({row.pct}%)
                              </span>
                            </div>
                            <div className={styles.trafficMiniTrack}>
                              <div
                                className={styles.trafficMiniFill}
                                style={{ width: `${row.pct}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}

                  <div className={styles.quickActionList}>
                    <button
                      type="button"
                      className={styles.quickActionBtn}
                      onClick={handleExportCsv}
                    >
                      <Download size={15} />
                      <span>Export Bookings (.csv)</span>
                    </button>
                    <button
                      type="button"
                      className={styles.quickActionBtn}
                      onClick={() => setActiveTab('database')}
                    >
                      <Database size={15} />
                      <span>Inspect Cloudflare D1 ({dbInfo.consentSummary.total} consents)</span>
                    </button>
                    <button
                      type="button"
                      className={styles.quickActionBtn}
                      onClick={() => setActiveTab('properties')}
                    >
                      <BedDouble size={15} />
                      <span>Manage Properties &amp; Rooms</span>
                    </button>
                    <button
                      type="button"
                      className={styles.quickActionBtn}
                      onClick={() => setActiveTab('dining')}
                    >
                      <UtensilsCrossed size={15} />
                      <span>Update Dining &amp; Live Menu</span>
                    </button>
                  </div>
                </div>
              </section>

              <section className={styles.twoCol}>
                <div className={styles.card}>
                  <div className={styles.cardHeader}>
                    <div>
                      <h2 className={styles.cardTitle}>Booking Pipeline</h2>
                      <p className={styles.cardDesc}>
                        Distribution across reservation stages
                      </p>
                    </div>
                  </div>
                  <div className={styles.barChartWrap}>
                    {BOOKING_STATUSES.map((status, idx) => {
                      const count = bookings.filter((b) => b.status === status).length;
                      const maxCount = Math.max(
                        1,
                        ...BOOKING_STATUSES.map(
                          (s) => bookings.filter((b) => b.status === s).length
                        )
                      );
                      const heightPct =
                        bookings.length > 0
                          ? Math.max(20, Math.round((count / maxCount) * 100))
                          : 24 + idx * 10;
                      const isActive = count > 0;
                      return (
                        <div key={status} className={styles.barCol}>
                          <div className={styles.barTrack}>
                            <div
                              className={`${styles.barPill} ${
                                isActive
                                  ? status === 'confirmed' || status === 'completed'
                                    ? styles.barPillActive
                                    : styles.barPillSoft
                                  : styles.barPillStriped
                              }`}
                              style={{ height: `${heightPct}%` }}
                            >
                              {isActive ? (
                                <span className={styles.barTopValue}>{count}</span>
                              ) : null}
                            </div>
                          </div>
                          <div className={styles.barLabel}>
                            {status.replace('_', ' ')}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className={styles.card}>
                  <div className={styles.cardHeader}>
                    <div>
                      <h2 className={styles.cardTitle}>Traffic &amp; Analytics</h2>
                      <p className={styles.cardDesc}>
                        7-day visitor consents, bookings &amp; enquiries
                      </p>
                    </div>
                    <span className={`${styles.badge} ${styles.badgeSuccess}`}>
                      {bookings.length + enquiries.length + dbInfo.consentSummary.total} total
                    </span>
                  </div>
                  {(() => {
                    const days: Array<{ key: string; label: string; count: number }> = [];
                    const now = new Date();
                    for (let i = 6; i >= 0; i -= 1) {
                      const d = new Date(now);
                      d.setDate(now.getDate() - i);
                      const key = d.toISOString().slice(0, 10);
                      const label = d.toLocaleDateString('en-US', { weekday: 'short' });
                      days.push({ key, label, count: 0 });
                    }

                    const bumpDate = (iso: string | null | undefined) => {
                      if (!iso) return;
                      const dayKey = iso.slice(0, 10);
                      const bucket = days.find((d) => d.key === dayKey);
                      if (bucket) bucket.count += 1;
                    };

                    bookings.forEach((b) => bumpDate(b.createdAt));
                    enquiries.forEach((e) => bumpDate(e.createdAt));
                    dbInfo.recentConsents.forEach((c) => bumpDate(c.createdAt));

                    const maxVal = Math.max(1, ...days.map((d) => d.count));
                    const w = 280;
                    const h = 96;
                    const padX = 10;
                    const padY = 12;
                    const points = days.map((d, idx) => {
                      const x = padX + (idx * (w - padX * 2)) / 6;
                      const y = h - padY - (d.count / maxVal) * (h - padY * 2);
                      return { x, y, count: d.count, label: d.label };
                    });
                    const linePath = points
                      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
                      .join(' ');
                    const areaPath = `${linePath} L ${points[points.length - 1]!.x.toFixed(1)} ${(h - padY).toFixed(1)} L ${points[0]!.x.toFixed(1)} ${(h - padY).toFixed(1)} Z`;

                    const deviceEntries = [
                      { label: 'Desktop', count: dbInfo.consentSummary.devices.desktop ?? 0 },
                      { label: 'Mobile', count: dbInfo.consentSummary.devices.mobile ?? 0 },
                      { label: 'Tablet', count: dbInfo.consentSummary.devices.tablet ?? 0 },
                    ];
                    const deviceTotal = Math.max(
                      1,
                      deviceEntries.reduce((acc, item) => acc + item.count, 0)
                    );

                    const bgInterest =
                      bookings.filter((b) => b.property === 'bodhgaya').length +
                      enquiries.filter((e) => e.property === 'bodhgaya').length +
                      (dbInfo.consentSummary.preferredProperties.bodhgaya ?? 0);
                    const dhInterest =
                      bookings.filter((b) => b.property === 'dhanbad').length +
                      enquiries.filter((e) => e.property === 'dhanbad').length +
                      (dbInfo.consentSummary.preferredProperties.dhanbad ?? 0);
                    const estateTotal = Math.max(1, bgInterest + dhInterest);

                    return (
                      <>
                        <div className={styles.trafficChartBox}>
                          <svg
                            viewBox={`0 0 ${w} ${h}`}
                            className={styles.trafficSvg}
                            role="img"
                            aria-label="7-day traffic and activity trend"
                          >
                            <defs>
                              <linearGradient id="trafficAreaGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#1b6b44" stopOpacity="0.28" />
                                <stop offset="100%" stopColor="#1b6b44" stopOpacity="0.02" />
                              </linearGradient>
                            </defs>
                            <line
                              x1={padX}
                              y1={padY}
                              x2={w - padX}
                              y2={padY}
                              stroke="#eef2ef"
                              strokeDasharray="3 3"
                            />
                            <line
                              x1={padX}
                              y1={h / 2}
                              x2={w - padX}
                              y2={h / 2}
                              stroke="#eef2ef"
                              strokeDasharray="3 3"
                            />
                            <line
                              x1={padX}
                              y1={h - padY}
                              x2={w - padX}
                              y2={h - padY}
                              stroke="#e4eae6"
                            />
                            <path d={areaPath} fill="url(#trafficAreaGrad)" />
                            <path
                              d={linePath}
                              fill="none"
                              stroke="#155938"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            {points.map((p) => (
                              <circle
                                key={p.label}
                                cx={p.x}
                                cy={p.y}
                                r={p.count > 0 ? 3.8 : 2.6}
                                fill={p.count > 0 ? '#155938' : '#b7c7bd'}
                                stroke="#ffffff"
                                strokeWidth="1.5"
                              >
                                <title>{`${p.label}: ${p.count} events`}</title>
                              </circle>
                            ))}
                          </svg>
                          <div className={styles.trafficDays}>
                            {days.map((d) => (
                              <span key={d.key}>{d.label}</span>
                            ))}
                          </div>
                        </div>

                        <div className={styles.trafficSplitGrid}>
                          <div className={styles.trafficMiniList}>
                            <div className={styles.detailLabel}>Devices</div>
                            {deviceEntries.map((dev) => {
                              const pct = Math.round((dev.count / deviceTotal) * 100);
                              return (
                                <div key={dev.label}>
                                  <div className={styles.trafficMiniHead}>
                                    <span>{dev.label}</span>
                                    <span>{dev.count}</span>
                                  </div>
                                  <div className={styles.trafficMiniTrack}>
                                    <div
                                      className={styles.trafficMiniFill}
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          <div className={styles.trafficMiniList}>
                            <div className={styles.detailLabel}>Estate Demand</div>
                            {[
                              { label: 'Bodhgaya', count: bgInterest },
                              { label: 'Dhanbad', count: dhInterest },
                            ].map((est) => {
                              const pct = Math.round((est.count / estateTotal) * 100);
                              return (
                                <div key={est.label}>
                                  <div className={styles.trafficMiniHead}>
                                    <span>{est.label}</span>
                                    <span>{est.count}</span>
                                  </div>
                                  <div className={styles.trafficMiniTrack}>
                                    <div
                                      className={styles.trafficMiniFill}
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </section>

              <section className={styles.twoCol}>
                {properties.map((prop) => {
                  const propBookings = bookings.filter(
                    (b) => b.property === prop.slug
                  ).length;
                  return (
                    <div key={prop.slug} className={styles.card}>
                      <div className={styles.cardHeader}>
                        <div>
                          <h2 className={styles.cardTitle}>{prop.name}</h2>
                          <p className={styles.cardDesc}>{prop.locationLabel}</p>
                        </div>
                        <span
                          className={`${styles.badge} ${getVerificationClass(
                            prop.verificationStatus
                          )}`}
                        >
                          {prop.verificationStatus}
                        </span>
                      </div>

                      <div className={styles.detailList}>
                        <div className={styles.detailItem}>
                          <div className={styles.detailLabel}>Rooms & Cottages</div>
                          <div className={styles.detailValue}>{prop.rooms.length}</div>
                        </div>
                        <div className={styles.detailItem}>
                          <div className={styles.detailLabel}>Event Venues</div>
                          <div className={styles.detailValue}>
                            {prop.eventVenues.length}
                          </div>
                        </div>
                        <div className={styles.detailItem}>
                          <div className={styles.detailLabel}>Dining Venues</div>
                          <div className={styles.detailValue}>{prop.dining.length}</div>
                        </div>
                        <div className={styles.detailItem}>
                          <div className={styles.detailLabel}>Recorded Bookings</div>
                          <div className={styles.detailValue}>{propBookings}</div>
                        </div>
                        <div className={styles.detailItem}>
                          <div className={styles.detailLabel}>Primary Phone</div>
                          <div className={styles.detailValue}>
                            {prop.contact.phones[0] || '—'}
                          </div>
                        </div>
                        <div className={styles.detailItem}>
                          <div className={styles.detailLabel}>Primary Email</div>
                          <div className={styles.detailValue}>
                            {prop.contact.emails[0] || '—'}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </section>

              <section className={styles.card}>
                <div className={styles.cardHeader}>
                  <div>
                    <h2 className={styles.cardTitle}>Content & Verification Audit</h2>
                    <p className={styles.cardDesc}>
                      {data.verificationSummary.verified} verified ·{' '}
                      {data.verificationSummary.placeholder} placeholder ·{' '}
                      {data.verificationSummary.externalPending} external-pending
                    </p>
                  </div>
                </div>

                {data.verificationSummary.attentionItems.length === 0 ? (
                  <div className={styles.emptyState}>
                    All tracked property, room, venue, and contact records are verified.
                  </div>
                ) : (
                  <div className={styles.tableWrap}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th>Scope</th>
                          <th>Property</th>
                          <th>Item</th>
                          <th>Status</th>
                          <th>Notes</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.verificationSummary.attentionItems.map((item) => (
                          <tr key={item.id}>
                            <td>{item.scope}</td>
                            <td style={{ textTransform: 'capitalize' }}>
                              {item.property}
                            </td>
                            <td>{item.label}</td>
                            <td>
                              <span
                                className={`${styles.badge} ${getVerificationClass(
                                  item.status
                                )}`}
                              >
                                {item.status}
                              </span>
                            </td>
                            <td>{item.notes || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          ) : null}

          {activeTab === 'database' ? (() => {
            const totalEvents = dbInfo.consentSummary.total;
            const analyticsPct =
              totalEvents > 0
                ? Math.round((dbInfo.consentSummary.analyticsOptIn / totalEvents) * 100)
                : 0;
            const marketingPct =
              totalEvents > 0
                ? Math.round((dbInfo.consentSummary.marketingOptIn / totalEvents) * 100)
                : 0;
            const videosMapsPct =
              totalEvents > 0
                ? Math.round((dbInfo.consentSummary.videosMapsOptIn / totalEvents) * 100)
                : 0;

            const nowMs = Date.now();
            const filteredConsents = dbInfo.recentConsents.filter((c) => {
              const createdMs = new Date(c.createdAt).getTime();
              if (consentRange === 'today') {
                const startOfToday = new Date();
                startOfToday.setHours(0, 0, 0, 0);
                if (createdMs < startOfToday.getTime()) return false;
              } else if (consentRange === '7d') {
                if (nowMs - createdMs > 7 * 86400_000) return false;
              } else if (consentRange === '30d') {
                if (nowMs - createdMs > 30 * 86400_000) return false;
              }
              if (consentFrom && createdMs < new Date(consentFrom).getTime()) {
                return false;
              }
              if (consentTo && createdMs > new Date(consentTo).getTime() + 86400_000) {
                return false;
              }
              if (consentActionFilter === 'accept_all' && c.consentChoice !== 'all') {
                return false;
              }
              if (consentActionFilter === 'essential' && c.consentChoice !== 'essential') {
                return false;
              }
              if (consentActionFilter === 'custom' && c.consentChoice !== 'custom') {
                return false;
              }
              if (consentLangFilter !== 'all' && c.language !== consentLangFilter) {
                return false;
              }
              if (
                consentIdSearch.trim() &&
                !c.id.toLowerCase().includes(consentIdSearch.trim().toLowerCase())
              ) {
                return false;
              }
              return true;
            });

            const copyToClipboard = (val: string) => {
              if (typeof navigator !== 'undefined' && navigator.clipboard) {
                void navigator.clipboard.writeText(val);
              }
              setCopiedText(val);
              window.setTimeout(() => setCopiedText(null), 1600);
            };

            const exportConsentCsv = () => {
              const headers = [
                'Timestamp',
                'Anonymous ID',
                'Action',
                'Necessary',
                'Analytics',
                'Marketing',
                'Videos & Maps',
                'Language',
                'Masked IP',
                'Notice Version',
                'Notice Hash (SHA-256)',
              ];
              const rows = filteredConsents.map((c) => [
                c.createdAt,
                c.id,
                c.consentChoice,
                'true',
                String(c.analyticsEnabled),
                String(c.marketingEnabled),
                String(c.videosMapsEnabled),
                c.language.toUpperCase(),
                c.maskedIp,
                c.noticeVersion,
                c.noticeHash,
              ]);
              const csv = [headers, ...rows]
                .map((r) =>
                  r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
                )
                .join('\n');
              const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
              const url = URL.createObjectURL(blob);
              const link = document.createElement('a');
              link.href = url;
              link.download = `sambodhi-consent-audit-${new Date().toISOString().slice(0, 10)}.csv`;
              link.click();
              URL.revokeObjectURL(url);
            };

            const liveVersion = dbInfo.noticeHashes?.version ?? '2026-12-v1';
            const enHash = dbInfo.noticeHashes?.en ?? '—';
            const hiHash = dbInfo.noticeHashes?.hi ?? '—';

            return (
              <>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    marginBottom: '1rem',
                  }}
                >
                  <p className={styles.cardDesc} style={{ margin: 0 }}>
                    Every saved cookie choice, with the answer for each category at that
                    moment. IPs are masked before storage and each row carries the SHA-256 of
                    the exact notice shown. Rows cannot be edited.
                  </p>
                  <div className={styles.filterGroup}>
                    <button
                      type="button"
                      className={styles.btn}
                      onClick={() => void handleRefreshBookings()}
                      disabled={isRefreshing}
                    >
                      <RefreshCw size={14} />
                      <span>{isRefreshing ? 'Refreshing…' : 'Refresh'}</span>
                    </button>
                    <button
                      type="button"
                      className={`${styles.btn} ${styles.btnPrimary}`}
                      onClick={exportConsentCsv}
                      disabled={filteredConsents.length === 0}
                    >
                      <Download size={14} />
                      <span>Download CSV</span>
                    </button>
                  </div>
                </div>

                {/* 4 KPI Cards */}
                <section className={styles.kpiGrid}>
                  <div
                    className={styles.kpiCard}
                    style={{
                      background: '#17291e',
                      color: '#faf9f5',
                      borderColor: '#17291e',
                    }}
                  >
                    <div className={styles.kpiHeader} style={{ color: '#cfd3bd' }}>
                      <span>CONSENT EVENTS</span>
                    </div>
                    <div className={styles.kpiValue} style={{ color: '#faf9f5' }}>
                      {totalEvents}
                    </div>
                    <div className={styles.kpiMeta} style={{ color: '#cfd3bd' }}>
                      {dbInfo.consentSummary.acceptAll} accept all ·{' '}
                      {dbInfo.consentSummary.essentialOnly} reject ·{' '}
                      {dbInfo.consentSummary.custom} custom
                    </div>
                  </div>

                  <div className={styles.kpiCard}>
                    <div className={styles.kpiHeader}>
                      <span>ANALYTICS OPT-IN</span>
                    </div>
                    <div className={styles.kpiValue}>{analyticsPct}%</div>
                    <div
                      style={{
                        height: '5px',
                        borderRadius: '999px',
                        background: 'rgba(18, 36, 30, 0.1)',
                        overflow: 'hidden',
                        marginBlock: '0.45rem',
                      }}
                    >
                      <div
                        style={{
                          width: `${analyticsPct}%`,
                          height: '100%',
                          background: '#a98a4a',
                        }}
                      />
                    </div>
                    <div className={styles.kpiMeta}>
                      {dbInfo.consentSummary.analyticsOptIn} allowed ·{' '}
                      {Math.max(0, totalEvents - dbInfo.consentSummary.analyticsOptIn)} refused
                    </div>
                  </div>

                  <div className={styles.kpiCard}>
                    <div className={styles.kpiHeader}>
                      <span>MARKETING OPT-IN</span>
                    </div>
                    <div className={styles.kpiValue}>{marketingPct}%</div>
                    <div
                      style={{
                        height: '5px',
                        borderRadius: '999px',
                        background: 'rgba(18, 36, 30, 0.1)',
                        overflow: 'hidden',
                        marginBlock: '0.45rem',
                      }}
                    >
                      <div
                        style={{
                          width: `${marketingPct}%`,
                          height: '100%',
                          background: '#a98a4a',
                        }}
                      />
                    </div>
                    <div className={styles.kpiMeta}>
                      {dbInfo.consentSummary.marketingOptIn} allowed ·{' '}
                      {Math.max(0, totalEvents - dbInfo.consentSummary.marketingOptIn)} refused
                    </div>
                  </div>

                  <div className={styles.kpiCard}>
                    <div className={styles.kpiHeader}>
                      <span>VIDEOS &amp; MAPS OPT-IN</span>
                    </div>
                    <div className={styles.kpiValue}>{videosMapsPct}%</div>
                    <div
                      style={{
                        height: '5px',
                        borderRadius: '999px',
                        background: 'rgba(18, 36, 30, 0.1)',
                        overflow: 'hidden',
                        marginBlock: '0.45rem',
                      }}
                    >
                      <div
                        style={{
                          width: `${videosMapsPct}%`,
                          height: '100%',
                          background: '#a98a4a',
                        }}
                      />
                    </div>
                    <div className={styles.kpiMeta}>
                      {dbInfo.consentSummary.videosMapsOptIn} allowed ·{' '}
                      {Math.max(0, totalEvents - dbInfo.consentSummary.videosMapsOptIn)} refused
                    </div>
                  </div>
                </section>

                {/* Live Notice Hashes */}
                <section className={styles.card} style={{ padding: '0.95rem 1.2rem' }}>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'auto 1fr 1fr',
                      gap: '1rem 1.5rem',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.68rem', letterSpacing: '0.1em', color: '#4e5c52', fontWeight: 700 }}>
                        LIVE NOTICE
                      </div>
                      <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#12241e' }}>
                        {liveVersion}
                      </div>
                    </div>

                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.68rem', letterSpacing: '0.1em', color: '#4e5c52', fontWeight: 700 }}>
                        ENGLISH HASH · SHA-256
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.15rem' }}>
                        <code
                          className={styles.mono}
                          style={{
                            fontSize: '0.75rem',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {enHash}
                        </code>
                        <button
                          type="button"
                          className={styles.btn}
                          style={{ padding: '0.2rem 0.4rem' }}
                          aria-label="Copy English notice SHA-256 hash"
                          onClick={() => copyToClipboard(enHash)}
                        >
                          {copiedText === enHash ? <Check size={12} /> : <Copy size={12} />}
                        </button>
                      </div>
                    </div>

                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.68rem', letterSpacing: '0.1em', color: '#4e5c52', fontWeight: 700 }}>
                        HINDI HASH · SHA-256
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.15rem' }}>
                        <code
                          className={styles.mono}
                          style={{
                            fontSize: '0.75rem',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {hiHash}
                        </code>
                        <button
                          type="button"
                          className={styles.btn}
                          style={{ padding: '0.2rem 0.4rem' }}
                          aria-label="Copy Hindi notice SHA-256 hash"
                          onClick={() => copyToClipboard(hiHash)}
                        >
                          {copiedText === hiHash ? <Check size={12} /> : <Copy size={12} />}
                        </button>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Filters & Audit Table */}
                <section className={styles.card}>
                  <div className={styles.toolbar} style={{ marginBottom: '0.85rem' }}>
                    <div className={styles.filterGroup}>
                      {(
                        [
                          { id: 'today', label: 'Today' },
                          { id: '7d', label: '7 days' },
                          { id: '30d', label: '30 days' },
                          { id: 'all', label: 'All time' },
                        ] as const
                      ).map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          className={`${styles.filterPill} ${
                            consentRange === r.id ? styles.filterPillActive : ''
                          }`}
                          onClick={() => setConsentRange(r.id)}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                      gap: '0.65rem',
                      marginBottom: '1rem',
                      alignItems: 'end',
                    }}
                  >
                    <div>
                      <label className={styles.fieldLabel} style={{ fontSize: '0.72rem' }}>
                        From
                      </label>
                      <input
                        type="date"
                        className={styles.input}
                        value={consentFrom}
                        onChange={(e) => setConsentFrom(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className={styles.fieldLabel} style={{ fontSize: '0.72rem' }}>
                        To
                      </label>
                      <input
                        type="date"
                        className={styles.input}
                        value={consentTo}
                        onChange={(e) => setConsentTo(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className={styles.fieldLabel} style={{ fontSize: '0.72rem' }}>
                        Action
                      </label>
                      <select
                        className={styles.select}
                        value={consentActionFilter}
                        onChange={(e) =>
                          setConsentActionFilter(
                            e.target.value as 'all' | 'accept_all' | 'essential' | 'custom'
                          )
                        }
                      >
                        <option value="all">All actions</option>
                        <option value="accept_all">Accept all</option>
                        <option value="essential">Reject optional</option>
                        <option value="custom">Custom</option>
                      </select>
                    </div>
                    <div>
                      <label className={styles.fieldLabel} style={{ fontSize: '0.72rem' }}>
                        Language
                      </label>
                      <select
                        className={styles.select}
                        value={consentLangFilter}
                        onChange={(e) =>
                          setConsentLangFilter(e.target.value as 'all' | 'en' | 'hi')
                        }
                      >
                        <option value="all">All</option>
                        <option value="en">EN</option>
                        <option value="hi">HI</option>
                      </select>
                    </div>
                    <div>
                      <label className={styles.fieldLabel} style={{ fontSize: '0.72rem' }}>
                        Anonymous ID
                      </label>
                      <input
                        type="search"
                        className={styles.input}
                        placeholder="Paste a consent ID"
                        value={consentIdSearch}
                        onChange={(e) => setConsentIdSearch(e.target.value)}
                      />
                    </div>
                  </div>

                  {filteredConsents.length === 0 ? (
                    <div className={styles.emptyState}>
                      No consent audit events match the current filters.
                    </div>
                  ) : (
                    <div className={styles.tableWrap}>
                      <table className={styles.table}>
                        <thead>
                          <tr>
                            <th>TIMESTAMP</th>
                            <th>ANONYMOUS ID</th>
                            <th>ACTION</th>
                            <th>GRANULAR CONSENTS</th>
                            <th>LANGUAGE</th>
                            <th>MASKED IP</th>
                            <th>NOTICE HASH (SHA-256)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredConsents.map((c) => {
                            const actionLabel =
                              c.consentChoice === 'all'
                                ? 'Accept all'
                                : c.consentChoice === 'essential'
                                  ? 'Reject optional'
                                  : 'Custom';
                            const actionColor =
                              c.consentChoice === 'all'
                                ? '#166534'
                                : c.consentChoice === 'essential'
                                  ? '#991b1b'
                                  : '#6b4f1d';
                            const isLiveHash =
                              c.noticeHash === enHash || c.noticeHash === hiHash;

                            const renderPermChip = (label: string, allowed: boolean) => (
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.2rem',
                                  padding: '0.15rem 0.45rem',
                                  borderRadius: '6px',
                                  fontSize: '0.7rem',
                                  fontWeight: 600,
                                  background: allowed
                                    ? 'rgba(22, 101, 52, 0.1)'
                                    : 'rgba(153, 27, 27, 0.08)',
                                  color: allowed ? '#166534' : '#991b1b',
                                }}
                              >
                                {allowed ? '✓' : '✕'} {label}
                              </span>
                            );

                            return (
                              <tr key={c.id}>
                                <td style={{ whiteSpace: 'nowrap' }}>
                                  {formatDate(c.createdAt)}
                                </td>
                                <td>
                                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                                    <span className={styles.mono} style={{ fontSize: '0.76rem' }}>
                                      {c.id.slice(0, 8)}…{c.id.slice(-4)}
                                    </span>
                                    <button
                                      type="button"
                                      className={styles.btn}
                                      style={{ padding: '0.15rem 0.3rem' }}
                                      aria-label={`Copy ID ${c.id}`}
                                      onClick={() => copyToClipboard(c.id)}
                                    >
                                      {copiedText === c.id ? (
                                        <Check size={11} />
                                      ) : (
                                        <Copy size={11} />
                                      )}
                                    </button>
                                  </div>
                                </td>
                                <td>
                                  <div style={{ fontWeight: 700, color: actionColor, fontSize: '0.8rem' }}>
                                    {actionLabel}
                                  </div>
                                  <div style={{ fontSize: '0.7rem', color: '#4e5c52' }}>
                                    Cookie Banner
                                  </div>
                                </td>
                                <td>
                                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.28rem' }}>
                                    {renderPermChip('Necessary', true)}
                                    {renderPermChip('Analytics', c.analyticsEnabled)}
                                    {renderPermChip('Marketing', c.marketingEnabled)}
                                    {renderPermChip('Videos & maps', c.videosMapsEnabled)}
                                  </div>
                                </td>
                                <td>
                                  <span className={styles.badge}>
                                    {c.language.toUpperCase()}
                                  </span>
                                </td>
                                <td className={styles.mono} style={{ fontSize: '0.78rem' }}>
                                  {c.maskedIp}
                                </td>
                                <td>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                                    <span className={styles.mono} style={{ fontSize: '0.74rem' }}>
                                      {c.noticeHash.slice(0, 12)}…
                                    </span>
                                    <button
                                      type="button"
                                      className={styles.btn}
                                      style={{ padding: '0.15rem 0.3rem' }}
                                      aria-label="Copy notice hash"
                                      onClick={() => copyToClipboard(c.noticeHash)}
                                    >
                                      {copiedText === c.noticeHash ? (
                                        <Check size={11} />
                                      ) : (
                                        <Copy size={11} />
                                      )}
                                    </button>
                                  </div>
                                  <div style={{ fontSize: '0.68rem', color: '#4e5c52', marginTop: '0.15rem' }}>
                                    {c.noticeVersion}{' '}
                                    {isLiveHash ? (
                                      <span style={{ color: '#166534', fontWeight: 700 }}>
                                        LIVE
                                      </span>
                                    ) : null}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </>
            );
          })() : null}

          {activeTab === 'bookings' ? (
            <section className={styles.card}>
              <div className={`${styles.toolbar} ${styles.bookingToolbar}`}>
                <div className={`${styles.filterGroup} ${styles.bookingFilters}`}>
                  {(
                    [
                      { id: 'all', label: 'All Properties' },
                      { id: 'bodhgaya', label: 'Bodhgaya' },
                      { id: 'dhanbad', label: 'Dhanbad' },
                    ] as const
                  ).map((prop) => (
                    <button
                      key={prop.id}
                      type="button"
                      className={`${styles.filterPill} ${
                        bookingPropertyFilter === prop.id ? styles.filterPillActive : ''
                      }`}
                      onClick={() => setBookingPropertyFilter(prop.id)}
                    >
                      {prop.label}
                    </button>
                  ))}
                  <input
                    type="search"
                    className={`${styles.input} ${styles.bookingSearch}`}
                    placeholder="Search ref, guest, email, phone, room…"
                    value={bookingSearch}
                    onChange={(e) => setBookingSearch(e.target.value)}
                  />
                  <select
                    className={styles.select}
                    value={bookingTypeFilter}
                    onChange={(e) =>
                      setBookingTypeFilter(e.target.value as 'all' | 'rooms' | 'venues')
                    }
                    aria-label="Filter by stay type"
                  >
                    <option value="all">Rooms &amp; Venues</option>
                    <option value="rooms">Rooms Only</option>
                    <option value="venues">Venues Only</option>
                  </select>
                  <select
                    className={styles.select}
                    value={bookingStatusFilter}
                    onChange={(e) =>
                      setBookingStatusFilter(e.target.value as 'all' | BookingStatus)
                    }
                    aria-label="Filter by status"
                  >
                    <option value="all">All Statuses</option>
                    {BOOKING_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  className={`${styles.btn} ${styles.btnSky}`}
                  onClick={handleExportCsv}
                  disabled={filteredBookings.length === 0}
                >
                  <Download size={15} />
                  <span>Export CSV ({filteredBookings.length})</span>
                </button>
              </div>

              {filteredBookings.length === 0 ? (
                <div className={styles.emptyState}>
                  No bookings match the current filters.
                </div>
              ) : (
                <div className={styles.tableWrap}>
                  <table className={`${styles.table} ${styles.bookingTable}`}>
                    <thead>
                      <tr>
                        <th>Reference</th>
                        <th>Guest</th>
                        <th>Property</th>
                        <th>Selection</th>
                        <th>Check-in / Out</th>
                        <th>Guests</th>
                        <th>Status</th>
                        <th>Created</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredBookings.map((b) => {
                        const nights = getNights(b.checkIn, b.checkOut);
                        return (
                          <tr key={b.id}>
                            <td className={styles.mono}>{b.referenceCode}</td>
                            <td>
                              <div style={{ fontWeight: 600 }}>{b.guestName}</div>
                              <div className={styles.cardDesc}>{b.guestEmail}</div>
                              <div className={styles.cardDesc}>{b.guestPhone}</div>
                            </td>
                            <td style={{ textTransform: 'capitalize' }}>
                              <div>{b.property}</div>
                              <div className={styles.cardDesc}>{b.stayType}</div>
                            </td>
                            <td>{b.selectedName}</td>
                            <td>
                              <div>{formatDate(b.checkIn)}</div>
                              <div className={styles.cardDesc}>
                                to {formatDate(b.checkOut)}
                                {nights ? ` (${nights}n)` : ''}
                              </div>
                            </td>
                            <td>{b.guests}</td>
                            <td>
                              <select
                                className={styles.select}
                                value={b.status}
                                disabled={updatingBookingId === b.id}
                                onChange={(e) =>
                                  handleStatusChange(
                                    b.id,
                                    e.target.value as BookingStatus
                                  )
                                }
                                aria-label={`Status for ${b.referenceCode}`}
                              >
                                {BOOKING_STATUSES.map((s) => (
                                  <option key={s} value={s}>
                                    {s.replace('_', ' ')}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td>{formatDate(b.createdAt)}</td>
                            <td>
                              <div className={styles.bookingActions}>
                                <button
                                  type="button"
                                  className={`${styles.btn} ${styles.btnIconOnly}`}
                                  onClick={() => setSelectedBooking(b)}
                                  aria-label={`View booking ${b.referenceCode}`}
                                  title="View booking"
                                >
                                  <Eye size={15} />
                                </button>
                                <button
                                  type="button"
                                  className={`${styles.btn} ${styles.btnIconOnly} ${styles.btnDanger}`}
                                  onClick={() => void handleDeleteBooking(b)}
                                  disabled={deletingBookingId === b.id}
                                  aria-label={`Delete booking ${b.referenceCode}`}
                                  title="Delete booking"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ) : null}

          {activeTab === 'bookings' ? (
            <section className={styles.card}>
              <div className={styles.cardHeader}>
                <div>
                  <h2 className={styles.cardTitle}>Contact &amp; Homepage Enquiries</h2>
                  <p className={styles.cardDesc}>
                    {enquiries.length} enquiries submitted from /contact and the homepage
                  </p>
                </div>
                <button
                  type="button"
                  className={`${styles.btn} ${styles.btnPrimary}`}
                  onClick={handleExportEnquiriesCsv}
                  disabled={enquiries.length === 0}
                >
                  <Download size={15} />
                  <span>Export CSV ({enquiries.length})</span>
                </button>
              </div>
              {enquiries.length === 0 ? (
                <div className={styles.emptyState}>
                  No contact or homepage enquiries recorded yet.
                </div>
              ) : (
                <div className={styles.tableWrap}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Reference</th>
                        <th>Guest</th>
                        <th>Property</th>
                        <th>Source</th>
                        <th>Subject &amp; Message</th>
                        <th>Status</th>
                        <th>Created</th>
                      </tr>
                    </thead>
                    <tbody>
                      {enquiries.map((enq) => (
                        <tr key={enq.id}>
                          <td className={styles.mono}>{enq.referenceCode}</td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{enq.name}</div>
                            <div className={styles.cardDesc}>{enq.email}</div>
                            <div className={styles.cardDesc}>{enq.phone}</div>
                          </td>
                          <td style={{ textTransform: 'capitalize' }}>{enq.property}</td>
                          <td>
                            <span className={`${styles.badge} ${styles.badgeNeutral}`}>
                              {enq.source}
                            </span>
                          </td>
                          <td style={{ maxWidth: '320px' }}>
                            <div style={{ fontWeight: 600 }}>{enq.subject}</div>
                            <div className={styles.cardDesc}>{enq.message}</div>
                          </td>
                          <td>
                            <select
                              className={styles.select}
                              value={enq.status}
                              onChange={(e) =>
                                void handleEnquiryStatusChange(
                                  enq.id,
                                  e.target.value as EnquiryStatus
                                )
                              }
                              aria-label={`Status for ${enq.referenceCode}`}
                            >
                              {ENQUIRY_STATUSES.map((s) => (
                                <option key={s} value={s}>
                                  {s.replace('_', ' ')}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td>{formatDate(enq.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ) : null}

          {activeTab === 'bookings' ? (
            <section className={styles.card}>
              <div className={styles.cardHeader}>
                <div>
                  <h2 className={styles.cardTitle}>Newsletter Subscribers</h2>
                  <p className={styles.cardDesc}>
                    {newsletter.filter((n) => n.status === 'subscribed').length} active
                    subscribers ({newsletter.length} total leads)
                  </p>
                </div>
                <button
                  type="button"
                  className={`${styles.btn} ${styles.btnPrimary}`}
                  onClick={handleExportNewsletterCsv}
                  disabled={newsletter.length === 0}
                >
                  <Download size={15} />
                  <span>Export CSV ({newsletter.length})</span>
                </button>
              </div>
              {newsletter.length === 0 ? (
                <div className={styles.emptyState}>
                  No newsletter subscribers recorded yet.
                </div>
              ) : (
                <div className={styles.tableWrap}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Email</th>
                        <th>Source</th>
                        <th>Status</th>
                        <th>Subscribed</th>
                      </tr>
                    </thead>
                    <tbody>
                      {newsletter.map((sub) => (
                        <tr key={sub.id}>
                          <td style={{ fontWeight: 600 }}>{sub.email}</td>
                          <td>
                            <span className={`${styles.badge} ${styles.badgeNeutral}`}>
                              {sub.source}
                            </span>
                          </td>
                          <td>
                            <select
                              className={styles.select}
                              value={sub.status}
                              onChange={(e) =>
                                void handleNewsletterStatusChange(
                                  sub.id,
                                  e.target.value as NewsletterSubscriberStatus
                                )
                              }
                              aria-label={`Status for ${sub.email}`}
                            >
                              {NEWSLETTER_STATUSES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td>{formatDate(sub.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ) : null}

          {activeTab === 'properties' ? (
            <>
              <div className={styles.toolbar}>
                <div className={styles.filterGroup}>
                  <select
                    className={styles.select}
                    value={propertyFilter}
                    onChange={(e) =>
                      setPropertyFilter(e.target.value as 'all' | 'bodhgaya' | 'dhanbad')
                    }
                    aria-label="Filter properties"
                  >
                    <option value="all">Both Properties</option>
                    <option value="bodhgaya">Sambodhi Retreat Bodhgaya</option>
                    <option value="dhanbad">Sambodhi Retreat Dhanbad</option>
                  </select>
                </div>
              </div>

              {properties
                .filter((p) => propertyFilter === 'all' || p.slug === propertyFilter)
                .map((prop) => (
                  <section key={prop.slug} className={styles.card}>
                    <div className={styles.cardHeader}>
                      <div className={styles.thumbRow}>
                        {prop.heroImages[0]?.src ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={prop.heroImages[0].src}
                            alt={prop.name}
                            className={styles.thumbMd}
                          />
                        ) : null}
                        <div>
                          <h2 className={styles.cardTitle}>{prop.name}</h2>
                          <p className={styles.cardDesc}>
                            {prop.tagline} · {prop.locationLabel}
                          </p>
                        </div>
                      </div>
                      <div className={styles.filterGroup}>
                        <button
                          type="button"
                          className={`${styles.btn} ${styles.btnPrimary}`}
                          onClick={() =>
                            setContentModal({ type: 'property', property: prop })
                          }
                        >
                          <Pencil size={16} />
                          <span>Edit Property</span>
                        </button>
                        <Link href={`/${prop.slug}`} className={styles.btn}>
                          <span>Open Page</span>
                          <ExternalLink size={14} />
                        </Link>
                      </div>
                    </div>

                    <div
                      className={styles.detailList}
                      style={{ marginBottom: '1.25rem' }}
                    >
                      <div className={styles.detailItem}>
                        <div className={styles.detailLabel}>Phones</div>
                        <div className={styles.detailValue}>
                          {prop.contact.phones.join(', ') || '—'}
                        </div>
                      </div>
                      <div className={styles.detailItem}>
                        <div className={styles.detailLabel}>Concierge</div>
                        <div className={styles.detailValue}>
                          {prop.contact.conciergePhone || '—'}
                        </div>
                      </div>
                      <div className={styles.detailItem}>
                        <div className={styles.detailLabel}>Emails</div>
                        <div className={styles.detailValue}>
                          {prop.contact.emails.join(', ') || '—'}
                        </div>
                      </div>
                      <div className={styles.detailItem}>
                        <div className={styles.detailLabel}>Address</div>
                        <div className={styles.detailValue}>
                          {prop.contact.address || '—'}
                        </div>
                      </div>
                    </div>

                    <div className={`${styles.tableWrap} ${styles.desktopOnlyTable}`}>
                      <table className={styles.table} style={{ minWidth: '860px' }}>
                        <thead>
                          <tr>
                            <th style={{ minWidth: '260px' }}>Room / Cottage</th>
                            <th>Category</th>
                            <th>Capacity</th>
                            <th>Bed Type</th>
                            <th>Tariff</th>
                            <th>Amenities</th>
                            <th>Verification</th>
                            <th>Edit</th>
                          </tr>
                        </thead>
                        <tbody>
                          {prop.rooms.map((room) => (
                            <tr key={room.id}>
                              <td>
                                <div className={styles.thumbRow}>
                                  {room.images[0]?.src ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={room.images[0].src}
                                      alt={room.name}
                                      className={styles.thumbSm}
                                    />
                                  ) : null}
                                  <div style={{ minWidth: 0 }}>
                                    <div style={{ fontWeight: 600 }}>{room.name}</div>
                                    <div
                                      className={`${styles.cardDesc} ${styles.roomSummaryClamp}`}
                                    >
                                      {room.summary}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td style={{ textTransform: 'capitalize', whiteSpace: 'nowrap' }}>
                                {room.category}
                              </td>
                              <td style={{ whiteSpace: 'nowrap' }}>{room.capacityLabel}</td>
                              <td style={{ whiteSpace: 'nowrap' }}>{room.bedType || '—'}</td>
                              <td style={{ whiteSpace: 'nowrap' }}>
                                <div style={{ fontWeight: 600 }}>
                                  {room.price.displayText}
                                </div>
                                <div className={styles.cardDesc}>{room.price.status}</div>
                              </td>
                              <td style={{ whiteSpace: 'nowrap' }}>
                                {room.amenities.length} included
                              </td>
                              <td>
                                <span
                                  className={`${styles.badge} ${getVerificationClass(
                                    room.verificationStatus
                                  )}`}
                                >
                                  {room.verificationStatus}
                                </span>
                              </td>
                              <td>
                                <button
                                  type="button"
                                  className={`${styles.btn} ${styles.btnCompact}`}
                                  onClick={() =>
                                    setContentModal({
                                      type: 'room',
                                      propertySlug: prop.slug,
                                      room,
                                    })
                                  }
                                >
                                  <Pencil size={16} />
                                  <span>Edit</span>
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className={styles.mobileCardList}>
                      {prop.rooms.map((room) => (
                        <div key={`mobile-${room.id}`} className={styles.mobileRoomCard}>
                          <div className={styles.mobileRoomHead}>
                            <div className={styles.thumbRow} style={{ minWidth: 0 }}>
                              {room.images[0]?.src ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={room.images[0].src}
                                  alt={room.name}
                                  className={styles.thumbSm}
                                />
                              ) : null}
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                                  {room.name}
                                </div>
                                <div
                                  className={styles.cardDesc}
                                  style={{ textTransform: 'capitalize' }}
                                >
                                  {room.category} · {room.amenities.length} amenities
                                </div>
                              </div>
                            </div>
                            <span
                              className={`${styles.badge} ${getVerificationClass(
                                room.verificationStatus
                              )}`}
                            >
                              {room.verificationStatus}
                            </span>
                          </div>

                          <div className={styles.cardDesc} style={{ margin: 0, lineHeight: 1.45 }}>
                            {room.summary}
                          </div>

                          <div className={styles.mobileRoomMeta}>
                            <div className={styles.detailItem}>
                              <div className={styles.detailLabel}>Capacity</div>
                              <div className={styles.detailValue}>{room.capacityLabel}</div>
                            </div>
                            <div className={styles.detailItem}>
                              <div className={styles.detailLabel}>Bed Type</div>
                              <div className={styles.detailValue}>{room.bedType || '—'}</div>
                            </div>
                            <div className={styles.detailItem}>
                              <div className={styles.detailLabel}>Tariff</div>
                              <div className={styles.detailValue}>
                                {room.price.displayText}
                              </div>
                            </div>
                            <div className={styles.detailItem}>
                              <div className={styles.detailLabel}>Pricing Status</div>
                              <div className={styles.detailValue}>{room.price.status}</div>
                            </div>
                          </div>

                          <button
                            type="button"
                            className={styles.btn}
                            style={{ justifyContent: 'center', width: '100%' }}
                            onClick={() =>
                              setContentModal({
                                type: 'room',
                                propertySlug: prop.slug,
                                room,
                              })
                            }
                          >
                            <Pencil size={16} />
                            <span>Edit</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </section>
                ))}
            </>
          ) : null}

          {activeTab === 'gallery' ? (
            <>
              <div className={styles.toolbar}>
                <div className={styles.filterGroup}>
                  <select
                    className={styles.select}
                    value={propertyFilter}
                    onChange={(e) =>
                      setPropertyFilter(e.target.value as 'all' | 'bodhgaya' | 'dhanbad')
                    }
                    aria-label="Filter properties"
                  >
                    <option value="all">Both Properties</option>
                    <option value="bodhgaya">Sambodhi Retreat Bodhgaya</option>
                    <option value="dhanbad">Sambodhi Retreat Dhanbad</option>
                  </select>
                  <select
                    className={styles.select}
                    value={gallerySectionFilter}
                    onChange={(e) => setGallerySectionFilter(e.target.value)}
                    aria-label="Filter by gallery section"
                  >
                    <option value="all">All 4 Gallery Sections</option>
                    <option value="dome">Dome Gallery (9 Images)</option>
                    <option value="strip-1">Horizontal Section 1 (Right → Left)</option>
                    <option value="strip-2">Horizontal Section 2 (Left → Right)</option>
                    <option value="strip-3">Horizontal Section 3 (Right → Left)</option>
                  </select>
                </div>
                <Link href="/gallery" className={styles.btn}>
                  <span>Open Public Gallery</span>
                  <ExternalLink size={14} />
                </Link>
              </div>

              {properties
                .filter((p) => propertyFilter === 'all' || p.slug === propertyFilter)
                .map((prop) => {
                  const categories = (prop.galleryZones ?? [])
                    .slice()
                    .sort((a, b) => a.order - b.order);
                  const publishedList = prop.gallery.filter(
                    (g) => g.published !== false
                  );
                  const publishedCount = publishedList.length;

                  const explicitDome = publishedList.filter(
                    (g) => g.placement === 'dome'
                  );
                  const domePreview = (
                    explicitDome.length > 0
                      ? explicitDome
                      : publishedList.filter((g) => !g.placement)
                  ).slice(0, 9);

                  const filteredGallery =
                    gallerySectionFilter === 'all'
                      ? prop.gallery
                      : prop.gallery.filter((g) => {
                          if (gallerySectionFilter === 'dome') {
                            return g.placement === 'dome';
                          }
                          if (gallerySectionFilter === 'strip-1') {
                            return (
                              g.placement === 'strip-1' || g.placement === 'serpentine'
                            );
                          }
                          return g.placement === gallerySectionFilter;
                        });

                  const sectionCounts = {
                    dome: publishedList.filter((g) => g.placement === 'dome').length,
                    strip1: publishedList.filter(
                      (g) => g.placement === 'strip-1' || g.placement === 'serpentine'
                    ).length,
                    strip2: publishedList.filter((g) => g.placement === 'strip-2').length,
                    strip3: publishedList.filter((g) => g.placement === 'strip-3').length,
                  };

                  const reorderByIds = (fromId: string, toId: string) => {
                    if (!roleProfile.canEditContent || fromId === toId) return;
                    const ids = prop.gallery
                      .map((g) => g.id)
                      .filter((id): id is string => Boolean(id));
                    const fromIdx = ids.indexOf(fromId);
                    const toIdx = ids.indexOf(toId);
                    if (fromIdx === -1 || toIdx === -1) return;

                    const nextIds = [...ids];
                    const [moved] = nextIds.splice(fromIdx, 1);
                    if (!moved) return;
                    nextIds.splice(toIdx, 0, moved);

                    void handleSaveContent({
                      action: 'reorder_gallery_images',
                      slug: prop.slug,
                      orderedIds: nextIds,
                    });
                  };

                  const handleGalleryDrop = (targetId: string) => {
                    if (!draggedGalleryKey || !roleProfile.canEditContent) return;
                    const [dragSlug, dragId] = draggedGalleryKey.split('::');
                    setDraggedGalleryKey(null);
                    if (dragSlug !== prop.slug || !dragId || dragId === targetId) return;
                    reorderByIds(dragId, targetId);
                  };

                  return (
                    <section key={`gallery-${prop.slug}`} className={styles.card}>
                      <div className={styles.cardHeader}>
                        <div>
                          <h2 className={styles.cardTitle}>{prop.name} Gallery</h2>
                          <p className={styles.cardDesc}>
                            {publishedCount} published · {prop.gallery.length - publishedCount}{' '}
                            draft · Drag cards or use arrows to reorder
                          </p>
                        </div>
                        <div className={styles.filterGroup}>
                          {roleProfile.canEditContent ? (
                            <button
                              type="button"
                              className={`${styles.btn} ${styles.btnPrimary}`}
                              onClick={() =>
                                setContentModal({
                                  type: 'gallery_image',
                                  propertySlug: prop.slug,
                                  propertyName: prop.name,
                                  zones: categories,
                                  image: {
                                    src: '',
                                    title: '',
                                    description: '',
                                    alt: '',
                                    category: categories[0]?.id || 'resort-architecture',
                                    zone: categories[0]?.id || 'resort-architecture',
                                    published: true,
                                    placement:
                                      gallerySectionFilter !== 'all'
                                        ? (gallerySectionFilter as GalleryPlacement)
                                        : undefined,
                                  },
                                })
                              }
                            >
                              <Plus size={16} />
                              <span>Add Photograph</span>
                            </button>
                          ) : null}
                          <Link href={`/${prop.slug}/gallery`} className={styles.btn}>
                            <span>View {prop.slug === 'bodhgaya' ? 'Bodhgaya' : 'Dhanbad'}</span>
                            <ExternalLink size={14} />
                          </Link>
                        </div>
                      </div>

                      {/* 9-Slot Dome Composition Preview & Section Readiness */}
                      <div
                        style={{
                          marginBottom: '1rem',
                          padding: '0.85rem 1rem',
                          borderRadius: '10px',
                          background: 'rgba(242, 238, 232, 0.55)',
                          border: '1px solid rgba(18, 36, 30, 0.1)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.7rem',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '0.5rem',
                          }}
                        >
                          <span
                            style={{
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              letterSpacing: '0.08em',
                              textTransform: 'uppercase',
                              color: '#6b4f1d',
                            }}
                          >
                            Dome Arch Preview ({domePreview.length} / 9 Positions) ·{' '}
                            {sectionCounts.dome >= 9
                              ? '9 explicit dome images'
                              : `${sectionCounts.dome} explicit, auto-filling to 9`}
                          </span>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', fontSize: '0.72rem' }}>
                            <span className={styles.badge}>
                              Section 1 (R→L): {sectionCounts.strip1}
                            </span>
                            <span className={styles.badge}>
                              Section 2 (L→R): {sectionCounts.strip2}
                            </span>
                            <span className={styles.badge}>
                              Section 3 (R→L): {sectionCounts.strip3}
                            </span>
                          </div>
                        </div>

                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(9, minmax(0, 1fr))',
                            gap: '0.45rem',
                          }}
                        >
                          {Array.from({ length: 9 }).map((_, slotIdx) => {
                            const slotImg = domePreview[slotIdx];
                            const isApex = slotIdx === 4;
                            return (
                              <div
                                key={`${prop.slug}-slot-${slotIdx}`}
                                style={{
                                  aspectRatio: '4 / 3',
                                  borderRadius: '6px',
                                  overflow: 'hidden',
                                  position: 'relative',
                                  border: isApex
                                    ? '2px solid #a98a4a'
                                    : '1px solid rgba(18, 36, 30, 0.16)',
                                  background: slotImg ? '#faf9f5' : 'rgba(18, 36, 30, 0.06)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                {slotImg ? (
                                  /* eslint-disable-next-line @next/next/no-img-element */
                                  <img
                                    src={slotImg.src}
                                    alt={slotImg.alt}
                                    style={{
                                      width: '100%',
                                      height: '100%',
                                      objectFit: 'cover',
                                      display: 'block',
                                    }}
                                  />
                                ) : (
                                  <span style={{ fontSize: '0.68rem', color: '#991b1b', fontWeight: 600 }}>
                                    Empty
                                  </span>
                                )}
                                <span
                                  style={{
                                    position: 'absolute',
                                    bottom: '2px',
                                    left: '3px',
                                    padding: '1px 4px',
                                    borderRadius: '4px',
                                    background: 'rgba(18, 36, 30, 0.8)',
                                    color: '#faf9f5',
                                    fontSize: '0.6rem',
                                    fontWeight: 600,
                                  }}
                                >
                                  {isApex ? 'Apex' : `#${slotIdx + 1}`}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {filteredGallery.length === 0 ? (
                        <div className={styles.emptyState}>
                          {prop.gallery.length === 0
                            ? `No gallery photographs configured for ${prop.name}.`
                            : 'No photographs explicitly assigned to this section yet.'}
                        </div>
                      ) : (
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                            gap: '0.9rem',
                          }}
                        >
                          {filteredGallery.map((img, idx) => {
                            const itemId = img.id ?? `${prop.slug}-${idx}`;
                            const globalIdx = prop.gallery.findIndex(
                              (g) => (g.id ?? '') === itemId
                            );
                            const prevSibling =
                              globalIdx > 0 ? prop.gallery[globalIdx - 1] : undefined;
                            const nextSibling =
                              globalIdx >= 0 && globalIdx < prop.gallery.length - 1
                                ? prop.gallery[globalIdx + 1]
                                : undefined;
                            const isPublished = img.published !== false;
                            const dragKey = `${prop.slug}::${itemId}`;
                            const categoryId = getMediaCategoryId(img, categories);
                            const categoryLabel = getGalleryCategoryLabel(
                              categoryId,
                              categories
                            );
                            const isConfirmingDelete = confirmDeleteGalleryKey === dragKey;
                            const currentPlacement =
                              img.placement === 'serpentine'
                                ? 'strip-1'
                                : (img.placement ?? 'auto');

                            return (
                              <div
                                key={itemId}
                                draggable={roleProfile.canEditContent}
                                onDragStart={() => setDraggedGalleryKey(dragKey)}
                                onDragOver={(e) => {
                                  if (roleProfile.canEditContent) e.preventDefault();
                                }}
                                onDrop={() => handleGalleryDrop(itemId)}
                                onDragEnd={() => setDraggedGalleryKey(null)}
                                style={{
                                  border:
                                    draggedGalleryKey === dragKey
                                      ? '1px dashed #a98a4a'
                                      : '1px solid rgba(18, 36, 30, 0.14)',
                                  borderRadius: '10px',
                                  overflow: 'hidden',
                                  background: '#faf9f5',
                                  opacity: isPublished ? 1 : 0.72,
                                  display: 'flex',
                                  flexDirection: 'column',
                                  cursor: roleProfile.canEditContent ? 'grab' : 'default',
                                }}
                              >
                                <div style={{ position: 'relative' }}>
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={img.src}
                                    alt={img.alt}
                                    style={{
                                      width: '100%',
                                      height: '148px',
                                      objectFit: 'cover',
                                      display: 'block',
                                    }}
                                  />
                                  <span
                                    className={styles.badge}
                                    style={{
                                      position: 'absolute',
                                      top: '0.5rem',
                                      right: '0.5rem',
                                      background: isPublished
                                        ? 'rgba(23, 41, 30, 0.88)'
                                        : 'rgba(153, 27, 27, 0.88)',
                                      color: '#faf9f5',
                                      fontSize: '0.68rem',
                                    }}
                                  >
                                    {isPublished ? 'Published' : 'Draft'}
                                  </span>
                                </div>
                                <div
                                  style={{
                                    padding: '0.75rem 0.85rem',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '0.55rem',
                                    flex: 1,
                                    justifyContent: 'space-between',
                                  }}
                                >
                                  <div>
                                    <div
                                      style={{
                                        fontSize: '0.68rem',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.1em',
                                        color: '#6b4f1d',
                                        fontWeight: 600,
                                      }}
                                    >
                                      #{(globalIdx >= 0 ? globalIdx : idx) + 1} · {categoryLabel}
                                    </div>
                                    <div
                                      style={{
                                        fontSize: '0.88rem',
                                        fontWeight: 600,
                                        lineHeight: 1.32,
                                        color: '#12241e',
                                        marginTop: '0.18rem',
                                      }}
                                    >
                                      {img.title || img.alt}
                                    </div>
                                    {img.description ? (
                                      <div
                                        style={{
                                          fontSize: '0.76rem',
                                          color: '#4e5c52',
                                          marginTop: '0.2rem',
                                          lineHeight: 1.35,
                                        }}
                                      >
                                        {img.description}
                                      </div>
                                    ) : null}
                                  </div>
                                  {roleProfile.canEditContent ? (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                                      <select
                                        className={styles.select}
                                        style={{ padding: '0.32rem 0.5rem', fontSize: '0.75rem' }}
                                        aria-label={`Assign section for ${img.title || img.alt}`}
                                        value={currentPlacement}
                                        disabled={isSavingContent}
                                        onChange={(e) => {
                                          const nextVal = e.target.value;
                                          void handleSaveContent({
                                            action: 'save_gallery_image',
                                            slug: prop.slug,
                                            id: itemId,
                                            data: {
                                              id: itemId,
                                              src: img.src,
                                              title: img.title,
                                              description: img.description,
                                              alt: img.alt,
                                              category: categoryId,
                                              zone: categoryId,
                                              order: img.order,
                                              published: isPublished,
                                              placement:
                                                nextVal === 'auto'
                                                  ? undefined
                                                  : (nextVal as GalleryPlacement),
                                            },
                                          });
                                        }}
                                      >
                                        <option value="auto">Section: Auto-Assign</option>
                                        <option value="dome">Section: Dome Gallery (9)</option>
                                        <option value="strip-1">Section 1 (Right → Left)</option>
                                        <option value="strip-2">Section 2 (Left → Right)</option>
                                        <option value="strip-3">Section 3 (Right → Left)</option>
                                      </select>

                                      <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                                        <button
                                          type="button"
                                          className={styles.btn}
                                          style={{ padding: '0.35rem 0.45rem' }}
                                          aria-label={`Move ${img.title || img.alt} earlier`}
                                          disabled={isSavingContent || !prevSibling?.id}
                                          onClick={() => {
                                            if (prevSibling?.id) reorderByIds(itemId, prevSibling.id);
                                          }}
                                        >
                                          <ArrowLeft size={12} />
                                        </button>
                                        <button
                                          type="button"
                                          className={styles.btn}
                                          style={{ padding: '0.35rem 0.45rem' }}
                                          aria-label={`Move ${img.title || img.alt} later`}
                                          disabled={isSavingContent || !nextSibling?.id}
                                          onClick={() => {
                                            if (nextSibling?.id) reorderByIds(itemId, nextSibling.id);
                                          }}
                                        >
                                          <ArrowRight size={12} />
                                        </button>
                                        <button
                                          type="button"
                                          className={styles.btn}
                                          style={{
                                            flex: 1,
                                            justifyContent: 'center',
                                            padding: '0.35rem 0.5rem',
                                          }}
                                          onClick={() =>
                                            setContentModal({
                                              type: 'gallery_image',
                                              propertySlug: prop.slug,
                                              propertyName: prop.name,
                                              zones: categories,
                                              image: {
                                                id: itemId,
                                                src: img.src,
                                                title: img.title,
                                                description: img.description,
                                                alt: img.alt,
                                                category: categoryId,
                                                zone: categoryId,
                                                order: img.order,
                                                published: isPublished,
                                                placement: img.placement,
                                              },
                                            })
                                          }
                                        >
                                          <Pencil size={12} />
                                          <span>Edit</span>
                                        </button>
                                        <button
                                          type="button"
                                          className={styles.btn}
                                          style={{ padding: '0.35rem 0.5rem', fontSize: '0.72rem' }}
                                          disabled={isSavingContent}
                                          onClick={() =>
                                            void handleSaveContent({
                                              action: 'save_gallery_image',
                                              slug: prop.slug,
                                              id: itemId,
                                              data: {
                                                id: itemId,
                                                src: img.src,
                                                title: img.title,
                                                description: img.description,
                                                alt: img.alt,
                                                category: categoryId,
                                                zone: categoryId,
                                                order: img.order,
                                                published: !isPublished,
                                                placement: img.placement,
                                              },
                                            })
                                          }
                                        >
                                          {isPublished ? 'Unpublish' : 'Publish'}
                                        </button>
                                        <button
                                          type="button"
                                          className={styles.btn}
                                          style={{ padding: '0.35rem 0.45rem', color: '#991b1b' }}
                                          aria-label={`Delete ${img.title || img.alt}`}
                                          disabled={isSavingContent}
                                          onClick={() => setConfirmDeleteGalleryKey(dragKey)}
                                        >
                                          <Trash2 size={12} />
                                        </button>
                                      </div>

                                      {isConfirmingDelete ? (
                                        <div
                                          style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            gap: '0.4rem',
                                            padding: '0.4rem 0.55rem',
                                            borderRadius: '8px',
                                            background: 'rgba(153, 27, 27, 0.08)',
                                            border: '1px solid rgba(153, 27, 27, 0.25)',
                                          }}
                                        >
                                          <span style={{ fontSize: '0.72rem', color: '#991b1b', fontWeight: 600 }}>
                                            Delete photo?
                                          </span>
                                          <div style={{ display: 'flex', gap: '0.3rem' }}>
                                            <button
                                              type="button"
                                              className={styles.btn}
                                              style={{ padding: '0.2rem 0.45rem', fontSize: '0.72rem' }}
                                              onClick={() => setConfirmDeleteGalleryKey(null)}
                                            >
                                              Cancel
                                            </button>
                                            <button
                                              type="button"
                                              className={styles.btn}
                                              style={{
                                                padding: '0.2rem 0.45rem',
                                                fontSize: '0.72rem',
                                                background: '#991b1b',
                                                color: '#faf9f5',
                                                borderColor: '#991b1b',
                                              }}
                                              disabled={isSavingContent}
                                              onClick={() => {
                                                setConfirmDeleteGalleryKey(null);
                                                void handleSaveContent({
                                                  action: 'delete_gallery_image',
                                                  slug: prop.slug,
                                                  id: itemId,
                                                });
                                              }}
                                            >
                                              Confirm
                                            </button>
                                          </div>
                                        </div>
                                      ) : null}
                                    </div>
                                  ) : null}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </section>
                  );
                })}
            </>
          ) : null}

          {activeTab === 'venues' ? (
            <>
              <section className={styles.card}>
                <div className={styles.cardHeader}>
                  <div>
                    <h2 className={styles.cardTitle}>Event Venues & Banquets</h2>
                    <p className={styles.cardDesc}>
                      {allVenues.length} venues across Bodhgaya & Dhanbad
                    </p>
                  </div>
                </div>
                <div className={`${styles.tableWrap} ${styles.desktopOnlyTable}`}>
                  <table className={styles.table} style={{ minWidth: 0, width: '100%' }}>
                    <thead>
                      <tr>
                        <th>Venue</th>
                        <th>Property</th>
                        <th>Category</th>
                        <th>Capacity</th>
                        <th>Description</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allVenues.map((venue) => (
                        <tr key={`${venue.property}-${venue.id}`}>
                          <td style={{ fontWeight: 600 }}>{venue.title}</td>
                          <td style={{ textTransform: 'capitalize', whiteSpace: 'nowrap' }}>
                            {venue.property}
                          </td>
                          <td style={{ textTransform: 'capitalize', whiteSpace: 'nowrap' }}>
                            {venue.category}
                          </td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            {venue.capacityLabel || '—'}
                          </td>
                          <td>
                            <div className={styles.roomSummaryClamp}>
                              {venue.description}
                            </div>
                          </td>
                          <td>
                            <span
                              className={`${styles.badge} ${getVerificationClass(
                                venue.verificationStatus
                              )}`}
                            >
                              {venue.verificationStatus}
                            </span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className={`${styles.btn} ${styles.btnCompact}`}
                              onClick={() =>
                                setContentModal({
                                  type: 'event_venue',
                                  propertySlug: venue.property,
                                  venue,
                                })
                              }
                            >
                              <Pencil size={17} />
                              <span>Edit</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className={styles.mobileCardList}>
                  {allVenues.map((venue) => (
                    <div
                      key={`mobile-${venue.property}-${venue.id}`}
                      className={styles.mobileRoomCard}
                    >
                      <div className={styles.mobileRoomHead}>
                        <div className={styles.thumbRow} style={{ minWidth: 0 }}>
                          {venue.image?.src ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={venue.image.src}
                              alt={venue.title}
                              className={styles.thumbSm}
                            />
                          ) : null}
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                              {venue.title}
                            </div>
                            <div
                              className={styles.cardDesc}
                              style={{ textTransform: 'capitalize' }}
                            >
                              {venue.property} · {venue.category}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`${styles.badge} ${getVerificationClass(
                            venue.verificationStatus
                          )}`}
                        >
                          {venue.verificationStatus}
                        </span>
                      </div>

                      <div className={styles.cardDesc} style={{ margin: 0, lineHeight: 1.45 }}>
                        {venue.description}
                      </div>

                      <div className={styles.detailItem}>
                        <div className={styles.detailLabel}>Capacity</div>
                        <div className={styles.detailValue}>
                          {venue.capacityLabel || '—'}
                        </div>
                      </div>

                      <button
                        type="button"
                        className={styles.btn}
                        style={{ justifyContent: 'center', width: '100%' }}
                        onClick={() =>
                          setContentModal({
                            type: 'event_venue',
                            propertySlug: venue.property,
                            venue,
                          })
                        }
                      >
                        <Pencil size={16} />
                        <span>Edit</span>
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              <section className={styles.card}>
                <div className={styles.cardHeader}>
                  <div>
                    <h2 className={styles.cardTitle}>Experiences & Amenities</h2>
                    <p className={styles.cardDesc}>
                      {allExperiences.length} curated experiences across both estates
                    </p>
                  </div>
                </div>
                <div className={`${styles.tableWrap} ${styles.desktopOnlyTable}`}>
                  <table className={styles.table} style={{ minWidth: 0, width: '100%' }}>
                    <thead>
                      <tr>
                        <th>Experience</th>
                        <th>Property</th>
                        <th>Description</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allExperiences.map((exp) => (
                        <tr key={`${exp.property}-${exp.id}`}>
                          <td style={{ fontWeight: 600 }}>{exp.title}</td>
                          <td style={{ textTransform: 'capitalize', whiteSpace: 'nowrap' }}>
                            {exp.property}
                          </td>
                          <td>
                            <div className={styles.roomSummaryClamp}>{exp.description}</div>
                          </td>
                          <td>
                            <span
                              className={`${styles.badge} ${getVerificationClass(
                                exp.verificationStatus
                              )}`}
                            >
                              {exp.verificationStatus}
                            </span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className={`${styles.btn} ${styles.btnCompact}`}
                              onClick={() =>
                                setContentModal({
                                  type: 'experience',
                                  propertySlug: exp.property,
                                  experience: exp,
                                })
                              }
                            >
                              <Pencil size={17} />
                              <span>Edit</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className={styles.mobileCardList}>
                  {allExperiences.map((exp) => (
                    <div
                      key={`mobile-${exp.property}-${exp.id}`}
                      className={styles.mobileRoomCard}
                    >
                      <div className={styles.mobileRoomHead}>
                        <div className={styles.thumbRow} style={{ minWidth: 0 }}>
                          {exp.image?.src ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={exp.image.src}
                              alt={exp.title}
                              className={styles.thumbSm}
                            />
                          ) : null}
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                              {exp.title}
                            </div>
                            <div
                              className={styles.cardDesc}
                              style={{ textTransform: 'capitalize' }}
                            >
                              {exp.property}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`${styles.badge} ${getVerificationClass(
                            exp.verificationStatus
                          )}`}
                        >
                          {exp.verificationStatus}
                        </span>
                      </div>

                      <div className={styles.cardDesc} style={{ margin: 0, lineHeight: 1.45 }}>
                        {exp.description}
                      </div>

                      <button
                        type="button"
                        className={styles.btn}
                        style={{ justifyContent: 'center', width: '100%' }}
                        onClick={() =>
                          setContentModal({
                            type: 'experience',
                            propertySlug: exp.property,
                            experience: exp,
                          })
                        }
                      >
                        <Pencil size={16} />
                        <span>Edit</span>
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            </>
          ) : null}

          {activeTab === 'dining' ? (
            <>
              <section className={styles.twoCol}>
                {properties.map((prop) => (
                  <div key={prop.slug} className={styles.card}>
                    <div className={styles.cardHeader}>
                      <div>
                        <h2 className={styles.cardTitle}>{prop.name} Dining</h2>
                        <p className={styles.cardDesc}>
                          {prop.dining.length} dining venues
                        </p>
                      </div>
                      <Link href={`/${prop.slug}/dining/menu`} className={styles.btn}>
                        <span>Live Menu</span>
                        <ExternalLink size={14} />
                      </Link>
                    </div>
                    <div className={styles.detailList}>
                      {prop.dining.map((d) => (
                        <div key={d.id} className={styles.detailItem}>
                          <div
                            className={styles.menuCardTop}
                            style={{
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              width: '100%',
                            }}
                          >
                            <div className={styles.detailLabel} style={{ flex: 1, minWidth: 0 }}>
                              {d.name}
                            </div>
                            <button
                              type="button"
                              className={`${styles.btn} ${styles.btnCompact}`}
                              style={{ flexShrink: 0 }}
                              onClick={() =>
                                setContentModal({
                                  type: 'dining_venue',
                                  propertySlug: prop.slug,
                                  venue: d,
                                })
                              }
                            >
                              <Pencil size={16} />
                              <span>Edit</span>
                            </button>
                          </div>
                          <div className={styles.detailValue}>{d.description}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </section>

              <section className={styles.card}>
                <div className={styles.toolbar}>
                  <div className={styles.filterGroup}>
                    <input
                      type="search"
                      className={styles.input}
                      placeholder="Search dish or category…"
                      value={menuSearch}
                      onChange={(e) => setMenuSearch(e.target.value)}
                    />
                    <select
                      className={styles.select}
                      value={menuGroupFilter}
                      onChange={(e) => setMenuGroupFilter(e.target.value)}
                      aria-label="Filter menu group"
                    >
                      <option value="all">All Menu Groups</option>
                      {data.menuGroups.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.label}
                        </option>
                      ))}
                    </select>
                    <select
                      className={styles.select}
                      value={menuDietFilter}
                      onChange={(e) =>
                        setMenuDietFilter(
                          e.target.value as 'all' | 'veg' | 'non-veg' | 'both'
                        )
                      }
                      aria-label="Filter diet"
                    >
                      <option value="all">All Dietary Types</option>
                      <option value="veg">Veg</option>
                      <option value="non-veg">Non-Veg</option>
                      <option value="both">Both</option>
                    </select>
                  </div>
                  <div className={styles.filterGroup}>
                    <span className={styles.cardDesc}>
                      Showing {filteredMenu.length} of {menuItems.length} items
                    </span>
                    <button
                      type="button"
                      className={`${styles.btn} ${styles.btnPrimary}`}
                      onClick={() =>
                        setContentModal({
                          type: 'menu_item',
                          index: -1,
                          item: {
                            name: '',
                            category: 'Special Menu',
                            group: 'special-asian',
                            price: '₹0',
                            image: '/images/menu-images/gulab-jamun.webp',
                            diet: 'veg',
                            bestseller: false,
                          },
                        })
                      }
                    >
                      <Plus size={15} />
                      <span>Add Dish</span>
                    </button>
                  </div>
                </div>

                <div className={styles.menuGrid}>
                  {filteredMenu.map(({ item, originalIndex }) => {
                    const groupLabel =
                      data.menuGroups.find((g) => g.id === item.group)?.label ??
                      item.group.replace('-', ' ');
                    const descriptionText =
                      item.description?.trim() || `${item.category} · ${groupLabel}`;
                    return (
                      <div
                        key={`${originalIndex}-${item.group}-${item.name}`}
                        className={styles.menuCard}
                      >
                        <div className={styles.menuCardBody}>
                          <div className={styles.menuCardTop}>
                            {item.image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={item.image}
                                alt={item.name}
                                className={styles.thumbSm}
                              />
                            ) : null}
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div className={styles.menuTitle}>{item.name}</div>
                              <div className={styles.cardDesc} style={{ marginTop: '0.15rem' }}>
                                {item.category}
                              </div>
                            </div>
                          </div>
                          <div className={styles.menuPrice}>{item.price}</div>
                          <div className={styles.menuDesc}>{descriptionText}</div>
                        </div>
                      <div className={styles.menuCardFooter}>
                        <div className={styles.menuBadges}>
                          {item.diet === 'both' ? (
                            <>
                              <span className={`${styles.badge} ${styles.badgeSuccess}`}>
                                veg
                              </span>
                              <span className={`${styles.badge} ${styles.badgeError}`}>
                                non-veg
                              </span>
                            </>
                          ) : (
                            <span
                              className={`${styles.badge} ${
                                item.diet === 'veg'
                                  ? styles.badgeSuccess
                                  : styles.badgeError
                              }`}
                            >
                              {item.diet}
                            </span>
                          )}
                          {item.bestseller ? (
                            <span className={`${styles.badge} ${styles.badgeWarning}`}>
                              Bestseller
                            </span>
                          ) : null}
                        </div>
                        <div className={styles.rowActions}>
                          <button
                            type="button"
                            className={`${styles.btn} ${styles.btnCompact}`}
                            onClick={() =>
                              setContentModal({
                                type: 'menu_item',
                                index: originalIndex,
                                item,
                              })
                            }
                          >
                            <Pencil size={16} />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            className={`${styles.btn} ${styles.btnDanger} ${styles.btnIconOnly}`}
                            aria-label={`Delete ${item.name}`}
                            onClick={() =>
                              void handleSaveContent({
                                action: 'delete_menu_item',
                                index: originalIndex,
                              })
                            }
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                    );
                  })}
                </div>
              </section>
            </>
          ) : null}

          {activeTab === 'blog' ? (
            <section className={styles.card}>
              <div className={styles.cardHeader}>
                <div>
                  <h2 className={styles.cardTitle}>Editorial Journal</h2>
                  <p className={styles.cardDesc}>{blogPosts.length} published articles</p>
                </div>
                <div className={styles.filterGroup}>
                  <button
                    type="button"
                    className={`${styles.btn} ${styles.btnPrimary}`}
                    onClick={() =>
                      setContentModal({
                        type: 'blog_post',
                        index: -1,
                        post: {
                          slug: '',
                          title: '',
                          excerpt: '',
                          legacyAspxPath: '',
                          coverSrc: '/images/bodhgaya/dining/food.webp',
                          coverAlt: '',
                          tags: ['Bodhgaya'],
                        },
                      })
                    }
                  >
                    <Plus size={15} />
                    <span>Add Article</span>
                  </button>
                  <Link href="/blog" className={styles.btn}>
                    <span>Open Blog Index</span>
                    <ExternalLink size={14} />
                  </Link>
                </div>
              </div>
              <div className={`${styles.tableWrap} ${styles.desktopOnlyTable}`}>
                <table
                  className={`${styles.table} ${styles.blogTable}`}
                  style={{ minWidth: '840px' }}
                >
                  <colgroup>
                    <col style={{ width: '38%' }} />
                    <col style={{ width: '16%' }} />
                    <col style={{ width: '25%' }} />
                    <col style={{ width: '21%' }} />
                  </colgroup>
                  <thead>
                    <tr>
                      <th>Article</th>
                      <th>Tags</th>
                      <th>Slug &amp; Legacy Path</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {blogPosts.map((post, idx) => (
                      <tr key={`${idx}-${post.slug}`}>
                        <td>
                          <div
                            className={styles.thumbRow}
                            style={{ alignItems: 'flex-start' }}
                          >
                            {post.coverSrc ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={post.coverSrc}
                                alt={post.coverAlt || post.title}
                                className={styles.thumbMd}
                              />
                            ) : null}
                            <div style={{ minWidth: 0 }}>
                              <div
                                style={{
                                  fontWeight: 700,
                                  color: '#111c17',
                                  lineHeight: 1.35,
                                }}
                              >
                                {post.title}
                              </div>
                              <div
                                className={`${styles.cardDesc} ${styles.roomSummaryClamp}`}
                                style={{ marginTop: '0.3rem', lineHeight: 1.45 }}
                              >
                                {post.excerpt}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className={styles.menuBadges}>
                            {post.tags.map((tag) => (
                              <span
                                key={tag}
                                className={`${styles.badge} ${styles.badgeNeutral}`}
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td>
                          <div className={styles.wrapMono}>/{post.slug}</div>
                          {post.legacyAspxPath ? (
                            <div
                              className={styles.wrapMono}
                              style={{ color: '#5e6d65', marginTop: '0.25rem' }}
                            >
                              {post.legacyAspxPath}
                            </div>
                          ) : null}
                        </td>
                        <td>
                          <div className={styles.rowActions}>
                            <button
                              type="button"
                              className={`${styles.btn} ${styles.btnCompact}`}
                              onClick={() =>
                                setContentModal({
                                  type: 'blog_post',
                                  index: idx,
                                  post,
                                })
                              }
                            >
                              <Pencil size={16} />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              className={`${styles.btn} ${styles.btnDanger} ${styles.btnIconOnly}`}
                              aria-label={`Delete ${post.title}`}
                              onClick={() =>
                                void handleSaveContent({
                                  action: 'delete_blog_post',
                                  index: idx,
                                })
                              }
                            >
                              <Trash2 size={14} />
                            </button>
                            <Link
                              href={`/blog/${post.slug}`}
                              className={`${styles.btn} ${styles.btnCompact}`}
                            >
                              View
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className={styles.mobileCardList}>
                {blogPosts.map((post, idx) => (
                  <div
                    key={`mobile-${idx}-${post.slug}`}
                    className={styles.mobileRoomCard}
                  >
                    <div className={styles.thumbRow} style={{ alignItems: 'flex-start' }}>
                      {post.coverSrc ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={post.coverSrc}
                          alt={post.coverAlt || post.title}
                          className={styles.thumbMd}
                        />
                      ) : null}
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: '0.95rem', lineHeight: 1.3 }}>
                          {post.title}
                        </div>
                        <div className={styles.wrapMono} style={{ color: '#5e6d65', marginTop: '0.2rem' }}>
                          /{post.slug}
                        </div>
                      </div>
                    </div>

                    <div className={styles.cardDesc} style={{ margin: 0, lineHeight: 1.45 }}>
                      {post.excerpt}
                    </div>

                    {post.tags.length > 0 ? (
                      <div className={styles.menuBadges}>
                        {post.tags.map((tag) => (
                          <span
                            key={tag}
                            className={`${styles.badge} ${styles.badgeNeutral}`}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    ) : null}

                    <div className={styles.rowActions} style={{ width: '100%' }}>
                      <button
                        type="button"
                        className={styles.btn}
                        style={{ flex: 1, justifyContent: 'center' }}
                        onClick={() =>
                          setContentModal({
                            type: 'blog_post',
                            index: idx,
                            post,
                          })
                        }
                      >
                        <Pencil size={16} />
                        <span>Edit</span>
                      </button>
                      <Link
                        href={`/blog/${post.slug}`}
                        className={styles.btn}
                      >
                        View
                      </Link>
                      <button
                        type="button"
                        className={`${styles.btn} ${styles.btnDanger} ${styles.btnIconOnly}`}
                        aria-label={`Delete ${post.title}`}
                        onClick={() =>
                          void handleSaveContent({
                            action: 'delete_blog_post',
                            index: idx,
                          })
                        }
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {activeTab === 'seasonal' ? (
            <section className={styles.card}>
              <div className={styles.cardHeader}>
                <div>
                  <h2 className={styles.cardTitle}>Public site atmosphere</h2>
                  <p className={styles.cardDesc}>
                    Set the ambient effect shown across public pages. It stays hidden in the admin panel.
                  </p>
                </div>
                <button
                  type="button"
                  className={`${styles.btn} ${styles.btnPrimary}`}
                  onClick={() => void handleSaveSiteEffects()}
                  disabled={isSavingSiteEffects}
                >
                  <Save size={15} />
                  <span>{isSavingSiteEffects ? 'Saving…' : 'Save effects'}</span>
                </button>
              </div>

              <label className={styles.siteEffectsToggle}>
                <input
                  type="checkbox"
                  checked={siteEffects.enabled}
                  onChange={(event) =>
                    setSiteEffects((prev) => ({ ...prev, enabled: event.target.checked }))
                  }
                />
                <span>
                  <strong>Show seasonal effects on the public site</strong>
                  <small>Turn this off to remove leaves, blossoms, sunlight, rain, and snow.</small>
                </span>
                <span
                  className={`${styles.badge} ${siteEffects.enabled ? styles.badgeSuccess : styles.badgeNeutral}`}
                >
                  {siteEffects.enabled ? 'Live' : 'Off'}
                </span>
              </label>

              <div className={styles.siteEffectsGrid}>
                <label className={styles.fieldGroup}>
                  <span className={styles.fieldLabel}>Seasonal effect</span>
                  <select
                    className={styles.select}
                    value={siteEffects.season}
                    onChange={(event) =>
                      setSiteEffects((prev) => ({
                        ...prev,
                        season: event.target.value as SiteSeason,
                      }))
                    }
                  >
                    {SITE_SEASONS.map((season) => (
                      <option key={season.value} value={season.value}>
                        {season.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className={styles.fieldGroup}>
                  <span className={styles.fieldLabel}>Amount on screen</span>
                  <select
                    className={styles.select}
                    value={siteEffects.intensity}
                    onChange={(event) =>
                      setSiteEffects((prev) => ({
                        ...prev,
                        intensity: event.target.value as SiteEffectsConfig['intensity'],
                      }))
                    }
                  >
                    <option value="subtle">Subtle</option>
                    <option value="balanced">Balanced</option>
                    <option value="rich">More visible</option>
                  </select>
                </label>
              </div>

              <div className={styles.siteEffectsPreview}>
                <span className={styles.siteEffectsPreviewIcon} aria-hidden="true">
                  {siteEffects.season === 'spring' ? <Flower2 size={20} /> : null}
                  {siteEffects.season === 'summer' ? <Sun size={20} /> : null}
                  {siteEffects.season === 'autumn' ? <Leaf size={20} /> : null}
                  {siteEffects.season === 'rain' ? <CloudRain size={20} /> : null}
                  {siteEffects.season === 'winter' ? <Snowflake size={20} /> : null}
                </span>
                <div>
                  <div className={styles.siteEffectsPreviewTitle}>
                    {SITE_SEASONS.find((season) => season.value === siteEffects.season)?.label}
                  </div>
                  <p className={styles.cardDesc}>
                    {SITE_SEASONS.find((season) => season.value === siteEffects.season)?.description}
                  </p>
                </div>
                <span className={styles.siteEffectsMotionNote}>
                  Respects reduced-motion settings
                </span>
              </div>
            </section>
          ) : null}

          {activeTab === 'users' ? (
            <>
              <section className={styles.card}>
                <div className={styles.cardHeader}>
                  <div>
                    <h2 className={styles.cardTitle}>Role-Based Access Control (RBAC)</h2>
                    <p className={styles.cardDesc}>
                      Manage privileged admin accounts, assign roles, and safeguard
                      administrative operations
                    </p>
                  </div>
                  <button
                    type="button"
                    className={`${styles.btn} ${styles.btnPrimary}`}
                    onClick={() => setUserModal({ mode: 'create' })}
                  >
                    <Plus size={15} />
                    <span>Add New User</span>
                  </button>
                </div>

                <div className={styles.rbacGrid}>
                  {(
                    [
                      {
                        role: 'super_admin',
                        code: 'SUPER ADMIN',
                        badgeClass: styles.badgePurple,
                        cardClass: styles.rbacCardRoot,
                        title: 'Super Admin',
                        desc: 'Full system access: Bookings & Enquiries, Cloudflare D1 telemetry, Estates, Venues, Dining, Blog CMS, and User Management.',
                      },
                      {
                        role: 'manager',
                        code: 'MANAGER',
                        badgeClass: styles.badgeWarning,
                        cardClass: styles.rbacCardManager,
                        title: 'Operations Manager',
                        desc: 'Estates & operations management: Bookings, Properties & Rooms, Event Venues, Dining Menu, and Journal publishing.',
                      },
                      {
                        role: 'front_desk',
                        code: 'FRONT DESK',
                        badgeClass: styles.badgeSky,
                        cardClass: styles.rbacCardFrontDesk,
                        title: 'Front Desk',
                        desc: 'Concierge & arrivals: Manage guest reservations, room availability, and dining menu lookup.',
                      },
                      {
                        role: 'editor',
                        code: 'EDITOR',
                        badgeClass: styles.badgeSuccess,
                        cardClass: styles.rbacCardEditor,
                        title: 'Content Editor',
                        desc: 'Editorial & catalog studio: Publish journal articles, update dining menu items, and manage venue descriptions.',
                      },
                    ] as const
                  ).map((item) => {
                    const count = users.filter(
                      (u) => u.role === item.role && u.status === 'active'
                    ).length;
                    return (
                      <div key={item.role} className={`${styles.rbacCard} ${item.cardClass}`}>
                        <div className={styles.rbacCardHead}>
                          <span className={`${styles.badge} ${item.badgeClass}`}>
                            {item.code}
                          </span>
                          <span className={styles.cardDesc} style={{ margin: 0 }}>
                            {count} active
                          </span>
                        </div>
                        <h3 className={styles.rbacCardTitle}>{item.title}</h3>
                        <p className={styles.rbacCardDesc}>{item.desc}</p>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className={styles.card}>
                <div className={styles.cardHeader}>
                  <div>
                    <h2 className={styles.cardTitle}>System Users ({users.length})</h2>
                    <p className={styles.cardDesc}>
                      Logged in as <strong>{adminUsername}</strong> · Role:{' '}
                      <span style={{ color: '#145235', fontWeight: 700 }}>
                        {roleProfile.label}
                      </span>
                    </p>
                  </div>
                </div>

                <div className={styles.tableWrap}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>User</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Status</th>
                        <th>Updated</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((u) => {
                        const isSelf = u.username === adminUsername;
                        const roleBadgeClass =
                          u.role === 'super_admin'
                            ? styles.badgePurple
                            : u.role === 'manager'
                              ? styles.badgeWarning
                              : u.role === 'front_desk'
                                ? styles.badgeSky
                                : styles.badgeSuccess;
                        return (
                          <tr key={u.id}>
                            <td>
                              <div className={styles.thumbRow}>
                                <span className={styles.squareAvatar}>
                                  {u.fullName.slice(0, 1).toUpperCase()}
                                </span>
                                <div>
                                  <div style={{ fontWeight: 700 }}>
                                    {u.fullName}{' '}
                                    {isSelf ? (
                                      <span style={{ color: '#145235', fontWeight: 600 }}>
                                        (You)
                                      </span>
                                    ) : null}
                                  </div>
                                  <div
                                    className={styles.mono}
                                    style={{ color: 'rgba(1, 28, 91, 0.55)', fontSize: '0.74rem' }}
                                  >
                                    {u.username}
                                    {u.isPrimaryEnvUser ? ' · Primary' : ''}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className={styles.mono}>{u.email}</td>
                            <td>
                              <span
                                className={`${styles.badge} ${roleBadgeClass}`}
                                style={{ textTransform: 'uppercase' }}
                              >
                                {u.role.replace('_', ' ')}
                              </span>
                            </td>
                            <td>
                              <span
                                className={`${styles.badge} ${
                                  u.status === 'active'
                                    ? styles.badgeSuccess
                                    : styles.badgeError
                                }`}
                              >
                                <span className={styles.statusDot} />
                                {u.status}
                              </span>
                            </td>
                            <td>{formatDate(u.updatedAt)}</td>
                            <td>
                              {u.isPrimaryEnvUser ? (
                                <span className={styles.cardDesc}>Managed via env</span>
                              ) : (
                                <div className={styles.rowActions}>
                                  <button
                                    type="button"
                                    className={`${styles.btn} ${styles.btnCompact}`}
                                    onClick={() => setUserModal({ mode: 'edit', user: u })}
                                  >
                                    <Pencil size={16} />
                                    <span>Edit</span>
                                  </button>
                                  <button
                                    type="button"
                                    className={`${styles.btn} ${styles.btnDanger} ${styles.btnIconOnly}`}
                                    aria-label={`Delete ${u.username}`}
                                    onClick={() => void handleDeleteUser(u.id)}
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          ) : null}

        </main>
      </div>

      {selectedBooking ? (
        <div
          className={styles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-label={`Booking ${selectedBooking.referenceCode}`}
          data-lenis-prevent
          onClick={() => setSelectedBooking(null)}
        >
          <div
            className={`${styles.modal} ${styles.bookingModal}`}
            data-lenis-prevent
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <div>
                <div className={styles.mono}>{selectedBooking.referenceCode}</div>
                <h2 className={styles.cardTitle}>{selectedBooking.guestName}</h2>
                <p className={styles.cardDesc}>
                  {selectedBooking.selectedName} ·{' '}
                  <span style={{ textTransform: 'capitalize' }}>
                    {selectedBooking.property}
                  </span>{' '}
                  ({selectedBooking.stayType})
                </p>
              </div>
              <button
                type="button"
                className={styles.btn}
                onClick={() => setSelectedBooking(null)}
                aria-label="Close booking details"
              >
                <X size={16} />
              </button>
            </div>

            <div className={`${styles.detailList} ${styles.bookingDetailList}`}>
              <div className={styles.detailItem}>
                <div className={styles.detailLabel}>Check-in</div>
                <div className={styles.detailValue}>
                  {formatDate(selectedBooking.checkIn)}
                </div>
              </div>
              <div className={styles.detailItem}>
                <div className={styles.detailLabel}>Check-out</div>
                <div className={styles.detailValue}>
                  {formatDate(selectedBooking.checkOut)}
                </div>
              </div>
              <div className={styles.detailItem}>
                <div className={styles.detailLabel}>Guests</div>
                <div className={styles.detailValue}>{selectedBooking.guests}</div>
              </div>
              <div className={styles.detailItem}>
                <div className={styles.detailLabel}>Created At</div>
                <div className={styles.detailValue}>
                  {formatDate(selectedBooking.createdAt)}
                </div>
              </div>
              <div className={styles.detailItem}>
                <div className={styles.detailLabel}>Email</div>
                <div className={styles.detailValue}>{selectedBooking.guestEmail}</div>
              </div>
              <div className={styles.detailItem}>
                <div className={styles.detailLabel}>Phone</div>
                <div className={styles.detailValue}>{selectedBooking.guestPhone}</div>
              </div>
            </div>

            {selectedBooking.notes ? (
              <div className={styles.detailItem} style={{ marginBottom: '1rem' }}>
                <div className={styles.detailLabel}>Guest Notes</div>
                <div className={styles.detailValue}>{selectedBooking.notes}</div>
              </div>
            ) : null}

            <div className={styles.toolbar} style={{ marginBottom: 0 }}>
              <div className={styles.filterGroup}>
                <a href={`mailto:${selectedBooking.guestEmail}`} className={styles.btn}>
                  <Mail size={15} />
                  <span>Email Guest</span>
                </a>
                <a href={`tel:${selectedBooking.guestPhone}`} className={styles.btn}>
                  <Phone size={15} />
                  <span>Call Guest</span>
                </a>
                <Link href={`/${selectedBooking.property}`} className={styles.btn}>
                  <MapPin size={15} />
                  <span>Property</span>
                </Link>
              </div>

              <select
                className={styles.select}
                value={selectedBooking.status}
                disabled={updatingBookingId === selectedBooking.id}
                onChange={(e) =>
                  handleStatusChange(selectedBooking.id, e.target.value as BookingStatus)
                }
                aria-label="Update booking status"
              >
                {BOOKING_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      ) : null}

      <AdminContentModals
        modal={contentModal}
        menuGroups={data.menuGroups}
        isSaving={isSavingContent}
        onClose={() => setContentModal(null)}
        onSave={handleSaveContent}
      />

      <AdminUserModal
        modal={userModal}
        isSaving={isSavingUser}
        onClose={() => setUserModal(null)}
        onSave={handleSaveUser}
      />
    </div>
  );
}
