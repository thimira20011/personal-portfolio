import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronUp,
  Command,
  Copy,
  Github,
  Globe,
  Linkedin,
  Mail,
  MessageCircle,
  Newspaper,
  PhoneCall,
  Trophy,
} from 'lucide-react';
import { SectionTitle } from './PortfolioSections';
import useReveal from '../hooks/useReveal';
import { submitContactMessage } from '../services/portfolioApi';
import { toSafeHref } from '../utils/safeHref';

const CONTACT_TOPICS = [
  'Internship Opportunity',
  'Project Collaboration',
  'Technical Question',
  'General',
];

function mediumArticleKey(url) {
  if (!url) return '';
  const clean = String(url).split('?')[0].replace(/\/+$/, '');
  const hexMatch = clean.match(/([a-f0-9]{10,16})$/i);
  return hexMatch ? hexMatch[1].toLowerCase() : clean.toLowerCase();
}

function normalizeArticleTitle(title) {
  return String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function formatArticleDate(dateInput) {
  if (!dateInput) return 'Recent';
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return 'Recent';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(parsed);
}

export function mergePublications(staticPublications = [], liveArticles = []) {
  if (!Array.isArray(liveArticles) || liveArticles.length === 0) {
    return staticPublications;
  }

  const seenKeys = new Set();
  const seenTitles = new Set();
  for (const pub of staticPublications) {
    const key = mediumArticleKey(pub.url);
    if (key) seenKeys.add(key);
    const titleKey = normalizeArticleTitle(pub.title);
    if (titleKey) seenTitles.add(titleKey);
  }

  const freshLive = [];
  liveArticles.forEach((article, idx) => {
    if (!article?.title || !article?.url) return;
    const safeUrl = toSafeHref(article.url, '');
    if (!safeUrl) return;
    const key = mediumArticleKey(safeUrl);
    const titleKey = normalizeArticleTitle(article.title);
    if ((key && seenKeys.has(key)) || (titleKey && seenTitles.has(titleKey))) return;
    if (key) seenKeys.add(key);
    if (titleKey) seenTitles.add(titleKey);
    freshLive.push({
      id: `rss-${key || idx}`,
      title: article.title,
      topic: 'Medium RSS',
      url: safeUrl,
      date: formatArticleDate(article.publishedAt),
      readTime: 'Live on Medium',
      isLiveRss: true,
    });
  });

  return [...freshLive, ...staticPublications];
}

const XBrandIcon = ({ size = 16, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

export const AchievementsAwards = React.memo(({ data, publications, liveArticles = [] }) => {
  const refA = useReveal();
  const refP = useReveal();
  const mergedPublications = useMemo(
    () => mergePublications(publications, liveArticles),
    [publications, liveArticles]
  );
  const rssSynced = Array.isArray(liveArticles) && liveArticles.length > 0;

  return (
    <section id="achievements" className="portfolio-section">
      <SectionTitle title="Awards & technical writing." />

      <div ref={refA} className="awards-grid">
        {data.map((award) => (
          <article key={award.id} className="award-card">
            <div className="award-icon" aria-hidden="true">
              <Trophy size={20} />
            </div>
            <div className="award-body">
              <span className="award-year mono-meta">{award.year}</span>
              <h3>{award.title}</h3>
              <p className="award-event">{award.event}</p>
              <p className="award-desc">{award.description}</p>
              {award.certificateUrl && (
                <a
                  href={toSafeHref(award.certificateUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`View certificate for ${award.title} (PDF)`}
                  className="text-link award-link"
                >
                  View Certificate (PDF)
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              )}
            </div>
          </article>
        ))}
      </div>

      <div ref={refP} id="publications" className="publications-block">
        <div className="publications-header">
          <h3>
            <Newspaper size={19} aria-hidden="true" />
            <span>Technical Writing on Medium</span>
            {rssSynced && <span className="publication-sync-badge mono-meta">RSS synced</span>}
          </h3>
          <a
            href="https://medium.com/@tnirajaya2001"
            target="_blank"
            rel="noopener noreferrer"
            className="text-link"
          >
            <span>View Profile</span>
            <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </div>

        <div className="publications-list">
          {mergedPublications.map((pub) => (
            <a
              key={pub.id}
              href={toSafeHref(pub.url)}
              target="_blank"
              rel="noopener noreferrer"
              className="publication-row"
            >
              <div className="publication-main">
                <span className="publication-dot" aria-hidden="true" />
                <div className="publication-copy">
                  <span className="publication-title">
                    {pub.title}
                    {pub.isLiveRss && <span className="publication-live-badge mono-meta">LIVE RSS</span>}
                  </span>
                  <div className="publication-meta">
                    <span className="publication-topic">{pub.topic}</span>
                    <span aria-hidden="true">·</span>
                    <span className="mono-meta">{pub.date}</span>
                  </div>
                </div>
              </div>
              <div className="publication-aside mono-meta">
                <span className="publication-readtime">{pub.readTime}</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
});

const TYPE_LABELS = {
  education: 'Education',
  project: 'Engineering',
  activity: 'Leadership',
  publication: 'Writing',
};

const TimelineItem = ({ item, index }) => {
  const ref = useReveal(Math.min(index * 60, 180));
  const label = TYPE_LABELS[item.type] || 'Leadership';
  return (
    <div
      ref={ref}
      className={`timeline-item${item.featured ? ' timeline-featured' : ''}`}
    >
      <span className="timeline-dot" aria-hidden="true" />
      <article className="timeline-card">
        <div className="timeline-card-head">
          <div className="timeline-heading">
            <div className="timeline-badges">
              <span className="timeline-type-badge">{label}</span>
              {item.featured && <span className="current-role-badge">Current role</span>}
              {item.badgeText && <span className="timeline-subbadge mono-meta">{item.badgeText}</span>}
            </div>
            <h3>{item.title}</h3>
            <p className="timeline-org">{item.organization}</p>
          </div>
          <span className="timeline-period mono-meta">{item.period}</span>
        </div>
        <p className="timeline-desc">{item.description}</p>
      </article>
    </div>
  );
};

export const ExperienceTimeline = React.memo(({ data }) => (
  <section id="experience" className="portfolio-section">
    <SectionTitle title="Education & engineering experience." />
    <div className="timeline-list">
      <div className="timeline-rail" aria-hidden="true" />
      {data.map((item, index) => (
        <TimelineItem key={item.id} item={item} index={index} />
      ))}
    </div>
  </section>
));

export const Contact = React.memo(({ data, socialLinks, copyToClipboard, copiedType, copyFeedback }) => {
  const ref = useReveal();
  const successHeadingRef = useRef(null);
  const [formStatus, setFormStatus] = useState('idle');
  const [formError, setFormError] = useState('');
  const [offlineError, setOfflineError] = useState(false);
  const [topic, setTopic] = useState(CONTACT_TOPICS[0]);
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    if (formStatus === 'success') {
      successHeadingRef.current?.focus();
    }
  }, [formStatus]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormStatus('submitting');
    setFormError('');
    setOfflineError(false);

    const form = e.target;
    const formData = new FormData(form);
    const payload = {
      name: String(formData.get('name') || '').trim(),
      email: String(formData.get('email') || '').trim(),
      topic,
      message: String(formData.get('message') || '').trim(),
      website: String(formData.get('website') || ''),
    };

    const res = await submitContactMessage(payload);

    if (res.ok) {
      setReceipt({
        ref: res.data?.ref || (res.data?.id > 0 ? `#${res.data.id}` : ''),
        topic: res.data?.topic || topic,
      });
      setFormStatus('success');
      form.reset();
    } else if (res.offline) {
      setOfflineError(true);
      setFormError('Network error. Please email me directly at ' + data.email);
      setFormStatus('error');
    } else {
      const errorData = res.data;
      setFormError(
        errorData?.error
          ? errorData.error
          : Array.isArray(errorData?.errors) && errorData.errors.length > 0
            ? errorData.errors.map((err) => err.message).join(', ')
            : 'Submission failed. Please try again or reach out directly.'
      );
      setFormStatus('error');
    }
  };

  return (
    <section id="contact" className="portfolio-section contact-section">
      <SectionTitle title="Let’s talk engineering." />
      <div ref={ref} className="contact-content">
        <div className="contact-grid">
          <div className="contact-intro">
            <p className="contact-kicker mono-meta">OPEN FOR INTERNSHIPS</p>
            <p className="contact-lead">
              I&apos;m looking for a software engineering or DevOps internship focused on backend systems, cloud infrastructure, and AI. If your team is building something interesting, I&apos;d love to hear from you.
            </p>

            <a className="button button-primary contact-primary" href={`mailto:${data.email}`}>
              Email me
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>
            <p className="contact-availability">
              <span className="status-dot" />
              Open to software engineering internships · Sri Lanka
            </p>

            <div className="contact-details">
              <div className="contact-detail-row">
                <div className="contact-detail-main">
                  <Mail size={19} className="contact-detail-icon" aria-hidden="true" />
                  <a href={`mailto:${data.email}`} className="contact-detail-link">
                    {data.email}
                  </a>
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard(data.email, 'email')}
                  className="contact-copy-button"
                  data-copied={copiedType === 'email'}
                  title="Copy Email"
                  aria-label="Copy email address"
                >
                  {copiedType === 'email' ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                </button>
              </div>

              <div className="contact-detail-row">
                <div className="contact-detail-main">
                  <PhoneCall size={18} className="contact-detail-icon" aria-hidden="true" />
                  <div className="contact-detail-inline">
                    <a href={`tel:${data.phone.replace(/[^0-9+]/g, '')}`} className="contact-detail-link">
                      {data.phone}
                    </a>
                    <span className="contact-detail-badge mono-meta">Call</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard(data.phone, 'phone')}
                  className="contact-copy-button"
                  data-copied={copiedType === 'phone'}
                  title="Copy Calling Number"
                  aria-label="Copy phone number"
                >
                  {copiedType === 'phone' ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                </button>
              </div>

              <div className="contact-detail-row">
                <div className="contact-detail-main">
                  <MessageCircle size={18} className="contact-detail-icon" aria-hidden="true" />
                  <div className="contact-detail-inline">
                    <a
                      href={`https://wa.me/${data.whatsapp.replace(/[^0-9]/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="contact-detail-link"
                    >
                      {data.whatsapp}
                    </a>
                    <span className="contact-detail-badge mono-meta">WhatsApp</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard(data.whatsapp, 'whatsapp')}
                  className="contact-copy-button"
                  data-copied={copiedType === 'whatsapp'}
                  title="Copy WhatsApp Number"
                  aria-label="Copy WhatsApp number"
                >
                  {copiedType === 'whatsapp' ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                </button>
              </div>

              <div className="contact-detail-row contact-detail-row-static">
                <Globe size={18} className="contact-detail-icon" aria-hidden="true" />
                <span className="contact-detail-location">
                  {data.location} ·{' '}
                  <a
                    href={socialLinks.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="contact-site-link"
                  >
                    thimira.tech
                  </a>
                </span>
              </div>
            </div>

            <p className="copy-feedback" role="status" aria-live="polite" aria-atomic="true">
              {copyFeedback}
            </p>

            <div className="contact-social-block">
              <h4>Connect With Me</h4>
              <div className="contact-social-links">
                <a
                  href={socialLinks.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                  className="contact-social-link"
                >
                  <Linkedin size={18} aria-hidden="true" />
                </a>
                <a
                  href={socialLinks.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GitHub"
                  className="contact-social-link"
                >
                  <Github size={18} aria-hidden="true" />
                </a>
                <a
                  href={socialLinks.medium}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Medium"
                  className="contact-social-link"
                >
                  <Newspaper size={18} aria-hidden="true" />
                </a>
                <a
                  href={socialLinks.x}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="X"
                  className="contact-social-link"
                >
                  <XBrandIcon size={16} />
                </a>
              </div>
            </div>
          </div>

          <div className="contact-form-panel">
            <h3>Send a Message</h3>
            {formStatus === 'success' ? (
              <div role="status" className="contact-success">
                <div className="contact-success-icon" aria-hidden="true">
                  <Check size={26} />
                </div>
                <h4 ref={successHeadingRef} tabIndex={-1}>Message Sent Successfully</h4>
                <p>
                  Thank you for reaching out! Your note is saved in my Cloudflare D1 inbox and I&apos;ll get back to you shortly.
                </p>
                {receipt?.ref && (
                  <p className="contact-receipt mono-meta">
                    Ref {receipt.ref} · {receipt.topic}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setFormStatus('idle');
                    setReceipt(null);
                    setTopic(CONTACT_TOPICS[0]);
                  }}
                  className="button button-primary"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="contact-form">
                {formStatus === 'error' && (
                  <div role="alert" className="contact-error">
                    {offlineError ? (
                      <>
                        Network error. Please email me directly at{' '}
                        <a href={`mailto:${data.email}`} className="contact-site-link">
                          {data.email}
                        </a>
                        .
                      </>
                    ) : (
                      formError || 'Something went wrong. Please try again.'
                    )}
                  </div>
                )}
                <fieldset className="contact-topic-group">
                  <legend>Topic</legend>
                  <div className="contact-topics">
                    {CONTACT_TOPICS.map((option) => (
                      <button
                        key={option}
                        type="button"
                        className="contact-topic-btn"
                        aria-pressed={topic === option}
                        disabled={formStatus === 'submitting'}
                        onClick={() => setTopic(option)}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <div className="contact-honeypot" aria-hidden="true">
                  <label htmlFor="contact-website">Website</label>
                  <input
                    type="text"
                    id="contact-website"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                  />
                </div>
                <div className="contact-field">
                  <label htmlFor="contact-name">
                    Your Name <span className="required-mark" aria-hidden="true">*</span>
                  </label>
                  <input
                    type="text"
                    id="contact-name"
                    name="name"
                    placeholder="Name"
                    minLength={2}
                    maxLength={100}
                    required
                    disabled={formStatus === 'submitting'}
                    autoComplete="name"
                  />
                </div>
                <div className="contact-field">
                  <label htmlFor="contact-email">
                    Your Email <span className="required-mark" aria-hidden="true">*</span>
                  </label>
                  <input
                    type="email"
                    id="contact-email"
                    name="email"
                    placeholder="email@example.com"
                    maxLength={160}
                    required
                    disabled={formStatus === 'submitting'}
                    autoComplete="email"
                  />
                </div>
                <div className="contact-field">
                  <label htmlFor="contact-message">
                    Message <span className="required-mark" aria-hidden="true">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows="4"
                    placeholder="Your message..."
                    minLength={5}
                    maxLength={2000}
                    required
                    disabled={formStatus === 'submitting'}
                  />
                </div>
                <button
                  type="submit"
                  disabled={formStatus === 'submitting'}
                  className="button button-primary contact-submit"
                >
                  {formStatus === 'submitting' ? (
                    <>
                      <span className="contact-spinner" aria-hidden="true" />
                      <span>Sending...</span>
                    </>
                  ) : (
                    <span>Send Message</span>
                  )}
                </button>
                <p className="contact-powered mono-meta">
                  First-party Cloudflare Worker &amp; D1 inbox · Zero third-party form trackers
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
});

export const ScrollToTop = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [aboveFooter, setAboveFooter] = useState(false);

  useEffect(() => {
    const toggle = () => setIsVisible(window.scrollY > 400);
    toggle();
    window.addEventListener('scroll', toggle, { passive: true });
    return () => window.removeEventListener('scroll', toggle);
  }, []);

  useEffect(() => {
    if (!window.IntersectionObserver) return undefined;
    const footer = document.querySelector('.portfolio footer');
    if (!footer) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => setAboveFooter(Boolean(entry?.isIntersecting)),
      { threshold: 0 }
    );
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      {isVisible && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}
          aria-label="Scroll to top"
          data-above-footer={aboveFooter}
          className="scroll-top"
        >
          <ChevronUp size={18} aria-hidden="true" />
        </button>
      )}
    </>
  );
};

export const Footer = React.memo(({ data, onOpenConsole }) => (
  <footer className="site-footer">
    <div className="footer-left">
      <p className="footer-copy">
        &copy; {new Date().getFullYear()} {data.name}. All rights reserved.
      </p>
      {onOpenConsole && (
        <button type="button" className="footer-console-hint mono-meta" onClick={onOpenConsole}>
          <span>Press</span>{' '}
          <kbd className="kbd-inline">
            <Command size={10} aria-hidden="true" />
            <span>K</span>
          </kbd>{' '}
          <span>for terminal</span>
        </button>
      )}
    </div>
    <div className="footer-links">
      <a href={data.socialLinks.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub">
        <Github size={16} aria-hidden="true" />
      </a>
      <a href={data.socialLinks.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
        <Linkedin size={16} aria-hidden="true" />
      </a>
      <a href={data.socialLinks.x} target="_blank" rel="noopener noreferrer" aria-label="X">
        <XBrandIcon size={15} />
      </a>
      <a href={data.socialLinks.medium} target="_blank" rel="noopener noreferrer" aria-label="Medium">
        <Newspaper size={16} aria-hidden="true" />
      </a>
    </div>
  </footer>
));
