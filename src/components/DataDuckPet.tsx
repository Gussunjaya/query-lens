'use client';

import * as React from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react';
import { ArrowDownToLine, ArrowUpToLine, EyeOff } from 'lucide-react';
import { getTranslations } from '@/lib/i18n';
import { useQueryLensStore } from '@/lib/store';

type PetMood = 'idle' | 'walking' | 'dragging' | 'dragging_pet' | 'thinking' | 'happy' | 'oops' | 'nap';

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
  const petMode = useQueryLensStore((s) => s.petMode);
  const setPetMode = useQueryLensStore((s) => s.setPetMode);

  const t = getTranslations(locale);
  const prefersReduced = useReducedMotion();

  const [blinking, setBlinking] = React.useState(false);
  const [bubbleText, setBubbleText] = React.useState<string | null>(null);
  const [showControls, setShowControls] = React.useState(false);
  const [showPetCount, setShowPetCount] = React.useState(false);
  const [petCount, setPetCount] = React.useState(0);
  const [tipIndex, setTipIndex] = React.useState(0);
  const [sparkleKey, setSparkleKey] = React.useState(0);
  const [eventMood, setEventMood] = React.useState<'happy' | 'oops' | null>(null);

  // Roaming state
  const [isWalking, setIsWalking] = React.useState(false);
  const [facing, setFacing] = React.useState<1 | -1>(1);
  const [isDraggingPet, setIsDraggingPet] = React.useState(false);
  const [isNapping, setIsNapping] = React.useState(false);
  const [walkTargetX, setWalkTargetX] = React.useState(40);
  const [walkDuration, setWalkDuration] = React.useState(3.2);
  const [maxX, setMaxX] = React.useState(800);

  const buttonRef = React.useRef<HTMLButtonElement | null>(null);
  const dismissTimerRef = React.useRef<number | null>(null);
  const lastActivityRef = React.useRef<number>(Date.now());
  const wasDraggedRef = React.useRef(false);

  const rawEyeX = useMotionValue(0);
  const rawEyeY = useMotionValue(0);
  const eyeX = useSpring(rawEyeX, { stiffness: 280, damping: 24 });
  const eyeY = useSpring(rawEyeY, { stiffness: 280, damping: 24 });

  // Measure safe horizontal bounds for floor patrol
  React.useEffect(() => {
    const updateBounds = () => {
      const safeRight = Math.max(120, window.innerWidth - 110);
      setMaxX(safeRight);
      setWalkTargetX((prev) => Math.min(prev, safeRight));
    };
    updateBounds();
    window.addEventListener('resize', updateBounds);
    return () => window.removeEventListener('resize', updateBounds);
  }, []);

  const wakeUp = React.useCallback(() => {
    lastActivityRef.current = Date.now();
    setIsNapping(false);
  }, []);

  // Autonomous floor patrol when in `roam` mode
  React.useEffect(() => {
    if (petMode !== 'roam' || prefersReduced || isDraggingPet || isDraggingFile || eventMood) {
      setIsWalking(false);
      return;
    }

    let stopWalkTimer: number | undefined;
    const patrolInterval = window.setInterval(() => {
      const idleMs = Date.now() - lastActivityRef.current;
      if (idleMs > 22_000 && aiActiveStatus === 'idle' && !isLoadingDataset) {
        setIsNapping(true);
        setIsWalking(false);
        return;
      }

      setWalkTargetX((currentX) => {
        const minSpan = 90;
        const maxSpan = Math.min(340, Math.max(minSpan, maxX * 0.45));
        const step = minSpan + Math.random() * (maxSpan - minSpan);
        const goRight =
          currentX < 140 ? true : currentX > maxX - 140 ? false : Math.random() > 0.48;
        const nextX = Math.max(24, Math.min(maxX, goRight ? currentX + step : currentX - step));
        const distance = Math.abs(nextX - currentX);

        if (distance > 12) {
          setFacing(nextX >= currentX ? 1 : -1);
          const duration = Math.max(1.6, Math.min(4.8, distance / 68));
          setWalkDuration(duration);
          setIsWalking(true);
          if (stopWalkTimer) window.clearTimeout(stopWalkTimer);
          stopWalkTimer = window.setTimeout(() => setIsWalking(false), duration * 1000);
        }
        return nextX;
      });
    }, 6200);

    return () => {
      window.clearInterval(patrolInterval);
      if (stopWalkTimer) window.clearTimeout(stopWalkTimer);
    };
  }, [petMode, prefersReduced, isDraggingPet, isDraggingFile, eventMood, aiActiveStatus, isLoadingDataset, maxX]);

  // Cursor-tracking pupils
  React.useEffect(() => {
    if (petMode === 'hidden' || prefersReduced || isNapping) {
      rawEyeX.set(0);
      rawEyeY.set(0);
      return;
    }

    const handlePointerMove = (event: PointerEvent) => {
      const el = buttonRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = event.clientX - cx;
      const dy = event.clientY - cy;
      const angle = Math.atan2(dy, dx);
      const dist = Math.min(1, Math.hypot(dx, dy) / 260);
      const dirX = petMode === 'roam' ? facing : 1;
      rawEyeX.set(Math.cos(angle) * 2.3 * dist * dirX);
      rawEyeY.set(Math.sin(angle) * 1.7 * dist);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, [petMode, prefersReduced, isNapping, facing, rawEyeX, rawEyeY]);

  // Subtle idle eye blink
  React.useEffect(() => {
    if (petMode === 'hidden' || prefersReduced || isNapping) return;
    let blinkTimeout: number | undefined;
    const interval = window.setInterval(() => {
      setBlinking(true);
      blinkTimeout = window.setTimeout(() => setBlinking(false), 140);
    }, 4400);
    return () => {
      window.clearInterval(interval);
      if (blinkTimeout) window.clearTimeout(blinkTimeout);
    };
  }, [petMode, prefersReduced, isNapping]);

  // React to app-wide pet events
  React.useEffect(() => {
    if (!petEvent) return;
    wakeUp();
    if (dismissTimerRef.current) window.clearTimeout(dismissTimerRef.current);

    setEventMood(petEvent.mood);
    setBubbleText(
      petEvent.text ?? (petEvent.mood === 'oops' ? t.pet.moodError : t.pet.moodReady),
    );
    setShowPetCount(false);
    setShowControls(false);
    if (petEvent.mood === 'happy') {
      setSparkleKey((k) => k + 1);
    }

    dismissTimerRef.current = window.setTimeout(() => {
      setEventMood(null);
      setBubbleText(null);
    }, 3600);

    return () => {
      if (dismissTimerRef.current) window.clearTimeout(dismissTimerRef.current);
    };
  }, [petEvent, t.pet.moodError, t.pet.moodReady, wakeUp]);

  // Wake immediately on real work
  React.useEffect(() => {
    if (isDraggingFile || isLoadingDataset || aiActiveStatus !== 'idle') {
      wakeUp();
    }
  }, [isDraggingFile, isLoadingDataset, aiActiveStatus, wakeUp]);

  const mood: PetMood = isDraggingPet
    ? 'dragging_pet'
    : isDraggingFile
      ? 'dragging'
      : isLoadingDataset || aiActiveStatus !== 'idle'
        ? 'thinking'
        : eventMood
          ? eventMood
          : isNapping
            ? 'nap'
            : isWalking && petMode === 'roam'
              ? 'walking'
              : 'idle';

  const activeBubble = isDraggingPet
    ? t.pet.dragBubble
    : isDraggingFile
      ? t.pet.moodDragging
      : isLoadingDataset
        ? t.pet.moodLoading
        : aiActiveStatus !== 'idle'
          ? t.pet.moodThinking
          : bubbleText ?? (isNapping ? t.pet.napBubble : null);

  const handlePetClick = () => {
    if (wasDraggedRef.current) {
      wasDraggedRef.current = false;
      return;
    }
    wakeUp();
    if (dismissTimerRef.current) window.clearTimeout(dismissTimerRef.current);

    const nextTip = t.pet.tips[tipIndex % t.pet.tips.length] ?? t.pet.moodReady;
    setTipIndex((i) => i + 1);
    setPetCount((c) => c + 1);
    setShowPetCount(true);
    setShowControls(true);
    setEventMood('happy');
    setBubbleText(nextTip);
    setSparkleKey((k) => k + 1);

    dismissTimerRef.current = window.setTimeout(() => {
      setEventMood(null);
      setBubbleText(null);
      setShowPetCount(false);
      setShowControls(false);
    }, 6500);
  };

  if (petMode === 'hidden') {
    return (
      <div className="no-print fixed bottom-3 left-3 z-40 hidden sm:block">
        <motion.button
          type="button"
          onClick={() => {
            wakeUp();
            setPetMode('roam');
          }}
          aria-label={t.pet.showAriaLabel}
          initial={prefersReduced ? false : { opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          whileHover={prefersReduced ? undefined : { y: -1 }}
          whileTap={prefersReduced ? undefined : { scale: 0.95 }}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] shadow-sm transition-[border-color] duration-150 hover:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
          <span translate="no">{t.pet.name}</span>
        </motion.button>
      </div>
    );
  }

  const bubbleElement = (
    <AnimatePresence mode="wait">
      {activeBubble ? (
        <motion.div
          key={activeBubble}
          role="status"
          aria-live="polite"
          initial={prefersReduced ? false : { opacity: 0, y: petMode === 'bar' ? -6 : 6, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={prefersReduced ? undefined : { opacity: 0, y: petMode === 'bar' ? -4 : 4, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          className="pointer-events-auto w-[228px] rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-[11px] leading-relaxed text-[var(--text-primary)] shadow-md"
        >
          <p>{activeBubble}</p>

          {(showPetCount && petCount > 0) || showControls ? (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-default)] pt-1.5 text-[10px] text-[var(--text-muted)]">
              <span className="font-mono-tabular">
                {t.pet.name} · {petCount} {t.pet.petCountLabel}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    wakeUp();
                    setPetMode(petMode === 'roam' ? 'bar' : 'roam');
                  }}
                  className="inline-flex cursor-pointer items-center gap-0.5 rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                >
                  {petMode === 'roam' ? (
                    <>
                      <ArrowUpToLine className="h-2.5 w-2.5" aria-hidden="true" />
                      <span>{t.pet.modeBar}</span>
                    </>
                  ) : (
                    <>
                      <ArrowDownToLine className="h-2.5 w-2.5" aria-hidden="true" />
                      <span>{t.pet.modeRoam}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPetMode('hidden');
                  }}
                  aria-label={t.pet.hideAriaLabel}
                  className="inline-flex cursor-pointer items-center rounded bg-[var(--bg-subtle)] p-0.5 text-[var(--text-muted)] hover:text-[var(--danger)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                >
                  <EyeOff className="h-2.5 w-2.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : null}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );

  // Shared vector duck SVG (full body for roam, peeking upper body for bar)
  const renderDuckBody = (peeking: boolean) => (
    <svg
      width={peeking ? 52 : 58}
      height={peeking ? 34 : 54}
      viewBox={peeking ? '0 0 56 36' : '0 0 60 56'}
      fill="none"
      aria-hidden="true"
      className="overflow-visible drop-shadow-[0_2px_4px_rgba(0,0,0,0.08)]"
    >
      {/* Floating sleepy Zs */}
      {mood === 'nap' && !prefersReduced ? (
        <g>
          <motion.text
            x="38"
            y="14"
            fontSize="9"
            fontWeight="700"
            fill="var(--text-muted)"
            initial={{ opacity: 0, y: 0 }}
            animate={{ opacity: [0, 0.9, 0], y: -12 }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut' }}
          >
            z
          </motion.text>
          <motion.text
            x="45"
            y="8"
            fontSize="7"
            fontWeight="700"
            fill="var(--text-muted)"
            initial={{ opacity: 0, y: 0 }}
            animate={{ opacity: [0, 0.75, 0], y: -14 }}
            transition={{ duration: 2.2, delay: 0.7, repeat: Infinity, ease: 'easeOut' }}
          >
            z
          </motion.text>
        </g>
      ) : null}

      {!peeking ? (
        <>
          {/* Soft ground contact shadow */}
          <ellipse cx="30" cy="51.5" rx="15" ry="3.2" fill="var(--text-primary)" opacity="0.1" />

          {/* Animated alternating feet */}
          <motion.path
            d="M22 46.5L19 50.5L26.5 50.5"
            stroke="#d97706"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            animate={
              prefersReduced
                ? undefined
                : mood === 'walking'
                  ? { y: [0, -3.5, 0], x: [-2, 2.5, -2] }
                  : mood === 'dragging_pet'
                    ? { y: [0, -2, 0] }
                    : { y: 0, x: 0 }
            }
            transition={{ duration: 0.34, repeat: mood === 'walking' || mood === 'dragging_pet' ? Infinity : 0 }}
          />
          <motion.path
            d="M35 46.5L32 50.5L39.5 50.5"
            stroke="#d97706"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            animate={
              prefersReduced
                ? undefined
                : mood === 'walking'
                  ? { y: [-3.5, 0, -3.5], x: [2.5, -2, 2.5] }
                  : mood === 'dragging_pet'
                    ? { y: [-2, 0, -2] }
                    : { y: 0, x: 0 }
            }
            transition={{ duration: 0.34, repeat: mood === 'walking' || mood === 'dragging_pet' ? Infinity : 0 }}
          />

          {/* Duck tail feather */}
          <path
            d="M12.5 34.5L7.5 31C9.5 35.5 11.5 39 16 40"
            fill="var(--bg-surface)"
            stroke="var(--text-primary)"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Torso */}
          <motion.g
            style={{ transformOrigin: '30px 38px' }}
            animate={
              prefersReduced
                ? undefined
                : mood === 'nap'
                  ? { scaleY: 0.88, y: 4 }
                  : mood === 'walking'
                    ? { rotate: [-3.2, 3.2, -3.2], y: [0, -1.8, 0] }
                    : { scaleY: 1, y: 0, rotate: 0 }
            }
            transition={{
              duration: mood === 'walking' ? 0.36 : 0.3,
              repeat: mood === 'walking' ? Infinity : 0,
            }}
          >
            <ellipse
              cx="29"
              cy="37"
              rx="16"
              ry="11.5"
              fill="var(--bg-surface)"
              stroke="var(--text-primary)"
              strokeWidth="1.9"
            />
            {/* Emerald scarf/collar accent */}
            <path
              d="M20 27.5C24.5 30.8 34.5 30.8 38.8 27"
              stroke="var(--accent)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            {/* Wing */}
            <motion.path
              d="M20 35.5C24 34 29 36.2 28.5 39.8C27.9 43 22 43.2 19.5 39.5"
              fill="var(--accent-soft)"
              stroke="var(--accent)"
              strokeWidth="1.6"
              strokeLinecap="round"
              style={{ transformOrigin: '27px 36px' }}
              animate={
                prefersReduced
                  ? undefined
                  : mood === 'happy' || mood === 'dragging_pet'
                    ? { rotate: [0, -28, 12, -24, 0] }
                    : { rotate: 0 }
              }
              transition={{
                duration: mood === 'dragging_pet' ? 0.3 : 0.55,
                repeat: mood === 'dragging_pet' ? Infinity : 0,
              }}
            />

            {/* Head */}
            <g transform="translate(3, -1)">
              <path
                d="M25.5 11C26.5 7.2 29.2 7.2 29.8 10.2C31.2 8.2 33.4 9.5 32 12"
                stroke="var(--accent)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <ellipse
                cx="30"
                cy="20.5"
                rx="12.5"
                ry="11"
                fill="var(--bg-surface)"
                stroke="var(--text-primary)"
                strokeWidth="1.9"
              />

              {/* Eyes */}
              {blinking || mood === 'nap' ? (
                <>
                  <path d="M25 18.8C26.2 20 27.8 20 29 18.8" stroke="var(--text-primary)" strokeWidth="1.8" strokeLinecap="round" />
                  <path d="M33 18.8C34.2 20 35.8 20 37 18.8" stroke="var(--text-primary)" strokeWidth="1.8" strokeLinecap="round" />
                </>
              ) : (
                <>
                  <circle cx="27" cy="18.6" r={mood === 'dragging' || mood === 'dragging_pet' ? 2.5 : 2.1} fill="var(--bg-subtle)" />
                  <circle cx="35" cy="18.6" r={mood === 'dragging' || mood === 'dragging_pet' ? 2.5 : 2.1} fill="var(--bg-subtle)" />
                  <motion.circle cx="27" cy="18.6" r="1.45" fill="var(--text-primary)" style={prefersReduced ? undefined : { x: eyeX, y: eyeY }} />
                  <motion.circle cx="35" cy="18.6" r="1.45" fill="var(--text-primary)" style={prefersReduced ? undefined : { x: eyeX, y: eyeY }} />
                  <circle cx="27.5" cy="17.9" r="0.5" fill="var(--bg-surface)" />
                  <circle cx="35.5" cy="17.9" r="0.5" fill="var(--bg-surface)" />
                </>
              )}

              {/* Analyst glasses when thinking */}
              {mood === 'thinking' ? (
                <g>
                  <rect x="23.2" y="15.4" width="7.2" height="6" rx="2" stroke="var(--accent)" strokeWidth="1.4" fill="var(--accent-soft)" fillOpacity="0.35" />
                  <rect x="31.6" y="15.4" width="7.2" height="6" rx="2" stroke="var(--accent)" strokeWidth="1.4" fill="var(--accent-soft)" fillOpacity="0.35" />
                  <line x1="30.4" y1="18.4" x2="31.6" y2="18.4" stroke="var(--accent)" strokeWidth="1.4" />
                </g>
              ) : null}

              {/* Beak */}
              <path
                d="M32 23.2C32 21.6 34.4 20.9 37.5 21.1C40.4 21.3 42.3 22.3 42.1 23.7C41.9 25.4 39.2 26.2 35.8 25.9C33.2 25.7 32 24.7 32 23.2Z"
                fill="#f59e0b"
                stroke="var(--text-primary)"
                strokeWidth="1.4"
              />
            </g>
          </motion.g>
        </>
      ) : (
        /* Topbar Peek Duck */
        <g transform="translate(0, -1)">
          {/* Head peeking down over header edge */}
          <ellipse
            cx="28"
            cy="15"
            rx="15"
            ry="13"
            fill="var(--bg-surface)"
            stroke="var(--text-primary)"
            strokeWidth="1.9"
          />
          <path
            d="M23 5.2C24 2.2 26.5 2.4 27.2 4.8C28.8 3.2 30.8 4.4 29.6 6.8"
            stroke="var(--accent)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Paws gripping top edge */}
          <ellipse cx="14" cy="4.5" rx="4.2" ry="3" fill="#f59e0b" stroke="var(--text-primary)" strokeWidth="1.4" />
          <ellipse cx="42" cy="4.5" rx="4.2" ry="3" fill="#f59e0b" stroke="var(--text-primary)" strokeWidth="1.4" />

          {blinking || mood === 'nap' ? (
            <>
              <path d="M20.5 14C21.8 15.2 23.4 15.2 24.6 14" stroke="var(--text-primary)" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M31.4 14C32.6 15.2 34.2 15.2 35.5 14" stroke="var(--text-primary)" strokeWidth="1.8" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="22.5" cy="14" r="2.3" fill="var(--bg-subtle)" />
              <circle cx="33.5" cy="14" r="2.3" fill="var(--bg-subtle)" />
              <motion.circle cx="22.5" cy="14" r="1.5" fill="var(--text-primary)" style={prefersReduced ? undefined : { x: eyeX, y: eyeY }} />
              <motion.circle cx="33.5" cy="14" r="1.5" fill="var(--text-primary)" style={prefersReduced ? undefined : { x: eyeX, y: eyeY }} />
              <circle cx="23.1" cy="13.2" r="0.55" fill="var(--bg-surface)" />
              <circle cx="34.1" cy="13.2" r="0.55" fill="var(--bg-surface)" />
            </>
          )}

          {mood === 'thinking' ? (
            <g>
              <rect x="18" y="10.4" width="8.5" height="6.8" rx="2" stroke="var(--accent)" strokeWidth="1.4" fill="var(--accent-soft)" fillOpacity="0.35" />
              <rect x="29.5" y="10.4" width="8.5" height="6.8" rx="2" stroke="var(--accent)" strokeWidth="1.4" fill="var(--accent-soft)" fillOpacity="0.35" />
              <line x1="26.5" y1="13.8" x2="29.5" y2="13.8" stroke="var(--accent)" strokeWidth="1.4" />
            </g>
          ) : null}

          {/* Beak */}
          <path
            d="M22.5 19.6C22.5 17.8 25 17 28 17C31 17 33.5 17.8 33.5 19.6C33.5 21.8 31 23.2 28 23.2C25 23.2 22.5 21.8 22.5 19.6Z"
            fill="#f59e0b"
            stroke="var(--text-primary)"
            strokeWidth="1.4"
          />
          <path d="M24.6 20.2C26 21 30 21 31.4 20.2" stroke="var(--text-primary)" strokeWidth="1.1" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );

  // Mode 2: Peeking from the bottom edge of the sticky Topbar
  if (petMode === 'bar') {
    return (
      <div className="no-print pointer-events-none fixed top-[52px] left-[190px] z-40 hidden flex-col items-start gap-1.5 sm:flex md:left-[260px]">
        <motion.button
          ref={buttonRef}
          type="button"
          onClick={handlePetClick}
          aria-label={t.pet.petAriaLabel}
          initial={prefersReduced ? false : { y: -22, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          whileHover={prefersReduced ? undefined : { y: 3 }}
          whileTap={prefersReduced ? undefined : { scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 420, damping: 26 }}
          className="pointer-events-auto cursor-pointer rounded-b-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          {renderDuckBody(true)}
        </motion.button>
        {bubbleElement}
      </div>
    );
  }

  // Mode 1: Autonomous floor patrol along the bottom baseline
  return (
    <div className="no-print pointer-events-none fixed inset-x-0 bottom-0 z-40 hidden h-0 sm:block">
      <motion.div
        animate={{ x: walkTargetX }}
        transition={
          prefersReduced
            ? { duration: 0 }
            : { duration: walkDuration, ease: 'easeInOut' }
        }
        className="pointer-events-none absolute bottom-2 left-0 flex flex-col items-start gap-1.5"
      >
        {bubbleElement}

        <motion.div
          drag={prefersReduced ? false : 'x'}
          dragMomentum={false}
          dragElastic={0.12}
          onDragStart={() => {
            wasDraggedRef.current = true;
            setIsDraggingPet(true);
            wakeUp();
          }}
          onDragEnd={() => {
            setIsDraggingPet(false);
            window.setTimeout(() => {
              wasDraggedRef.current = false;
            }, 80);
          }}
          className="pointer-events-auto relative"
        >
          {/* Vector sparkle burst */}
          <AnimatePresence>
            {!prefersReduced && sparkleKey > 0 ? (
              <div
                key={sparkleKey}
                className="pointer-events-none absolute top-1 left-7 h-0 w-0"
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
            ref={buttonRef}
            type="button"
            onClick={handlePetClick}
            aria-label={t.pet.petAriaLabel}
            whileHover={prefersReduced ? undefined : { y: -3 }}
            whileTap={prefersReduced ? undefined : { scale: 0.92 }}
            animate={
              prefersReduced
                ? undefined
                : mood === 'happy'
                  ? { y: [0, -10, 0] }
                  : mood === 'oops'
                    ? { rotate: [0, -6, 6, -3, 0] }
                    : mood === 'dragging'
                      ? { y: -4, scale: 1.08 }
                      : { y: 0, rotate: 0, scale: 1 }
            }
            transition={{ duration: 0.38, ease: 'easeOut' }}
            className="cursor-grab rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] active:cursor-grabbing"
          >
            <div style={{ transform: `scaleX(${facing})`, transition: 'transform 180ms ease' }}>
              {renderDuckBody(false)}
            </div>
          </motion.button>
        </motion.div>
      </motion.div>
    </div>
  );
}
