import React, { useMemo, useState } from 'react';
import { ChevronRight, Network } from 'lucide-react';

const TRACK_Y = 44;

function computeNodePositions(count) {
  if (count <= 1) return [240];
  const start = 56;
  const end = 424;
  const step = (end - start) / (count - 1);
  return Array.from({ length: count }, (_, idx) => Math.round(start + idx * step));
}

export default function ArchitectureBlueprint({ story, projectId, paused = false }) {
  const [activeStep, setActiveStep] = useState(0);
  const detailId = `architecture-detail-${projectId}`;
  const total = story.flow.length;
  const nodeX = useMemo(() => computeNodePositions(total), [total]);
  const activeRatio = (activeStep + 1) / total;
  const activeSpanEnd = nodeX[Math.min(activeStep, nodeX.length - 1)];

  return (
    <figure className="architecture" data-paused={paused}>
      <div className="architecture-header">
        <figcaption>
          <Network size={15} aria-hidden="true" />
          <span>Architecture blueprint</span>
        </figcaption>
        <span className="architecture-hop mono-meta" aria-hidden="true">
          HOP {String(activeStep + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
        </span>
      </div>
      <p className="architecture-hint">Select any stage to trace how data and control move through the system.</p>

      <div className="blueprint-stage" aria-hidden="true">
        <svg className="blueprint-svg" viewBox="0 0 480 88" fill="none" role="presentation">
          <defs>
            <pattern id={`bp-grid-${projectId}`} width="16" height="16" patternUnits="userSpaceOnUse">
              <path d="M 16 0 L 0 0 0 16" className="blueprint-grid-line" />
            </pattern>
          </defs>
          <rect x="0" y="0" width="480" height="88" rx="8" fill={`url(#bp-grid-${projectId})`} />

          {/* Base dashed blueprint rail */}
          <line
            x1={nodeX[0]}
            y1={TRACK_Y}
            x2={nodeX[nodeX.length - 1]}
            y2={TRACK_Y}
            className="blueprint-rail-base"
          />

          {/* Lit completed rail */}
          {activeStep > 0 && (
            <line
              x1={nodeX[0]}
              y1={TRACK_Y}
              x2={activeSpanEnd}
              y2={TRACK_Y}
              className="blueprint-rail-active"
            />
          )}

          {/* Animated data packet flow across active segment */}
          {activeStep > 0 && (
            <line
              x1={nodeX[0]}
              y1={TRACK_Y}
              x2={activeSpanEnd}
              y2={TRACK_Y}
              className="blueprint-packet-stream"
            />
          )}

          {/* Schematic step nodes */}
          {story.flow.map((step, index) => {
            const x = nodeX[index];
            const isComplete = index <= activeStep;
            const isActive = index === activeStep;
            return (
              <g key={step} className="blueprint-node" data-lit={isComplete} data-active={isActive}>
                {isActive && (
                  <circle cx={x} cy={TRACK_Y} r="22" className="blueprint-node-halo" />
                )}
                <rect x={x - 18} y={TRACK_Y - 18} width="36" height="36" rx="9" className="blueprint-node-box" />
                <text x={x} y={TRACK_Y + 4} textAnchor="middle" className="blueprint-node-index">
                  {String(index + 1).padStart(2, '0')}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="architecture-progress" aria-hidden="true">
        <span style={{ transform: `scaleX(${activeRatio})` }} />
      </div>

      <ol>
        {story.flow.map((step, index) => (
          <li key={step} data-complete={index <= activeStep}>
            <button
              type="button"
              aria-pressed={activeStep === index}
              aria-controls={detailId}
              onClick={() => setActiveStep(index)}
            >
              <span className="architecture-step-number mono-meta">
                <span>0{index + 1}</span>
                <ChevronRight size={13} aria-hidden="true" />
              </span>
              <strong>{step}</strong>
            </button>
          </li>
        ))}
      </ol>
      <p id={detailId} className="architecture-detail" role="status" aria-live="polite">
        <strong>{story.flow[activeStep]}</strong>
        {story.flowDetails[activeStep]}
      </p>
    </figure>
  );
}
