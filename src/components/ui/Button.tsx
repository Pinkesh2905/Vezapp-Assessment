import React from 'react';
import { clsx } from 'clsx';
import { Spinner } from './States';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  icon?: React.ReactNode;
}

const VARIANTS = {
  primary: 'button-main bg-brand text-white border-transparent font-bold',
  secondary: 'bg-gray-100 text-gray-900 border-gray-100 not-disabled:hover:bg-gray-200 not-disabled:active:bg-gray-300',
  outline: 'bg-white text-gray-900 border-gray-300 not-disabled:hover:border-brand not-disabled:hover:bg-brand-tint not-disabled:active:bg-gray-100',
  danger: 'bg-white text-wrong border-gray-300 not-disabled:hover:border-wrong not-disabled:active:bg-wrong-tint',
  ghost: 'bg-transparent text-brand border-transparent not-disabled:hover:bg-brand-tint not-disabled:active:bg-gray-200',
};

// 44px high on touch screens, a little lower with a mouse
const SIZES = {
  sm: 'px-3 text-sm gap-1.5 min-h-11 lg:min-h-9',
  md: 'px-4 text-sm gap-2 min-h-11 lg:min-h-10',
  lg: 'px-5 text-base gap-2 min-h-12',
};

/** Classes of a button, for links that look like one: <Link className={buttonClass('outline')}> */
export const buttonClass = (variant: keyof typeof VARIANTS = 'primary', size: keyof typeof SIZES = 'md', className?: string) =>
  clsx(
    'inline-flex items-center justify-center rounded-md border font-semibold whitespace-nowrap select-none transition-[color,background-color,border-color,box-shadow,transform] duration-150 active:scale-[0.98]',
    'disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400 disabled:border-gray-200 disabled:scale-100',
    VARIANTS[variant],
    SIZES[size],
    className
  );

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  icon,
  className,
  disabled,
  type = 'button',
  ...props
}) => (
  <button type={type} className={buttonClass(variant, size, className)} disabled={disabled || isLoading} aria-busy={isLoading} {...props}>
    {isLoading ? <Spinner /> : icon}
    {children}
  </button>
);
