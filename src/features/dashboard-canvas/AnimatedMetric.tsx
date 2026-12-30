'use client';

import * as React from 'react';
import { animate, useReducedMotion } from 'motion/react';
import type { Locale } from '@/lib/i18n/types';
import { formatMetricValue } from '@/lib/utils';

export interface AnimatedMetricProps {
  value: number;
  locale: Locale;
  currencyHint?: 'IDR' | 'USD' | null;
  isPercentage?: boolean;
  isRating?: boolean;
}

export function AnimatedMetric({
  value,
  locale,
  currencyHint,
  isPercentage,
  isRating,
}: AnimatedMetricProps) {
  const prefersReduced = useReducedMotion();
  const [displayValue, setDisplayValue] = React.useState(prefersReduced ? value : 0);
  const prevRef = React.useRef(prefersReduced ? value : 0);

  React.useEffect(() => {
    if (prefersReduced || !Number.isFinite(value)) {
      prevRef.current = value;
      setDisplayValue(value);
      return;
    }

    const from = prevRef.current;
    const controls = animate(from, value, {
      duration: 0.48,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        setDisplayValue(latest);
      },
      onComplete: () => {
        prevRef.current = value;
        setDisplayValue(value);
      },
    });

    return () => {
      controls.stop();
    };
  }, [value, prefersReduced]);

  return (
    <>
      {formatMetricValue(displayValue, locale, {
        currencyHint,
        isPercentage,
        isRating,
      })}
    </>
  );
}
