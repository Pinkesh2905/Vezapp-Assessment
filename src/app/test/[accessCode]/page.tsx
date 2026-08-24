'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { BRANDING } from '@/config/branding';
import { Clock, CheckCircle2, AlertCircle, Play } from 'lucide-react';

export default function TestLandingPage({
  params,
}: {
  params: Promise<{ accessCode: string }>;
}) {
  const { accessCode } = React.use(params);
  const router = useRouter();
  const [session, setSession] = useState<any>(null);
  const [candidateName, setCandidateName] = useState('');
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/test/${accessCode}`)
      .then((res) => res.json())
      .then((data) => {
        if (!data.success) {
          setError(data.error || 'Invalid assessment link');
        } else {
          setSession(data.session);
          setCandidateName(data.session.candidateName || '');
          if (data.session.isLocked || data.session.status === 'completed') {
            router.push(`/test/${accessCode}/submitted`);
          } else if (data.session.status === 'in_progress') {
            // Already started; resume test directly
            router.push(`/test/${accessCode}/take`);
          }
        }
      })
      .catch(() => setError('Failed to connect to assessment server'))
      .finally(() => setLoading(false));
  }, [accessCode, router]);

  const handleStartTest = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!candidateName.trim()) {
      setError('Please confirm your name to begin');
      return;
    }

    setStarting(true);
    try {
      const res = await fetch(`/api/test/${accessCode}/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidateName: candidateName.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        router.push(`/test/${accessCode}/take`);
      } else {
        setError(data.error || 'Failed to initialize assessment');
        setStarting(false);
      }
    } catch {
      setError('Network error starting test');
      setStarting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <p className="text-xs text-gray-500">Loading assessment details...</p>
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full !p-6 text-center">
          <div className="p-3 bg-red-50 text-red-600 rounded-full w-12 h-12 mx-auto mb-3 flex items-center justify-center">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-gray-900">Access Restricted</h2>
          <p className="text-xs text-gray-600 mt-1">{error}</p>
        </Card>
      </div>
    );
  }

  const template = session.testTemplate;
  const totalQuestions = template?.testQuestions?.length || 24;

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="max-w-xl w-full !p-8 shadow-sm">
        <div className="text-center mb-6">
          {/* Centered Vezapp Logo per branding requirement */}
          <img
            src={BRANDING.logoPath}
            alt={BRANDING.companyName}
            className="h-12 w-auto mx-auto mb-4 object-contain"
          />
          <h1 className="text-lg font-bold text-gray-900">{template?.name || 'Data Analyst Assessment'}</h1>
          <p className="text-xs text-gray-500 mt-1">Official Candidate Assessment • {BRANDING.companyName}</p>
        </div>

        <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 space-y-3 mb-6">
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-600 font-medium">Time Allowed:</span>
            <span className="font-bold text-gray-900 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-gray-500" /> {template?.timeLimitMinutes || 60} Minutes
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-600 font-medium">Total Questions:</span>
            <span className="font-bold text-gray-900">{totalQuestions} Questions</span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-600 font-medium">Sections:</span>
            <span className="font-medium text-gray-700">MySQL Theory, MySQL Practical, Excel, Power BI</span>
          </div>
        </div>

        <div className="space-y-3 text-xs text-gray-600 mb-6 bg-blue-50/60 p-4 rounded-lg border border-blue-100">
          <h3 className="font-bold text-gray-900 flex items-center gap-1">
            <CheckCircle2 className="w-4 h-4 text-blue-600" /> Important Instructions:
          </h3>
          <ul className="list-disc pl-4 space-y-1 text-[11px]">
            <li>Once you click <strong>"Start Assessment"</strong>, the timer will begin.</li>
            <li>You can navigate back and forth between questions before final submission.</li>
            <li>Practical SQL questions include an interactive editor to run &amp; test queries against a live sample dataset.</li>
            <li>Do not close or refresh the browser tab during your test session.</li>
          </ul>
        </div>

        <form onSubmit={handleStartTest} className="space-y-4">
          <Input
            label="Confirm Candidate Full Name"
            value={candidateName}
            onChange={(e) => setCandidateName(e.target.value)}
            required
          />

          <Button
            type="submit"
            size="lg"
            className="w-full text-sm font-bold mt-2"
            isLoading={starting}
            icon={<Play className="w-4 h-4 fill-current" />}
          >
            Start Assessment Now
          </Button>
        </form>
      </Card>
    </div>
  );
}
