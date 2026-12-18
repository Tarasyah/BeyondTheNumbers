// src/components/layout/tab-transition.tsx
"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';

type TransitionPhase = 'idle' | 'entering' | 'exiting';

type TransitionState = {
  id: number;
  phase: TransitionPhase;
  title: string;
  subtitle: string;
  targetHref: string | null;
  accent: 'red' | 'purple';
};

type TabTransitionContextValue = {
  navigateWithTransition: (href: string, label: string) => void;
  isTransitioning: boolean;
};

const TabTransitionContext = createContext<TabTransitionContextValue>({
  navigateWithTransition: () => {},
  isTransitioning: false,
});

export function useTabTransition() {
  return useContext(TabTransitionContext);
}

const ROUTE_SUBTITLES: Record<string, string> = {
  '/': 'Palestine Data & Memorial Overview',
  '/lebanon': 'Lebanon Casualties & Timeline',
  '/martyrs': 'Honoring Every Life & Name',
  '/chronology': 'From Antiquity to Occupation',
  '/feed': 'Voices of Solidarity',
};

const ENTER_MS = 260;
const SETTLE_AFTER_PAINT_MS = 160;
const EXIT_MS = 340;
const SAFETY_TIMEOUT_MS = 12000;

export function TabTransitionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [state, setState] = useState<TransitionState>({
    id: 0,
    phase: 'idle',
    title: '',
    subtitle: '',
    targetHref: null,
    accent: 'red',
  });

  const enterTimerRef = useRef<number | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const safetyTimerRef = useRef<number | null>(null);
  const raf1Ref = useRef<number | null>(null);
  const raf2Ref = useRef<number | null>(null);
  const hasPushedRef = useRef(false);

  const clearAllTimers = useCallback(() => {
    if (enterTimerRef.current) window.clearTimeout(enterTimerRef.current);
    if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
    if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
    if (safetyTimerRef.current) window.clearTimeout(safetyTimerRef.current);
    if (raf1Ref.current) window.cancelAnimationFrame(raf1Ref.current);
    if (raf2Ref.current) window.cancelAnimationFrame(raf2Ref.current);
    enterTimerRef.current = null;
    exitTimerRef.current = null;
    settleTimerRef.current = null;
    safetyTimerRef.current = null;
    raf1Ref.current = null;
    raf2Ref.current = null;
  }, []);

  const unlockScroll = useCallback(() => {
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
  }, []);

  const beginExit = useCallback(() => {
    if (safetyTimerRef.current) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    setState((prev) => (prev.phase === 'entering' ? { ...prev, phase: 'exiting' } : prev));
    if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
    exitTimerRef.current = window.setTimeout(() => {
      setState((prev) => ({
        ...prev,
        phase: 'idle',
        title: '',
        subtitle: '',
        targetHref: null,
      }));
      unlockScroll();
    }, EXIT_MS);
  }, [unlockScroll]);

  const navigateWithTransition = useCallback(
    (href: string, label: string) => {
      if (href === pathname) return;

      clearAllTimers();
      hasPushedRef.current = false;

      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';

      setState((prev) => ({
        id: prev.id + 1,
        phase: 'entering',
        title: label,
        subtitle: ROUTE_SUBTITLES[href] ?? 'Beyond the Numbers',
        targetHref: href,
        accent: href === '/lebanon' ? 'purple' : 'red',
      }));

      enterTimerRef.current = window.setTimeout(() => {
        hasPushedRef.current = true;
        router.push(href);
      }, ENTER_MS);

      // Long safety net only if navigation unexpectedly stalls or errors
      safetyTimerRef.current = window.setTimeout(() => {
        beginExit();
      }, SAFETY_TIMEOUT_MS);
    },
    [pathname, router, clearAllTimers, beginExit]
  );

  // Fade out ONLY after pathname actually switches to targetHref AND the new page has painted
  useEffect(() => {
    if (
      state.phase === 'entering' &&
      hasPushedRef.current &&
      state.targetHref &&
      pathname === state.targetHref
    ) {
      raf1Ref.current = window.requestAnimationFrame(() => {
        raf2Ref.current = window.requestAnimationFrame(() => {
          settleTimerRef.current = window.setTimeout(() => {
            beginExit();
          }, SETTLE_AFTER_PAINT_MS);
        });
      });

      return () => {
        if (raf1Ref.current) window.cancelAnimationFrame(raf1Ref.current);
        if (raf2Ref.current) window.cancelAnimationFrame(raf2Ref.current);
        if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
      };
    }
  }, [pathname, state.phase, state.targetHref, beginExit]);

  useEffect(() => {
    return () => {
      clearAllTimers();
      unlockScroll();
    };
  }, [clearAllTimers, unlockScroll]);

  const isPurple = state.accent === 'purple';
  const accentColor = isPurple ? '#9333ea' : '#e11d48';
  const accentSoft = isPurple ? 'rgba(147, 51, 234, 0.35)' : 'rgba(225, 29, 72, 0.35)';
  const glowBackground = isPurple
    ? 'radial-gradient(circle at 50% 48%, rgba(147, 51, 234, 0.16) 0%, rgba(5, 5, 7, 0) 62%)'
    : 'radial-gradient(circle at 50% 48%, rgba(225, 29, 72, 0.16) 0%, rgba(5, 5, 7, 0) 62%)';

  return (
    <TabTransitionContext.Provider
      value={{ navigateWithTransition, isTransitioning: state.phase !== 'idle' }}
    >
      {children}

      {state.phase !== 'idle' && (
        <div
          key={state.id}
          role="status"
          aria-live="polite"
          aria-label={`Navigating to ${state.title}`}
          style={{ backgroundImage: glowBackground }}
          className={`tab-transition-overlay ${
            state.phase === 'entering' ? 'tab-transition-enter' : 'tab-transition-exit'
          }`}
        >
          <div className="tab-transition-content">
            <div className="tab-transition-brand">
              <span>BEYOND THE</span>{' '}
              <span style={{ color: accentColor }}>NUMBERS</span>
            </div>

            <h2 className="tab-transition-title">{state.title}</h2>
            <p className="tab-transition-subtitle">{state.subtitle}</p>

            {/* Larger, sleeker, slower animated loading bar */}
            <div
              className="tab-transition-progress-track"
              style={{ borderColor: accentSoft }}
              aria-hidden="true"
            >
              <div
                className="tab-transition-progress-runner"
                style={{
                  background: `linear-gradient(90deg, transparent 0%, ${accentSoft} 20%, ${accentColor} 65%, #ffffff 92%, ${accentColor} 100%)`,
                }}
              />
            </div>
          </div>
        </div>
      )}
    </TabTransitionContext.Provider>
  );
}
