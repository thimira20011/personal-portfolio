import React from 'react';
import { ArrowUpRight, FileText, Sparkles } from 'lucide-react';
import { API_HOST } from '../services/portfolioApi';
import { toSafeHref } from '../utils/safeHref';

export default function ConsoleOutput({ entries, onJump, health }) {
  return (
    <>
      {entries.map((entry) => {
        if (entry.kind === 'boot') {
          const colo = health?.edge?.colo || 'EDGE';
          const dbMs = health?.database?.latencyMs;
          const edgeLine = health?.ok
            ? `${API_HOST} · 200 OK [${colo}${dbMs != null ? ` · D1 ${dbMs}ms` : ''}]`
            : `${API_HOST} · Cloudflare Workers + D1 + Workers AI`;

          return (
            <div key={entry.id} className="console-block console-boot-card">
              <div className="console-line console-line-cmd mono-meta">
                <span className="console-prompt">$</span>
                <span>thimira --whoami --edge</span>
              </div>
              <dl className="console-kv console-boot-kv mono-meta">
                <div>
                  <dt>focus</dt>
                  <dd>.NET 10 · Go · Rust · AWS Lightsail · Distributed Systems · AI</dd>
                </div>
                <div>
                  <dt>edge</dt>
                  <dd className="console-boot-edge">{edgeLine}</dd>
                </div>
                <div>
                  <dt>work</dt>
                  <dd>NearU · Windows Dynamic Island · GridWalk AI · GreenOps · AyurFlow</dd>
                </div>
                <div>
                  <dt>ready</dt>
                  <dd>Click a chip above or type &quot;projects&quot;, &quot;ping&quot;, or &quot;ask &lt;question&gt;&quot;.</dd>
                </div>
              </dl>
            </div>
          );
        }

        if (entry.kind === 'command') {
          return (
            <div key={entry.id} className="console-line console-line-cmd mono-meta">
              <span className="console-prompt">$</span>
              <span>{entry.text}</span>
            </div>
          );
        }
        if (entry.kind === 'system') {
          return (
            <p key={entry.id} className="console-line console-line-system mono-meta">
              {entry.text}
            </p>
          );
        }
        if (entry.kind === 'error') {
          return (
            <p key={entry.id} className="console-line console-line-error mono-meta">
              {entry.text}
            </p>
          );
        }
        if (entry.kind === 'text') {
          return (
            <div key={entry.id} className="console-block">
              {entry.lines.map((line, idx) => (
                <p key={`${entry.id}-l-${idx}`} className="console-line mono-meta">
                  {line}
                </p>
              ))}
            </div>
          );
        }
        if (entry.kind === 'ai') {
          return (
            <div key={entry.id} className="console-block console-ai-reply">
              <p className="console-heading mono-meta">
                <Sparkles size={12} aria-hidden="true" /> Workers AI · {entry.model}
              </p>
              <p className="console-ai-text">{entry.answer}</p>
              {entry.citations?.length > 0 && (
                <div className="console-citations">
                  {entry.citations.map((cite) =>
                    cite.external ? (
                      <a
                        key={cite.target}
                        href={toSafeHref(cite.target)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="console-cite-pill mono-meta"
                      >
                        {cite.label}
                        <ArrowUpRight size={12} aria-hidden="true" />
                      </a>
                    ) : (
                      <button
                        key={cite.target}
                        type="button"
                        className="console-cite-pill mono-meta"
                        onClick={() => onJump(cite.target.replace(/^#/, ''))}
                      >
                        {cite.label}
                        <ArrowUpRight size={12} aria-hidden="true" />
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          );
        }
        if (entry.kind === 'list') {
          return (
            <div key={entry.id} className="console-block">
              <p className="console-heading mono-meta">{entry.heading}</p>
              <dl className="console-kv mono-meta">
                {entry.items.map(([key, val], idx) => (
                  <div key={`${key}-${idx}`}>
                    <dt>{key}</dt>
                    <dd>{val}</dd>
                  </div>
                ))}
              </dl>
            </div>
          );
        }
        if (entry.kind === 'projects') {
          return (
            <div key={entry.id} className="console-block">
              <p className="console-heading mono-meta">Selected engineering work</p>
              <div className="console-action-list">
                {entry.projects.map((project) => (
                  <button
                    key={project.id}
                    type="button"
                    className="console-jump-btn"
                    onClick={() => onJump(`project-title-${project.id}`)}
                  >
                    <span>
                      <strong>{project.title.split('—')[0].trim()}</strong>
                      <small>{project.category} · {project.period}</small>
                    </span>
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          );
        }
        if (entry.kind === 'resumes') {
          return (
            <div key={entry.id} className="console-block">
              <p className="console-heading mono-meta">Available PDF résumés</p>
              <div className="console-action-list">
                {entry.resumes.map((resume) => (
                  <a
                    key={resume.url}
                    href={toSafeHref(resume.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="console-jump-btn"
                  >
                    <span>
                      <strong><FileText size={13} aria-hidden="true" /> {resume.label} résumé</strong>
                      <small>PDF · 2 pages · {resume.size}</small>
                    </span>
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
          );
        }
        if (entry.kind === 'contact') {
          return (
            <div key={entry.id} className="console-block">
              <p className="console-line mono-meta">
                {entry.copied
                  ? `Copied ${entry.email} to clipboard (or select below).`
                  : `Direct email: ${entry.email} (clipboard unavailable — select below).`}
              </p>
              <div className="console-action-list">
                <button
                  type="button"
                  className="console-jump-btn"
                  onClick={() => onJump('contact')}
                >
                  <span>
                    <strong>Jump to Contact section</strong>
                    <small>{entry.email}</small>
                  </span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
          );
        }
        return null;
      })}
    </>
  );
}
