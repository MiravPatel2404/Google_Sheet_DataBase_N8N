import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement | HTMLSelectElement> {
  label: string;
  error?: string;
  as?: 'input' | 'select';
  options?: string[];
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  as = 'input',
  options = [],
  className = '',
  ...props
}) => {
  const baseInputStyles = "mt-1 block w-full rounded-md border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border p-2";

  return (
    <div className={`mb-4 ${className}`}>
      <label className="block text-sm font-medium text-slate-700">
        {label}
      </label>
      {as === 'select' ? (
        <select
          className={baseInputStyles}
          {...props as React.SelectHTMLAttributes<HTMLSelectElement>}
        >
          {options.map(opt => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
      ) : (
        <input
          className={baseInputStyles}
          {...props as React.InputHTMLAttributes<HTMLInputElement>}
        />
      )}
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
};