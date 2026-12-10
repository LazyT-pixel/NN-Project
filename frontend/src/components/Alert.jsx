export default function Alert({ kind = 'error', children, onClose }) {
  return (
    <div className={`alert alert-${kind}`} role="alert">
      <span>{children}</span>
      {onClose && (
        <button type="button" className="alert-close" onClick={onClose} aria-label="Dismiss">
          ×
        </button>
      )}
    </div>
  )
}
