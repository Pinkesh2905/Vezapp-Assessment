'use client';

import React, { useState, useEffect } from 'react';

function getGreeting(hour: number): string {
  if (hour >= 5 && hour < 12) {
    return 'Good morning';
  } else if (hour >= 12 && hour < 17) {
    return 'Good afternoon';
  } else {
    return 'Good evening';
  }
}

export const AdminGreeting: React.FC<{ username?: string }> = ({ username = 'Admin User' }) => {
  const [greeting, setGreeting] = useState<string>('Good morning');

  useEffect(() => {
    const currentHour = new Date().getHours();
    setGreeting(getGreeting(currentHour));
  }, []);

  return (
    <div className="space-y-1.5">
      <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight">
        {greeting}, {username}!
      </h1>
      <p className="text-xs sm:text-sm text-gray-500 font-normal">
        Here&apos;s an overview of your assessment platform.
      </p>
      <div className="w-14 h-1 bg-[#12C9C0] rounded-full mt-3" />
    </div>
  );
};
