/**
 * ui.tsx — 화면 전반에서 쓰는 작은 부품들 (칩 · 필드 · 접이식 스텝 카드).
 */
import type { ReactNode } from 'react';

export function Chip({
  active,
  children,
  onClick,
  title,
  tone = 'default',
}: {
  active?: boolean;
  children: ReactNode;
  onClick?: () => void;
  title?: string;
  tone?: 'default' | 'gold' | 'plum';
}) {
  return (
    <button
      type="button"
      className={`chip${active ? ' is-active' : ''}${tone === 'gold' ? ' chip--gold' : ''}${tone === 'plum' ? ' chip--plum' : ''}`}
      onClick={onClick}
      title={title}
      aria-pressed={active}
    >
      {children}
    </button>
  );
}

export function Field({
  label,
  hint,
  children,
  htmlFor,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className="field">
      <div className="field__head">
        <label className="field__label" htmlFor={htmlFor}>
          {label}
        </label>
        {hint ? <span className="field__hint">{hint}</span> : null}
      </div>
      {children}
    </div>
  );
}

export function StepCard({
  index,
  title,
  subtitle,
  open,
  summary,
  onToggle,
  children,
  optional,
}: {
  index: string;
  title: string;
  subtitle?: string;
  open: boolean;
  summary?: string;
  onToggle: () => void;
  children: ReactNode;
  optional?: boolean;
}) {
  return (
    <section className={`step${open ? ' is-open' : ''}`}>
      <button type="button" className="step__head" onClick={onToggle} aria-expanded={open}>
        <span className="step__index">{index}</span>
        <span className="step__titles">
          <span className="step__title">
            {title}
            {optional ? <em className="step__optional">선택</em> : null}
          </span>
          {subtitle ? <span className="step__subtitle">{subtitle}</span> : null}
        </span>
        <span className="step__summary">{!open ? summary : ''}</span>
        <span className={`step__chevron${open ? ' is-open' : ''}`} aria-hidden="true">
          ⌄
        </span>
      </button>
      {open ? <div className="step__body">{children}</div> : null}
    </section>
  );
}

export function Pill({ children, tone = 'ink' }: { children: ReactNode; tone?: 'ink' | 'gold' | 'muted' }) {
  return <span className={`pill pill--${tone}`}>{children}</span>;
}

export function Tag({ children }: { children: ReactNode }) {
  return <span className="tag">{children}</span>;
}

export function Spinner({ label }: { label?: string }) {
  return (
    <span className="spinner" role="status">
      <span className="spinner__dot" />
      {label ? <span className="spinner__label">{label}</span> : null}
    </span>
  );
}
