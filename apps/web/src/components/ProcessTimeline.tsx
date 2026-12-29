'use client';

import { useEffect, useRef } from 'react';
import {
  BarChart3,
  Check,
  Compass,
  RefreshCw,
  Search,
  Target,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import styles from './ProcessTimeline.module.css';

const deliveryStages: {
  number: string;
  phase: string;
  name: string;
  icon: LucideIcon;
  description: string;
  outcome: string;
}[] = [
  {
    number: '01',
    phase: 'Discovery',
    name: 'Understand the business',
    icon: Compass,
    description:
      'We start with your goals, customers, offer, constraints, and what has already been tried. That context helps us decide whether a service is the right fit before work begins.',
    outcome: 'A shared brief and a clear definition of success.',
  },
  {
    number: '02',
    phase: 'Diagnosis',
    name: 'Diagnose the starting point',
    icon: Search,
    description:
      'We review the relevant parts of your website, brand, search presence, campaigns, customer journey, content, and measurement setup—based on the service you need.',
    outcome: 'A baseline, key issues, and realistic opportunities.',
  },
  {
    number: '03',
    phase: 'Direction',
    name: 'Set priorities and scope',
    icon: Target,
    description:
      'We turn findings into a focused plan: deliverables, order of work, responsibilities, approvals, timing, and the measures we will use to judge progress.',
    outcome: 'An agreed scope with priorities and success measures.',
  },
  {
    number: '04',
    phase: 'Delivery',
    name: 'Deliver with care',
    icon: Wrench,
    description:
      'We create, improve, or maintain the assets in scope. Work is reviewed for quality, usability, tracking, and the practical details needed before it goes live.',
    outcome: 'Reviewed work that is ready to launch or hand over.',
  },
  {
    number: '05',
    phase: 'Measurement',
    name: 'Measure what matters',
    icon: BarChart3,
    description:
      'We compare activity and results with the agreed objectives. Reporting explains what changed, what the data can and cannot tell us, and where the next decision lies.',
    outcome: 'A clear view of progress tied to business goals.',
  },
  {
    number: '06',
    phase: 'Next move',
    name: 'Improve or hand over',
    icon: RefreshCw,
    description:
      'For ongoing work, we use the evidence to refine the next cycle. For a defined project, we provide a practical handoff and recommendations for what to do next.',
    outcome: 'A prioritized next step—not a report that gathers dust.',
  },
];

export function ProcessTimeline() {
  const timelineRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const timeline = timelineRef.current;
    if (!timeline || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const steps = [...timeline.querySelectorAll<HTMLElement>('[data-timeline-index]')];
    if (steps.length !== deliveryStages.length) return;

    const observer =
      'IntersectionObserver' in window
        ? new IntersectionObserver(
            (entries) => {
              entries.forEach((entry) => {
                const step = (entry.target as HTMLElement).closest<HTMLElement>(
                  '[data-timeline-index]',
                );
                if (!step) return;

                if (entry.isIntersecting) {
                  step.dataset.seen = 'true';
                  step.dataset.visible = 'true';
                } else {
                  delete step.dataset.visible;
                }
              });
            },
            { threshold: 0.2, rootMargin: '-8% 0px -8% 0px' },
          )
        : null;

    if (observer) {
      timeline.dataset.motionReady = 'true';
      steps.forEach((step) => {
        const node = step.querySelector<HTMLElement>('[data-timeline-node]');
        if (node) observer.observe(node);
      });
    }

    let animationFrame = 0;
    const updateTimeline = () => {
      if (animationFrame) return;

      animationFrame = window.requestAnimationFrame(() => {
        animationFrame = 0;
        const timelineBounds = timeline.getBoundingClientRect();
        const nodeCenters: number[] = [];

        for (const step of steps) {
          const node = step.querySelector<HTMLElement>('[data-timeline-node]');
          if (!node) return;

          const nodeBounds = node.getBoundingClientRect();
          nodeCenters.push(nodeBounds.top + nodeBounds.height / 2);
        }

        const firstNode = nodeCenters[0];
        const lastNode = nodeCenters[nodeCenters.length - 1];
        const trackLength = Math.max(1, lastNode - firstNode);
        timeline.style.setProperty('--timeline-track-top', `${firstNode - timelineBounds.top}px`);
        timeline.style.setProperty('--timeline-track-height', `${trackLength}px`);

        const focusLine = window.innerHeight * 0.5;
        const progress = Math.max(0, Math.min(1, (focusLine - firstNode) / trackLength));
        if (progressRef.current) {
          progressRef.current.style.transform = `translateX(-50%) scaleY(${progress})`;
        }

        let activeIndex = -1;
        if (focusLine >= firstNode && focusLine <= timelineBounds.bottom) {
          activeIndex = steps.length - 1;
          for (let index = 0; index < nodeCenters.length; index += 1) {
            if (focusLine < nodeCenters[index]) {
              activeIndex = Math.max(0, index - 1);
              break;
            }
          }
        }

        steps.forEach((step, index) => {
          if (index === activeIndex) {
            step.dataset.active = 'true';
          } else {
            delete step.dataset.active;
          }
        });
      });
    };

    const resizeObserver =
      'ResizeObserver' in window ? new ResizeObserver(updateTimeline) : null;
    resizeObserver?.observe(timeline);
    window.addEventListener('scroll', updateTimeline, { passive: true });
    window.addEventListener('resize', updateTimeline);
    updateTimeline();

    return () => {
      observer?.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener('scroll', updateTimeline);
      window.removeEventListener('resize', updateTimeline);
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
    };
  }, []);

  return (
    <div ref={timelineRef} className={styles.timeline}>
      <span aria-hidden="true" className={styles.rail} />
      <span ref={progressRef} aria-hidden="true" className={styles.progress} />
      <ol aria-label="Six stages of the Calsiter delivery process" className={styles.steps}>
        {deliveryStages.map(({ number, phase, name, icon: Icon, description, outcome }, index) => (
          <li
            key={number}
            className={styles.step}
            data-side={index % 2 === 0 ? 'left' : 'right'}
            data-timeline-index={index}
          >
            <div className={styles.node} aria-hidden="true" data-timeline-node>
              <span className={styles.nodeCore}>{number}</span>
            </div>
            <article className={styles.card}>
              <div className={styles.cardHeader}>
                <div>
                  <p className={styles.phase}>
                    Phase {number} <span aria-hidden="true">/</span> {phase}
                  </p>
                  <h3 className={styles.title}>{name}</h3>
                </div>
                <span className={styles.icon}>
                  <Icon aria-hidden="true" size={21} />
                </span>
              </div>
              <p className={styles.description}>{description}</p>
              <div className={styles.outcome}>
                <span className={styles.outcomeNode} aria-hidden="true">
                  <Check size={14} />
                </span>
                <div>
                  <p className={styles.outcomeLabel}>Milestone</p>
                  <p className={styles.outcomeText}>{outcome}</p>
                </div>
              </div>
            </article>
          </li>
        ))}
      </ol>
    </div>
  );
}
