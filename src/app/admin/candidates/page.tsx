'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, Copy, ExternalLink, Mail, Plus, Trash2 } from 'lucide-react';
import { StatusBadge, statusOf } from '@/components/ui/Badge';
import { Button, buttonClass } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Empty, ErrorNote, Loading, PageHeader } from '@/components/ui/States';
import { buildInvite } from '@/lib/invite';
import { adminFetch } from '@/lib/admin-fetch';

interface Session {
  id: string;
  accessCode: string;
  candidateName: string;
  candidateEmail: string | null;
  roleAppliedFor: string | null;
  status: string;
  expiresAt: string;
  testTemplate: { name: string; timeLimitMinutes: number; _count: { testQuestions: number } };
}

const linkOf = (s: Session) => `${window.location.origin}/test/${s.accessCode}`;
const inviteOf = (s: Session) =>
  buildInvite({
    candidateName: s.candidateName,
    testName: s.testTemplate.name,
    minutes: s.testTemplate.timeLimitMinutes,
    questions: s.testTemplate._count.testQuestions,
    expiresAt: s.expiresAt,
    link: linkOf(s),
  });

const CopyButton: React.FC<{ text: () => string; label: string; className?: string }> = ({ text, label, className }) => {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text());
      setState('done');
    } catch {
      setState('failed');
    }
    setTimeout(() => setState('idle'), 2000);
  };
  return (
    <Button variant="outline" size="sm" onClick={copy} className={className} icon={state === 'done' ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}>
      <span aria-live="polite">{state === 'done' ? 'Copied' : state === 'failed' ? 'Could not copy' : label}</span>
    </Button>
  );
};

type MailState = { status: 'sending' | 'sent' | 'failed'; error?: string };

export default function CandidatesPage() {
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [templates, setTemplates] = useState<any[]>([]);
  const [mailReady, setMailReady] = useState(false);
  const [error, setError] = useState('');
  const [mail, setMail] = useState<Record<string, MailState>>({});

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', role: 'Data Analyst', test: '' });
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState('');

  const [created, setCreated] = useState<Session | null>(null);
  const [writing, setWriting] = useState<Session | null>(null);
  const [deleting, setDeleting] = useState<Session | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const load = useCallback(async () => {
    try {
      const [people, tests] = await Promise.all([adminFetch('/api/candidates').then((r) => r.json()), adminFetch('/api/tests').then((r) => r.json())]);
      if (!people.success || !tests.success) throw new Error();
      setError('');
      setSessions(people.sessions);
      setMailReady(people.mailReady);
      setTemplates(tests.templates);
      setForm((f) => ({ ...f, test: f.test || tests.templates[0]?.id || '' }));
    } catch {
      setError('Could not load the candidates. Check your internet and try again.');
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- first load from the server
    load();
    if (new URLSearchParams(window.location.search).has('new')) setFormOpen(true);
  }, [load]);

  const sendInvite = async (s: Session) => {
    setMail((m) => ({ ...m, [s.id]: { status: 'sending' } }));
    try {
      const data = await adminFetch(`/api/candidates/${s.id}/invite`, { method: 'POST' }).then((r) => r.json());
      setMail((m) => ({ ...m, [s.id]: data.success ? { status: 'sent' } : { status: 'failed', error: data.error } }));
    } catch {
      setMail((m) => ({ ...m, [s.id]: { status: 'failed', error: 'The mail was not sent. Check your internet and try again.' } }));
    }
  };

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setFormError('');
    try {
      const res = await adminFetch('/api/candidates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidateName: form.name, candidateEmail: form.email, roleAppliedFor: form.role, testTemplateId: form.test }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setFormOpen(false);
      setForm((f) => ({ ...f, name: '', email: '' }));
      setCreated(data.session);
      if (mailReady && data.session.candidateEmail) sendInvite(data.session);
      load();
    } catch (err: any) {
      setFormError(err instanceof TypeError ? 'Could not reach the server. Check your internet and try again.' : err.message || 'The link was not created. Please try again.');
    } finally {
      setCreating(false);
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    setDeleteError('');
    try {
      const data = await adminFetch(`/api/candidates/${deleting.id}`, { method: 'DELETE' }).then((r) => r.json());
      if (!data.success) throw new Error();
      setSessions((prev) => prev?.filter((s) => s.id !== deleting.id) ?? null);
      setDeleting(null);
    } catch {
      setDeleteError('Not deleted. Check your internet and try again.');
    } finally {
      setDeleteBusy(false);
    }
  };

  const emailButton = (s: Session, className?: string) => {
    const state = mail[s.id]?.status;
    const auto = mailReady && s.candidateEmail;
    return (
      <Button variant="outline" size="sm" className={className} isLoading={state === 'sending'} onClick={() => (auto ? sendInvite(s) : setWriting(s))} icon={state === 'sent' ? <Check className="h-4 w-4" aria-hidden="true" /> : <Mail className="h-4 w-4" aria-hidden="true" />}>
        {state === 'sent' ? 'Sent, send again' : state === 'sending' ? 'Sending' : 'Email link'}
      </Button>
    );
  };

  const newLink = (
    <Button onClick={() => { setFormError(''); setFormOpen(true); }} icon={<Plus className="h-4 w-4" aria-hidden="true" />}>New test link</Button>
  );

  return (
    <div className="mx-auto max-w-[1100px]">
      <PageHeader title="Candidates" note="Each candidate gets a personal link. It works for 7 days and can be used once." action={newLink} />

      {error && <div className="mb-6 flex flex-wrap items-center gap-3"><ErrorNote>{error}</ErrorNote><Button variant="outline" onClick={load}>Try again</Button></div>}
      {!sessions && !error && <Loading label="Loading candidates" />}
      {sessions?.length === 0 && <Empty title="No candidates yet" action={newLink}>Create a link, then send it to the candidate.</Empty>}

      {sessions && sessions.length > 0 && (
        <ul className="panel divide-y divide-gray-200">
          {sessions.map((s) => (
            <li key={s.id} className="grid gap-3 p-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_104px_auto] lg:items-center lg:gap-5">
              <div className="flex min-w-0 items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-gray-950 break-words">{s.candidateName}</p>
                  <p className="text-sm text-gray-500 break-words">{s.candidateEmail || 'No email address'}</p>
                </div>
                <span className="shrink-0 lg:hidden"><StatusBadge status={statusOf(s)} /></span>
              </div>
              <p className="text-sm text-gray-700">{s.testTemplate.name}</p>
              <span className="max-lg:hidden"><StatusBadge status={statusOf(s)} /></span>
              <div className="flex flex-wrap items-center gap-2 lg:w-[300px] lg:justify-end">
                {s.status === 'completed' ? (
                  <Link href={`/admin/candidates/${s.id}`} className={buttonClass('outline', 'sm', 'max-lg:flex-1')}>See result</Link>
                ) : statusOf(s) === 'expired' ? null : (
                  <>
                    <CopyButton text={() => linkOf(s)} label="Copy link" className="max-lg:flex-1" />
                    {emailButton(s, 'max-lg:flex-1')}
                  </>
                )}
                <button type="button" onClick={() => { setDeleteError(''); setDeleting(s); }} aria-label={`Delete ${s.candidateName}`} title="Delete" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-gray-500 hover:bg-wrong-tint hover:text-wrong active:bg-gray-200 lg:h-9 lg:w-9">
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              {mail[s.id]?.status === 'failed' && <ErrorNote className="lg:col-span-4">{mail[s.id].error}</ErrorNote>}
            </li>
          ))}
        </ul>
      )}

      <Modal isOpen={formOpen} onClose={() => setFormOpen(false)} title="New test link">
        <form onSubmit={create} className="space-y-4">
          {formError && <ErrorNote>{formError}</ErrorNote>}
          <Input label="Candidate name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="off" required />
          <Input
            label="Email address (optional)"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            autoComplete="off"
            helperText={mailReady ? 'The test link is mailed to this address as soon as you create it.' : 'Used for the invitation mail, which you can send in the next step.'}
          />
          <Input label="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} required />
          <Select label="Test" value={form.test} onChange={(e) => setForm({ ...form, test: e.target.value })} options={templates.map((t) => ({ label: `${t.name} (${t.timeLimitMinutes} min)`, value: t.id }))} />
          <Button type="submit" isLoading={creating} disabled={!form.test} className="w-full">{mailReady && form.email ? 'Create link and send mail' : 'Create link'}</Button>
        </form>
      </Modal>

      <Modal isOpen={Boolean(created)} onClose={() => setCreated(null)} title="Link is ready">
        {created && (
          <div className="space-y-4">
            <p className="text-sm text-gray-700">
              {mail[created.id]?.status === 'sent'
                ? `The mail to ${created.candidateEmail} was sent.`
                : mail[created.id]?.status === 'sending'
                ? `Sending the mail to ${created.candidateEmail}.`
                : `Send this link to ${created.candidateName}.`}
            </p>
            {mail[created.id]?.status === 'failed' && <ErrorNote>{mail[created.id].error}</ErrorNote>}
            <p className="rounded-md border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm font-medium text-gray-950 break-all select-all">{linkOf(created)}</p>
            <div className="flex flex-wrap gap-2">
              <CopyButton text={() => linkOf(created)} label="Copy link" />
              {emailButton(created)}
              <a href={linkOf(created)} target="_blank" rel="noopener noreferrer" className={buttonClass('ghost', 'sm')}><ExternalLink className="h-4 w-4" aria-hidden="true" /> See start page</a>
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={Boolean(writing)} onClose={() => setWriting(null)} title={writing ? `Mail to ${writing.candidateName}` : ''}>
        {writing && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <a href={`mailto:${encodeURIComponent(writing.candidateEmail ?? '')}?subject=${encodeURIComponent(inviteOf(writing).subject)}&body=${encodeURIComponent(inviteOf(writing).text.replace(/\n/g, '\r\n'))}`} className={buttonClass('primary', 'sm')}>
                <Mail className="h-4 w-4" aria-hidden="true" /> Open my mail app
              </a>
              <CopyButton text={() => inviteOf(writing).text} label="Copy message" />
            </div>
            <pre className="rounded-md border border-gray-200 bg-gray-50 p-3 font-sans text-sm leading-relaxed text-gray-900 whitespace-pre-wrap break-words">{inviteOf(writing).text}</pre>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Delete candidate?"
        footer={<><Button variant="outline" onClick={() => setDeleting(null)}>Keep</Button><Button variant="danger" onClick={remove} isLoading={deleteBusy}>Delete</Button></>}
      >
        <p className="text-sm leading-relaxed text-gray-800">
          {deleting?.candidateName}&apos;s link stops working{deleting?.status !== 'not_started' && ', and all answers and marks are lost'}. This cannot be undone.
        </p>
        {deleteError && <ErrorNote className="mt-3">{deleteError}</ErrorNote>}
      </Modal>
    </div>
  );
}
