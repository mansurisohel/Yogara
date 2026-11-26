import { forwardRef, useId, useState } from 'react';
import { Eye, EyeOff, AlertCircle, Check } from 'lucide-react';

const Input = forwardRef(function Input(
  {
    label,
    error,
    hint,
    success,
    icon: Icon,
    type = 'text',
    className = '',
    inputClassName = '',
    id,
    ...props
  },
  ref
) {
  const [showPassword, setShowPassword] = useState(false);
  const reactId = useId();
  const inputId = id || `in-${reactId}`;
  const msgId = `${inputId}-msg`;

  const isPassword = type === 'password';
  const inputType = isPassword && showPassword ? 'text' : type;

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-body">
          {label}
        </label>
      )}

      <div className="relative">
        {Icon && (
          <span className="pointer-events-none absolute inset-y-0 left-0 flex w-11 items-center justify-center text-subtle">
            <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
        )}

        <input
          ref={ref}
          id={inputId}
          type={inputType}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? msgId : undefined}
          className={[
            'block w-full h-11 rounded-xl border bg-white text-sm text-body',
            'transition-[border-color,box-shadow,background-color] duration-200',
            'dark:bg-dark-800',
            Icon ? 'pl-11' : 'pl-4',
            isPassword ? 'pr-11' : 'pr-4',
            'focus:outline-none focus:ring-4',
            error
              ? 'border-red-400 focus:border-red-500 focus:ring-red-500/15 dark:border-red-500/70'
              : success
              ? 'border-primary-400 focus:border-primary-500 focus:ring-primary-500/15'
              : 'border-app hover:border-app focus:border-primary-500 focus:ring-primary-500/15 dark:focus:border-primary-400',
            inputClassName,
          ].join(' ')}
          {...props}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            tabIndex={-1}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-subtle transition-colors hover:text-body"
          >
            {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
          </button>
        )}

        {success && !isPassword && !error && (
          <span className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-primary-500">
            <Check className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
        )}
      </div>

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

export default Input;
