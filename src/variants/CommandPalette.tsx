import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Search, CornerDownLeft } from 'lucide-react';
import type { Employee, Tab } from '@/types';
import { useLang, rigLabel, StringKey } from '@/i18n';

export interface PaletteItem { id: Tab; key: StringKey; icon: React.ReactNode }

/** Arabic-aware normalisation so search ignores diacritics and common letter variants. */
function norm(s: string) {
  return s
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim();
}

const LAHEEB = ['ساحة اللهيب', 'الهيب', 'laheeb', 'LAHEEB', 'لهيب'];
function rigKey(r?: string) { const x = (r || '').trim(); return !x ? 'UNASSIGNED' : LAHEEB.includes(x) ? 'LAHEEB' : x; }

type Row =
  | { kind: 'page'; id: string; label: string; icon: React.ReactNode; tab: Tab }
  | { kind: 'emp'; id: string; label: string; sub: string; emp: Employee };

export default function CommandPalette({
  open, onClose, pages, employees, onGo, onPickEmployee,
}: {
  open: boolean;
  onClose: () => void;
  pages: PaletteItem[];
  employees: Employee[];
  onGo: (tab: Tab) => void;
  onPickEmployee: (e: Employee) => void;
}) {
  const { t } = useLang();
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) { setQ(''); setIdx(0); window.setTimeout(() => inputRef.current?.focus(), 10); }
  }, [open]);

  const rows = useMemo<Row[]>(() => {
    const nq = norm(q);
    const pg: Row[] = pages
      .filter((p) => !nq || norm(t(p.key)).includes(nq))
      .map((p) => ({ kind: 'page', id: 'p-' + p.id, label: t(p.key), icon: p.icon, tab: p.id }));
    let em: Row[] = [];
    if (nq) {
      em = employees
        .filter((e) => norm(e.name).includes(nq) || e.employee_number.includes(nq))
        .slice(0, 8)
        .map((e) => ({ kind: 'emp', id: 'e-' + e.id, label: e.name, sub: `${e.employee_number} · ${rigLabel(rigKey(e.rig), t)}`, emp: e }));
    }
    return [...pg, ...em];
  }, [q, pages, employees, t]);

  useEffect(() => { setIdx(0); }, [q]);
  useEffect(() => {
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [idx, rows]);

  if (!open || typeof document === 'undefined') return null;

  const choose = (r: Row | undefined) => {
    if (!r) return;
    onClose();
    if (r.kind === 'page') onGo(r.tab); else onPickEmployee(r.emp);
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); onClose(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setIdx((i) => Math.min(i + 1, rows.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setIdx((i) => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(rows[idx]); }
  };

  const pageRows = rows.filter((r) => r.kind === 'page');
  const empRows = rows.filter((r) => r.kind === 'emp');
  const renderRow = (r: Row) => {
    const i = rows.indexOf(r);
    return (
      <button
        key={r.id} type="button" role="option" id={'pal-' + r.id}
        aria-selected={i === idx} data-active={i === idx}
        className="c-pal-row"
        onMouseMove={() => setIdx(i)}
        onClick={() => choose(r)}
      >
        {r.kind === 'page' ? <span className="c-pal-ico">{r.icon}</span> : <span className="c-pal-ico c-pal-av">{r.label.slice(0, 1)}</span>}
        <span className="min-w-0 flex-1 text-start">
          <span className="block truncate">{r.label}</span>
          {r.kind === 'emp' && <span className="block truncate c-pal-sub">{r.sub}</span>}
        </span>
        {i === idx && <CornerDownLeft size={14} className="c-pal-enter rtl:-scale-x-100" />}
      </button>
    );
  };

  return createPortal(
    <div className="c-pal-back" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="c-pal" role="dialog" aria-modal="true" aria-label={t('ui.search')} onKeyDown={onKey}>
        <div className="c-pal-input">
          <Search size={18} />
          <input
            ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)}
            placeholder={t('ui.palettePlaceholder')}
            role="combobox" aria-expanded="true" aria-controls="pal-list"
            aria-activedescendant={rows[idx] ? 'pal-' + rows[idx].id : undefined}
            autoComplete="off" spellCheck={false}
          />
          <kbd className="c-kbd">Esc</kbd>
        </div>
        <div className="c-pal-list" id="pal-list" role="listbox" ref={listRef}>
          {rows.length === 0 && <div className="c-pal-empty">{t('ui.noResults')}</div>}
          {pageRows.length > 0 && <div className="c-pal-group">{t('ui.pages')}</div>}
          {pageRows.map(renderRow)}
          {empRows.length > 0 && <div className="c-pal-group">{t('ui.employees')}</div>}
          {empRows.map(renderRow)}
        </div>
        <div className="c-pal-foot"><span>{t('ui.hintNav')}</span><span>{t('ui.hintOpen')}</span><span>{t('ui.hintClose')}</span></div>
      </div>
    </div>,
    document.body,
  );
}
