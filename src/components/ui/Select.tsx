'use client';

import React, { useState, useRef, useEffect } from 'react';
import { clsx } from 'clsx';
import { ChevronDown, Check } from 'lucide-react';

export interface SelectOption {
  label: string;
  value: string;
}

interface SelectProps {
  label?: string;
  options: SelectOption[];
  value?: string;
  onChange?: (e: { target: { value: string } }) => void;
  placeholder?: string;
  error?: string;
  helperText?: string;
  className?: string;
  id?: string;
  disabled?: boolean;
}

export const Select: React.FC<SelectProps> = ({
  label,
  options = [],
  value,
  onChange,
  placeholder = 'Select an option...',
  error,
  helperText,
  className,
  id,
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => String(opt.value) === String(value));

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleSelect = (val: string) => {
    if (onChange) {
      onChange({ target: { value: val } });
    }
    setIsOpen(false);
  };

  return (
    <div className="w-full relative" ref={containerRef}>
      {label && (
        <label className="block text-xs font-bold text-gray-800 mb-1.5 tracking-tight">
          {label}
        </label>
      )}

      {/* Trigger Button */}
      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className={clsx(
          'w-full min-h-[46px] px-4 py-2.5 text-xs sm:text-sm bg-white border rounded-xl sm:rounded-2xl transition-all flex items-center justify-between gap-2 text-left cursor-pointer outline-none select-none',
          isOpen
            ? 'border-[#12C9C0] ring-4 ring-[#12C9C0]/15 shadow-sm'
            : error
            ? 'border-rose-400 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/15'
            : 'border-gray-200 hover:border-gray-300 focus:border-[#12C9C0] focus:ring-4 focus:ring-[#12C9C0]/15',
          disabled && 'opacity-60 cursor-not-allowed bg-gray-50',
          className
        )}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <span className={clsx('truncate font-medium', selectedOption ? 'text-gray-900' : 'text-gray-400')}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>

        <ChevronDown
          className={clsx(
            'w-4 h-4 text-gray-400 shrink-0 transition-transform duration-200',
            isOpen && 'transform rotate-180 text-[#12C9C0]'
          )}
        />
      </button>

      {/* Floating Modern Dropdown Menu */}
      {isOpen && (
        <div
          className="absolute z-50 left-0 right-0 mt-2 p-1.5 bg-white/95 backdrop-blur-md border border-teal-100 rounded-2xl shadow-[0_12px_36px_rgba(13,35,63,0.14)] max-h-60 overflow-y-auto animate-in fade-in zoom-in-95 duration-150 space-y-1"
          role="listbox"
        >
          {options.length === 0 ? (
            <div className="p-3 text-center text-xs text-gray-400">No options available</div>
          ) : (
            options.map((opt) => {
              const isSelected = String(opt.value) === String(value);

              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleSelect(opt.value)}
                  className={clsx(
                    'w-full px-3.5 py-2.5 text-xs sm:text-sm font-medium rounded-xl text-left transition-all flex items-center justify-between group cursor-pointer border border-transparent',
                    isSelected
                      ? 'bg-[#E7FAF7] text-[#089C9A] font-bold shadow-[0_0_12px_rgba(18,201,192,0.2)] border-teal-200'
                      : 'text-gray-700 hover:bg-[#F0FAF8] hover:text-[#089C9A] hover:shadow-[0_0_14px_rgba(18,201,192,0.25)] hover:border-teal-100 active:scale-[0.99]'
                  )}
                  role="option"
                  aria-selected={isSelected}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <Check className="w-4 h-4 text-[#089C9A] shrink-0 ml-2" />}
                </button>
              );
            })
          )}
        </div>
      )}

      {error ? (
        <p className="mt-1.5 text-xs text-rose-600 font-medium">{error}</p>
      ) : helperText ? (
        <p className="mt-1.5 text-xs text-gray-400">{helperText}</p>
      ) : null}
    </div>
  );
};
