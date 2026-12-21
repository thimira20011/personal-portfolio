import React, { useState, useEffect } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronUp,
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

export const AchievementsAwards = React.memo(({ data, publications }) => {
  const refA = useReveal();
  const refP = useReveal();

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
                  href={award.certificateUrl}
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
          {publications.map((pub) => (
            <a
              key={pub.id}
              href={pub.url}
              target="_blank"
              rel="noopener noreferrer"
              className="publication-row"
            >
              <div className="publication-main">
                <span className="publication-dot" aria-hidden="true" />
                <div className="publication-copy">
                  <span className="publication-title">{pub.title}</span>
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
  const [formStatus, setFormStatus] = useState('idle');
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormStatus('submitting');
    setFormError('');

    const form = e.target;
    const formData = new FormData(form);

    try {
      const response = await fetch('https://formspree.io/f/xdkdjdvn', {
        method: 'POST',
        body: formData,
        headers: {
          Accept: 'application/json',
        },
      });

      if (response.ok) {
        setFormStatus('success');
        form.reset();
      } else {
        const errorData = await response.json();
        setFormError(
          errorData.errors
            ? errorData.errors.map((err) => err.message).join(', ')
            : 'Submission failed. Please try again or reach out directly.'
        );
        setFormStatus('error');
      }
    } catch {
      setFormError('Network error. Please email me directly at ' + data.email);
      setFormStatus('error');
    }
  };

  return (
    <section id="contact" className="portfolio-section contact-section">
      <SectionTitle title="Let’s talk engineering." />
      <div ref={ref} className="contact-content">
        <div className="contact-grid">
          <div className="contact-intro">
            <h3>Your next engineer?</h3>
            <p className="contact-lead">
              I&apos;m looking for a software engineering internship, with a focus on backend development, cloud systems, and AI. If your team is building something interesting, I&apos;d love to hear from you.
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
                <h4>Message Sent Successfully</h4>
                <p>
                  Thank you for reaching out! I&apos;ve received your note and will get back to you shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setFormStatus('idle')}
                  className="button button-primary"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="contact-form">
                {formStatus === 'error' && (
                  <div role="alert" className="contact-error">
                    {formError || 'Something went wrong. Please try again.'}
                  </div>
                )}
                <div className="contact-field">
                  <label htmlFor="contact-name">
                    Your Name <span className="required-mark">*</span>
                  </label>
                  <input
                    type="text"
                    id="contact-name"
                    name="name"
                    placeholder="Name"
                    required
                    disabled={formStatus === 'submitting'}
                    autoComplete="name"
                  />
                </div>
                <div className="contact-field">
                  <label htmlFor="contact-email">
                    Your Email <span className="required-mark">*</span>
                  </label>
                  <input
                    type="email"
                    id="contact-email"
                    name="_replyto"
                    placeholder="email@example.com"
                    required
                    disabled={formStatus === 'submitting'}
                    autoComplete="email"
                  />
                </div>
                <div className="contact-field">
                  <label htmlFor="contact-message">
                    Message <span className="required-mark">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows="4"
                    placeholder="Your message..."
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
    const toggle = () => setIsVisible(window.scrollY > 300);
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
          onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}
          aria-label="Scroll to top"
          data-above-footer={aboveFooter}
          className="scroll-top"
        >
          <ChevronUp size={20} aria-hidden="true" />
        </button>
      )}
    </>
  );
};

export const Footer = ({ data, onOpenConsole }) => (
  <footer className="site-footer">
    <div className="footer-left">
      <p className="footer-copy">
        &copy; {new Date().getFullYear()} {data.name}. All rights reserved.
      </p>
      {onOpenConsole && (
        <button type="button" className="footer-console-hint mono-meta" onClick={onOpenConsole}>
          <span>Press</span> <kbd>⌘K</kbd> <span>for terminal</span>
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
);
