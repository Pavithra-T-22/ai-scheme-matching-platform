import { AlertCircle, LoaderCircle, RefreshCw } from 'lucide-react';

export function DataLoading({
  title = 'Loading records from the database...',
  description = 'Please wait.',
}) {
  return (
    <div className="dash-empty data-state" role="status" aria-live="polite">
      <span className="dash-empty__icon" aria-hidden="true">
        <LoaderCircle size={24} className="data-state__spinner" />
      </span>
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  );
}

export function DataError({
  title = 'Could not load records.',
  message = 'Try again in a moment.',
  onRetry,
}) {
  return (
    <div className="dash-empty data-state" role="alert">
      <span
        className="dash-empty__icon data-state__icon--error"
        aria-hidden="true"
      >
        <AlertCircle size={24} />
      </span>
      <h2>{title}</h2>
      <p>{message}</p>
      {onRetry ? (
        <button
          type="button"
          className="dash-btn dash-btn--outline"
          onClick={onRetry}
        >
          <RefreshCw size={15} aria-hidden="true" />
          Try again
        </button>
      ) : null}
    </div>
  );
}
