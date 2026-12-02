import { ChevronDown } from 'lucide-react';

export default function SelectField({
  label,
  id,
  name,
  value,
  onChange,
  options = [],
  placeholder = 'Select an option',
  error,
  helperText,
  required = false,
  disabled = false,
  className = '',
}) {
  const fieldId = id || name;

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label
          htmlFor={fieldId}
          className="block text-xs font-medium uppercase tracking-wider text-[#94A3B8]"
        >
          {label}
          {required && <span className="ml-1 text-rose-400">*</span>}
        </label>
      )}

      <div className="relative">
        <select
          id={fieldId}
          name={name}
          value={value}
          onChange={onChange}
          disabled={disabled}
          className={`glass-input w-full appearance-none rounded-xl py-2.5 pl-3.5 pr-10 text-sm ${
            error ? 'border-rose-400/60' : ''
          } disabled:cursor-not-allowed disabled:opacity-60`}
        >
          {placeholder && (
            <option value="" className="bg-[#111C35] text-[#94A3B8]">
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} className="bg-[#111C35] text-[#F8FAFC]">
              {opt.label}
            </option>
          ))}
        </select>

        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-[#94A3B8]">
          <ChevronDown className="h-4 w-4" />
        </div>
      </div>

      {error ? (
        <p className="text-xs text-rose-400">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-[#94A3B8]">{helperText}</p>
      ) : null}
    </div>
  );
}
