import React from 'react';
import { clsx } from 'clsx';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'gray' | 'teal' | 'green' | 'amber' | 'red';
  className?: string;
}

const VARIANTS = {
  gray: 'bg-gray-100 text-gray-700',
  teal: 'bg-brand-tint text-brand-dark',
  green: 'bg-correct-tint text-correct',
  amber: 'bg-half-tint text-half',
  red: 'bg-wrong-tint text-wrong',
};

export const Badge: React.FC<BadgeProps> = ({ children, variant = 'gray', className }) => (
  <span className={clsx('inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap', VARIANTS[variant], className)}>
    {children}
  </span>
);

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  if (status === 'completed') return <Badge variant="teal">Finished</Badge>;
  if (status === 'in_progress') return <Badge variant="amber">Taking test</Badge>;
  if (status === 'expired') return <Badge variant="red">Link expired</Badge>;
  return <Badge>Not started</Badge>;
};

/** A link that was never opened stops working after its last day */
export const statusOf = (s: { status: string; expiresAt: string | Date }) =>
  s.status === 'not_started' && new Date(s.expiresAt) < new Date() ? 'expired' : s.status;
