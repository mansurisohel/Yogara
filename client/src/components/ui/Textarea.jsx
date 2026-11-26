import { forwardRef, useId } from 'react';
import { AlertCircle } from 'lucide-react';

const Textarea = forwardRef(function Textarea(
  { label, error, hint, className = '', inputClassName = '', id, rows = 5, ...props },
  ref
) {
  const reactId = useId();
  const inputId = id || `ta-${reactId}`;
  const msgId = `${inputId}-msg`;

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-body">
          {label}
        </label>
      )}

      <textarea
        ref={ref}
        id={inputId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? msgId : undefined}
        className={[
          'block w-full resize-y rounded-xl border bg-white px-4 py-3 text-sm text-body',
          'transition-[border-color,box-shadow,background-color] duration-200',
          'dark:bg-dark-800',
          'focus:outline-none focus:ring-4',
          error
            ? 'border-red-400 focus:border-red-500 focus:ring-red-500/15 dark:border-red-500/70'
            : 'border-app hover:border-app focus:border-primary-500 focus:ring-primary-500/15 dark:focus:border-primary-400',
          inputClassName,
        ].join(' ')}
        {...props}
      />

      {(error || hint) && (
        <p
          id={msgId}
          className={`mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed ${
            error ? 'text-red-600 dark:text-red-400' : 'text-subtle'
          }`}
        >
          {error && <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
          <span>{error || hint}</span>
        </p>
      )}
    </div>
  );
});

export default Textarea;
