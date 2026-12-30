'use client';

import * as React from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react';
import { X } from 'lucide-react';
import { getTranslations } from '@/lib/i18n';
import { useQueryLensStore } from '@/lib/store';

type PetMood = 'idle' | 'dragging' | 'thinking' | 'happy' | 'oops';

const SPARKLES = [
  { id: 's1', x: -24, y: -22, delay: 0 },
  { id: 's2', x: 24, y: -26, delay: 0.05 },
  { id: 's3', x: 0, y: -32, delay: 0.09 },
];

export function DataDuckPet() {
  const locale = useQueryLensStore((s) => s.locale);
  const isDraggingFile = useQueryLensStore((s) => s.isDraggingFile);
  const isLoadingDataset = useQueryLensStore((s) => s.isLoadingDataset);
  const aiActiveStatus = useQueryLensStore((s) => s.aiActiveStatus);
  const petEvent = useQueryLensStore((s) => s.petEvent);

  const t = getTranslations(locale);
  const prefersReduced = useReducedMotion();

  const [minimized, setMinimized] = React.useState(false);
  const [blinking, setBlinking] = React.useState(false);
  const [bubbleText, setBubbleText] = React.useState<string | null>(null);
  const [showPetCount, setShowPetCount] = React.useState(false);
  const [petCount, setPetCount] = React.useState(0);
  const [tipIndex, setTipIndex] = React.useState(0);
  const [sparkleKey, setSparkleKey] = React.useState(0);
  const [eventMood, setEventMood] = React.useState<'happy' | 'oops' | null>(null);

  const containerRef = React.useRef<HTMLButtonElement | null>(null);
  const dismissTimerRef = React.useRef<number | null>(null);

  const rawEyeX = useMotionValue(0);
  const rawEyeY = useMotionValue(0);
  const eyeX = useSpring(rawEyeX, { stiffness: 280, damping: 24 });
  const eyeY = useSpring(rawEyeY, { stiffness: 280, damping: 24 });

  const mood: PetMood = isDraggingFile
    ? 'dragging'
    : isLoadingDataset || aiActiveStatus !== 'idle'
      ? 'thinking'
      : eventMood ?? 'idle';

  // Cursor-tracking pupils (disabled on reduced motion or minimized)
  React.useEffect(() => {
    if (minimized || prefersReduced) {
      rawEyeX.set(0);
      rawEyeY.set(0);
      return;
    }

    const handlePointerMove = (event: PointerEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = event.clientX - cx;
      const dy = event.clientY - cy;
      const angle = Math.atan2(dy, dx);
      const dist = Math.min(1, Math.hypot(dx, dy) / 260);
      rawEyeX.set(Math.cos(angle) * 2.4 * dist);
      rawEyeY.set(Math.sin(angle) * 1.8 * dist);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, [minimized, prefersReduced, rawEyeX, rawEyeY]);

  // Subtle idle eye blink
  React.useEffect(() => {
    if (minimized || prefersReduced) return;
    let blinkTimeout: number | undefined;
    const interval = window.setInterval(() => {
      setBlinking(true);
      blinkTimeout = window.setTimeout(() => setBlinking(false), 140);
    }, 4500);
    return () => {
      window.clearInterval(interval);
      if (blinkTimeout) window.clearTimeout(blinkTimeout);
    };
  }, [minimized, prefersReduced]);

  // React to app-wide pet events (dataset loaded, pinned, copied, exported, error)
  React.useEffect(() => {
    if (!petEvent) return;
    if (dismissTimerRef.current) window.clearTimeout(dismissTimerRef.current);

    setEventMood(petEvent.mood);
    setBubbleText(
      petEvent.text ?? (petEvent.mood === 'oops' ? t.pet.moodError : t.pet.moodReady),
    );
    setShowPetCount(false);
    if (petEvent.mood === 'happy') {
      setSparkleKey((k) => k + 1);
    }

    dismissTimerRef.current = window.setTimeout(() => {
      setEventMood(null);
      setBubbleText(null);
    }, 3400);

    return () => {
      if (dismissTimerRef.current) window.clearTimeout(dismissTimerRef.current);
    };
  }, [petEvent, t.pet.moodError, t.pet.moodReady]);

  const activeBubble = isDraggingFile
    ? t.pet.moodDragging
    : isLoadingDataset
      ? t.pet.moodLoading
      : aiActiveStatus !== 'idle'
        ? t.pet.moodThinking
        : bubbleText;

  const handlePetClick = () => {
    if (dismissTimerRef.current) window.clearTimeout(dismissTimerRef.current);
    const nextTip = t.pet.tips[tipIndex % t.pet.tips.length] ?? t.pet.moodReady;
    setTipIndex((i) => i + 1);
    setPetCount((c) => c + 1);
    setShowPetCount(true);
    setEventMood('happy');
    setBubbleText(nextTip);
    setSparkleKey((k) => k + 1);

    dismissTimerRef.current = window.setTimeout(() => {
      setEventMood(null);
      setBubbleText(null);
      setShowPetCount(false);
    }, 4600);
  };

  if (minimized) {
    return (
      <div className="no-print fixed bottom-4 left-4 z-40">
        <motion.button
          type="button"
          onClick={() => setMinimized(false)}
          aria-label={t.pet.showAriaLabel}
          initial={prefersReduced ? false : { opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          whileHover={prefersReduced ? undefined : { y: -1 }}
          whileTap={prefersReduced ? undefined : { scale: 0.95 }}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] shadow-sm transition-[border-color] duration-150 hover:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <span className="inline-block h-2 w-2 rounded-full bg-[var(--accent)]" aria-hidden="true" />
          <span translate="no">{t.pet.name}</span>
        </motion.button>
      </div>
    );
  }

  return (
    <div className="no-print fixed bottom-4 left-4 z-40 hidden flex-col items-start gap-2 sm:flex">
      <AnimatePresence mode="wait">
        {activeBubble ? (
          <motion.div
            key={activeBubble}
            role="status"
            aria-live="polite"
            initial={prefersReduced ? false : { opacity: 0, y: 6, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? undefined : { opacity: 0, y: 4, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className="max-w-[230px] rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-[11px] leading-relaxed text-[var(--text-primary)] shadow-md"
          >
            <p>{activeBubble}</p>
            {showPetCount && petCount > 0 ? (
              <div className="mt-1 font-mono-tabular text-[10px] text-[var(--text-muted)]">
                {t.pet.name} · {petCount} {t.pet.petCountLabel}
              </div>
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="group relative flex items-center">
        {/* Vector sparkle burst on pet/happy */}
        <AnimatePresence>
          {!prefersReduced && sparkleKey > 0 ? (
            <div
              key={sparkleKey}
              className="pointer-events-none absolute top-1 left-6 h-0 w-0"
              aria-hidden="true"
            >
              {SPARKLES.map((sp) => (
                <motion.svg
                  key={sp.id}
                  width="10"
                  height="10"
                  viewBox="0 0 10 10"
                  className="absolute text-[var(--accent)]"
                  initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
                  animate={{
                    x: sp.x,
                    y: sp.y,
                    opacity: [0, 1, 0],
                    scale: [0.4, 1.15, 0.5],
                  }}
                  transition={{ duration: 0.65, delay: sp.delay, ease: 'easeOut' }}
                >
                  <path
                    d="M5 0L6.3 3.7L10 5L6.3 6.3L5 10L3.7 6.3L0 5L3.7 3.7Z"
                    fill="currentColor"
                  />
                </motion.svg>
              ))}
            </div>
          ) : null}
        </AnimatePresence>

        <motion.button
          ref={containerRef}
          type="button"
          onClick={handlePetClick}
          aria-label={t.pet.petAriaLabel}
          whileHover={prefersReduced ? undefined : { y: -3, scale: 1.04 }}
          whileTap={prefersReduced ? undefined : { scale: 0.91 }}
          animate={
            prefersReduced
              ? undefined
              : mood === 'happy'
                ? { y: [0, -9, 0], rotate: [0, -4, 4, 0] }
                : mood === 'oops'
                  ? { rotate: [0, -7, 5, -3, 0] }
                  : mood === 'dragging'
                    ? { y: -4, scale: 1.08 }
                    : { y: 0, rotate: 0, scale: 1 }
          }
          transition={{ duration: 0.42, ease: 'easeOut' }}
          className="flex h-13 w-13 cursor-pointer items-center justify-center rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-md transition-[border-color,box-shadow] duration-150 hover:border-[var(--accent)] hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <svg
            width="38"
            height="38"
            viewBox="0 0 40 40"
            fill="none"
            aria-hidden="true"
          >
            {/* Subtle emerald badge halo */}
            <circle cx="20" cy="21" r="15" fill="var(--accent-soft)" />

            {/* Tuft */}
            <path
              d="M17.5 8.5C18.5 5.5 21 5.5 21.5 8C22.8 6.5 24.8 7.5 23.6 9.8"
              stroke="var(--accent)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Duck Body / Head */}
            <ellipse
              cx="20"
              cy="22"
              rx="12.5"
              ry="11.5"
              fill="var(--bg-surface)"
              stroke="var(--text-primary)"
              strokeWidth="1.8"
            />

            {/* Subtle wing */}
            <motion.path
              d="M27.5 24.5C30.8 24.5 32.5 27 30.8 29.2C29.4 31 27 30 26.2 28.4"
              fill="var(--accent-soft)"
              stroke="var(--accent)"
              strokeWidth="1.6"
              strokeLinecap="round"
              style={{ transformOrigin: '27px 26px' }}
              animate={
                prefersReduced
                  ? undefined
                  : mood === 'happy'
                    ? { rotate: [0, -24, 10, -18, 0] }
                    : { rotate: 0 }
              }
              transition={{ duration: 0.55 }}
            />

            {/* Eyes */}
            {blinking ? (
              <>
                <line x1="13.5" y1="19.5" x2="17.5" y2="19.5" stroke="var(--text-primary)" strokeWidth="1.8" strokeLinecap="round" />
                <line x1="22.5" y1="19.5" x2="26.5" y2="19.5" stroke="var(--text-primary)" strokeWidth="1.8" strokeLinecap="round" />
              </>
            ) : (
              <>
                <circle cx="15.5" cy="19.5" r={mood === 'dragging' ? 2.6 : 2.2} fill="var(--bg-subtle)" />
                <circle cx="24.5" cy="19.5" r={mood === 'dragging' ? 2.6 : 2.2} fill="var(--bg-subtle)" />
                <motion.circle
                  cx="15.5"
                  cy="19.5"
                  r="1.5"
                  fill="var(--text-primary)"
                  style={prefersReduced ? undefined : { x: eyeX, y: eyeY }}
                />
                <motion.circle
                  cx="24.5"
                  cy="19.5"
                  r="1.5"
                  fill="var(--text-primary)"
                  style={prefersReduced ? undefined : { x: eyeX, y: eyeY }}
                />
                {/* Tiny specular eye highlight */}
                <circle cx="16.1" cy="18.7" r="0.55" fill="var(--bg-surface)" />
                <circle cx="25.1" cy="18.7" r="0.55" fill="var(--bg-surface)" />
              </>
            )}

            {/* Analyst glasses when thinking/loading */}
            <AnimatePresence>
              {mood === 'thinking' ? (
                <motion.g
                  initial={prefersReduced ? false : { opacity: 0, y: -3 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? undefined : { opacity: 0, y: -3 }}
                  transition={{ duration: 0.18 }}
                >
                  <rect
                    x="11.5"
                    y="16.2"
                    width="7.8"
                    height="6.4"
                    rx="2.2"
                    stroke="var(--accent)"
                    strokeWidth="1.4"
                    fill="var(--accent-soft)"
                    fillOpacity="0.35"
                  />
                  <rect
                    x="20.7"
                    y="16.2"
                    width="7.8"
                    height="6.4"
                    rx="2.2"
                    stroke="var(--accent)"
                    strokeWidth="1.4"
                    fill="var(--accent-soft)"
                    fillOpacity="0.35"
                  />
                  <line x1="19.3" y1="19.4" x2="20.7" y2="19.4" stroke="var(--accent)" strokeWidth="1.4" />
                </motion.g>
              ) : null}
            </AnimatePresence>

            {/* Warm amber geometric beak */}
            <path
              d="M15.8 24.4C15.8 22.9 17.7 22.4 20 22.4C22.3 22.4 24.2 22.9 24.2 24.4C24.2 26.2 22.3 27.6 20 27.6C17.7 27.6 15.8 26.2 15.8 24.4Z"
              fill="#f59e0b"
              stroke="var(--text-primary)"
              strokeWidth="1.3"
            />
            <path
              d="M17.3 24.9C18.3 25.5 21.7 25.5 22.7 24.9"
              stroke="var(--text-primary)"
              strokeWidth="1.1"
              strokeLinecap="round"
            />
          </svg>
        </motion.button>

        <button
          type="button"
          onClick={() => setMinimized(true)}
          aria-label={t.pet.hideAriaLabel}
          className="absolute -top-1.5 -right-1.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-muted)] opacity-0 shadow-xs transition-opacity duration-150 group-hover:opacity-100 hover:text-[var(--text-primary)] focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <X className="h-3 w-3" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
