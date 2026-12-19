'use client';

import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Plus, Save, Trash2, Upload, X } from 'lucide-react';
import type { LiveMenuCategoryGroup, LiveMenuItem } from '@/data/dining/live-menu';
import type {
  BlogContentSection,
  BlogPostIndexItem,
  SocialLinksMap,
} from '@/lib/cms-overrides';
import type {
  DiningVenue,
  EventVenue,
  Experience,
  Gallery3DSettings,
  GalleryZoneConfig,
  Property,
  PropertySlug,
  Room,
  VerificationStatus,
} from '@/types/content';
import styles from './AdminDashboard.module.css';

export type ContentModalState =
  | { type: 'property'; property: Property }
  | { type: 'room'; propertySlug: PropertySlug; room: Room }
  | { type: 'dining_venue'; propertySlug: PropertySlug; venue: DiningVenue }
  | { type: 'event_venue'; propertySlug: PropertySlug; venue: EventVenue }
  | { type: 'experience'; propertySlug: PropertySlug; experience: Experience }
  | {
      type: 'gallery_image';
      propertySlug: PropertySlug;
      propertyName: string;
      zones: GalleryZoneConfig[];
      image: {
        id?: string;
        src: string;
        title?: string;
        description?: string;
        alt: string;
        category?: string;
        zone?: string;
        order?: number;
        published?: boolean;
        display3d?: Gallery3DSettings;
      };
    }
  | { type: 'menu_item'; index: number; item: LiveMenuItem }
  | { type: 'blog_post'; index: number; post: BlogPostIndexItem }
  | { type: 'social_links'; socialLinks: SocialLinksMap }
  | null;

interface AdminContentModalsProps {
  modal: ContentModalState;
  menuGroups: LiveMenuCategoryGroup[];
  isSaving: boolean;
  onClose: () => void;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
}

export function AdminContentModals({
  modal,
  menuGroups,
  isSaving,
  onClose,
  onSave,
}: AdminContentModalsProps) {
  if (!modal) return null;

  return (
    <div
      className={styles.modalBackdrop}
      role="dialog"
      aria-modal="true"
      data-lenis-prevent
      onClick={onClose}
    >
      <div
        className={`${styles.modal} ${
          modal.type === 'blog_post' || modal.type === 'property' ? styles.modalWide : ''
        }`}
        data-lenis-prevent
        onClick={(e) => e.stopPropagation()}
      >
        {modal.type === 'property' ? (
          <PropertyEditForm
            key={modal.property.slug}
            property={modal.property}
            isSaving={isSaving}
            onClose={onClose}
            onSave={onSave}
          />
        ) : null}

        {modal.type === 'room' ? (
          <RoomEditForm
            key={`${modal.propertySlug}-${modal.room.id}`}
            propertySlug={modal.propertySlug}
            room={modal.room}
            isSaving={isSaving}
            onClose={onClose}
            onSave={onSave}
          />
        ) : null}

        {modal.type === 'dining_venue' ? (
          <DiningVenueEditForm
            key={`${modal.propertySlug}-${modal.venue.id}`}
            propertySlug={modal.propertySlug}
            venue={modal.venue}
            isSaving={isSaving}
            onClose={onClose}
            onSave={onSave}
          />
        ) : null}

        {modal.type === 'menu_item' ? (
          <MenuItemEditForm
            key={`menu-${modal.index}-${modal.item.name}`}
            index={modal.index}
            item={modal.item}
            menuGroups={menuGroups}
            isSaving={isSaving}
            onClose={onClose}
            onSave={onSave}
          />
        ) : null}

        {modal.type === 'blog_post' ? (
          <BlogPostEditForm
            key={`blog-${modal.index}-${modal.post.slug}`}
            index={modal.index}
            post={modal.post}
            isSaving={isSaving}
            onClose={onClose}
            onSave={onSave}
          />
        ) : null}

        {modal.type === 'social_links' ? (
          <SocialLinksEditForm
            key="social-links"
            socialLinks={modal.socialLinks}
            isSaving={isSaving}
            onClose={onClose}
            onSave={onSave}
          />
        ) : null}

        {modal.type === 'event_venue' ? (
          <EventVenueEditForm
            key={`event-venue-${modal.propertySlug}-${modal.venue.id}`}
            propertySlug={modal.propertySlug}
            venue={modal.venue}
            isSaving={isSaving}
            onClose={onClose}
            onSave={onSave}
          />
        ) : null}

        {modal.type === 'experience' ? (
          <ExperienceEditForm
            key={`experience-${modal.propertySlug}-${modal.experience.id}`}
            propertySlug={modal.propertySlug}
            experience={modal.experience}
            isSaving={isSaving}
            onClose={onClose}
            onSave={onSave}
          />
        ) : null}

        {modal.type === 'gallery_image' ? (
          <GalleryImageEditForm
            key={`gallery-${modal.propertySlug}-${modal.image.id ?? 'new'}`}
            propertySlug={modal.propertySlug}
            propertyName={modal.propertyName}
            zones={modal.zones}
            image={modal.image}
            isSaving={isSaving}
            onClose={onClose}
            onSave={onSave}
          />
        ) : null}
      </div>
    </div>
  );
}

function ModalHeader({
  title,
  subtitle,
  onClose,
}: {
  title: string;
  subtitle: string;
  onClose: () => void;
}) {
  return (
    <div className={styles.modalHeader}>
      <div>
        <h2 className={styles.cardTitle}>{title}</h2>
        <p className={styles.cardDesc}>{subtitle}</p>
      </div>
      <button
        type="button"
        className={styles.btn}
        onClick={onClose}
        aria-label="Close editor"
      >
        <X size={16} />
      </button>
    </div>
  );
}

function ImageUploadField({
  label,
  folder,
  value,
  onChange,
}: {
  label: string;
  folder: 'properties' | 'rooms' | 'dining' | 'menu' | 'blog';
  value: string;
  onChange: (nextUrl: string) => void;
}) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', folder);

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        body: formData,
      });
      const payload = (await res.json().catch(() => null)) as {
        ok?: boolean;
        url?: string;
        error?: string;
      } | null;

      if (!res.ok || !payload?.ok || !payload.url) {
        setUploadError(payload?.error || 'Upload failed.');
        return;
      }

      onChange(payload.url);
    } catch {
      setUploadError('Network error while uploading image.');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className={styles.fieldGroup}>
      <label className={styles.fieldLabel}>{label}</label>
      <div className={styles.imageUploadBox}>
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt={label} className={styles.imagePreview} />
        ) : (
          <div className={styles.imagePreview} />
        )}
        <div className={styles.imageUploadControls}>
          <input
            className={styles.input}
            value={value}
            placeholder="/images/..."
            onChange={(e) => onChange(e.target.value)}
          />
          <div className={styles.imageUploadActions}>
            <label
              className={`${styles.btn} ${styles.btnCompact}`}
              style={{ cursor: isUploading ? 'wait' : 'pointer' }}
            >
              <Upload size={13} />
              <span>{isUploading ? 'Uploading…' : 'Upload Image'}</span>
              <input
                type="file"
                accept="image/webp,image/png,image/jpeg,image/avif"
                style={{ display: 'none' }}
                disabled={isUploading}
                onChange={handleFileChange}
              />
            </label>
            {uploadError ? (
              <span style={{ fontSize: '0.75rem', color: '#dc2626', fontWeight: 600 }}>
                {uploadError}
              </span>
            ) : (
              <span className={styles.cardDesc}>WebP, PNG, JPEG or AVIF (max 4 MB)</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function PropertyEditForm({
  property,
  isSaving,
  onClose,
  onSave,
}: {
  property: Property;
  isSaving: boolean;
  onClose: () => void;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const [name, setName] = useState(property.name);
  const [tagline, setTagline] = useState(property.tagline);
  const [locationLabel, setLocationLabel] = useState(property.locationLabel);
  const [phones, setPhones] = useState(property.contact.phones.join(', '));
  const [conciergePhone, setConciergePhone] = useState(
    property.contact.conciergePhone ?? ''
  );
  const [emails, setEmails] = useState(property.contact.emails.join(', '));
  const [address, setAddress] = useState(property.contact.address ?? '');
  const [heroImageSrc, setHeroImageSrc] = useState(
    property.heroImages[0]?.src ?? ''
  );
  const [gallery, setGallery] = useState(
    property.gallery.map((g, idx) => ({
      id: g.id,
      src: g.src,
      title: g.title || g.alt,
      description: g.description || '',
      alt: g.alt,
      category: g.category || 'grounds',
      zone: g.zone || g.category || 'grounds',
      order: typeof g.order === 'number' ? g.order : idx,
      published: g.published !== false,
      display3d: g.display3d,
    }))
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void onSave({
      action: 'update_property',
      slug: property.slug,
      data: {
        name,
        tagline,
        locationLabel,
        phones: phones
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        conciergePhone,
        emails: emails
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        address,
        heroImageSrc,
        gallery: gallery
          .filter((g) => g.src.trim() && g.alt.trim())
          .map((g, idx) => ({
            id: g.id,
            src: g.src.trim(),
            title: g.title.trim() || g.alt.trim(),
            description: g.description.trim() || undefined,
            alt: g.alt.trim(),
            category: g.category.trim() || 'grounds',
            zone: g.zone.trim() || g.category.trim() || 'grounds',
            order: idx,
            published: g.published,
            display3d: g.display3d,
          })),
      },
    });
  };

  return (
    <form onSubmit={handleSubmit} className={styles.loginForm}>
      <ModalHeader
        title={`Edit ${property.name}`}
        subtitle="Update property metadata, hero image, and verified contact details"
        onClose={onClose}
      />
      <ImageUploadField
        label="Property Hero Image"
        folder="properties"
        value={heroImageSrc}
        onChange={setHeroImageSrc}
      />
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Property Name</label>
        <input
          className={styles.input}
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Tagline</label>
        <input
          className={styles.input}
          value={tagline}
          onChange={(e) => setTagline(e.target.value)}
          required
        />
      </div>
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Location Label</label>
        <input
          className={styles.input}
          value={locationLabel}
          onChange={(e) => setLocationLabel(e.target.value)}
          required
        />
      </div>
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Phones (comma-separated)</label>
        <input
          className={styles.input}
          value={phones}
          onChange={(e) => setPhones(e.target.value)}
          required
        />
      </div>
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Concierge Phone</label>
        <input
          className={styles.input}
          value={conciergePhone}
          onChange={(e) => setConciergePhone(e.target.value)}
        />
      </div>
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Emails (comma-separated)</label>
        <input
          className={styles.input}
          value={emails}
          onChange={(e) => setEmails(e.target.value)}
          required
        />
      </div>
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Address</label>
        <input
          className={styles.input}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
        />
      </div>

      {/* Individual Property Gallery Editor */}
      <div
        style={{
          marginTop: '0.5rem',
          paddingTop: '1rem',
          borderTop: '1px solid rgba(18, 36, 30, 0.14)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            marginBottom: '0.75rem',
          }}
        >
          <div>
            <div className={styles.fieldLabel} style={{ marginBottom: '0.15rem' }}>
              Property Gallery ({gallery.length})
            </div>
            <div className={styles.cardDesc}>
              Add, update, or remove images shown on /{property.slug}/gallery
            </div>
          </div>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnCompact}`}
            onClick={() =>
              setGallery((prev) => [
                {
                  id: undefined,
                  src: '',
                  title: '',
                  description: '',
                  alt: '',
                  category: 'grounds',
                  zone: 'grounds',
                  order: 0,
                  published: true,
                  display3d: undefined,
                },
                ...prev,
              ])
            }
          >
            <Plus size={14} />
            <span>Add Image</span>
          </button>
        </div>

        <div style={{ display: 'grid', gap: '0.85rem' }}>
          {gallery.map((item, idx) => (
            <div
              key={`prop-gallery-${idx}`}
              style={{
                padding: '0.85rem',
                borderRadius: '10px',
                border: '1px solid rgba(18, 36, 30, 0.14)',
                background: 'rgba(242, 238, 232, 0.45)',
                display: 'grid',
                gap: '0.65rem',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                }}
              >
                <span className={styles.fieldLabel} style={{ margin: 0 }}>
                  Gallery Image #{idx + 1}
                </span>
                <button
                  type="button"
                  className={`${styles.btn} ${styles.btnCompact}`}
                  style={{ color: '#991b1b' }}
                  onClick={() =>
                    setGallery((prev) => prev.filter((_, i) => i !== idx))
                  }
                  aria-label={`Delete gallery image ${idx + 1}`}
                >
                  <Trash2 size={13} />
                  <span>Delete</span>
                </button>
              </div>
              <ImageUploadField
                label="Image Source"
                folder="properties"
                value={item.src}
                onChange={(nextSrc) =>
                  setGallery((prev) =>
                    prev.map((g, i) => (i === idx ? { ...g, src: nextSrc } : g))
                  )
                }
              />
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.65rem' }}>
                <div className={styles.fieldGroup} style={{ marginBottom: 0 }}>
                  <label className={styles.fieldLabel}>Caption / Alt Text</label>
                  <input
                    className={styles.input}
                    value={item.alt}
                    placeholder="e.g. Garden pathway at dusk"
                    onChange={(e) =>
                      setGallery((prev) =>
                        prev.map((g, i) =>
                          i === idx ? { ...g, alt: e.target.value } : g
                        )
                      )
                    }
                    required
                  />
                </div>
                <div className={styles.fieldGroup} style={{ marginBottom: 0 }}>
                  <label className={styles.fieldLabel}>Category</label>
                  <input
                    className={styles.input}
                    value={item.category}
                    placeholder="grounds"
                    onChange={(e) =>
                      setGallery((prev) =>
                        prev.map((g, i) =>
                          i === idx ? { ...g, category: e.target.value } : g
                        )
                      )
                    }
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className={styles.toolbar} style={{ marginBottom: 0 }}>
        <button type="button" className={styles.btn} onClick={onClose}>
          Cancel
        </button>
        <button
          type="submit"
          className={`${styles.btn} ${styles.btnPrimary}`}
          disabled={isSaving}
        >
          <Save size={15} />
          <span>{isSaving ? 'Saving…' : 'Save Property'}</span>
        </button>
      </div>
    </form>
  );
}

function RoomEditForm({
  propertySlug,
  room,
  isSaving,
  onClose,
  onSave,
}: {
  propertySlug: PropertySlug;
  room: Room;
  isSaving: boolean;
  onClose: () => void;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const [name, setName] = useState(room.name);
  const [category, setCategory] = useState<Room['category']>(room.category);
  const [capacityLabel, setCapacityLabel] = useState(room.capacityLabel);
  const [bedType, setBedType] = useState(room.bedType ?? '');
  const [priceDisplayText, setPriceDisplayText] = useState(room.price.displayText);
  const [priceAmount, setPriceAmount] = useState(
    room.price.amount !== undefined ? String(room.price.amount) : ''
  );
  const [summary, setSummary] = useState(room.summary);
  const [description, setDescription] = useState(room.description);
  const [amenities, setAmenities] = useState(room.amenities.join('\n'));
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>(
    room.verificationStatus
  );
  const [imageSrc, setImageSrc] = useState(room.images[0]?.src ?? '');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(priceAmount);
    void onSave({
      action: 'update_room',
      property: propertySlug,
      roomId: room.id,
      data: {
        name,
        category,
        capacityLabel,
        bedType,
        priceDisplayText,
        priceAmount:
          priceAmount.trim() !== '' && Number.isFinite(numericAmount)
            ? numericAmount
            : undefined,
        summary,
        description,
        amenities: amenities
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        verificationStatus,
        imageSrc,
      },
    });
  };

  return (
    <form onSubmit={handleSubmit} className={styles.loginForm}>
      <ModalHeader
        title={`Edit ${room.name}`}
        subtitle={`Property: ${propertySlug}`}
        onClose={onClose}
      />
      <ImageUploadField
        label="Room / Cottage Image"
        folder="rooms"
        value={imageSrc}
        onChange={setImageSrc}
      />
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Room / Cottage Name</label>
        <input
          className={styles.input}
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>
      <div className={styles.twoCol}>
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>Category</label>
          <select
            className={styles.select}
            value={category}
            onChange={(e) => setCategory(e.target.value as Room['category'])}
          >
            <option value="cottage">Cottage</option>
            <option value="room">Room</option>
            <option value="suite">Suite</option>
          </select>
        </div>
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>Verification</label>
          <select
            className={styles.select}
            value={verificationStatus}
            onChange={(e) =>
              setVerificationStatus(e.target.value as VerificationStatus)
            }
          >
            <option value="verified">verified</option>
            <option value="placeholder">placeholder</option>
            <option value="external-pending">external-pending</option>
          </select>
        </div>
      </div>
      <div className={styles.twoCol}>
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>Capacity</label>
          <input
            className={styles.input}
            style={{ minWidth: 0 }}
            value={capacityLabel}
            onChange={(e) => setCapacityLabel(e.target.value)}
            required
          />
        </div>
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>Bed Type</label>
          <input
            className={styles.input}
            style={{ minWidth: 0 }}
            value={bedType}
            onChange={(e) => setBedType(e.target.value)}
          />
        </div>
      </div>
      <div className={styles.twoCol}>
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>Tariff Display</label>
          <input
            className={styles.input}
            style={{ minWidth: 0 }}
            value={priceDisplayText}
            onChange={(e) => setPriceDisplayText(e.target.value)}
            required
          />
        </div>
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>Tariff Amount (INR)</label>
          <input
            type="number"
            className={styles.input}
            style={{ minWidth: 0 }}
            value={priceAmount}
            onChange={(e) => setPriceAmount(e.target.value)}
          />
        </div>
      </div>
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Summary</label>
        <input
          className={styles.input}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          required
        />
      </div>
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Description</label>
        <textarea
          className={styles.input}
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />
      </div>
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Amenities (one per line)</label>
        <textarea
          className={styles.input}
          rows={4}
          value={amenities}
          onChange={(e) => setAmenities(e.target.value)}
        />
      </div>
      <div className={styles.toolbar} style={{ marginBottom: 0 }}>
        <button type="button" className={styles.btn} onClick={onClose}>
          Cancel
        </button>
        <button
          type="submit"
          className={`${styles.btn} ${styles.btnPrimary}`}
          disabled={isSaving}
        >
          <Save size={15} />
          <span>{isSaving ? 'Saving…' : 'Save Room'}</span>
        </button>
      </div>
    </form>
  );
}

function DiningVenueEditForm({
  propertySlug,
  venue,
  isSaving,
  onClose,
  onSave,
}: {
  propertySlug: PropertySlug;
  venue: DiningVenue;
  isSaving: boolean;
  onClose: () => void;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const [name, setName] = useState(venue.name);
  const [description, setDescription] = useState(venue.description);
  const [digitalMenuUrl, setDigitalMenuUrl] = useState(venue.digitalMenuUrl ?? '');
  const [imageSrc, setImageSrc] = useState(venue.images[0]?.src ?? '');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void onSave({
      action: 'update_dining_venue',
      property: propertySlug,
      venueId: venue.id,
      data: { name, description, digitalMenuUrl, imageSrc },
    });
  };

  return (
    <form onSubmit={handleSubmit} className={styles.loginForm}>
      <ModalHeader
        title={`Edit ${venue.name}`}
        subtitle={`Dining Venue · ${propertySlug}`}
        onClose={onClose}
      />
      <ImageUploadField
        label="Dining Venue Image"
        folder="dining"
        value={imageSrc}
        onChange={setImageSrc}
      />
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Venue Name</label>
        <input
          className={styles.input}
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Description</label>
        <textarea
          className={styles.input}
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />
      </div>
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Digital Menu URL</label>
        <input
          className={styles.input}
          value={digitalMenuUrl}
          onChange={(e) => setDigitalMenuUrl(e.target.value)}
        />
      </div>
      <div className={styles.toolbar} style={{ marginBottom: 0 }}>
        <button type="button" className={styles.btn} onClick={onClose}>
          Cancel
        </button>
        <button
          type="submit"
          className={`${styles.btn} ${styles.btnPrimary}`}
          disabled={isSaving}
        >
          <Save size={15} />
          <span>{isSaving ? 'Saving…' : 'Save Venue'}</span>
        </button>
      </div>
    </form>
  );
}

function MenuItemEditForm({
  index,
  item,
  menuGroups,
  isSaving,
  onClose,
  onSave,
}: {
  index: number;
  item: LiveMenuItem;
  menuGroups: LiveMenuCategoryGroup[];
  isSaving: boolean;
  onClose: () => void;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const [name, setName] = useState(item.name);
  const [category, setCategory] = useState(item.category);
  const [group, setGroup] = useState<LiveMenuItem['group']>(item.group);
  const [price, setPrice] = useState(item.price);
  const [diet, setDiet] = useState<LiveMenuItem['diet']>(item.diet);
  const [image, setImage] = useState(item.image);
  const [bestseller, setBestseller] = useState(Boolean(item.bestseller));
  const [description, setDescription] = useState(item.description ?? '');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void onSave({
      action: 'save_menu_item',
      index,
      data: {
        name,
        category,
        group,
        price,
        diet,
        image,
        bestseller,
        description: description.trim() || undefined,
      },
    });
  };

  return (
    <form onSubmit={handleSubmit} className={styles.loginForm}>
      <ModalHeader
        title={index === -1 ? 'Add Menu Item' : `Edit ${item.name}`}
        subtitle="Live Digital Menu Catalog"
        onClose={onClose}
      />
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Dish Name</label>
        <input
          className={styles.input}
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>
      <div className={styles.twoCol}>
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>Menu Group</label>
          <select
            className={styles.select}
            value={group}
            onChange={(e) => setGroup(e.target.value as LiveMenuItem['group'])}
          >
            {menuGroups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
          </select>
        </div>
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>Category</label>
          <input
            className={styles.input}
            style={{ minWidth: 0 }}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
          />
        </div>
      </div>
      <div className={styles.twoCol}>
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>Price</label>
          <input
            className={styles.input}
            style={{ minWidth: 0 }}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
          />
        </div>
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>Diet</label>
          <select
            className={styles.select}
            value={diet}
            onChange={(e) => setDiet(e.target.value as LiveMenuItem['diet'])}
          >
            <option value="veg">Veg</option>
            <option value="non-veg">Non-Veg</option>
            <option value="both">Both</option>
          </select>
        </div>
      </div>
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Description</label>
        <textarea
          rows={2}
          className={styles.input}
          style={{ resize: 'vertical' }}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short dish description, ingredients, or serving note…"
        />
      </div>
      <ImageUploadField
        label="Dish Image"
        folder="menu"
        value={image}
        onChange={setImage}
      />
      <label className={styles.filterGroup} style={{ fontSize: '0.86rem' }}>
        <input
          type="checkbox"
          checked={bestseller}
          onChange={(e) => setBestseller(e.target.checked)}
        />
        <span>Mark as Bestseller</span>
      </label>
      <div className={styles.toolbar} style={{ marginBottom: 0 }}>
        <button type="button" className={styles.btn} onClick={onClose}>
          Cancel
        </button>
        <button
          type="submit"
          className={`${styles.btn} ${styles.btnPrimary}`}
          disabled={isSaving}
        >
          <Save size={15} />
          <span>{isSaving ? 'Saving…' : 'Save Dish'}</span>
        </button>
      </div>
    </form>
  );
}

const BLOG_CATEGORIES = [
  'Retreat Life',
  'Wellness & Dining',
  'Bodhgaya Heritage',
  'Events & Celebrations',
  'Travel Guide',
];

function BlogPostEditForm({
  index,
  post,
  isSaving,
  onClose,
  onSave,
}: {
  index: number;
  post: BlogPostIndexItem;
  isSaving: boolean;
  onClose: () => void;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const [title, setTitle] = useState(post.title);
  const [category, setCategory] = useState(post.category || post.tags[0] || 'Retreat Life');
  const [slug, setSlug] = useState(post.slug);
  const [authorName, setAuthorName] = useState(post.authorName || 'Sambodhi Editorial');
  const [authorRole, setAuthorRole] = useState(
    post.authorRole || 'Hospitality & Retreat Desk'
  );
  const [excerpt, setExcerpt] = useState(post.excerpt);
  const [takeawaysText, setTakeawaysText] = useState((post.takeaways ?? []).join('\n'));
  const [tags, setTags] = useState(post.tags.join(', '));
  const [coverSrc, setCoverSrc] = useState(post.coverSrc);
  const [coverAlt, setCoverAlt] = useState(post.coverAlt);
  const [legacyAspxPath, setLegacyAspxPath] = useState(post.legacyAspxPath);
  const [metaTitle, setMetaTitle] = useState(post.metaTitle ?? '');
  const [metaKeywords, setMetaKeywords] = useState(post.metaKeywords ?? '');
  const [metaDescription, setMetaDescription] = useState(post.metaDescription ?? '');
  const [featured, setFeatured] = useState(Boolean(post.featured));
  const [sections, setSections] = useState<
    Array<{ heading: string; paragraphsText: string; imageSrc: string; quote: string }>
  >(() =>
    post.sections && post.sections.length > 0
      ? post.sections.map((s) => ({
          heading: s.heading ?? '',
          paragraphsText: s.paragraphs.join('\n\n'),
          imageSrc: s.imageSrc ?? '',
          quote: s.quote ?? '',
        }))
      : [
          {
            heading: 'Introduction',
            paragraphsText: '',
            imageSrc: '',
            quote: '',
          },
        ]
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const normalizedSections: BlogContentSection[] = sections
      .map((s) => ({
        heading: s.heading.trim() || undefined,
        paragraphs: s.paragraphsText
          .split(/\n\s*\n/)
          .map((p) => p.trim())
          .filter(Boolean),
        imageSrc: s.imageSrc.trim() || undefined,
        quote: s.quote.trim() || undefined,
      }))
      .filter((s) => s.heading || s.paragraphs.length > 0 || s.imageSrc || s.quote);

    void onSave({
      action: 'save_blog_post',
      index,
      data: {
        title,
        category,
        slug,
        authorName,
        authorRole,
        excerpt,
        takeaways: takeawaysText
          .split('\n')
          .map((t) => t.trim())
          .filter(Boolean),
        tags: tags
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        coverSrc,
        coverAlt,
        legacyAspxPath,
        sections: normalizedSections.length > 0 ? normalizedSections : undefined,
        metaTitle: metaTitle.trim() || undefined,
        metaKeywords: metaKeywords.trim() || undefined,
        metaDescription: metaDescription.trim() || undefined,
        featured,
      },
    });
  };

  return (
    <form onSubmit={handleSubmit} className={styles.loginForm}>
      <ModalHeader
        title={index === -1 ? 'Write New Blog Article' : 'Edit Blog Article'}
        subtitle="Complete article details, SEO meta tags, and inline middle content images."
        onClose={onClose}
      />

      {/* 1. Article Thumbnail / Cover Image */}
      <div
        style={{
          border: '1px dashed #cfd8d2',
          borderRadius: '10px',
          background: '#f7f9f8',
          padding: '1rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.75rem',
        }}
      >
        <div className={styles.fieldLabel}>1. Article Thumbnail / Cover Image *</div>
        <ImageUploadField
          label="Cover Image"
          folder="blog"
          value={coverSrc}
          onChange={setCoverSrc}
        />
        <input
          className={styles.input}
          value={coverAlt}
          onChange={(e) => setCoverAlt(e.target.value)}
          placeholder="Image Alt text (e.g. Organic garden dining at Sambodhi Retreat)"
        />
      </div>

      {/* Row 1: Title (2fr) + Category (1fr) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)',
          gap: '0.85rem',
        }}
      >
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>Article Title *</label>
          <input
            className={styles.input}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Top 7 Organic Foods at Sambodhi Retreat"
            required
          />
        </div>
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>Category *</label>
          <select
            className={styles.select}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {BLOG_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Row 2: Slug + Author Name + Author Role */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: '0.85rem',
        }}
      >
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>URL Slug (/blog/slug)</label>
          <input
            className={styles.input}
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="custom-slug-here"
            required
          />
        </div>
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>Author Name</label>
          <input
            className={styles.input}
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
          />
        </div>
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>Author Role</label>
          <input
            className={styles.input}
            value={authorRole}
            onChange={(e) => setAuthorRole(e.target.value)}
          />
        </div>
      </div>

      {/* Row 3: Excerpt */}
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Excerpt / Lead Summary *</label>
        <textarea
          className={styles.input}
          rows={2}
          value={excerpt}
          onChange={(e) => setExcerpt(e.target.value)}
          placeholder="Short introductory summary for cards and search results…"
          required
        />
      </div>

      {/* Row 4: Key Takeaways + Tags */}
      <div className={styles.twoCol}>
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>Key Takeaways (One per line)</label>
          <textarea
            className={styles.input}
            rows={3}
            value={takeawaysText}
            onChange={(e) => setTakeawaysText(e.target.value)}
            placeholder={'Seasonal farm-to-table organic produce.\nQuiet sanctuary near Mahabodhi Temple.'}
          />
        </div>
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>Tags (Comma-separated)</label>
          <textarea
            className={styles.input}
            rows={3}
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="Bodhgaya, Wellness, Organic Dining"
          />
        </div>
      </div>

      {/* 2. Article Content Sections & Inline Images */}
      <div
        style={{
          borderTop: '1px solid #e3e8e5',
          paddingTop: '1rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.85rem',
        }}
      >
        <div className={styles.cardHeader} style={{ alignItems: 'center' }}>
          <div>
            <div className={styles.fieldLabel} style={{ fontSize: '0.88rem' }}>
              2. Article Content Sections &amp; Inline Images
            </div>
            <div className={styles.cardDesc}>
              Add structured headings, paragraphs, inline images, and callout quotes.
            </div>
          </div>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnCompact}`}
            onClick={() =>
              setSections((prev) => [
                ...prev,
                { heading: '', paragraphsText: '', imageSrc: '', quote: '' },
              ])
            }
          >
            <Plus size={14} />
            <span>Add Content Section</span>
          </button>
        </div>

        {sections.map((sec, sIdx) => (
          <div
            key={sIdx}
            style={{
              background: '#f7f9f8',
              border: '1px solid #e1e6e2',
              borderRadius: '8px',
              padding: '0.95rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.7rem',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <span className={styles.detailLabel}>Section #{sIdx + 1}</span>
              {sections.length > 1 ? (
                <button
                  type="button"
                  className={`${styles.btn} ${styles.btnDanger} ${styles.btnCompact}`}
                  onClick={() =>
                    setSections((prev) => prev.filter((_, i) => i !== sIdx))
                  }
                >
                  <Trash2 size={13} />
                  <span>Remove</span>
                </button>
              ) : null}
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>Section Heading (Optional)</label>
              <input
                className={styles.input}
                value={sec.heading}
                onChange={(e) =>
                  setSections((prev) =>
                    prev.map((item, i) =>
                      i === sIdx ? { ...item, heading: e.target.value } : item
                    )
                  )
                }
                placeholder="e.g. Seasonal Harvest & Culinary Craft"
              />
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>
                Paragraphs (Double newline for separate paragraphs)
              </label>
              <textarea
                className={styles.input}
                rows={4}
                value={sec.paragraphsText}
                onChange={(e) =>
                  setSections((prev) =>
                    prev.map((item, i) =>
                      i === sIdx ? { ...item, paragraphsText: e.target.value } : item
                    )
                  )
                }
                placeholder="Write article paragraphs here…"
              />
            </div>

            <ImageUploadField
              label="Inline Middle Image (Optional)"
              folder="blog"
              value={sec.imageSrc}
              onChange={(nextUrl) =>
                setSections((prev) =>
                  prev.map((item, i) =>
                    i === sIdx ? { ...item, imageSrc: nextUrl } : item
                  )
                )
              }
            />

            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>
                Highlight Quote / Callout (Optional)
              </label>
              <input
                className={styles.input}
                value={sec.quote}
                onChange={(e) =>
                  setSections((prev) =>
                    prev.map((item, i) =>
                      i === sIdx ? { ...item, quote: e.target.value } : item
                    )
                  )
                }
                placeholder="Notable quote or takeaway highlight…"
              />
            </div>
          </div>
        ))}
      </div>

      {/* 3. SEO & OpenGraph Meta Fields */}
      <div
        style={{
          borderTop: '1px solid #e3e8e5',
          paddingTop: '1rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.75rem',
        }}
      >
        <div className={styles.fieldLabel} style={{ fontSize: '0.88rem' }}>
          3. SEO &amp; OpenGraph Meta Fields
        </div>
        <div className={styles.twoCol}>
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel}>Meta Title</label>
            <input
              className={styles.input}
              value={metaTitle}
              onChange={(e) => setMetaTitle(e.target.value)}
              placeholder="Custom SEO title"
            />
          </div>
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel}>Meta Keywords</label>
            <input
              className={styles.input}
              value={metaKeywords}
              onChange={(e) => setMetaKeywords(e.target.value)}
              placeholder="sambodhi retreat, bodhgaya, resort"
            />
          </div>
        </div>
        <div className={styles.twoCol}>
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel}>Meta Description</label>
            <textarea
              className={styles.input}
              rows={2}
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              placeholder="Search snippet description…"
            />
          </div>
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel}>Legacy ASPX Path</label>
            <input
              className={styles.input}
              value={legacyAspxPath}
              onChange={(e) => setLegacyAspxPath(e.target.value)}
              placeholder="/Old-Article-Path.aspx"
            />
          </div>
        </div>
      </div>

      {/* Footer Bar */}
      <div
        className={styles.toolbar}
        style={{
          marginBottom: 0,
          borderTop: '1px solid #e3e8e5',
          paddingTop: '1rem',
        }}
      >
        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            fontSize: '0.84rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          <input
            type="checkbox"
            checked={featured}
            onChange={(e) => setFeatured(e.target.checked)}
          />
          <span>Feature on Homepage / Top</span>
        </label>
        <div className={styles.rowActions}>
          <button type="button" className={styles.btn} onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            className={`${styles.btn} ${styles.btnPrimary}`}
            disabled={isSaving}
          >
            <Save size={15} />
            <span>
              {isSaving
                ? 'Saving…'
                : index === -1
                  ? 'Publish Article'
                  : 'Save & Update Article'}
            </span>
          </button>
        </div>
      </div>
    </form>
  );
}

function SocialLinksEditForm({
  socialLinks,
  isSaving,
  onClose,
  onSave,
}: {
  socialLinks: SocialLinksMap;
  isSaving: boolean;
  onClose: () => void;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const [instagram, setInstagram] = useState(socialLinks.instagram);
  const [facebook, setFacebook] = useState(socialLinks.facebook);
  const [twitter, setTwitter] = useState(socialLinks.twitter);
  const [linkedin, setLinkedin] = useState(socialLinks.linkedin);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void onSave({
      action: 'update_social_links',
      data: { instagram, facebook, twitter, linkedin },
    });
  };

  return (
    <form onSubmit={handleSubmit} className={styles.loginForm}>
      <ModalHeader
        title="Edit Social Channels"
        subtitle="Update official social media URLs for Sambodhi Retreat"
        onClose={onClose}
      />
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Instagram URL</label>
        <input
          type="url"
          className={styles.input}
          value={instagram}
          onChange={(e) => setInstagram(e.target.value)}
          required
        />
      </div>
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Facebook URL</label>
        <input
          type="url"
          className={styles.input}
          value={facebook}
          onChange={(e) => setFacebook(e.target.value)}
          required
        />
      </div>
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Twitter / X URL</label>
        <input
          type="url"
          className={styles.input}
          value={twitter}
          onChange={(e) => setTwitter(e.target.value)}
          required
        />
      </div>
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>LinkedIn URL</label>
        <input
          type="url"
          className={styles.input}
          value={linkedin}
          onChange={(e) => setLinkedin(e.target.value)}
          required
        />
      </div>
      <div className={styles.toolbar} style={{ marginBottom: 0 }}>
        <button type="button" className={styles.btn} onClick={onClose}>
          Cancel
        </button>
        <button
          type="submit"
          className={`${styles.btn} ${styles.btnPrimary}`}
          disabled={isSaving}
        >
          <Save size={15} />
          <span>{isSaving ? 'Saving…' : 'Save Social Links'}</span>
        </button>
      </div>
    </form>
  );
}

function EventVenueEditForm({
  propertySlug,
  venue,
  isSaving,
  onClose,
  onSave,
}: {
  propertySlug: PropertySlug;
  venue: EventVenue;
  isSaving: boolean;
  onClose: () => void;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const [title, setTitle] = useState(venue.title);
  const [category, setCategory] = useState<EventVenue['category']>(venue.category);
  const [capacityLabel, setCapacityLabel] = useState(venue.capacityLabel || '');
  const [description, setDescription] = useState(venue.description);
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>(
    venue.verificationStatus
  );
  const [imageSrc, setImageSrc] = useState(venue.image?.src || '');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void onSave({
      action: 'update_event_venue',
      property: propertySlug,
      venueId: venue.id,
      data: {
        title,
        category,
        capacityLabel,
        description,
        verificationStatus,
        imageSrc,
      },
    });
  };

  return (
    <form onSubmit={handleSubmit} className={styles.loginForm}>
      <ModalHeader
        title={`Edit ${venue.title}`}
        subtitle={`${propertySlug} · Event Venue`}
        onClose={onClose}
      />
      <ImageUploadField
        label="Venue Cover Image"
        folder="properties"
        value={imageSrc}
        onChange={setImageSrc}
      />
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Venue Title</label>
        <input
          type="text"
          className={styles.input}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </div>
      <div className={styles.twoCol}>
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>Category</label>
          <select
            className={styles.select}
            value={category}
            onChange={(e) => setCategory(e.target.value as EventVenue['category'])}
          >
            <option value="wedding">Wedding</option>
            <option value="banquet">Banquet</option>
            <option value="conference">Conference</option>
            <option value="reception">Reception</option>
            <option value="dining">Dining</option>
            <option value="celebration">Celebration</option>
            <option value="tour">Tour</option>
          </select>
        </div>
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>Capacity Label</label>
          <input
            type="text"
            className={styles.input}
            value={capacityLabel}
            onChange={(e) => setCapacityLabel(e.target.value)}
            placeholder="e.g. Up to 350 guests"
          />
        </div>
      </div>
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Verification Status</label>
        <select
          className={styles.select}
          value={verificationStatus}
          onChange={(e) => setVerificationStatus(e.target.value as VerificationStatus)}
        >
          <option value="verified">verified</option>
          <option value="placeholder">placeholder</option>
          <option value="external-pending">external-pending</option>
        </select>
      </div>
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Description</label>
        <textarea
          rows={3}
          className={styles.input}
          style={{ resize: 'vertical' }}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />
      </div>
      <div className={styles.toolbar} style={{ marginBottom: 0 }}>
        <button type="button" className={styles.btn} onClick={onClose}>
          Cancel
        </button>
        <button
          type="submit"
          className={`${styles.btn} ${styles.btnPrimary}`}
          disabled={isSaving}
        >
          <Save size={15} />
          <span>{isSaving ? 'Saving…' : 'Save Venue'}</span>
        </button>
      </div>
    </form>
  );
}

function ExperienceEditForm({
  propertySlug,
  experience,
  isSaving,
  onClose,
  onSave,
}: {
  propertySlug: PropertySlug;
  experience: Experience;
  isSaving: boolean;
  onClose: () => void;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const [title, setTitle] = useState(experience.title);
  const [description, setDescription] = useState(experience.description);
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>(
    experience.verificationStatus
  );
  const [imageSrc, setImageSrc] = useState(experience.image?.src || '');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void onSave({
      action: 'update_experience',
      property: propertySlug,
      experienceId: experience.id,
      data: {
        title,
        description,
        verificationStatus,
        imageSrc,
      },
    });
  };

  return (
    <form onSubmit={handleSubmit} className={styles.loginForm}>
      <ModalHeader
        title={`Edit ${experience.title}`}
        subtitle={`${propertySlug} · Experience`}
        onClose={onClose}
      />
      <ImageUploadField
        label="Experience Image"
        folder="properties"
        value={imageSrc}
        onChange={setImageSrc}
      />
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Title</label>
        <input
          type="text"
          className={styles.input}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </div>
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Verification Status</label>
        <select
          className={styles.select}
          value={verificationStatus}
          onChange={(e) => setVerificationStatus(e.target.value as VerificationStatus)}
        >
          <option value="verified">verified</option>
          <option value="placeholder">placeholder</option>
          <option value="external-pending">external-pending</option>
        </select>
      </div>
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Description</label>
        <textarea
          rows={3}
          className={styles.input}
          style={{ resize: 'vertical' }}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />
      </div>
      <div className={styles.toolbar} style={{ marginBottom: 0 }}>
        <button type="button" className={styles.btn} onClick={onClose}>
          Cancel
        </button>
        <button
          type="submit"
          className={`${styles.btn} ${styles.btnPrimary}`}
          disabled={isSaving}
        >
          <Save size={15} />
          <span>{isSaving ? 'Saving…' : 'Save Experience'}</span>
        </button>
      </div>
    </form>
  );
}

function GalleryImageEditForm({
  propertySlug,
  propertyName,
  zones,
  image,
  isSaving,
  onClose,
  onSave,
}: {
  propertySlug: PropertySlug;
  propertyName: string;
  zones: GalleryZoneConfig[];
  image: {
    id?: string;
    src: string;
    title?: string;
    description?: string;
    alt: string;
    category?: string;
    zone?: string;
    order?: number;
    published?: boolean;
    display3d?: Gallery3DSettings;
  };
  isSaving: boolean;
  onClose: () => void;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const [src, setSrc] = useState(image.src);
  const [title, setTitle] = useState(image.title ?? image.alt);
  const [alt, setAlt] = useState(image.alt);
  const [description, setDescription] = useState(image.description ?? '');
  const [category, setCategory] = useState(image.category || 'grounds');
  const [zone, setZone] = useState(
    image.zone || zones[0]?.id || image.category || 'grounds'
  );
  const [published, setPublished] = useState(image.published !== false);
  const [frameStyle, setFrameStyle] = useState<'large' | 'medium' | 'small'>(
    image.display3d?.frameStyle ?? 'medium'
  );
  const [frameFinish, setFrameFinish] = useState<'bronze' | 'walnut' | 'matteBlack'>(
    image.display3d?.frameFinish ?? 'bronze'
  );
  const [orientation, setOrientation] = useState<'landscape' | 'portrait'>(
    image.display3d?.orientation ?? 'landscape'
  );
  const [featured, setFeatured] = useState(Boolean(image.display3d?.featured));

  const isEditing = Boolean(image.id);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!src.trim() || !alt.trim()) return;
    await onSave({
      action: 'save_gallery_image',
      slug: propertySlug,
      id: image.id,
      data: {
        id: image.id,
        src: src.trim(),
        title: title.trim() || alt.trim(),
        description: description.trim() || undefined,
        alt: alt.trim(),
        category: category.trim() || 'grounds',
        zone: zone.trim() || 'grounds',
        order: image.order,
        published,
        display3d: {
          frameStyle,
          frameFinish,
          orientation,
          featured,
        },
      },
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <ModalHeader
        title={isEditing ? 'Edit Gallery Image' : 'Add Gallery Image'}
        subtitle={`${propertyName} · Gallery & 3D Exhibition`}
        onClose={onClose}
      />
      <ImageUploadField
        label="Gallery Image"
        folder="properties"
        value={src}
        onChange={setSrc}
      />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>Title</label>
          <input
            type="text"
            className={styles.input}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Dusk over the Courtyard"
          />
        </div>
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>Alt Text</label>
          <input
            type="text"
            className={styles.input}
            value={alt}
            onChange={(e) => setAlt(e.target.value)}
            placeholder="Accessible description of the photo"
            required
          />
        </div>
      </div>
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Description</label>
        <textarea
          rows={2}
          className={styles.input}
          style={{ resize: 'vertical' }}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short editorial caption shown in the 3D gallery viewer"
        />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>Category</label>
          <input
            type="text"
            className={styles.input}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="grounds, cottage, dining, pool"
          />
        </div>
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>Exhibition Zone</label>
          <select
            className={styles.select}
            value={zone}
            onChange={(e) => setZone(e.target.value)}
          >
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div
        style={{
          padding: '0.75rem',
          borderRadius: '10px',
          border: '1px solid rgba(18, 36, 30, 0.14)',
          background: 'rgba(242, 238, 232, 0.5)',
          marginBottom: '1rem',
        }}
      >
        <div className={styles.fieldLabel} style={{ marginBottom: '0.5rem' }}>
          3D Display Settings
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.6rem' }}>
          <div>
            <label className={styles.fieldLabel} style={{ fontSize: '0.7rem' }}>
              Frame Size
            </label>
            <select
              className={styles.select}
              value={frameStyle}
              onChange={(e) =>
                setFrameStyle(e.target.value as 'large' | 'medium' | 'small')
              }
            >
              <option value="large">Large</option>
              <option value="medium">Medium</option>
              <option value="small">Small</option>
            </select>
          </div>
          <div>
            <label className={styles.fieldLabel} style={{ fontSize: '0.7rem' }}>
              Frame Finish
            </label>
            <select
              className={styles.select}
              value={frameFinish}
              onChange={(e) =>
                setFrameFinish(e.target.value as 'bronze' | 'walnut' | 'matteBlack')
              }
            >
              <option value="bronze">Antique Bronze</option>
              <option value="walnut">Walnut</option>
              <option value="matteBlack">Matte Black</option>
            </select>
          </div>
          <div>
            <label className={styles.fieldLabel} style={{ fontSize: '0.7rem' }}>
              Orientation
            </label>
            <select
              className={styles.select}
              value={orientation}
              onChange={(e) =>
                setOrientation(e.target.value as 'landscape' | 'portrait')
              }
            >
              <option value="landscape">Landscape</option>
              <option value="portrait">Portrait</option>
            </select>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '1.25rem', marginTop: '0.65rem' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.84rem' }}>
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
            />
            <span>Featured in 3D Hero</span>
          </label>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.84rem' }}>
            <input
              type="checkbox"
              checked={published}
              onChange={(e) => setPublished(e.target.checked)}
            />
            <span>Published (visible publicly)</span>
          </label>
        </div>
      </div>

      <div className={styles.toolbar} style={{ marginBottom: 0 }}>
        <button type="button" className={styles.btn} onClick={onClose}>
          Cancel
        </button>
        <button
          type="submit"
          className={`${styles.btn} ${styles.btnPrimary}`}
          disabled={isSaving || !src.trim() || !alt.trim()}
        >
          <Save size={15} />
          <span>{isSaving ? 'Saving…' : isEditing ? 'Save Changes' : 'Add Image'}</span>
        </button>
      </div>
    </form>
  );
}
