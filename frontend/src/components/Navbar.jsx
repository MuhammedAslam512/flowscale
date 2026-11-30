import React from 'react';

export default function Navbar({ user, workspace, activeTab, setActiveTab }) {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800 bg-slate-950/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Brand & Workspace Indicator */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-600 to-cyan-400 flex items-center justify-center font-black text-white text-sm shadow-md shadow-indigo-500/20">
                FS
              </div>
              <span className="text-lg font-bold tracking-tight text-white">FlowScale</span>
            </div>

            <span className="text-slate-600 text-sm">/</span>

            <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-1 rounded-lg text-xs font-medium text-slate-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span>{workspace?.name || 'Default Workspace'}</span>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex items-center gap-1 bg-slate-900/60 p-1 border border-slate-800 rounded-xl">
            <button
              onClick={() => setActiveTab('workflows')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                activeTab === 'workflows'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Workflows
            </button>
            <button
              onClick={() => setActiveTab('observability')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                activeTab === 'observability'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Live Observability (SSE)
            </button>
            <button
              onClick={() => setActiveTab('keys')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                activeTab === 'keys'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              API Keys
            </button>
          </nav>

          {/* User Avatar */}
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-semibold text-white">{user?.fullName || 'Engineer'}</p>
              <p className="text-[10px] text-slate-400">{user?.email || 'admin@flowscale.io'}</p>
            </div>
            <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold text-slate-300">
              {user?.fullName ? user.fullName.charAt(0) : 'U'}
            </div>
          </div>

        </div>
      </div>
    </header>
  );
}