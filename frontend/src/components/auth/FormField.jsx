import { AlertCircle } from 'lucide-react';

export default function FormField({
  id,
  label,
  type = 'text',
  value,
  onChange,
  onBlur,
  placeholder,
  autoComplete,
  error,
  hint,
  icon: Icon,
  trailing,
  required = true,
}) {
  const descriptionId = error
    ? `${id}-error`
    : hint
      ? `${id}-hint`
      : undefined;

  return (
    <div className={`field${error ? ' field--error' : ''}`}>
      <label className="field__label" htmlFor={id}>
        {label}
      </label>

      <div className="field__control">
        {Icon ? (
          <Icon className="field__icon" size={18} aria-hidden="true" />
        ) : null}

        <input
          id={id}
          name={id}
          type={type}
          className={`field__input${Icon ? ' field__input--with-icon' : ''}${
            trailing ? ' field__input--with-trailing' : ''
          }`}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={descriptionId}
          required={required}
        />

        {trailing ? <div className="field__trailing">{trailing}</div> : null}
      </div>

      {error ? (
        <p className="field__error" id={`${id}-error`}>
          <AlertCircle size={14} aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p className="field__hint" id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}
