import React, { useState } from 'react';
import apiClient from '../api/client';

export default function WorkflowList({ workflows, workspaceId, onWorkflowCreated }) {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [actionUrl, setActionUrl] = useState('https://httpbin.org/post');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    try {
      const payload = {
        name,
        description,
        workspaceId,
        triggerType: 'WEBHOOK',
        triggerConfig: { format: 'JSON' },
        actions: [
          {
            id: 'node_action_1',
            type: 'HTTP_REQUEST',
            method: 'POST',
            url: actionUrl,
          },
        ],
      };

      const res = await apiClient.post('/api/v1/workflows', payload);
      onWorkflowCreated(res.data.workflow);
      setName('');
      setDescription('');
      setShowCreateModal(false);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to create workflow');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Workflow Orchestrator</h2>
          <p className="text-sm text-slate-400">Configure event triggers, target webhooks, and retry pipelines.</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-lg shadow-indigo-600/30 active:scale-95 transition-all self-start sm:self-auto"
        >
          + Create Workflow
        </button>
      </div>

      {/* Grid of Workflows */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {workflows.map((wf) => (
          <div
            key={wf.id}
            className="p-6 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="px-2.5 py-1 rounded-md text-[10px] font-bold tracking-wider uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  {wf.status}
                </span>
                <span className="text-xs text-slate-500 font-mono">
                  {wf.triggerType}
                </span>
              </div>
              <h3 className="text-base font-bold text-white mb-1">{wf.name}</h3>
              <p className="text-xs text-slate-400 line-clamp-2 mb-4">
                {wf.description || 'No description provided.'}
              </p>
            </div>

            <div className="pt-4 border-t border-slate-800/80 space-y-2">
              <span className="text-[10px] font-medium text-slate-500 block">Webhook Ingestion Endpoint:</span>
              <div className="p-2 rounded-lg bg-slate-950 border border-slate-800/80 text-[11px] font-mono text-indigo-400 truncate select-all">
                /api/v1/webhooks/ingest/{wf.id}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal: Create Workflow */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl relative">
            <h3 className="text-lg font-bold text-white mb-1">Deploy New Workflow</h3>
            <p className="text-xs text-slate-400 mb-6">Define your trigger rules and downstream HTTP webhook target.</p>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Workflow Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Stripe Payment to Slack Sync"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Description (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g., Ingests checkout events and dispatches alert payload"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Downstream Action URL (HTTP POST Target)</label>
                <input
                  type="url"
                  required
                  value={actionUrl}
                  onChange={(e) => setActionUrl(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-200 font-mono focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-md shadow-indigo-600/30"
                >
                  {isSubmitting ? 'Deploying...' : 'Deploy Workflow'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}