import { describe, expect, it, vi, beforeEach } from 'vitest';
import { NextResponse } from 'next/server';
import {
  applyOverridesToContent,
  createStableGalleryId,
  type CmsOverridesState,
} from '@/lib/cms-overrides';
import { canRoleEditContent } from '@/lib/admin-users';

const mockState: CmsOverridesState = {
  properties: {},
  rooms: {},
  diningVenues: {},
  eventVenues: {},
  experiences: {},
  menuItems: null,
  blogPosts: null,
  socialLinks: null,
  cookieConfig: null,
  siteEffects: null,
  updatedAt: null,
};

let mockSession: { username: string; role: 'super_admin' | 'manager' | 'front_desk' | 'editor' } | null = null;

vi.mock('@/lib/admin-auth', () => ({
  getAdminSession: vi.fn(async () => mockSession),
}));

vi.mock('@/lib/cms-overrides', async () => {
  const actual = await vi.importActual<typeof import('@/lib/cms-overrides')>(
    '@/lib/cms-overrides'
  );
  return {
    ...actual,
    loadCmsOverrides: vi.fn(async () => ({
      state: structuredClone(mockState),
      backend: 'local-file' as const,
    })),
    saveCmsOverrides: vi.fn(async (nextState: CmsOverridesState) => {
      Object.assign(mockState, structuredClone(nextState));
      return { backend: 'local-file' as const };
    }),
  };
});

describe('Gallery CMS Foundation', () => {
  beforeEach(() => {
    mockState.properties = {};
    mockSession = null;
  });

  it('assigns stable IDs to existing gallery records and keeps them backward-compatible', () => {
    const first = applyOverridesToContent(mockState);
    const second = applyOverridesToContent(mockState);

    const bg1 = first.properties.find((p) => p.slug === 'bodhgaya')!;
    const bg2 = second.properties.find((p) => p.slug === 'bodhgaya')!;
    const db1 = first.properties.find((p) => p.slug === 'dhanbad')!;

    expect(bg1.gallery.length).toBeGreaterThan(0);
    expect(db1.gallery.length).toBeGreaterThan(0);
    expect(bg1.gallery[0]!.id).toBe(
      createStableGalleryId('bodhgaya', bg1.gallery[0]!.src, 0)
    );
    expect(bg1.gallery.map((g) => g.id)).toEqual(bg2.gallery.map((g) => g.id));
    expect(bg1.gallery.every((g) => g.published === true)).toBe(true);
  });

  it('enforces server-side RBAC on PUT /api/admin/content for unauthorized and read-only users', async () => {
    const { PUT } = await import('@/app/api/admin/content/route');

    expect(canRoleEditContent('front_desk')).toBe(false);
    expect(canRoleEditContent('editor')).toBe(true);

    // Unauthorized (no session) -> 401
    mockSession = null;
    const unauthRes = await PUT(
      new Request('http://localhost/api/admin/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_gallery_image',
          slug: 'bodhgaya',
          data: { src: '/images/bodhgaya/hero-main.webp', alt: 'Test' },
        }),
      })
    );
    expect(unauthRes.status).toBe(401);

    // Read-only role (front_desk) -> 403
    mockSession = { username: 'frontdesk', role: 'front_desk' };
    const forbiddenRes = await PUT(
      new Request('http://localhost/api/admin/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_gallery_image',
          slug: 'bodhgaya',
          data: { src: '/images/bodhgaya/hero-main.webp', alt: 'Test' },
        }),
      })
    );
    expect(forbiddenRes.status).toBe(403);
  });

  it('supports saving, editing metadata, reordering, unpublishing, zones, and keeping Bodhgaya/Dhanbad independent', async () => {
    const { PUT } = await import('@/app/api/admin/content/route');
    const { GET: getPublicLive } = await import('@/app/api/content/live/route');
    mockSession = { username: 'editor', role: 'editor' };

    // 1. Save a new Bodhgaya gallery image
    const createRes = await PUT(
      new Request('http://localhost/api/admin/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_gallery_image',
          slug: 'bodhgaya',
          data: {
            src: '/images/bodhgaya/hero-main.webp',
            title: 'Morning Courtyard',
            description: 'Sunlight across the main lawn',
            alt: 'Morning Courtyard alt',
            category: 'grounds',
            zone: 'grounds',
            published: true,
            display3d: {
              frameStyle: 'large',
              frameFinish: 'bronze',
              orientation: 'landscape',
              featured: true,
            },
          },
        }),
      })
    );
    expect(createRes.status).toBe(200);
    const createdPayload = (await createRes.json()) as {
      properties: Array<{
        slug: string;
        gallery: Array<{ id?: string; title?: string; published?: boolean }>;
      }>;
    };
    const bgAfterCreate = createdPayload.properties.find((p) => p.slug === 'bodhgaya')!;
    const added = bgAfterCreate.gallery.find((g) => g.title === 'Morning Courtyard');
    expect(added?.id).toBeTruthy();

    // 2. Edit metadata & unpublish that image
    const editRes = await PUT(
      new Request('http://localhost/api/admin/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_gallery_image',
          slug: 'bodhgaya',
          id: added!.id,
          data: {
            id: added!.id,
            src: '/images/bodhgaya/hero-main.webp',
            title: 'Evening Courtyard',
            description: 'Updated description',
            alt: 'Evening Courtyard alt',
            category: 'grounds',
            zone: 'grounds',
            published: false,
            display3d: { frameStyle: 'small', frameFinish: 'walnut' },
          },
        }),
      })
    );
    expect(editRes.status).toBe(200);

    // 3. Reorder images (put the unpublished item first) & verify IDs/metadata preserved
    const allIds = bgAfterCreate.gallery.map((g) => g.id!);
    const reorderedIds = [added!.id!, ...allIds.filter((id) => id !== added!.id!)];
    const reorderRes = await PUT(
      new Request('http://localhost/api/admin/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reorder_gallery_images',
          slug: 'bodhgaya',
          orderedIds: reorderedIds,
        }),
      })
    );
    expect(reorderRes.status).toBe(200);
    const reorderPayload = (await reorderRes.json()) as {
      properties: Array<{
        slug: string;
        gallery: Array<{ id?: string; title?: string; published?: boolean }>;
      }>;
    };
    const bgAdmin = reorderPayload.properties.find((p) => p.slug === 'bodhgaya')!;
    expect(bgAdmin.gallery[0]!.id).toBe(added!.id);
    expect(bgAdmin.gallery[0]!.title).toBe('Evening Courtyard');
    expect(bgAdmin.gallery[0]!.published).toBe(false);

    // 4. Public API excludes unpublished draft while keeping Dhanbad independent
    const liveRes = (await getPublicLive()) as NextResponse;
    expect(liveRes.status).toBe(200);
    const liveJson = (await liveRes.json()) as {
      properties: Array<{
        slug: string;
        gallery: Array<{ id?: string; published?: boolean }>;
      }>;
    };
    const bgPublic = liveJson.properties.find((p) => p.slug === 'bodhgaya')!;
    const dbPublic = liveJson.properties.find((p) => p.slug === 'dhanbad')!;
    expect(bgPublic.gallery.some((g) => g.id === added!.id)).toBe(false);
    expect(bgPublic.gallery.every((g) => g.published !== false)).toBe(true);
    expect(dbPublic.gallery.length).toBeGreaterThan(0);
    expect(mockState.properties.dhanbad).toBeUndefined();
  });

  it('synchronizes category management and deletion from admin CMS to public live API', async () => {
    const { PUT } = await import('@/app/api/admin/content/route');
    const { GET: getPublicLive } = await import('@/app/api/content/live/route');
    mockSession = { username: 'editor', role: 'editor' };

    // 1. Update categories for Dhanbad
    const catRes = await PUT(
      new Request('http://localhost/api/admin/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_gallery_zones',
          slug: 'dhanbad',
          zones: [
            { id: 'rooms-suites', label: 'Rooms & Suites', order: 0 },
            { id: 'dining', label: 'Restaurant & Dining', order: 1 },
          ],
        }),
      })
    );
    expect(catRes.status).toBe(200);

    // 2. Create and then delete a gallery image
    const createRes = await PUT(
      new Request('http://localhost/api/admin/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_gallery_image',
          slug: 'dhanbad',
          data: {
            src: '/images/dhanbad/cafe.webp',
            title: 'Temporary Cafe Shot',
            alt: 'Temporary Cafe Shot',
            category: 'dining',
            zone: 'dining',
            published: true,
          },
        }),
      })
    );
    expect(createRes.status).toBe(200);
    const createdJson = (await createRes.json()) as {
      properties: Array<{
        slug: string;
        gallery: Array<{ id?: string; title?: string }>;
      }>;
    };
    const dbCreated = createdJson.properties.find((p) => p.slug === 'dhanbad')!;
    const temp = dbCreated.gallery.find((g) => g.title === 'Temporary Cafe Shot')!;
    expect(temp?.id).toBeTruthy();

    const delRes = await PUT(
      new Request('http://localhost/api/admin/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'delete_gallery_image',
          slug: 'dhanbad',
          id: temp.id,
        }),
      })
    );
    expect(delRes.status).toBe(200);

    const liveRes = (await getPublicLive()) as NextResponse;
    const liveJson = (await liveRes.json()) as {
      properties: Array<{
        slug: string;
        galleryZones?: Array<{ id: string; label: string }>;
        gallery: Array<{ id?: string }>;
      }>;
    };
    const dbPublic = liveJson.properties.find((p) => p.slug === 'dhanbad')!;
    expect(dbPublic.galleryZones?.map((z) => z.id)).toEqual([
      'rooms-suites',
      'dining',
    ]);
    expect(dbPublic.gallery.some((g) => g.id === temp.id)).toBe(false);
  });

  it('persists and synchronizes dome and 3 horizontal strip placements independently per property', async () => {
    const { PUT } = await import('@/app/api/admin/content/route');
    const { GET: getPublicLive } = await import('@/app/api/content/live/route');
    mockSession = { username: 'editor', role: 'editor' };

    for (const placement of ['dome', 'strip-1', 'strip-2', 'strip-3'] as const) {
      const res = await PUT(
        new Request('http://localhost/api/admin/content', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'save_gallery_image',
            slug: 'bodhgaya',
            data: {
              src: '/images/bodhgaya/hero-main.webp',
              title: `Photo ${placement}`,
              alt: `Photo ${placement}`,
              placement,
              published: true,
            },
          }),
        })
      );
      expect(res.status).toBe(200);
    }

    const liveRes = (await getPublicLive()) as NextResponse;
    const liveJson = (await liveRes.json()) as {
      properties: Array<{
        slug: string;
        gallery: Array<{ title?: string; placement?: string }>;
      }>;
    };
    const bgPublic = liveJson.properties.find((p) => p.slug === 'bodhgaya')!;
    const dbPublic = liveJson.properties.find((p) => p.slug === 'dhanbad')!;

    expect(bgPublic.gallery.some((g) => g.placement === 'dome')).toBe(true);
    expect(bgPublic.gallery.some((g) => g.placement === 'strip-1')).toBe(true);
    expect(bgPublic.gallery.some((g) => g.placement === 'strip-2')).toBe(true);
    expect(bgPublic.gallery.some((g) => g.placement === 'strip-3')).toBe(true);
    expect(dbPublic.gallery.every((g) => !g.placement)).toBe(true);
  });
});
