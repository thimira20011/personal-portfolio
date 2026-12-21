import React, { useState, useEffect } from 'react';
import { EnvelopeIcon, AcademicCapIcon, TrophyIcon, NewspaperIcon } from '@heroicons/react/24/outline';
import { ArrowTopRightOnSquareIcon } from '@heroicons/react/20/solid';
import { Github, Linkedin, ChevronUp, Globe, Copy, Check, PhoneCall, MessageCircle } from 'lucide-react';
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

const sectionTitles = {
  'Education & Experience': ['03', 'The journey so far', 'Education & engineering experience.'],
  'Honors & Achievements': ['04', 'Recognition & writing', 'Awards & technical writing.'],
  'Contact Me': ['06', 'Let’s build something', 'Let’s talk engineering.'],
};
const SectionHeading = ({ title }) => {
  const [number, eyebrow, heading] = sectionTitles[title];
  return <SectionTitle number={number} eyebrow={eyebrow} title={heading} />;
};

export const AchievementsAwards = React.memo(({ data, publications }) => {
  const refA = useReveal();
  const refP = useReveal();

  return (
    <section id="achievements" className="py-16 md:py-20 scroll-mt-24">
      <SectionHeading
        icon={TrophyIcon}
        title="Honors & Achievements"
      />

      {/* National Honors */}
      <div
        ref={refA}
        className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-5 mb-14"
      >
        {data.map((a) => (
          <div
            key={a.id}
            className="award-card bg-white/70 dark:bg-gray-800/55 p-6 rounded-3xl shadow-lg backdrop-blur-lg border border-white/60 dark:border-gray-700/50 hover:shadow-xl transition-colors duration-300"
          >
            <div className="flex items-start gap-4">
              <div className="award-icon w-11 h-11 rounded-2xl bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center flex-shrink-0 text-amber-600 dark:text-amber-400">
                <TrophyIcon className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <span className="text-xs font-mono text-gray-400">{a.year}</span>
                <h3 className="text-base font-bold text-gray-900 dark:text-white leading-snug mt-0.5">
                  {a.title}
                </h3>
                <p className="text-xs font-medium text-amber-600 dark:text-amber-400 mt-0.5">
                  {a.event}
                </p>
                <p className="mt-2 text-xs sm:text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                  {a.description}
                </p>
                {a.certificateUrl && (
                  <a
                    href={a.certificateUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`View certificate for ${a.title} (PDF)`}
                    className="inline-flex items-center mt-3 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline"
                  >
                    View Certificate (PDF) <ArrowTopRightOnSquareIcon className="ml-1 h-3 w-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Publications */}
      <div
        ref={refP}
        id="publications"
        className="max-w-4xl mx-auto"
      >
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <NewspaperIcon className="h-5 w-5 text-orange-500" aria-hidden="true" />
            <span>Technical Writing on Medium</span>
          </h3>
          <a
            href="https://medium.com/@tnirajaya2001"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold text-orange-500 hover:underline flex items-center gap-1"
          >
            <span>View Profile</span>
            <ArrowTopRightOnSquareIcon className="h-3 w-3" />
          </a>
        </div>

        <div className="space-y-3">
          {publications.map((p) => (
            <a
              key={p.id}
              href={p.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between p-4 bg-white/70 dark:bg-gray-800/55 rounded-2xl shadow-sm backdrop-blur-lg border border-white/60 dark:border-gray-700/50 hover:shadow-md hover:border-orange-300/60 dark:hover:border-orange-700/50 transition-colors duration-200 group"
            >
              <div className="flex items-start sm:items-center gap-3 min-w-0 pr-4">
                <span className="w-2 h-2 rounded-full bg-orange-400 flex-shrink-0 mt-1.5 sm:mt-0" />
                <div className="min-w-0">
                  <span className="text-sm font-medium text-gray-800 dark:text-gray-200 group-hover:text-orange-500 transition-colors block">
                    {p.title}
                  </span>
                  <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-gray-400 font-mono">
                    <span className="text-orange-600 dark:text-orange-400 font-sans font-medium">{p.topic}</span>
                    <span>•</span>
                    <span>{p.date}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3 flex-shrink-0 text-xs text-gray-400 font-mono">
                <span className="hidden sm:inline">{p.readTime}</span>
                <ArrowTopRightOnSquareIcon className="h-3.5 w-3.5 group-hover:text-orange-500 transition-colors" />
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
});

const TYPE_CONFIG = {
  education: { dot: 'bg-sky-500', badge: 'bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300', label: 'Education' },
  project: { dot: 'bg-emerald-500', badge: 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300', label: 'Engineering' },
  activity: { dot: 'bg-sky-500', badge: 'bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300', label: 'Leadership' },
  publication: { dot: 'bg-orange-500', badge: 'bg-orange-100 dark:bg-orange-900/50 text-orange-700 dark:text-orange-300', label: 'Writing' },
};

const TimelineItem = ({ item, index }) => {
  const ref = useReveal(Math.min(index * 60, 180));
  const cfg = TYPE_CONFIG[item.type] || TYPE_CONFIG.activity;
  return (
    <div
      ref={ref}
      className={`timeline-item relative pl-8 sm:pl-10 ${item.featured ? 'timeline-featured' : ''}`}
    >
      <div className={`absolute left-0 top-3 w-3.5 h-3.5 rounded-full ${cfg.dot} ring-4 ring-white dark:ring-gray-950 shadow-xs z-10`} />
      <div className="timeline-card bg-white/70 dark:bg-gray-800/55 rounded-2xl p-5 mb-6 shadow-md backdrop-blur-lg border border-white/60 dark:border-gray-700/50 hover:shadow-lg transition-colors duration-300">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${cfg.badge}`}>
                {cfg.label}
              </span>
              {item.featured && <span className="current-role-badge">Current role</span>}
              {item.badgeText && (
                <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                  {item.badgeText}
                </span>
              )}
            </div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white leading-snug">
              {item.title}
            </h3>
            <p className="text-xs font-medium text-sky-600 dark:text-sky-400 mt-0.5">
              {item.organization}
            </p>
          </div>
          <span className="text-xs font-mono text-gray-500 dark:text-gray-400 px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-700/50">
            {item.period}
          </span>
        </div>
        <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 leading-relaxed mt-2">
          {item.description}
        </p>
      </div>
    </div>
  );
};

export const ExperienceTimeline = React.memo(({ data }) => (
  <section id="experience" className="py-16 md:py-20 scroll-mt-24">
    <SectionHeading
      icon={AcademicCapIcon}
      title="Education & Experience"
    />
    <div className="max-w-3xl mx-auto relative">
      <div className="absolute left-[6px] top-3 bottom-6 w-0.5 bg-gray-200 dark:bg-gray-800" aria-hidden="true" />
      {data.map((item, index) => (
        <TimelineItem key={item.id} item={item} index={index} />
      ))}
    </div>
  </section>
));

export const Contact = React.memo(({ data, socialLinks, copyToClipboard, copiedType, copyFeedback }) => {
  const ref = useReveal();
  const [formStatus, setFormStatus] = useState('idle'); // 'idle' | 'submitting' | 'success' | 'error'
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
    } catch (err) {
      setFormError('Network error. Please email me directly at ' + data.email);
      setFormStatus('error');
    }
  };

  return (
    <section id="contact" className="contact-section py-16 md:py-20 scroll-mt-24">
      <SectionHeading
        icon={EnvelopeIcon}
        title="Contact Me"
      />
      <div
        ref={ref}
        className="contact-content max-w-4xl mx-auto"
      >
        <div className="bg-white/75 dark:bg-gray-800/60 p-8 md:p-10 rounded-3xl shadow-xl backdrop-blur-lg border border-white/60 dark:border-gray-700/50">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Contact info */}
            <div className="contact-intro">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                Your next engineer?
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-300 mb-6 leading-relaxed">
                I'm looking for a software engineering internship, with a focus on backend development, cloud systems, and AI. If your team is building something interesting, I'd love to hear from you.
              </p>

              <a className="button button-primary contact-primary" href={`mailto:${data.email}`}>Email me<ArrowTopRightOnSquareIcon className="h-4 w-4" aria-hidden="true" /></a>
              <p className="contact-availability"><span className="status-dot" />Open to software engineering internships · Sri Lanka</p>

              <div className="space-y-3 contact-details">
                <div className="contact-detail-row flex items-center justify-between p-3 rounded-2xl">
                  <div className="flex items-center gap-3">
                    <EnvelopeIcon className="contact-detail-icon h-5 w-5 flex-shrink-0" aria-hidden="true" />
                    <a
                      href={`mailto:${data.email}`}
                      className="contact-detail-link text-xs sm:text-sm font-semibold"
                    >
                      {data.email}
                    </a>
                  </div>
                  <button
                    onClick={() => copyToClipboard(data.email, 'email')}
                    className="contact-copy-button p-1.5"
                    data-copied={copiedType === 'email'}
                    title="Copy Email"
                    aria-label="Copy email address"
                  >
                    {copiedType === 'email' ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
                  </button>
                </div>

                <div className="contact-detail-row flex items-center justify-between p-3 rounded-2xl">
                  <div className="flex items-center gap-3">
                    <PhoneCall className="contact-detail-icon h-5 w-5 flex-shrink-0" aria-hidden="true" />
                    <div className="flex items-center gap-2">
                      <a
                        href={`tel:${data.phone.replace(/[^0-9+]/g, '')}`}
                        className="contact-detail-link text-xs sm:text-sm font-semibold"
                      >
                        {data.phone}
                      </a>
                      <span className="contact-detail-badge text-[10px] font-mono font-medium px-2 py-0.5 rounded-full">
                        Call
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => copyToClipboard(data.phone, 'phone')}
                    className="contact-copy-button p-1.5"
                    data-copied={copiedType === 'phone'}
                    title="Copy Calling Number"
                    aria-label="Copy phone number"
                  >
                    {copiedType === 'phone' ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
                  </button>
                </div>

                <div className="contact-detail-row flex items-center justify-between p-3 rounded-2xl">
                  <div className="flex items-center gap-3">
                    <MessageCircle className="contact-detail-icon h-5 w-5 flex-shrink-0" aria-hidden="true" />
                    <div className="flex items-center gap-2">
                      <a
                        href={`https://wa.me/${data.whatsapp.replace(/[^0-9]/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="contact-detail-link text-xs sm:text-sm font-semibold"
                      >
                        {data.whatsapp}
                      </a>
                      <span className="contact-detail-badge text-[10px] font-mono font-medium px-2 py-0.5 rounded-full">
                        WhatsApp
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => copyToClipboard(data.whatsapp, 'whatsapp')}
                    className="contact-copy-button p-1.5"
                    data-copied={copiedType === 'whatsapp'}
                    title="Copy WhatsApp Number"
                    aria-label="Copy WhatsApp number"
                  >
                    {copiedType === 'whatsapp' ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
                  </button>
                </div>

                <div className="contact-detail-row flex items-center gap-3 p-3 rounded-2xl">
                  <Globe className="contact-detail-icon h-5 w-5 flex-shrink-0" aria-hidden="true" />
                  <span className="contact-detail-location text-xs sm:text-sm font-semibold">
                    {data.location} · <a href={socialLinks.website} target="_blank" rel="noopener noreferrer" className="contact-site-link hover:underline">thimira.tech</a>
                  </span>
                </div>
              </div>

              <p className="copy-feedback" role="status" aria-live="polite" aria-atomic="true">{copyFeedback}</p>

              <div className="mt-8">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-3">
                  Connect With Me
                </h4>
                <div className="contact-social-links flex gap-3">
                  <a
                    href={socialLinks.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="LinkedIn"
                    className="contact-social-link w-10 h-10 flex items-center justify-center rounded-full transition-colors"
                  >
                    <Linkedin size={18} aria-hidden="true" />
                  </a>
                  <a
                    href={socialLinks.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="GitHub"
                    className="contact-social-link w-10 h-10 flex items-center justify-center rounded-full transition-colors"
                  >
                    <Github size={18} aria-hidden="true" />
                  </a>
                  <a
                    href={socialLinks.medium}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Medium"
                    className="contact-social-link w-10 h-10 flex items-center justify-center rounded-full transition-colors"
                  >
                    <NewspaperIcon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </a>
                  <a
                    href={socialLinks.x}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="X"
                    className="contact-social-link w-10 h-10 flex items-center justify-center rounded-full transition-colors"
                  >
                    <XBrandIcon size={16} />
                  </a>
                </div>
              </div>
            </div>

            {/* Message form */}
            <div className="contact-form-panel">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                Send a Message
              </h3>
              {formStatus === 'success' ? (
                <div role="status" className="p-8 rounded-3xl bg-white/80 dark:bg-gray-800/80 border border-sky-200/80 dark:border-sky-700/50 text-center shadow-lg backdrop-blur-xl animate-in fade-in zoom-in-95 duration-300">
                  <div className="w-14 h-14 rounded-full bg-sky-100 dark:bg-sky-900/50 text-sky-600 dark:text-sky-400 mx-auto flex items-center justify-center mb-4 ring-4 ring-sky-100/70 dark:ring-sky-900/40">
                    <Check className="w-7 h-7" />
                  </div>
                  <h4 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
                    Message Sent Successfully
                  </h4>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-6 max-w-sm mx-auto leading-relaxed">
                    Thank you for reaching out! I've received your note and will get back to you shortly.
                  </p>
                  <button
                    onClick={() => setFormStatus('idle')}
                    className="inline-flex items-center px-6 py-2.5 text-sm font-semibold rounded-full bg-sky-600 hover:bg-sky-700 text-white transition-colors duration-200 shadow-md focus:outline-none focus:ring-4 focus:ring-sky-300"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {formStatus === 'error' && (
                    <div role="alert" className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-600 dark:text-red-400">
                      {formError || 'Something went wrong. Please try again.'}
                    </div>
                  )}
                  <div>
                    <label htmlFor="contact-name" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Your Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      id="contact-name"
                      name="name"
                      placeholder="Name"
                      required
                      disabled={formStatus === 'submitting'}
                      autoComplete="name"
                      className="block w-full rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-4 py-2.5 shadow-xs focus:border-sky-500 focus:ring-2 focus:ring-sky-500 text-gray-900 dark:text-gray-100 text-sm transition-colors disabled:opacity-50"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Your Email <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      id="contact-email"
                      name="_replyto"
                      placeholder="email@example.com"
                      required
                      disabled={formStatus === 'submitting'}
                      autoComplete="email"
                      className="block w-full rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-4 py-2.5 shadow-xs focus:border-sky-500 focus:ring-2 focus:ring-sky-500 text-gray-900 dark:text-gray-100 text-sm transition-colors disabled:opacity-50"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-message" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Message <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      rows="4"
                      placeholder="Your message..."
                      required
                      disabled={formStatus === 'submitting'}
                      className="block w-full rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-4 py-2.5 shadow-xs focus:border-sky-500 focus:ring-2 focus:ring-sky-500 text-gray-900 dark:text-gray-100 text-sm transition-colors resize-none disabled:opacity-50"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={formStatus === 'submitting'}
                    className="w-full py-3 px-6 border border-transparent shadow-md text-sm font-semibold rounded-full text-white bg-sky-600 hover:bg-sky-700 focus:outline-none focus:ring-4 focus:ring-sky-300 transition-colors duration-200 disabled:opacity-60 flex items-center justify-center gap-2"
                  >
                    {formStatus === 'submitting' ? (
                      <>
                        <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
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
          onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}
          aria-label="Scroll to top"
          data-above-footer={aboveFooter}
          className="scroll-top fixed bottom-6 right-6 z-50 w-11 h-11 flex items-center justify-center rounded-full"
        >
          <ChevronUp className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
    </>
  );
};

export const Footer = ({ data }) => (
  <footer className="mt-16 py-8 border-t border-gray-200 dark:border-gray-800 text-center">
    <p className="text-gray-500 dark:text-gray-400 text-xs sm:text-sm">
      &copy; {new Date().getFullYear()} {data.name}. All rights reserved.
    </p>
    <div className="mt-4 flex justify-center gap-5">
      <a
        href={data.socialLinks.github}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="GitHub"
        className="text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
      >
        <Github className="h-4 w-4" />
      </a>
      <a
        href={data.socialLinks.linkedin}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="LinkedIn"
        className="text-gray-400 hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
      >
        <Linkedin className="h-4 w-4" />
      </a>
      <a
        href={data.socialLinks.x}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="X"
        className="text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
      >
        <XBrandIcon size={15} />
      </a>
      <a
        href={data.socialLinks.medium}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Medium"
        className="text-gray-400 hover:text-orange-500 transition-colors"
      >
        <NewspaperIcon className="h-4 w-4" />
      </a>
    </div>
  </footer>
);
