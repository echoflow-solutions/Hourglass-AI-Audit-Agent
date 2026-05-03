'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Loader2,
  MoreVertical,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface AuditMenuProps {
  auditId: string;
  currentName: string;
  /**
   * What to do after a delete. Defaults to refreshing the current route. Pass
   * a function to redirect (e.g. on the dashboard, redirect to /audits).
   */
  onDeleted?: () => void;
  /** Optional class on the trigger button. */
  className?: string;
  /** Render style for the trigger. `card` is small, `solid` is bigger. */
  variant?: 'card' | 'solid';
  /**
   * Stop click events from bubbling to a parent <Link>. Used inside
   * AuditListCard which wraps the entire card in a Link.
   */
  stopPropagation?: boolean;
}

type DialogMode = null | 'rename' | 'delete';

export function AuditMenu({
  auditId,
  currentName,
  onDeleted,
  className,
  variant = 'card',
  stopPropagation = false,
}: AuditMenuProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [dialog, setDialog] = useState<DialogMode>(null);
  const [renameValue, setRenameValue] = useState(currentName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const wrapperRef = useRef<HTMLDivElement | null>(null);

  // Reset rename input when the audit name prop changes (e.g. on refresh).
  useEffect(() => {
    setRenameValue(currentName);
  }, [currentName]);

  // Close dropdown on outside click.
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  // Close dialog/dropdown on Escape.
  useEffect(() => {
    if (!open && dialog === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (dialog) setDialog(null);
        else setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, dialog]);

  const stopIfNeeded = useCallback(
    (e: React.MouseEvent | React.KeyboardEvent) => {
      if (stopPropagation) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    [stopPropagation]
  );

  const handleRenameSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const next = renameValue.trim();
      if (!next || next === currentName.trim()) {
        setDialog(null);
        return;
      }
      setBusy(true);
      setError(null);
      try {
        const res = await fetch(`/api/audit/${auditId}`, {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ company_name: next }),
        });
        if (!res.ok) {
          const txt = await res.text().catch(() => '');
          throw new Error(`PATCH failed (${res.status}) ${txt}`);
        }
        setDialog(null);
        setOpen(false);
        router.refresh();
      } catch (err) {
        console.error(err);
        setError("Couldn't rename this audit. Please try again.");
      } finally {
        setBusy(false);
      }
    },
    [auditId, renameValue, currentName, router]
  );

  const handleDelete = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/audit/${auditId}`, { method: 'DELETE' });
      if (!res.ok) {
        const txt = await res.text().catch(() => '');
        throw new Error(`DELETE failed (${res.status}) ${txt}`);
      }
      setDialog(null);
      setOpen(false);
      if (onDeleted) onDeleted();
      else router.refresh();
    } catch (err) {
      console.error(err);
      setError("Couldn't delete this audit. Please try again.");
    } finally {
      setBusy(false);
    }
  }, [auditId, onDeleted, router]);

  const triggerStyles =
    variant === 'solid'
      ? 'inline-flex items-center justify-center rounded-pill border border-hourglass-border bg-white px-3 py-2 text-hourglass-body hover:border-hourglass-black/25 hover:text-hourglass-black'
      : 'inline-flex h-8 w-8 items-center justify-center rounded-full text-hourglass-muted hover:bg-hourglass-bg hover:text-hourglass-black';

  return (
    <div
      ref={wrapperRef}
      className={cn('relative', className)}
      onClick={(e) => {
        if (stopPropagation) e.stopPropagation();
      }}
    >
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Audit actions"
        onClick={(e) => {
          stopIfNeeded(e);
          setOpen((v) => !v);
        }}
        className={cn(
          'transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hourglass-green/40 focus-visible:ring-offset-2 focus-visible:ring-offset-white',
          triggerStyles
        )}
      >
        <MoreVertical className="h-4 w-4" strokeWidth={2.2} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-30 mt-2 w-[200px] overflow-hidden rounded-card border border-hourglass-border bg-white shadow-card-hover animate-fade-in"
        >
          <MenuItem
            icon={<Pencil className="h-3.5 w-3.5" strokeWidth={2.1} />}
            label="Rename audit"
            onClick={(e) => {
              stopIfNeeded(e);
              setRenameValue(currentName);
              setDialog('rename');
              setOpen(false);
            }}
          />
          <div className="h-px bg-hourglass-border-soft" />
          <MenuItem
            icon={<Trash2 className="h-3.5 w-3.5" strokeWidth={2.1} />}
            label="Delete audit"
            destructive
            onClick={(e) => {
              stopIfNeeded(e);
              setDialog('delete');
              setOpen(false);
            }}
          />
        </div>
      )}

      {/* Rename dialog */}
      {dialog === 'rename' && (
        <DialogShell onClose={() => !busy && setDialog(null)} title="Rename audit">
          <form onSubmit={handleRenameSubmit} className="space-y-4">
            <label className="block">
              <span className="text-[12px] uppercase tracking-wider text-hourglass-muted">
                Company name
              </span>
              <input
                type="text"
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                disabled={busy}
                autoFocus
                maxLength={200}
                className="mt-1.5 block w-full rounded-lg border border-hourglass-border bg-white px-3 py-2.5 text-[14px] text-hourglass-black focus:border-hourglass-green/60 focus:outline-none focus:ring-2 focus:ring-hourglass-green/15"
              />
            </label>
            {error && (
              <p className="rounded-md border border-red-100 bg-red-50 px-3 py-2 text-[12.5px] text-red-700">
                {error}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDialog(null)}
                disabled={busy}
                className="rounded-pill border border-hourglass-border bg-white px-4 py-2 text-[12.5px] font-medium text-hourglass-black hover:border-hourglass-black/25 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy || !renameValue.trim()}
                className="inline-flex items-center gap-1.5 rounded-pill bg-hourglass-green px-4 py-2 text-[12.5px] font-medium text-white shadow-green-glow hover:bg-hourglass-green-hover disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {busy && <Loader2 className="h-3 w-3 animate-spin" strokeWidth={2.4} />}
                Save changes
              </button>
            </div>
          </form>
        </DialogShell>
      )}

      {/* Delete confirm dialog */}
      {dialog === 'delete' && (
        <DialogShell
          onClose={() => !busy && setDialog(null)}
          title="Delete this audit?"
          tone="danger"
        >
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-lg border border-red-100 bg-red-50 px-4 py-3">
              <AlertTriangle
                className="h-4 w-4 flex-shrink-0 mt-0.5 text-red-700"
                strokeWidth={2.2}
              />
              <p className="text-[13px] leading-relaxed text-red-800">
                This permanently deletes the audit and all its data — interviews,
                workflows, and the report. This cannot be undone.
              </p>
            </div>
            <p className="text-[13px] text-hourglass-body">
              Audit name:{' '}
              <span className="font-medium text-hourglass-black">{currentName}</span>
            </p>
            {error && (
              <p className="rounded-md border border-red-100 bg-red-50 px-3 py-2 text-[12.5px] text-red-700">
                {error}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDialog(null)}
                disabled={busy}
                className="rounded-pill border border-hourglass-border bg-white px-4 py-2 text-[12.5px] font-medium text-hourglass-black hover:border-hourglass-black/25 disabled:opacity-50"
              >
                Keep audit
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-pill bg-red-600 px-4 py-2 text-[12.5px] font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {busy && <Loader2 className="h-3 w-3 animate-spin" strokeWidth={2.4} />}
                Delete forever
              </button>
            </div>
          </div>
        </DialogShell>
      )}
    </div>
  );
}

function MenuItem({
  icon,
  label,
  onClick,
  destructive = false,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: (e: React.MouseEvent) => void;
  destructive?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      role="menuitem"
      className={cn(
        'flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left transition-colors duration-150',
        destructive
          ? 'text-red-700 hover:bg-red-50'
          : 'text-hourglass-black hover:bg-hourglass-bg'
      )}
    >
      <span
        className={cn(
          'inline-flex h-6 w-6 items-center justify-center rounded-md',
          destructive
            ? 'bg-red-50 text-red-600'
            : 'bg-hourglass-green-light text-hourglass-green'
        )}
      >
        {icon}
      </span>
      <span className="text-[13px] font-medium">{label}</span>
    </button>
  );
}

function DialogShell({
  title,
  tone = 'default',
  onClose,
  children,
}: {
  title: string;
  tone?: 'default' | 'danger';
  onClose: () => void;
  children: React.ReactNode;
}) {
  const overlayRef = useRef<HTMLDivElement | null>(null);

  // Lock body scroll while open.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  return (
    <div
      ref={overlayRef}
      role="presentation"
      onClick={(e) => {
        if (e.target === overlayRef.current) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-hourglass-black/45 backdrop-blur-[2px] p-4 animate-fade-in"
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-card border border-hourglass-border bg-white shadow-card-hover animate-slide-up"
      >
        <header className="flex items-start justify-between gap-3 border-b border-hourglass-border-soft px-5 py-4">
          <h3
            className={cn(
              'font-serif text-[18px] leading-tight',
              tone === 'danger' ? 'text-red-700' : 'text-hourglass-black'
            )}
          >
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-hourglass-muted hover:bg-hourglass-bg hover:text-hourglass-black"
          >
            <X className="h-4 w-4" strokeWidth={2.2} />
          </button>
        </header>
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  );
}
