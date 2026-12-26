'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, BarChart3, Database, KeyRound, Lightbulb, MessageSquareText, Table2 } from 'lucide-react';
import { WelcomeShell } from '@/components/brand/WelcomeShell';
import { Button, buttonClass } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { BRANDING } from '@/config/branding';

const SKILLS = [
  { name: 'MySQL', text: 'Write queries and run them on sample data', icon: Database, tile: 'bg-[#e8f0ff] text-[#2f66e0]' },
  { name: 'Excel', text: 'Build formulas for a sample sheet', icon: Table2, tile: 'bg-[#e3f8ee] text-[#0f8a5f]' },
  { name: 'Looker Studio', text: 'Choose charts, fields and filters', icon: BarChart3, tile: 'bg-[#f1e9ff] text-[#7c3aed]' },
  { name: 'Logical thinking', text: 'Find patterns and solve problems', icon: Lightbulb, tile: 'bg-[#fff3da] text-[#a86200]' },
  { name: 'Use of AI', text: 'Give clear prompts and check the answer', icon: MessageSquareText, tile: 'bg-brand-tint text-brand' },
];

export default function HomePage() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [opening, setOpening] = useState(false);

  const open = (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length < 4) {
      setError('Type the code from your invitation.');
      return;
    }
    setOpening(true);
    router.push(`/test/${code}`);
  };

  return (
    <WelcomeShell
      action={<Link href="/admin/login" className={buttonClass('outline', 'md')}>Interviewer login</Link>}
      footer={
        <footer className="mt-6 rounded-t-[50%_44px] bg-[linear-gradient(165deg,#0c8f93,#066a72)] px-5 pb-7 pt-14 text-center text-sm font-medium text-white">
          {BRANDING.companyName}
        </footer>
      }
    >
      <div className="mx-auto w-full max-w-[620px] text-center">
        <h1 className="text-[42px] font-extrabold leading-[1.04] tracking-[-0.045em] text-gray-950 sm:text-[68px]">
          Data Analyst <span className="text-bar">Skill Test</span>
        </h1>
        <p className="mx-auto mt-4 max-w-[560px] text-[17px] [text-wrap:balance] leading-relaxed text-gray-600">Show what you can do with SQL, sheets, dashboards, logic and AI.</p>

        <form onSubmit={open} className="panel mt-8 space-y-4 p-5 text-left !shadow-raised sm:p-9" noValidate>
          <label htmlFor="code" className="flex items-center gap-3.5 text-lg font-bold text-gray-950">
            <span className="flex h-11 w-11 items-center justify-center rounded-md bg-brand-tint text-brand"><KeyRound className="h-5 w-5" aria-hidden="true" /></span>
            Your test code
          </label>
          <Input
            id="code"
            className="!min-h-14 !px-4 !text-lg font-semibold uppercase tracking-[0.1em] placeholder:font-normal placeholder:normal-case placeholder:tracking-normal"
            placeholder="10 letters and numbers"
            maxLength={40}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            value={code}
            error={error}
            onChange={(e) => {
              setCode(e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''));
              setError('');
            }}
          />
          <Button type="submit" size="lg" className="group !min-h-14 w-full !text-[17px]" isLoading={opening}>
            Open the test <ArrowRight className="h-5 w-5 transition-transform duration-150 group-hover:translate-x-1" aria-hidden="true" />
          </Button>
          <p className="text-center text-sm text-gray-500">Received a link? Just open it, no code needed.</p>
        </form>
      </div>

      <ul aria-label="Skills in the test" className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:gap-4">
        {SKILLS.map(({ name, text, icon: Icon, tile }) => (
          <li key={name} className="flex items-center gap-4 rounded-xl border border-gray-100 bg-white p-4 shadow-card transition-transform duration-200 hover:-translate-y-1 active:translate-y-0 lg:flex-col lg:items-start lg:p-5">
            <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg ${tile}`}><Icon className="h-6 w-6" aria-hidden="true" /></span>
            <span>
              <span className="block font-bold text-gray-950">{name}</span>
              <span className="mt-0.5 block text-sm leading-snug text-gray-600">{text}</span>
            </span>
          </li>
        ))}
      </ul>
    </WelcomeShell>
  );
}
