// An error box. Pass hideDetails when the field messages are shown next to the inputs.
export default function ErrorMessage({ error, onRetry, retryLabel = 'Try again', hideDetails = false }) {
  if (!error) return null;
  const details = hideDetails ? [] : Object.entries(error.details || {});

  return (
    <div className="error" role="alert">
      <p>{error.message}</p>
      {details.length > 0 && (
        <ul>
          {details.map(([field, message]) => (
            <li key={field}>{message}</li>
          ))}
        </ul>
      )}
      {onRetry && (
        <button type="button" onClick={onRetry}>{retryLabel}</button>
      )}
    </div>
  );
}
