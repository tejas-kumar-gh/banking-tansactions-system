import { ChevronDown } from 'lucide-react';

// Controlled dropdown select input with label, placeholder, and validation error messaging.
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
          className="block text-xs font-medium uppercase tracking-wider text-[#4B5563]"
        >
          {label}
          {required && <span className="ml-1 text-red-600">*</span>}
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
            error ? 'border-red-500' : ''
          } disabled:cursor-not-allowed disabled:bg-[#F3F4F6] disabled:text-[#6B7280]`}
        >
          {placeholder && (
            <option value="" className="bg-white text-[#6B7280]">
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} className="bg-white text-[#090909]">
              {opt.label}
            </option>
          ))}
        </select>

        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-[#6B7280]">
          <ChevronDown className="h-4 w-4" />
        </div>
      </div>

      {error ? (
        <p className="text-xs text-red-600">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-[#6B7280]">{helperText}</p>
      ) : null}
    </div>
  );
}
