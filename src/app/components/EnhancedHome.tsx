'use client';
import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import Menu from '../comps/menu';
import FloatingActions from './FloatingActions';
import ProgressEntryCard from './ProgressEntryCard';
import { POSITIONING_LINE, PROFILE_DESCRIPTION } from '@/lib/site';
import type { PublicProgressEntry } from '@/lib/supabase/types';

export default function EnhancedHome({
  fullName,
  recentProgress = [],
  projectLinks = {},
}: {
  fullName?: string | null;
  recentProgress?: PublicProgressEntry[];
  projectLinks?: Record<string, { title: string; slug: string }>;
}) {
  // Framer's JS animations aren't covered by the CSS reduced-motion rules.
  const reduceMotion = useReducedMotion();
  const rise = (delay: number) =>
    reduceMotion
      ? { initial: false as const, animate: { opacity: 1, y: 0 } }
      : {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.45, delay, ease: 'easeOut' as const },
        };

  return (
    <>
      <motion.div
        className="site-container relative z-10 flex flex-col gap-6 sm:gap-7"
        initial={reduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: reduceMotion ? 0 : 0.45 }}
      >
        <motion.div {...rise(0.03)} className="flex flex-col gap-3">
          <p className="font-mono text-[0.78rem] font-medium uppercase tracking-[0.08em] text-[var(--site-primary)] sm:text-[0.875rem]">
            {POSITIONING_LINE}
          </p>
          <h1 className="type-display leading-[1.05]">
            {fullName || 'Asif Bhuiyan Shawon'}
          </h1>
        </motion.div>

        <motion.div {...rise(0.14)} className="flex flex-col gap-3">
          <p className="type-body-lg measure text-[var(--site-text-muted)]">
            {PROFILE_DESCRIPTION}
          </p>
          <p className="font-mono text-[0.8125rem] uppercase tracking-[0.08em] text-[var(--site-text-muted)]">
            Narayanganj, Bangladesh
          </p>
        </motion.div>

        <motion.nav aria-label="Primary" {...rise(0.22)} className="pt-1 sm:pt-2">
          <Menu variant="hero" />
        </motion.nav>

        <motion.section
          aria-label="Recent proof of work"
          {...rise(0.3)}
          className="home-now-strip"
        >
          <div className="home-now-strip__header">
            <p className="type-label text-[var(--site-text-muted)]">
              Now · Recently Operating &amp; Shipping
            </p>
            <Link
              href="/progress"
              className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[var(--site-primary)] underline-offset-4 hover:underline"
            >
              View full progress log
              <ArrowRight size={13} aria-hidden="true" />
            </Link>
          </div>

          {recentProgress.length > 0 ? (
            <div className="home-now-strip__grid">
              {recentProgress.map((entry) => (
                <ProgressEntryCard
                  key={entry.id}
                  entry={entry}
                  compact
                  projectLink={
                    entry.project_id ? projectLinks[entry.project_id] ?? null : null
                  }
                />
              ))}
            </div>
          ) : (
            <p className="type-small text-[var(--site-text-muted)]">
              Tracking weekly milestones across E-commerce Ops, Full-Stack builds, and AI experiments —{' '}
              <Link href="/progress" className="text-[var(--site-primary)] underline underline-offset-4">
                open the live changelog
              </Link>
              .
            </p>
          )}
        </motion.section>
      </motion.div>

      <FloatingActions />
    </>
  );
}
