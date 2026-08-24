'use client';

import React, { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Table } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Plus, Copy, Check, ExternalLink, Trash2 } from 'lucide-react';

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
        return <Badge variant="teal">Completed</Badge>;
      case 'in_progress':
        return <Badge variant="amber">In Progress</Badge>;
      default:
        return <Badge variant="gray">Not Started</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Candidates & Test Sessions</h1>
          <p className="text-xs text-gray-500 mt-1">
            Assign tests to candidates, track completion status, and generate unique access links.
          </p>
        </div>
        <Button onClick={() => setIsModalOpen(true)} icon={<Plus className="w-4 h-4" />}>
          Assign Test to Candidate
        </Button>
      </div>

      {loading ? (
        <div className="p-12 text-center text-sm text-gray-500 bg-white rounded-lg border border-gray-200">
          Loading candidate sessions...
        </div>
      ) : (
        <Table
          headers={['Candidate', 'Role Applied', 'Assigned Test', 'Status', 'Tab Switches', 'Access Link', 'Actions']}
          emptyText="No candidates assigned yet. Click 'Assign Test to Candidate' to issue a test link."
        >
          {sessions.map((s) => {
            const accessUrl = typeof window !== 'undefined' ? `${window.location.origin}/test/${s.accessCode}` : `/test/${s.accessCode}`;
            return (
              <tr key={s.id} className="hover:bg-gray-50/60 transition-colors">
                <td className="px-4 py-3">
                  <p className="text-xs font-bold text-gray-900">{s.candidateName}</p>
                  {s.candidateEmail && <p className="text-[11px] text-gray-500">{s.candidateEmail}</p>}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-xs text-gray-700">{s.roleAppliedFor || 'Data Analyst'}</td>
                <td className="px-4 py-3 whitespace-nowrap text-xs text-gray-800 font-medium">
                  {s.testTemplate?.name || 'Standard Assessment'}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">{getStatusBadge(s.status)}</td>
                <td className="px-4 py-3 whitespace-nowrap text-xs">
                  {s.tabSwitchCount > 0 ? (
                    <span className="text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                      ⚠️ {s.tabSwitchCount} switches
                    </span>
                  ) : (
                    <span className="text-gray-400">0</span>
                  )}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <div className="flex items-center gap-1.5">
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
                      className="text-gray-400 hover:text-gray-700 p-1"
                      title="Open test link preview"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <button
                    onClick={() => handleDelete(s.id)}
                    className="text-gray-400 hover:text-rose-600 p-1 rounded-md hover:bg-gray-100 transition-colors"
                    title="Delete session"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            );
          })}
        </Table>
      )}

      {/* Modal: Assign Test to Candidate */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Assign Test to Candidate"
      >
        <form onSubmit={handleCreateCandidate} className="space-y-4">
          {modalError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-md">
              {modalError}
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

          <div className="pt-2 flex justify-end gap-2">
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
