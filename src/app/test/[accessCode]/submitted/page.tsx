'use client';

import React from 'react';
import { Card } from '@/components/ui/Card';
import { BRANDING } from '@/config/branding';
import { BrandBackground } from '@/components/ui/BrandBackground';
import { CheckCircle } from 'lucide-react';

export default function SubmittedPage() {
  return (
    <div className="min-h-screen relative flex items-center justify-center p-4">
      <BrandBackground showWatermark={true} />

      <Card className="max-w-md w-full !p-5 sm:!p-8 text-center relative z-10 shadow-[0_20px_50px_rgba(13,35,63,0.12)] border border-teal-100/80 bg-white/95 backdrop-blur-md rounded-2xl sm:rounded-3xl">
        <img
          src={BRANDING.logoPath}
          alt={BRANDING.companyName}
          className="h-8 sm:h-10 w-auto mx-auto mb-4 sm:mb-6 object-contain"
        />

        <div className="w-14 h-14 sm:w-16 sm:h-16 bg-[#E6FAF8] text-[#0F9688] rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4 border border-[#18E6D2]/40 shadow-[0_0_20px_rgba(24,230,210,0.25)]">
          <CheckCircle className="w-8 h-8 sm:w-9 sm:h-9" />
        </div>

        <h1 className="text-lg sm:text-xl font-bold text-gray-900 mb-2">Test Submitted Successfully</h1>
        <p className="text-xs text-gray-600 leading-relaxed mb-5 sm:mb-6">
          Thank you for completing your assessment with <strong>{BRANDING.companyName}</strong>. Your responses have been recorded and locked for HR evaluation.
        </p>

        <div className="p-3 sm:p-3.5 bg-teal-50/70 rounded-xl border border-teal-100 text-[11.5px] sm:text-[12px] text-teal-900 font-medium leading-relaxed">
          You may now safely close this browser window or tab. The hiring team will be in touch with next steps.
        </div>
      </Card>
    </div>
  );
}
