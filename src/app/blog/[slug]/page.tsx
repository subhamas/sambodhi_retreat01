import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Bookmark } from 'lucide-react';
import { BlogStayEnquiryCard } from '@/components/blog/BlogStayEnquiryCard';
import { EditorialPageShell } from '@/components/legacy-home/EditorialPageShell';
import { LegacyBtnArrow, LegacyLongArrow } from '@/components/legacy-home/LegacyIcons';
import { BLOG_POSTS } from '@/data/blog/posts';
import { applyOverridesToContent, loadCmsOverrides } from '@/lib/cms-overrides';
import { SITE_URL } from '@/lib/constants';
import { buildMetadata } from '@/lib/seo';
import styles from '../BlogPage.module.css';

export const dynamic = 'force-dynamic';

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

const CURVE_TOP_PATH = 'M0,150 H1440 V28 C1230,22 1040,16 760,40 C480,64 300,150 0,150 Z';

export function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const { state } = await loadCmsOverrides();
  const merged = applyOverridesToContent(state);
  const cmsPost = merged.blogPosts.find((p) => p.slug === slug);
  const basePost = BLOG_POSTS.find((p) => p.slug === slug);

  if (!cmsPost && !basePost) {
    return buildMetadata({
      title: 'Article Not Found — Sambodhi Retreat',
      description: 'The requested article could not be found.',
      canonicalPath: `/blog/${slug}`,
      noIndex: true,
    });
  }

  return buildMetadata({
    title: cmsPost?.metaTitle || cmsPost?.title || basePost!.seo.title,
    description:
      cmsPost?.metaDescription || cmsPost?.excerpt || basePost!.seo.description,
    canonicalPath: `/blog/${slug}`,
    ogImage: cmsPost?.coverSrc || basePost?.coverImage.src,
  });
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const { state } = await loadCmsOverrides();
  const merged = applyOverridesToContent(state);
  const post = merged.blogPosts.find((p) => p.slug === slug);

  if (!post) {
    notFound();
  }

  const category = post.category || post.tags[0] || 'Journal';
  const authorName = post.authorName || 'Sambodhi Editorial';
  const authorRole = post.authorRole || 'Hospitality & Retreat Desk';
  const initials = authorName
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const publishedDate = post.publishedDate || 'Sambodhi Journal';
  const readTime = post.readTime || '4 min read';

  const takeaways =
    post.takeaways && post.takeaways.length > 0
      ? post.takeaways
      : [
          'Restorative heritage stays surrounded by quiet greenery in Bodhgaya and Dhanbad.',
          'Freshly prepared seasonal organic dining and bespoke hospitality.',
          'Seamless arrangements for family retreats, weddings, and milestone gatherings.',
        ];

  const sections =
    post.sections && post.sections.length > 0
      ? post.sections
      : [
          {
            heading: 'Overview',
            paragraphs: [
              post.excerpt,
              'Sambodhi Retreat welcomes guests across Bodhgaya, Bihar and Dhanbad, Jharkhand for restorative stays, seasonal organic dining, and milestone celebrations surrounded by quiet greenery.',
            ],
          },
        ];

  const related = merged.blogPosts
    .filter((p) => p.slug !== post.slug && p.tags.some((t) => post.tags.includes(t)))
    .slice(0, 3);

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt,
    author: { '@type': 'Person', name: authorName },
    url: `${SITE_URL}/blog/${post.slug}`,
  };

  return (
    <EditorialPageShell
      breadcrumbLabel={category}
      heroTitle={post.title}
      heroTagline={post.excerpt}
      heroImage={post.coverSrc}
      heroImageAlt={post.coverAlt || post.title}
      bookingHref="/book?property=bodhgaya"
    >
      <section className={styles.articleSection}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
        />

        <div className={styles.articleGrid}>
          {/* Left Main Article Column */}
          <article className={styles.articleMain}>
            <header className={styles.articleHeader}>
              <span className={styles.categoryBadge}>{category}</span>
              <h2 className={styles.articleTitle}>{post.title}</h2>
              <div className={styles.authorMetaRow}>
                <div className={styles.authorIdentity}>
                  <span className={styles.authorAvatar} aria-hidden="true">
                    {initials}
                  </span>
                  <div>
                    <div className={styles.authorName}>{authorName}</div>
                    <div className={styles.authorRole}>{authorRole}</div>
                  </div>
                </div>
                <div className={styles.metaDate}>
                  {publishedDate} &bull; {readTime}
                </div>
              </div>
            </header>

            <div className={styles.articleCoverWrap}>
              <Image
                src={post.coverSrc}
                alt={post.coverAlt || post.title}
                fill
                sizes="(max-width: 1024px) 100vw, 65vw"
                className={styles.coverImg}
                priority
              />
            </div>

            <div className={styles.takeawaysBox}>
              <div className={styles.takeawaysHeader}>
                <Bookmark size={16} />
                <span>Key Takeaways</span>
              </div>
              <ul className={styles.takeawaysList}>
                {takeaways.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            {sections.map((sec, idx) => (
              <section key={idx} className={styles.contentBlock}>
                {sec.heading ? (
                  <h3 className={styles.sectionHeading}>{sec.heading}</h3>
                ) : null}
                {sec.paragraphs.map((para, pIdx) => (
                  <p key={pIdx} className={styles.body}>
                    {para}
                  </p>
                ))}
                {sec.imageSrc ? (
                  <div className={styles.inlineMediaWrap}>
                    <Image
                      src={sec.imageSrc}
                      alt={sec.heading || post.title}
                      fill
                      sizes="(max-width: 1024px) 100vw, 60vw"
                      className={styles.coverImg}
                    />
                  </div>
                ) : null}
                {sec.quote ? (
                  <blockquote className={styles.quoteCallout}>{sec.quote}</blockquote>
                ) : null}
              </section>
            ))}

            {post.tags.length > 0 ? (
              <div className={styles.topicsRow}>
                <span className={styles.topicsLabel}>Topics:</span>
                {post.tags.map((tag) => (
                  <span key={tag} className={styles.topicPill}>
                    #{tag}
                  </span>
                ))}
              </div>
            ) : null}

            <div className={styles.authorBioCard}>
              <span className={styles.authorBioAvatar} aria-hidden="true">
                {initials}
              </span>
              <div>
                <div className={styles.authorName}>{authorName}</div>
                <div
                  className={styles.authorRole}
                  style={{ color: '#a98a4a', fontWeight: 600, marginBottom: '0.35rem' }}
                >
                  {authorRole} at Sambodhi Retreat
                </div>
                <p className={styles.body} style={{ margin: 0, fontSize: '0.9rem' }}>
                  Sharing stories, culinary notes, and travel guides from our estates in
                  Bodhgaya, Bihar and Dhanbad, Jharkhand.
                </p>
              </div>
            </div>

            <div className={styles.articleActions}>
              <Link className={styles.btnPrimary} href="/book?property=bodhgaya">
                <span>Book Your Stay</span>
                <LegacyBtnArrow />
              </Link>
              <Link className={styles.btnGhost} href="/blog">
                <span>All Stories</span>
              </Link>
            </div>
          </article>

          {/* Right Sticky Consultation Sidebar */}
          <BlogStayEnquiryCard />
        </div>
      </section>

      {related.length > 0 && (
        <section className={styles.gridSection} aria-labelledby="related-heading">
          <div className={`${styles.curveTop} ${styles.curveCream}`} aria-hidden="true">
            <svg viewBox="0 0 1440 150" preserveAspectRatio="none">
              <path d={CURVE_TOP_PATH} />
            </svg>
          </div>

          <div className={styles.wrap}>
            <div className={styles.gridHeader}>
              <p className={styles.eyebrow}>
                <span className={styles.eyebrowDot} aria-hidden="true" />
                <span>Continue Reading</span>
              </p>
              <h2 id="related-heading" className={styles.heading}>
                More Articles <em>to Explore</em>
              </h2>
            </div>

            <div className={styles.storiesGrid}>
              {related.map((item) => (
                <Link
                  key={item.slug}
                  href={`/blog/${item.slug}`}
                  className={styles.storyCard}
                  data-cursor-label="Read"
                >
                  <div className={styles.cardMedia}>
                    <Image
                      src={item.coverSrc}
                      alt={item.coverAlt || item.title}
                      fill
                      sizes="(max-width: 720px) 100vw, (max-width: 1080px) 50vw, 33vw"
                      className={styles.coverImg}
                    />
                  </div>
                  <div className={styles.cardBody}>
                    <div className={styles.tagsRow}>
                      {item.tags.slice(0, 2).map((tag) => (
                        <span key={tag} className={styles.tagChip}>
                          {tag}
                        </span>
                      ))}
                    </div>
                    <h3 className={styles.cardTitle}>{item.title}</h3>
                    <p className={styles.cardExcerpt}>{item.excerpt}</p>
                    <span className={styles.readMore}>
                      <span>Read Story</span>
                      <LegacyLongArrow />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </EditorialPageShell>
  );
}
