'use client';

import * as React from 'react';
import { KeyRound, ShieldCheck, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { getTranslations, type Locale } from '@/lib/i18n';
import type { ByokReason } from '@/lib/store';
import { clearByokKey, readByokKey, saveByokKey } from './byok-storage';

export interface ByokModalProps {
  open: boolean;
  reason: ByokReason;
  locale: Locale;
  hasByokKey: boolean;
  onClose: () => void;
  onKeyChanged: (hasKey: boolean) => void;
}

export function ByokModal({
  open,
  reason,
  locale,
  hasByokKey,
  onClose,
  onKeyChanged,
}: ByokModalProps) {
  const t = getTranslations(locale);
  const [value, setValue] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const inputId = React.useId();

  React.useEffect(() => {
    if (open) {
      setValue(readByokKey() ?? '');
      setError(null);
    }
  }, [open]);

  const title =
    reason === 'rate_limited'
      ? t.byok.limitReachedTitle
      : reason === 'missing_key'
        ? t.byok.missingKeyTitle
        : t.byok.title;

  const description =
    reason === 'rate_limited'
      ? t.byok.limitReachedDesc
      : reason === 'missing_key'
        ? t.byok.missingKeyDesc
        : t.byok.subtitle;

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = value.trim();
    if (trimmed.length < 10) {
      setError(t.ai.genericError);
      return;
    }
    saveByokKey(trimmed);
    onKeyChanged(true);
    onClose();
  };

  const handleClear = () => {
    clearByokKey();
    setValue('');
    onKeyChanged(false);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      closeLabel={t.common.close}
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSave} className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor={inputId}
            className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)]"
          >
            <KeyRound className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            <span>{t.byok.label}</span>
          </label>
          <Input
            id={inputId}
            name="gemini-api-key"
            type="password"
            autoComplete="off"
            spellCheck={false}
            placeholder={t.byok.placeholder}
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              setError(null);
            }}
            className="font-mono-tabular"
          />
          {error ? (
            <p role="alert" className="text-xs text-[var(--danger)]">
              {error}
            </p>
          ) : null}
        </div>

        <div className="flex items-start gap-2 rounded-lg border border-[var(--accent)]/25 bg-[var(--accent-soft)] p-3 text-xs leading-relaxed text-[var(--accent-text)]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{t.byok.privacyNote}</p>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          {hasByokKey ? (
            <Button type="button" variant="danger" size="sm" onClick={handleClear}>
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.byok.clear}</span>
            </Button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              {t.common.cancel}
            </Button>
            <Button type="submit" variant="primary" size="sm">
              {t.byok.save}
            </Button>
          </div>
        </div>
      </form>
    </Dialog>
  );
}
