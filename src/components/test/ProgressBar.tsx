'use client';

import React from 'react';

interface ProgressBarProps {
  current: number;
  total: number;
  categoryName?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  current,
  total,
  categoryName,
}) => {
  const percentage = Math.min(Math.round((current / total) * 100), 100);

  return (
    <div className="w-full space-y-1.5">
      <div className="flex items-center justify-between text-xs font-semibold text-gray-700">
        <span>
          Question {current} of {total}
        </span>
        {categoryName && (
          <span className="text-[11px] text-gray-500 font-normal">
            Section: <strong className="text-gray-800">{categoryName}</strong>
          </span>
        )}
      </div>

      <div className="w-full bg-gray-200 h-1.5 rounded-full overflow-hidden">
        <div
          className="bg-[#18E6D2] h-full transition-all duration-300 ease-out"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};
