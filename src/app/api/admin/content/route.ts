import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { BLOG_POST_INDEX } from '@/data/blog/posts';
import { LIVE_MENU_ITEMS, type LiveMenuItem } from '@/data/dining/live-menu';
import { getAdminSession } from '@/lib/admin-auth';
import { canRoleEditContent } from '@/lib/admin-users';
import {
  applyOverridesToContent,
  generateNewGalleryId,
  loadCmsOverrides,
  resolveCookieConfig,
  saveCmsOverrides,
  type BlogPostIndexItem,
  type GalleryImageOverride,
} from '@/lib/cms-overrides';
import { resolveSiteEffectsConfig } from '@/lib/site-effects-config';

const MAX_INLINE_DATA_URL_LENGTH = 260_000;

const gallerySrcSchema = z
  .string()
  .trim()
  .min(1)
  .refine(
    (val) => {
      if (val.startsWith('/images/')) return true;
      if (/^data:image\/(webp|png|jpeg|jpg|avif);base64,[A-Za-z0-9+/=]+$/.test(val)) {
        return val.length <= MAX_INLINE_DATA_URL_LENGTH;
      }
      return false;
    },
    {
      message:
        'Image must be a /images/... path or a compact inline image under ~200 KB.',
    }
  );

const galleryDisplay3dSchema = z
  .object({
    frameStyle: z.enum(['large', 'medium', 'small']).optional(),
    frameFinish: z.enum(['bronze', 'walnut', 'matteBlack']).optional(),
    orientation: z.enum(['landscape', 'portrait']).optional(),
    featured: z.boolean().optional(),
  })
  .optional();

const galleryImageItemSchema = z.object({
  id: z.string().trim().min(1).optional(),
  src: gallerySrcSchema,
  title: z.string().trim().max(140).optional(),
  description: z.string().trim().max(600).optional(),
  alt: z.string().trim().min(1).max(240),
  category: z.string().trim().max(80).optional(),
  zone: z.string().trim().max(80).optional(),
  order: z.number().int().min(0).optional(),
  published: z.boolean().optional(),
  placement: z
    .enum(['dome', 'strip-1', 'strip-2', 'strip-3', 'serpentine'])
    .optional(),
  display3d: galleryDisplay3dSchema,
});

const propertyUpdateSchema = z.object({
  action: z.literal('update_property'),
  slug: z.enum(['bodhgaya', 'dhanbad']),
  data: z.object({
    name: z.string().trim().min(1),
    tagline: z.string().trim().min(1),
    locationLabel: z.string().trim().min(1),
    phones: z.array(z.string().trim().min(1)),
    conciergePhone: z.string().trim().optional(),
    emails: z.array(z.string().trim().min(1)),
    address: z.string().trim().optional(),
    heroImageSrc: z.string().trim().optional(),
    gallery: z.array(galleryImageItemSchema).optional(),
  }),
});

const roomUpdateSchema = z.object({
  action: z.literal('update_room'),
  property: z.enum(['bodhgaya', 'dhanbad']),
  roomId: z.string().trim().min(1),
  data: z.object({
    name: z.string().trim().min(1),
    category: z.enum(['cottage', 'room', 'suite']),
    capacityLabel: z.string().trim().min(1),
    bedType: z.string().trim().optional(),
    priceDisplayText: z.string().trim().min(1),
    priceAmount: z.number().nonnegative().optional(),
    summary: z.string().trim().min(1),
    description: z.string().trim().min(1),
    amenities: z.array(z.string().trim().min(1)),
    verificationStatus: z.enum(['verified', 'placeholder', 'external-pending']),
    imageSrc: z.string().trim().optional(),
  }),
});

const diningVenueUpdateSchema = z.object({
  action: z.literal('update_dining_venue'),
  property: z.enum(['bodhgaya', 'dhanbad']),
  venueId: z.string().trim().min(1),
  data: z.object({
    name: z.string().trim().min(1),
    description: z.string().trim().min(1),
    digitalMenuUrl: z.string().trim().optional(),
    imageSrc: z.string().trim().optional(),
  }),
});

const eventVenueUpdateSchema = z.object({
  action: z.literal('update_event_venue'),
  property: z.enum(['bodhgaya', 'dhanbad']),
  venueId: z.string().trim().min(1),
  data: z.object({
    title: z.string().trim().min(1),
    category: z.enum([
      'wedding',
      'banquet',
      'conference',
      'reception',
      'dining',
      'celebration',
      'tour',
    ]),
    capacityLabel: z.string().trim().optional(),
    description: z.string().trim().min(1),
    verificationStatus: z.enum(['verified', 'placeholder', 'external-pending']),
    imageSrc: z.string().trim().optional(),
  }),
});

const experienceUpdateSchema = z.object({
  action: z.literal('update_experience'),
  property: z.enum(['bodhgaya', 'dhanbad']),
  experienceId: z.string().trim().min(1),
  data: z.object({
    title: z.string().trim().min(1),
    description: z.string().trim().min(1),
    verificationStatus: z.enum(['verified', 'placeholder', 'external-pending']),
    imageSrc: z.string().trim().optional(),
  }),
});

const menuItemSchema = z.object({
  name: z.string().trim().min(1),
  category: z.string().trim().min(1),
  group: z.enum([
    'special-asian',
    'cafe-breakfast',
    'tandoor-global',
    'indian-mains',
    'beverages-desserts',
  ]),
  price: z.string().trim().min(1),
  image: z.string().trim().default('/images/menu-images/gulab-jamun.webp'),
  diet: z.enum(['veg', 'non-veg', 'both']),
  bestseller: z.boolean().optional(),
  description: z.string().trim().optional(),
});

const menuSaveSchema = z.object({
  action: z.literal('save_menu_item'),
  index: z.number().int().min(-1), // -1 = create new
  data: menuItemSchema,
});

const menuDeleteSchema = z.object({
  action: z.literal('delete_menu_item'),
  index: z.number().int().min(0),
});

const blogSectionSchema = z.object({
  heading: z.string().trim().optional(),
  paragraphs: z.array(z.string().trim().min(1)).default([]),
  imageSrc: z.string().trim().optional(),
  quote: z.string().trim().optional(),
});

const blogPostSchema = z.object({
  slug: z.string().trim().min(1),
  title: z.string().trim().min(1),
  excerpt: z.string().trim().min(1),
  legacyAspxPath: z.string().trim().default(''),
  coverSrc: z.string().trim().default('/images/bodhgaya/dining/food.webp'),
  coverAlt: z.string().trim().default('Sambodhi Retreat article'),
  tags: z.array(z.string().trim().min(1)),
  category: z.string().trim().optional(),
  authorName: z.string().trim().optional(),
  authorRole: z.string().trim().optional(),
  readTime: z.string().trim().optional(),
  publishedDate: z.string().trim().optional(),
  takeaways: z.array(z.string().trim().min(1)).optional(),
  sections: z.array(blogSectionSchema).optional(),
  metaTitle: z.string().trim().optional(),
  metaKeywords: z.string().trim().optional(),
  metaDescription: z.string().trim().optional(),
  featured: z.boolean().optional(),
});

const blogSaveSchema = z.object({
  action: z.literal('save_blog_post'),
  index: z.number().int().min(-1), // -1 = create new
  data: blogPostSchema,
});

const blogDeleteSchema = z.object({
  action: z.literal('delete_blog_post'),
  index: z.number().int().min(0),
});

const socialLinksUpdateSchema = z.object({
  action: z.literal('update_social_links'),
  data: z.object({
    instagram: z.string().trim().min(1),
    facebook: z.string().trim().min(1),
    twitter: z.string().trim().min(1),
    linkedin: z.string().trim().min(1),
  }),
});

const cookieConfigUpdateSchema = z.object({
  action: z.literal('update_cookie_config'),
  data: z.object({
    bannerEnabled: z.boolean(),
    bannerTitle: z.string().trim().min(1).max(120),
    bannerMessage: z.string().trim().min(1).max(400),
    cookieMaxAgeDays: z.number().int().min(1).max(365),
    defaultAnalytics: z.boolean(),
    defaultPersonalization: z.boolean(),
    collectDeviceInfo: z.boolean(),
    privacyPolicyUrl: z.string().trim().min(1).max(200),
  }),
});

const siteEffectsUpdateSchema = z.object({
  action: z.literal('update_site_effects'),
  data: z.object({
    enabled: z.boolean(),
    season: z.enum(['spring', 'summer', 'autumn', 'rain', 'winter']),
    intensity: z.enum(['subtle', 'balanced', 'rich']),
  }),
});

const galleryImageSaveSchema = z.object({
  action: z.literal('save_gallery_image'),
  slug: z.enum(['bodhgaya', 'dhanbad']),
  id: z.string().trim().optional(),
  data: galleryImageItemSchema,
});

const galleryImageDeleteSchema = z.object({
  action: z.literal('delete_gallery_image'),
  slug: z.enum(['bodhgaya', 'dhanbad']),
  id: z.string().trim().min(1),
});

const galleryReorderSchema = z.object({
  action: z.literal('reorder_gallery_images'),
  slug: z.enum(['bodhgaya', 'dhanbad']),
  orderedIds: z.array(z.string().trim().min(1)).min(1),
});

const galleryZonesSaveSchema = z.object({
  action: z.literal('save_gallery_zones'),
  slug: z.enum(['bodhgaya', 'dhanbad']),
  zones: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(60),
        label: z.string().trim().min(1).max(80),
        order: z.number().int().min(0),
      })
    )
    .min(1),
});

const contentMutationSchema = z.discriminatedUnion('action', [
  propertyUpdateSchema,
  roomUpdateSchema,
  diningVenueUpdateSchema,
  eventVenueUpdateSchema,
  experienceUpdateSchema,
  galleryImageSaveSchema,
  galleryImageDeleteSchema,
  galleryReorderSchema,
  galleryZonesSaveSchema,
  menuSaveSchema,
  menuDeleteSchema,
  blogSaveSchema,
  blogDeleteSchema,
  socialLinksUpdateSchema,
  cookieConfigUpdateSchema,
  siteEffectsUpdateSchema,
]);

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const { state, backend } = await loadCmsOverrides();
  const merged = applyOverridesToContent(state, { includeUnpublished: true });
  return NextResponse.json({
    ok: true,
    backend,
    updatedAt: state.updatedAt,
    cookieConfig: resolveCookieConfig(state.cookieConfig),
    siteEffects: resolveSiteEffectsConfig(state.siteEffects),
    ...merged,
  });
}

export async function PUT(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  if (!canRoleEditContent(session.role)) {
    return NextResponse.json(
      { ok: false, error: 'Forbidden: read-only role cannot modify content.' },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const parsed = contentMutationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message || 'Invalid content update payload.',
      },
      { status: 400 }
    );
  }

  const { state } = await loadCmsOverrides();
  const input = parsed.data;

  if (input.action === 'update_property') {
    state.properties[input.slug] = {
      ...state.properties[input.slug],
      name: input.data.name,
      tagline: input.data.tagline,
      locationLabel: input.data.locationLabel,
      phones: input.data.phones,
      conciergePhone: input.data.conciergePhone || undefined,
      emails: input.data.emails,
      address: input.data.address || undefined,
      heroImageSrc: input.data.heroImageSrc || undefined,
      gallery: input.data.gallery ?? state.properties[input.slug]?.gallery,
    };
  } else if (input.action === 'save_gallery_image') {
    const currentMerged = applyOverridesToContent(state, {
      includeUnpublished: true,
    }).properties.find((p) => p.slug === input.slug);
    const currentGallery: GalleryImageOverride[] = (
      currentMerged?.gallery ?? []
    ).map((g, idx) => ({
      id: g.id ?? generateNewGalleryId(input.slug),
      src: g.src,
      title: g.title || g.alt,
      description: g.description,
      alt: g.alt,
      category: g.category || 'grounds',
      zone: g.zone || g.category || 'grounds',
      order: typeof g.order === 'number' ? g.order : idx,
      published: g.published !== false,
      placement: g.placement,
      display3d: g.display3d,
    }));

    const targetId = input.id?.trim() || input.data.id?.trim();
    const existingIdx = targetId
      ? currentGallery.findIndex((item) => item.id === targetId)
      : -1;

    const nextImage: GalleryImageOverride = {
      id: existingIdx >= 0 ? currentGallery[existingIdx]!.id : generateNewGalleryId(input.slug),
      src: input.data.src,
      title: input.data.title || input.data.alt,
      description: input.data.description || undefined,
      alt: input.data.alt,
      category: input.data.category || 'grounds',
      zone: input.data.zone || input.data.category || 'grounds',
      order:
        typeof input.data.order === 'number'
          ? input.data.order
          : existingIdx >= 0
            ? (currentGallery[existingIdx]!.order ?? existingIdx)
            : currentGallery.length,
      published: input.data.published !== false,
      placement: input.data.placement,
      display3d: input.data.display3d,
    };

    if (existingIdx >= 0) {
      currentGallery[existingIdx] = nextImage;
    } else {
      currentGallery.push(nextImage);
    }

    state.properties[input.slug] = {
      ...state.properties[input.slug],
      gallery: currentGallery,
    };
  } else if (input.action === 'delete_gallery_image') {
    const currentMerged = applyOverridesToContent(state, {
      includeUnpublished: true,
    }).properties.find((p) => p.slug === input.slug);
    const currentGallery: GalleryImageOverride[] = (
      currentMerged?.gallery ?? []
    )
      .filter((g) => g.id !== input.id)
      .map((g, idx) => ({
        id: g.id ?? generateNewGalleryId(input.slug),
        src: g.src,
        title: g.title || g.alt,
        description: g.description,
        alt: g.alt,
        category: g.category || 'grounds',
        zone: g.zone || g.category || 'grounds',
        order: idx,
        published: g.published !== false,
        placement: g.placement,
        display3d: g.display3d,
      }));
    state.properties[input.slug] = {
      ...state.properties[input.slug],
      gallery: currentGallery,
    };
  } else if (input.action === 'reorder_gallery_images') {
    const currentMerged = applyOverridesToContent(state, {
      includeUnpublished: true,
    }).properties.find((p) => p.slug === input.slug);
    const currentGallery: GalleryImageOverride[] = (
      currentMerged?.gallery ?? []
    ).map((g, idx) => ({
      id: g.id ?? generateNewGalleryId(input.slug),
      src: g.src,
      title: g.title || g.alt,
      description: g.description,
      alt: g.alt,
      category: g.category || 'grounds',
      zone: g.zone || g.category || 'grounds',
      order: typeof g.order === 'number' ? g.order : idx,
      published: g.published !== false,
      placement: g.placement,
      display3d: g.display3d,
    }));

    const byId = new Map(currentGallery.map((g) => [g.id, g]));
    const reordered: GalleryImageOverride[] = [];
    for (const id of input.orderedIds) {
      const item = byId.get(id);
      if (item) {
        reordered.push(item);
        byId.delete(id);
      }
    }
    for (const remaining of byId.values()) {
      reordered.push(remaining);
    }

    state.properties[input.slug] = {
      ...state.properties[input.slug],
      gallery: reordered.map((item, idx) => ({ ...item, order: idx })),
    };
  } else if (input.action === 'save_gallery_zones') {
    state.properties[input.slug] = {
      ...state.properties[input.slug],
      galleryZones: input.zones
        .slice()
        .sort((a, b) => a.order - b.order)
        .map((z, idx) => ({ id: z.id, label: z.label, order: idx })),
    };
  } else if (input.action === 'update_room') {
    state.rooms[`${input.property}:${input.roomId}`] = {
      name: input.data.name,
      category: input.data.category,
      capacityLabel: input.data.capacityLabel,
      bedType: input.data.bedType || undefined,
      priceDisplayText: input.data.priceDisplayText,
      priceAmount: input.data.priceAmount,
      summary: input.data.summary,
      description: input.data.description,
      amenities: input.data.amenities,
      verificationStatus: input.data.verificationStatus,
      imageSrc: input.data.imageSrc || undefined,
    };
  } else if (input.action === 'update_dining_venue') {
    state.diningVenues[`${input.property}:${input.venueId}`] = {
      name: input.data.name,
      description: input.data.description,
      digitalMenuUrl: input.data.digitalMenuUrl || undefined,
      imageSrc: input.data.imageSrc || undefined,
    };
  } else if (input.action === 'update_event_venue') {
    state.eventVenues = state.eventVenues ?? {};
    state.eventVenues[`${input.property}:${input.venueId}`] = {
      title: input.data.title,
      category: input.data.category,
      capacityLabel: input.data.capacityLabel || undefined,
      description: input.data.description,
      verificationStatus: input.data.verificationStatus,
      imageSrc: input.data.imageSrc || undefined,
    };
  } else if (input.action === 'update_experience') {
    state.experiences = state.experiences ?? {};
    state.experiences[`${input.property}:${input.experienceId}`] = {
      title: input.data.title,
      description: input.data.description,
      verificationStatus: input.data.verificationStatus,
      imageSrc: input.data.imageSrc || undefined,
    };
  } else if (input.action === 'save_menu_item') {
    const current: LiveMenuItem[] = state.menuItems
      ? [...state.menuItems]
      : [...LIVE_MENU_ITEMS];
    const nextItem: LiveMenuItem = {
      name: input.data.name,
      category: input.data.category,
      group: input.data.group,
      price: input.data.price,
      image: input.data.image || '/images/menu-images/gulab-jamun.webp',
      diet: input.data.diet,
      bestseller: Boolean(input.data.bestseller),
    };
    if (input.index === -1) {
      current.unshift(nextItem);
    } else if (input.index >= 0 && input.index < current.length) {
      current[input.index] = nextItem;
    }
    state.menuItems = current;
  } else if (input.action === 'delete_menu_item') {
    const current: LiveMenuItem[] = state.menuItems
      ? [...state.menuItems]
      : [...LIVE_MENU_ITEMS];
    if (input.index >= 0 && input.index < current.length) {
      current.splice(input.index, 1);
    }
    state.menuItems = current;
  } else if (input.action === 'save_blog_post') {
    const current: BlogPostIndexItem[] = state.blogPosts
      ? [...state.blogPosts]
      : BLOG_POST_INDEX.map((p) => ({
          slug: p.slug,
          title: p.title,
          excerpt: p.excerpt,
          legacyAspxPath: p.legacyAspxPath,
          coverSrc: p.coverSrc,
          coverAlt: p.coverAlt,
          tags: [...p.tags],
        }));
    const nextPost: BlogPostIndexItem = {
      slug: input.data.slug,
      title: input.data.title,
      excerpt: input.data.excerpt,
      legacyAspxPath: input.data.legacyAspxPath,
      coverSrc: input.data.coverSrc || '/images/bodhgaya/dining/food.webp',
      coverAlt: input.data.coverAlt || input.data.title,
      tags: input.data.tags,
      category: input.data.category || undefined,
      authorName: input.data.authorName || undefined,
      authorRole: input.data.authorRole || undefined,
      readTime: input.data.readTime || undefined,
      publishedDate: input.data.publishedDate || undefined,
      takeaways: input.data.takeaways,
      sections: input.data.sections,
      metaTitle: input.data.metaTitle || undefined,
      metaKeywords: input.data.metaKeywords || undefined,
      metaDescription: input.data.metaDescription || undefined,
      featured: input.data.featured,
    };
    if (input.index === -1) {
      current.unshift(nextPost);
    } else if (input.index >= 0 && input.index < current.length) {
      current[input.index] = nextPost;
    }
    state.blogPosts = current;
  } else if (input.action === 'delete_blog_post') {
    const current: BlogPostIndexItem[] = state.blogPosts
      ? [...state.blogPosts]
      : BLOG_POST_INDEX.map((p) => ({
          slug: p.slug,
          title: p.title,
          excerpt: p.excerpt,
          legacyAspxPath: p.legacyAspxPath,
          coverSrc: p.coverSrc,
          coverAlt: p.coverAlt,
          tags: [...p.tags],
        }));
    if (input.index >= 0 && input.index < current.length) {
      current.splice(input.index, 1);
    }
    state.blogPosts = current;
  } else if (input.action === 'update_social_links') {
    state.socialLinks = {
      instagram: input.data.instagram,
      facebook: input.data.facebook,
      twitter: input.data.twitter,
      linkedin: input.data.linkedin,
    };
  } else if (input.action === 'update_cookie_config') {
    const prevVersion = state.cookieConfig?.version ?? 1;
    state.cookieConfig = {
      ...input.data,
      version: prevVersion + 1,
    };
  } else if (input.action === 'update_site_effects') {
    state.siteEffects = input.data;
  }

  const saved = await saveCmsOverrides(state);
  const merged = applyOverridesToContent(state, { includeUnpublished: true });

  try {
    revalidatePath('/', 'layout');
  } catch {
    // Ignore outside Next.js request context
  }

  return NextResponse.json({
    ok: true,
    backend: saved.backend,
    updatedAt: new Date().toISOString(),
    cookieConfig: resolveCookieConfig(state.cookieConfig),
    siteEffects: resolveSiteEffectsConfig(state.siteEffects),
    ...merged,
  });
}
