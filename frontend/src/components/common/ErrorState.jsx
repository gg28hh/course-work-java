import Button from './Button';

export default function ErrorState({ error, onRetry }) {
  const message =
    typeof error === 'string'
      ? error
      : error?.message || 'Something went wrong. Please try again.';

  return (
    <div className="status-message status-message--error" role="alert">
      <p>{message}</p>
      {onRetry ? (
        <Button variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}
