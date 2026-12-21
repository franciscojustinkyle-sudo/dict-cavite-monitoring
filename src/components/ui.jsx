import { statusKey } from '../lib/format.js'

export function PageHeader({ title, subtitle, children }) {
    return (
        <header className="page-head">
            <div>
                <h1>{title}</h1>
                {subtitle && <p>{subtitle}</p>}
            </div>
            {children && <div className="page-head__actions">{children}</div>}
        </header>
    )
}

export function StatusBadge({ status }) {
    return <span className={`badge badge--${statusKey(status)}`}>{status}</span>
}

const SEVERITY_LABEL = { critical: 'Critical', warning: 'Warning', info: 'Info' }
export function SeverityTag({ severity }) {
    return <span className={`sev sev--${severity}`}>{SEVERITY_LABEL[severity]}</span>
}

export function ProgressBar({ value, label }) {
    return (
        <div className="progress-cell">
            <div
                className="progress"
                role="progressbar"
                aria-valuenow={value}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={label}
            >
                <span style={{ width: `${value}%` }} />
            </div>
            <span className="progress_num">{value}</span>
        </div>
    )
}

export function Field({ label, error, hint, children }) {
    return (
        <label className="field">
            <span className="field_label">{label}</span>
            {children}
            {hint && !error && <small className="field_hint">{hint}</small>}
            {error && <small className="field_error">{error}</small>}
        </label>
    )
}

export function EmptyState({ title, text, children }) {
    return (
        <div className="empty">
            <strong>{title}</strong>
            <p>{text}</p>
            {children}
        </div>
    )
}