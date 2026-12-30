'use client';

import {
  ArrowLeftRight,
  KeyRound,
  Moon,
  PanelRightClose,
  PanelRightOpen,
  Printer,
  Sun,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { LocaleToggle } from '@/components/LocaleToggle';
import { Button } from '@/components/ui/button';
import { DataQualityBadge } from '@/features/dataset-engine/components/DataQualityBadge';
import type { DatasetSession } from '@/features/dataset-engine/types';
import { BRAND } from '@/lib/brand';
import { getTranslations, type Locale } from '@/lib/i18n';
import { useQueryLensStore, type ThemeMode } from '@/lib/store';
import { cn } from '@/lib/utils';

export interface TopbarProps {
  session: DatasetSession;
  locale: Locale;
  theme: ThemeMode;
  hasByokKey: boolean;
  isAiPanelOpen: boolean;
  onOpenSchema: () => void;
  onSwitchDataset: () => void;
  onPrintPdf: () => void;
  onOpenByok: () => void;
  onToggleLocale: (locale: Locale) => void;
  onToggleTheme: () => void;
  onToggleAiPanel: () => void;
}

export function Topbar({
  session,
  locale,
  theme,
  hasByokKey,
  isAiPanelOpen,
  onOpenSchema,
  onSwitchDataset,
  onPrintPdf,
  onOpenByok,
  onToggleLocale,
  onToggleTheme,
  onToggleAiPanel,
}: TopbarProps) {
  const t = getTranslations(locale);
  const petMode = useQueryLensStore((s) => s.petMode);
  const setPetMode = useQueryLensStore((s) => s.setPetMode);

  const cyclePetMode = () => {
    setPetMode(petMode === 'roam' ? 'bar' : petMode === 'bar' ? 'hidden' : 'roam');
  };

  return (
    <header className="no-print sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[var(--border-default)] bg-[var(--bg-surface)] px-3 sm:px-4">
      <div className="flex min-w-0 items-center gap-2.5">
        <BrandLogo size={24} className="shrink-0" />
        <span className="hidden text-sm font-semibold tracking-[-0.02em] sm:inline" translate="no">
          {BRAND.name}
        </span>
        <span className="hidden text-[var(--border-strong)] sm:inline" aria-hidden="true">
          /
        </span>
        <span
          className="max-w-[140px] truncate text-xs font-medium text-[var(--text-primary)] sm:max-w-[200px] sm:text-sm"
          translate="no"
        >
          {session.fileName}
        </span>
        <DataQualityBadge session={session} locale={locale} onClick={onOpenSchema} />
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <Button variant="outline" size="sm" onClick={onSwitchDataset}>
          <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden xl:inline">{t.topbar.switchDataset}</span>
        </Button>

        <Button variant="outline" size="sm" onClick={onPrintPdf}>
          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden md:inline">{t.topbar.exportPdf}</span>
        </Button>

        <Button
          variant={hasByokKey ? 'secondary' : 'outline'}
          size="sm"
          onClick={onOpenByok}
          className={cn(
            hasByokKey &&
              'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent-text)]',
          )}
        >
          <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden lg:inline">
            {hasByokKey ? t.topbar.apiKeyActive : t.topbar.apiKey}
          </span>
        </Button>

        <LocaleToggle locale={locale} onChange={onToggleLocale} />

        <Button
          variant="outline"
          size="sm"
          onClick={cyclePetMode}
          aria-label={
            petMode === 'hidden'
              ? t.pet.showAriaLabel
              : petMode === 'roam'
                ? t.pet.modeBar
                : t.pet.hideAriaLabel
          }
          title={`${t.pet.name}: ${petMode === 'roam' ? t.pet.modeRoam : petMode === 'bar' ? t.pet.modeBar : t.pet.modeHide}`}
          className={cn(
            'hidden h-8 px-2.5 text-[11px] sm:inline-flex',
            petMode !== 'hidden' && 'border-[var(--accent)]/30 text-[var(--accent-text)]',
          )}
        >
          <span
            className={cn(
              'h-2 w-2 rounded-full',
              petMode === 'hidden' ? 'bg-[var(--text-muted)]' : 'bg-[var(--accent)]',
            )}
            aria-hidden="true"
          />
          <span translate="no">{t.pet.name}</span>
        </Button>

        <Button
          variant="outline"
          size="icon"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? t.common.switchThemeLight : t.common.switchThemeDark}
          className="h-8 w-8"
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Moon className="h-4 w-4" aria-hidden="true" />
          )}
        </Button>

        <Button
          variant="outline"
          size="icon"
          onClick={onToggleAiPanel}
          aria-label={t.topbar.toggleAiPanel}
          className="hidden h-8 w-8 lg:inline-flex"
        >
          {isAiPanelOpen ? (
            <PanelRightClose className="h-4 w-4" aria-hidden="true" />
          ) : (
            <PanelRightOpen className="h-4 w-4" aria-hidden="true" />
          )}
        </Button>
      </div>
    </header>
  );
}
