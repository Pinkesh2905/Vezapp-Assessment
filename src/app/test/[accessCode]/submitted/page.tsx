'use client';

import React from 'react';
import { Card } from '@/components/ui/Card';
import { BRANDING } from '@/config/branding';
import { CheckCircle } from 'lucide-react';

export default function SubmittedPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="max-w-md w-full !p-8 text-center shadow-xs">
        <img
          src={BRANDING.logoPath}
          alt={BRANDING.companyName}
          className="h-10 w-auto mx-auto mb-6 object-contain"
        />

        <div className="w-16 h-16 bg-[#E6FAF8] text-[#0F9688] rounded-full flex items-center justify-center mx-auto mb-4 border border-[#18E6D2]/40">
          <CheckCircle className="w-9 h-9" />
        </div>

        <h1 className="text-xl font-bold text-gray-900 mb-2">Test Submitted Successfully</h1>
        <p className="text-xs text-gray-600 leading-relaxed mb-6">
          Thank you for completing your assessment with <strong>{BRANDING.companyName}</strong>. Your responses have been recorded and locked for HR evaluation.
        </p>

        <div className="p-3 bg-gray-50 rounded-md border border-gray-200 text-[11px] text-gray-500">
          You may now safely close this browser window or tab. The hiring team will be in touch with next steps.
        </div>
      </Card>
    </div>
  );
}
