import React, { useEffect, useState } from 'react';

export default function LiveExecutionTimeline({ selectedWorkflowId }) {
  const [logs, setLogs] = useState([]);
  const [connectionStatus, setConnectionStatus] = useState('CONNECTING');

  useEffect(() => {
    if (!selectedWorkflowId) return;

    const streamUrl = `http://localhost:5001/api/v1/executions/${selectedWorkflowId}/stream`;
    const eventSource = new EventSource(streamUrl);

    eventSource.onopen = () => {
      setConnectionStatus('CONNECTED');
    };

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'LOG_UPDATE' && data.log) {
          setLogs((prev) => [data.log, ...prev].slice(0, 50)); // Maintain 50 latest logs
        }
      } catch (err) {
        console.error('SSE Parse Error:', err);
      }
    };

    eventSource.onerror = () => {
      setConnectionStatus('DISCONNECTED');
      eventSource.close();
    };

    return () => {
      eventSource.close();
    };
  }, [selectedWorkflowId]);

  return (
    <div className="space-y-6">
      
      {/* Observability Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Event Observability & SSE Stream</h2>
          <p className="text-sm text-slate-400">Real-time execution telemetry streamed directly from Redis BullMQ queue workers.</p>
        </div>

        {/* Live SSE Status Pill */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs">
          <span
            className={`w-2 h-2 rounded-full ${
              connectionStatus === 'CONNECTED' ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'
            }`}
          />
          <span className="font-mono text-slate-300">{connectionStatus}</span>
        </div>
      </div>

      {/* Log Feed */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
        <div className="p-4 bg-slate-950/60 border-b border-slate-800 text-xs font-mono text-slate-400 flex justify-between">
          <span>EVENT EXECUTION TIMELINE</span>
          <span>LATENCY / STATUS</span>
        </div>

        <div className="divide-y divide-slate-800/60 max-h-[500px] overflow-y-auto">
          {logs.length > 0 ? (
            logs.map((log) => (
              <div key={log.id} className="p-4 flex items-center justify-between text-xs font-mono hover:bg-slate-800/30 transition-colors">
                <div className="flex items-center gap-4">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      log.status === 'SUCCESS'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : log.status === 'RUNNING'
                        ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                    }`}
                  >
                    {log.status}
                  </span>
                  <span className="text-slate-400">ID: {log.id.substring(0, 8)}...</span>
                  <span className="text-slate-500">{new Date(log.createdAt).toLocaleTimeString()}</span>
                </div>

                <div className="flex items-center gap-4 text-slate-300">
                  <span className="text-indigo-400 font-semibold">{log.executionMs}ms</span>
                  <span className="text-slate-500">Retries: {log.retryCount}</span>
                </div>
              </div>
            ))
          ) : (
            <div className="p-12 text-center text-slate-500 text-xs font-mono">
              Listening for incoming webhook payloads... Trigger an event to watch logs stream live.
            </div>
          )}
        </div>
      </div>

    </div>
  );
}