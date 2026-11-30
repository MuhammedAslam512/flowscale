import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import WorkflowList from './components/WorkflowList';
import LiveExecutionTimeline from './components/LiveExecutionTimeline';
import ApiKeyManager from './components/ApiKeyManager';
import apiClient from './api/client';

export default function App() {
  const [activeTab, setActiveTab] = useState('workflows');
  const [user, setUser] = useState(null);
  const [workspace, setWorkspace] = useState(null);
  const [workflows, setWorkflows] = useState([]);

  // Auto-authenticate or retrieve active session for development
  useEffect(() => {
    const initSession = async () => {
      try {
        const email = 'engineer@flowscale.io';
        const password = 'password123';

        // Attempt login or fallback register
        let res;
        try {
          res = await apiClient.post('/api/auth/login', { email, password });
        } catch {
          res = await apiClient.post('/api/auth/register', {
            email,
            password,
            fullName: 'Principal Architect',
            workspaceName: 'Acme Observability',
          });
        }

        localStorage.setItem('flowscale_token', res.data.token);
        setUser(res.data.user);
        setWorkspace(res.data.workspace);

        // Populate sample workflow
        setWorkflows([
          {
            id: 'demo-workflow-01',
            name: 'Stripe Payment Ingestion to Slack',
            description: 'Processes incoming Stripe webhooks and dispatches alert payload to team Slack.',
            status: 'ACTIVE',
            triggerType: 'WEBHOOK',
          },
        ]);
      } catch (err) {
        console.error('Session Initialization Failed:', err);
      }
    };

    initSession();
  }, []);

  const handleWorkflowCreated = (newWorkflow) => {
    setWorkflows((prev) => [newWorkflow, ...prev]);
    setActiveTab('workflows');
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col font-sans">
      <Navbar
        user={user}
        workspace={workspace}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      <main className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {activeTab === 'workflows' && (
          <WorkflowList
            workflows={workflows}
            workspaceId={workspace?.id}
            onWorkflowCreated={handleWorkflowCreated}
          />
        )}

        {activeTab === 'observability' && (
          <LiveExecutionTimeline selectedWorkflowId={workflows[0]?.id || 'demo-workflow-01'} />
        )}

        {activeTab === 'keys' && (
          <ApiKeyManager workspaceId={workspace?.id} />
        )}
      </main>

      <footer className="py-6 border-t border-slate-900 text-center text-xs text-slate-600">
        FlowScale Engine — Enterprise Workflow Automation & Observability Platform
      </footer>
    </div>
  );
}