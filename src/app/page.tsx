'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { BRANDING } from '@/config/branding';
import { ArrowRight, ShieldCheck, Database, FileSpreadsheet, BarChart2 } from 'lucide-react';

export default function RootHomePage() {
  const router = useRouter();
  const [accessCode, setAccessCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleAccessSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessCode.trim()) {
      setError('Please enter your access code');
      return;
    }
    router.push(`/test/${accessCode.trim()}`);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-between p-4 sm:p-8">
      {/* Header */}
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between py-4">
        <div className="flex items-center gap-3">
          <img
            src={BRANDING.logoPath}
            alt={BRANDING.companyName}
            className="h-10 w-auto object-contain"
          />
          <div>
            <span className="font-bold text-sm text-gray-900 block leading-tight">Vezapp Solutions</span>
            <span className="text-[11px] text-gray-500 font-medium">Candidate Assessment Platform</span>
          </div>
        </div>

        <Link href="/admin/login">
          <Button variant="outline" size="sm" icon={<ShieldCheck className="w-3.5 h-3.5 text-gray-500" />}>
            Interviewer / Admin Login
          </Button>
        </Link>
      </header>

      {/* Hero & Candidate Code Box */}
      <main className="max-w-4xl w-full mx-auto my-auto py-12 space-y-12">
        <div className="text-center space-y-3">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
            Data Analyst Skill Evaluation Platform
          </h1>
          <p className="text-sm text-gray-600 max-w-xl mx-auto">
            Structured, auto-evaluated skill assessments for MySQL, Excel Formulas, and Power BI / Looker Studio.
          </p>
        </div>

        {/* Candidate Access Code Card */}
        <Card className="max-w-md w-full mx-auto !p-6 shadow-sm border border-gray-200">
          <form onSubmit={handleAccessSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-900 mb-1">
                Candidate Assessment Access Code:
              </label>
              <Input
                value={accessCode}
                onChange={(e) => {
                  setAccessCode(e.target.value);
                  setError(null);
                }}
                placeholder="Enter 10-character code (e.g. abcd1234ef)"
                className="font-mono text-sm uppercase"
              />
              {error && <p className="text-xs text-red-600 mt-1 font-medium">{error}</p>}
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full font-bold"
              icon={<ArrowRight className="w-4 h-4" />}
            >
              Enter Assessment
            </Button>

            <p className="text-[11px] text-gray-400 text-center">
              Received a direct test link? Click your invitation URL directly to launch your test.
            </p>
          </form>
        </Card>

        {/* Skill Modules Preview */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl mx-auto">
          <div className="p-4 bg-white rounded-lg border border-gray-200 text-center space-y-1.5">
            <div className="w-8 h-8 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-2">
              <Database className="w-4 h-4" />
            </div>
            <h3 className="text-xs font-bold text-gray-900">1. MySQL Theory &amp; Practical</h3>
            <p className="text-[11px] text-gray-500">Live query execution against sandboxed company datasets.</p>
          </div>

          <div className="p-4 bg-white rounded-lg border border-gray-200 text-center space-y-1.5">
            <div className="w-8 h-8 bg-[#E6FAF8] text-[#0F9688] rounded-full flex items-center justify-center mx-auto mb-2">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <h3 className="text-xs font-bold text-gray-900">2. Excel Formulas</h3>
            <p className="text-[11px] text-gray-500">Spreadsheet logic validation with formula evaluation.</p>
          </div>

          <div className="p-4 bg-white rounded-lg border border-gray-200 text-center space-y-1.5">
            <div className="w-8 h-8 bg-purple-50 text-purple-600 rounded-full flex items-center justify-center mx-auto mb-2">
              <BarChart2 className="w-4 h-4" />
            </div>
            <h3 className="text-xs font-bold text-gray-900">3. Power BI &amp; Looker</h3>
            <p className="text-[11px] text-gray-500">DAX modeling, performance tuning, and dashboard scenarios.</p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="text-center py-4 border-t border-gray-200 text-xs text-gray-500 font-medium">
        © {new Date().getFullYear()} {BRANDING.companyName}. All rights reserved.
      </footer>
    </div>
  );
}
