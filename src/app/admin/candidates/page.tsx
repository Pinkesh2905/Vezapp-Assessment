'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Table } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Plus, Copy, Check, ExternalLink, Trash2, User, Mail, Briefcase, FileCheck } from 'lucide-react';

export default function CandidatesPage() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [candidateName, setCandidateName] = useState('');
  const [candidateEmail, setCandidateEmail] = useState('');
  const [roleAppliedFor, setRoleAppliedFor] = useState('Data Analyst');
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [creating, setCreating] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resSessions, resTemplates] = await Promise.all([
        fetch('/api/candidates'),
        fetch('/api/tests'),
      ]);
      const dataSessions = await resSessions.json();
      const dataTemplates = await resTemplates.json();

      if (dataSessions.success) setSessions(dataSessions.sessions);
      if (dataTemplates.success) {
        setTemplates(dataTemplates.templates);
        if (dataTemplates.templates.length > 0) {
          setSelectedTemplateId(dataTemplates.templates[0].id);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setModalError(null);

    try {
      const res = await fetch('/api/candidates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateName,
          candidateEmail,
          roleAppliedFor,
          testTemplateId: selectedTemplateId,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to create candidate session');
      }

      setIsModalOpen(false);
      setCandidateName('');
      setCandidateEmail('');
      fetchData();
    } catch (err: any) {
      setModalError(err.message || 'Error assigning test session');
    } finally {
      setCreating(false);
    }
  };

  const handleCopyLink = (accessCode: string, id: string) => {
    const origin = window.location.origin;
    const link = `${origin}/test/${accessCode}`;
    navigator.clipboard.writeText(link);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this candidate session?')) return;
    try {
      const res = await fetch(`/api/candidates/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setSessions(sessions.filter((s) => s.id !== id));
      }
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge variant="teal" size="sm">Completed</Badge>;
      case 'in_progress':
        return <Badge variant="amber" size="sm">In Progress</Badge>;
      default:
        return <Badge variant="gray" size="sm">Not Started</Badge>;
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight">
            Candidates &amp; Test Sessions
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 font-normal mt-1">
            Assign tests to candidates, track completion status, and generate unique access links.
          </p>
        </div>
        <Button onClick={() => setIsModalOpen(true)} icon={<Plus className="w-4 h-4" />}>
          Assign Test to Candidate
        </Button>
      </div>

      {/* Content: Mobile Stacked Cards (<md) vs Desktop Table (>=md) */}
      {loading ? (
        <div className="p-16 text-center text-sm text-gray-400 bg-white rounded-3xl border border-gray-100/90 shadow-[0_4px_24px_rgba(0,0,0,0.02)]">
          <div className="animate-spin w-6 h-6 border-2 border-[#12C9C0] border-t-transparent rounded-full mx-auto mb-3" />
          Loading candidate sessions...
        </div>
      ) : sessions.length === 0 ? (
        <div className="p-12 text-center text-sm text-gray-400 bg-white rounded-3xl border border-gray-100/90 shadow-[0_4px_24px_rgba(0,0,0,0.02)]">
          No candidates assigned yet. Click &apos;Assign Test to Candidate&apos; to issue a test link.
        </div>
      ) : (
        <>
          {/* Mobile Stacked Cards View (<md) */}
          <div className="space-y-3.5 block md:hidden">
            {sessions.map((s) => {
              const accessUrl = typeof window !== 'undefined' ? `${window.location.origin}/test/${s.accessCode}` : `/test/${s.accessCode}`;

              return (
                <div
                  key={s.id}
                  className="bg-white rounded-2xl border border-gray-100/90 shadow-[0_2px_14px_rgba(0,0,0,0.03)] p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-gray-900">{s.candidateName}</p>
                      {s.candidateEmail && (
                        <p className="text-xs text-gray-400 font-medium">{s.candidateEmail}</p>
                      )}
                      <p className="text-[11px] text-gray-500 font-medium mt-0.5">
                        Role: <strong className="text-gray-700">{s.roleAppliedFor || 'Data Analyst'}</strong>
                      </p>
                    </div>

                    <div>{getStatusBadge(s.status)}</div>
                  </div>

                  <div className="p-2.5 bg-[#F8FBFC] rounded-xl border border-gray-100 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-[10.5px] text-gray-400 font-semibold block">Template</span>
                      <strong className="text-gray-800 text-xs">{s.testTemplate?.name || 'Standard Assessment'}</strong>
                    </div>

                    {s.tabSwitchCount > 0 && (
                      <span className="text-amber-800 font-bold bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 text-[10.5px]">
                        ⚠️ {s.tabSwitchCount} switches
                      </span>
                    )}
                  </div>

                  <div className="pt-2 border-t border-gray-50 flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleCopyLink(s.accessCode, s.id)}
                      className="flex-1 !min-h-[44px]"
                      icon={copiedId === s.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-gray-500" />}
                    >
                      {copiedId === s.id ? 'Copied!' : 'Copy Link'}
                    </Button>

                    <a
                      href={accessUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-11 h-11 rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-600 flex items-center justify-center transition-colors shadow-2xs border border-gray-200 shrink-0"
                      title="Open test link preview"
                      aria-label="Open test link preview"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>

                    <button
                      onClick={() => handleDelete(s.id)}
                      className="w-11 h-11 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center transition-colors cursor-pointer shrink-0 border border-rose-100"
                      title="Delete session"
                      aria-label="Delete session"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table View (>=md) */}
          <div className="hidden md:block">
            <Table
              headers={['Candidate', 'Role Applied', 'Assigned Test', 'Status', 'Tab Switches', 'Access Link', 'Actions']}
              emptyText="No candidates assigned yet. Click 'Assign Test to Candidate' to issue a test link."
            >
              {sessions.map((s) => {
                const accessUrl = typeof window !== 'undefined' ? `${window.location.origin}/test/${s.accessCode}` : `/test/${s.accessCode}`;
                return (
                  <tr key={s.id} className="hover:bg-[#F8FBFC] transition-colors">
                    <td className="px-5 py-4">
                      <p className="text-xs sm:text-sm font-bold text-gray-900">{s.candidateName}</p>
                      {s.candidateEmail && <p className="text-xs text-gray-400 font-medium">{s.candidateEmail}</p>}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-xs text-gray-700 font-medium">
                      {s.roleAppliedFor || 'Data Analyst'}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-xs text-gray-800 font-bold">
                      {s.testTemplate?.name || 'Standard Assessment'}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">{getStatusBadge(s.status)}</td>
                    <td className="px-5 py-4 whitespace-nowrap text-xs">
                      {s.tabSwitchCount > 0 ? (
                        <span className="text-amber-800 font-bold bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200 text-[11px] inline-flex items-center gap-1">
                          ⚠️ {s.tabSwitchCount} switches
                        </span>
                      ) : (
                        <span className="text-gray-400 font-medium">0</span>
                      )}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCopyLink(s.accessCode, s.id)}
                          icon={copiedId === s.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-gray-500" />}
                        >
                          {copiedId === s.id ? 'Copied!' : 'Copy Link'}
                        </Button>
                        <a
                          href={accessUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-8 h-8 rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-400 hover:text-gray-700 flex items-center justify-center transition-colors shadow-2xs"
                          title="Open test link preview"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <button
                        onClick={() => handleDelete(s.id)}
                        className="w-8 h-8 rounded-xl hover:bg-rose-50 text-gray-400 hover:text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
                        title="Delete session"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </Table>
          </div>
        </>
      )}

      {/* Modal: Assign Test to Candidate */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Assign Test to Candidate"
      >
        <form onSubmit={handleCreateCandidate} className="space-y-4">
          {modalError && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-2xl font-semibold flex items-center gap-2">
              <span>⚠️</span>
              <span>{modalError}</span>
            </div>
          )}

          <Input
            label="Candidate Full Name"
            value={candidateName}
            onChange={(e) => setCandidateName(e.target.value)}
            placeholder="e.g. Rahul Sharma"
            required
          />

          <Input
            label="Email Address (Optional)"
            type="email"
            value={candidateEmail}
            onChange={(e) => setCandidateEmail(e.target.value)}
            placeholder="rahul@example.com"
          />

          <Input
            label="Role Applied For"
            value={roleAppliedFor}
            onChange={(e) => setRoleAppliedFor(e.target.value)}
            placeholder="Data Analyst"
            required
          />

          <Select
            label="Assigned Test Template"
            value={selectedTemplateId}
            onChange={(e) => setSelectedTemplateId(e.target.value)}
            options={templates.map((t) => ({ label: `${t.name} (${t.timeLimitMinutes} mins)`, value: t.id }))}
          />

          <div className="pt-4 flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={creating}>
              Generate Test Link
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
