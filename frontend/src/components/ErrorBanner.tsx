interface ErrorBannerProps {
  message: string | null;
  onDismiss: () => void;
}

export function ErrorBanner({ message, onDismiss }: ErrorBannerProps) {
  if (!message) return null;

  return (
    <div className="error-banner" role="alert" aria-live="polite">
      <div className="error-banner-content">
        <span className="error-banner-badge">Error</span>
        <p className="error-banner-text">{message}</p>
      </div>
      <button
        type="button"
        className="error-banner-dismiss"
        onClick={onDismiss}
        aria-label="Dismiss error notification"
      >
        Dismiss
      </button>
    </div>
  );
}
