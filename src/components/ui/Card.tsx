import React from 'react';
import { clsx } from 'clsx';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  title?: React.ReactNode;
  subtitle?: string;
  action?: React.ReactNode;
  footer?: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({
  children,
  className,
  title,
  subtitle,
  action,
  footer,
}) => {
  return (
    <div className={clsx('bg-white border border-gray-100/90 rounded-3xl shadow-[0_2px_16px_rgba(0,0,0,0.03)] overflow-hidden', className)}>
      {(title || action) && (
        <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
          <div>
            {typeof title === 'string' ? (
              <h3 className="text-base sm:text-lg font-bold text-gray-950 tracking-tight">{title}</h3>
            ) : (
              title
            )}
            {subtitle && <p className="text-xs text-gray-400 mt-0.5 font-medium">{subtitle}</p>}
          </div>
          {action && <div>{action}</div>}
        </div>
      )}
      <div className="p-6 sm:p-7">{children}</div>
      {footer && <div className="px-6 py-4 bg-[#F8FBFC] border-t border-gray-100 rounded-b-3xl">{footer}</div>}
    </div>
  );
};
