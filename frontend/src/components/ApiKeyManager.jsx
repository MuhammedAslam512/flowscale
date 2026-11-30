import React, { useState, useEffect } from 'react';
import apiClient from '../api/client';

export default function ApiKeyManager({ workspaceId }) {
  const [keys, setKeys] = useState([]);
  const [keyName, setKeyName] = useState('');
  const [newKeyModal, setNewKeyModal] = useState(null);

  const fetchKeys = async () => {
    try {
      const res = await apiClient.get(`/api/v1/keys/workspace/${workspaceId}`);
      setKeys(res.data.keys || []);
    } catch (err) {
      console.error('Fetch Keys Error:', err);
    }
  };

  useEffect(() => {
    if (workspaceId) fetchKeys();
  }, [workspaceId]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!keyName.trim()) return;

    try {
      const res = await apiClient.post('/api/v1/keys', {
        name: keyName,
        workspaceId,
      });

      setNewKeyModal(res.data.apiKey);
      setKeyName('');
      fetchKeys();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to generate key');
    }
  };

  const handleRevoke = async (keyId) => {
    if (!confirm('Are you sure you want to permanently revoke this API Key?')) return;
    try {
      await apiClient.delete(`/api/v1/keys/${keyId}`);
      fetchKeys();
    } catch (err) {
      alert('Failed to revoke API key');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">API Keys & Ingestion Tokens</h2>
          <p className="text-sm text-slate-400">Generate cryptographically secure tokens for programmatic workflow ingestion.</p>
        </div>
      </div>

      {/* Creation Bar */}
      <form onSubmit={handleGenerate} className="flex gap-3 max-w-xl">
        <input
          type="text"
          required
          placeholder="Key Description (e.g., Zapier Webhook Production)"
          value={keyName}
          onChange={(e) => setKeyName(e.target.value)}
          className="flex-grow px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
        />
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-md shadow-indigo-600/30 active:scale-95 transition-all whitespace-nowrap"
        >
          Generate Secret Key
        </button>
      </form>

      {/* Active Keys Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
        <table className="w-full text-left text-xs font-mono text-slate-300">
          <thead className="bg-slate-950/60 uppercase tracking-wider text-slate-400 border-b border-slate-800">
            <tr>
              <th className="px-6 py-4">Name</th>
              <th className="px-6 py-4">Token Prefix</th>
              <th className="px-6 py-4">Created</th>
              <th className="px-6 py-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {keys.length > 0 ? (
              keys.map((k) => (
                <tr key={k.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="px-6 py-4 font-sans font-semibold text-white">{k.name}</td>
                  <td className="px-6 py-4 text-indigo-400 font-bold">{k.prefix}••••••••</td>
                  <td className="px-6 py-4 text-slate-500">{new Date(k.createdAt).toLocaleDateString()}</td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => handleRevoke(k.id)}
                      className="text-rose-400 hover:text-rose-300 font-sans text-xs hover:underline"
                    >
                      Revoke
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={4} className="px-6 py-8 text-center text-slate-500 font-sans">
                  No programmatic API keys generated yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Reveal Secret Modal (Shown Only Once) */}
      {newKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-slate-900 border border-indigo-500/40 rounded-2xl p-6 shadow-2xl relative">
            <h3 className="text-lg font-bold text-white mb-2">Save Your API Key Secret</h3>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              Please copy this secret key and store it securely. For security reasons, <span className="text-rose-400 font-semibold">you will not be able to view it again.</span>
            </p>

            <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl font-mono text-xs text-indigo-400 select-all break-all mb-6">
              {newKeyModal}
            </div>

            <button
              onClick={() => setNewKeyModal(null)}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs"
            >
              I Have Saved My Secret Key
            </button>
          </div>
        </div>
      )}

    </div>
  );
}