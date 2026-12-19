'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowUpRight, CheckCircle2 } from 'lucide-react';
import styles from '@/app/blog/BlogPage.module.css';

export function BlogStayEnquiryCard() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [property, setProperty] = useState<'bodhgaya' | 'dhanbad'>('bodhgaya');
  const [message, setMessage] = useState('');
  const [agreed, setAgreed] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!agreed) {
      setError('Please accept the privacy policy to continue.');
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          phone,
          property,
          subject: 'Blog Article Stay Consultation',
          message: message || 'Requested room plans, tariffs, and stay availability.',
        }),
      });
      if (!res.ok) {
        setError('Unable to submit right now. Please try again.');
        return;
      }
      setSubmitted(true);
      setName('');
      setPhone('');
      setMessage('');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <aside className={styles.sidebarCol} aria-label="Stay consultation">
      <div className={styles.sidebarCard}>
        <div className={styles.sidebarEyebrow}>Plan Your Stay</div>
        <h2 className={styles.sidebarTitle}>Speak with Our Hospitality Desk</h2>
        <p className={styles.sidebarSubtitle}>
          Planning a quiet retreat in Bodhgaya or a family celebration in Dhanbad? Get
          room tariffs and seasonal packages.
        </p>

        {submitted ? (
          <div className={styles.sidebarSuccess}>
            <CheckCircle2 size={20} />
            <div>
              <div style={{ fontWeight: 700 }}>Enquiry Received</div>
              <div style={{ fontSize: '0.82rem', marginTop: '0.2rem' }}>
                Our concierge team will reach out shortly with tariffs and availability.
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className={styles.sidebarForm}>
            {error ? <div className={styles.sidebarError}>{error}</div> : null}

            <div className={styles.sidebarField}>
              <label htmlFor="blog-lead-name">Full Name *</label>
              <input
                id="blog-lead-name"
                type="text"
                required
                placeholder="e.g. Aarav Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className={styles.sidebarField}>
              <label htmlFor="blog-lead-phone">Phone Number *</label>
              <input
                id="blog-lead-phone"
                type="tel"
                required
                placeholder="+91 98XXXXXXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className={styles.sidebarField}>
              <label htmlFor="blog-lead-property">Preferred Estate</label>
              <select
                id="blog-lead-property"
                value={property}
                onChange={(e) => setProperty(e.target.value as 'bodhgaya' | 'dhanbad')}
              >
                <option value="bodhgaya">Sambodhi Retreat, Bodhgaya</option>
                <option value="dhanbad">Sambodhi Retreat, Dhanbad</option>
              </select>
            </div>

            <div className={styles.sidebarField}>
              <label htmlFor="blog-lead-query">Interested Room / Query</label>
              <input
                id="blog-lead-query"
                type="text"
                placeholder="e.g. Green Cave Cottage / Dates"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>

            <label className={styles.sidebarConsent}>
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
              />
              <span>
                I agree to receive callback details and accept the{' '}
                <Link href="/privacy-policy">Privacy Policy</Link> &amp;{' '}
                <Link href="/terms">Terms</Link>.
              </span>
            </label>

            <button
              type="submit"
              className={styles.sidebarSubmitBtn}
              disabled={isSubmitting}
            >
              <span>{isSubmitting ? 'Submitting…' : 'Get Room Plans & Tariffs'}</span>
              <span className={styles.sidebarSubmitIcon} aria-hidden="true">
                <ArrowUpRight size={15} />
              </span>
            </button>
          </form>
        )}
      </div>
    </aside>
  );
}
