import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Radio, Check, Key, Shield, ExternalLink, Trash2 } from 'lucide-react';

export const Integrations: React.FC = () => {
  const [integrations, setIntegrations] = useState<any[]>([]);
  const [provider, setProvider] = useState('google');
  const [apiKeyOrToken, setApiKeyOrToken] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [message, setMessage] = useState('');

  const fetchIntegrations = async () => {
    try {
      const res = await api.get('/integrations');
      setIntegrations(res.data.integrations || []);
    } catch (err) {
      console.error('Failed to load integrations:', err);
    }
  };

  useEffect(() => {
    fetchIntegrations();
  }, []);

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setConnecting(true);
    setMessage('');
    try {
      await api.post('/integrations/connect', { provider, apiKeyOrToken });
      setApiKeyOrToken('');
      setMessage(`Successfully connected and envelope-encrypted credentials for ${provider}.`);
      fetchIntegrations();
    } catch (err: any) {
      setMessage(`Connection error: ${err.response?.data?.error || err.message}`);
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnect = async (prov: string) => {
    try {
      await api.delete(`/integrations/${prov}`);
      fetchIntegrations();
    } catch (err) {
      console.error('Failed to disconnect:', err);
    }
  };

  const availableProviders = [
    { id: 'groq', name: 'Groq Free Cloud API (Llama 3.3 70B)', desc: 'Ultra-fast, free tier AI strategy, executive condition analysis and 30/60/90-day task roadmaps.' },
    { id: 'google', name: 'Google Search Console & PageSpeed', desc: 'Sync organic clicks, impressions, CTR, queries, and Core Web Vitals.' },
    { id: 'bing', name: 'Microsoft Bing Webmaster Tools', desc: 'Retrieve Bing search queries, crawl errors, and IndexNow URL push status.' },
    { id: 'yahoo', name: 'Yahoo Search / DataForSEO SERP API', desc: 'Authorized third-party ranking observations for Yahoo search engine.' },
    { id: 'anthropic', name: 'Anthropic Claude API', desc: 'AI-generated executive condition analysis and tailored 30/60/90-day task recommendations.' },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <h1 className="text-2xl font-bold text-white tracking-tight">API & Search Engine Integrations</h1>
        <p className="text-sm text-slate-400 mt-1">
          Connect official search engine APIs and AI providers. All credentials are encrypted using AES-256-GCM envelope encryption.
        </p>
      </div>

      {message && (
        <div className="p-4 bg-indigo-950/60 border border-indigo-800 text-indigo-300 text-xs rounded-xl">
          {message}
        </div>
      )}

      {/* Connect Form */}
      <form onSubmit={handleConnect} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-bold text-white">Connect New Provider</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Select Provider</label>
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
            >
              {availableProviders.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">API Key or OAuth Bearer Token</label>
            <input
              type="password"
              required
              value={apiKeyOrToken}
              onChange={(e) => setApiKeyOrToken(e.target.value)}
              placeholder="Paste provider key or token"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={connecting || !apiKeyOrToken}
          className="py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold uppercase tracking-wider transition disabled:opacity-50"
        >
          {connecting ? 'Encrypting & Connecting...' : 'Connect Provider'}
        </button>
      </form>

      {/* Connected Integrations List */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-bold text-white">Configured Providers</h2>
        <div className="space-y-3">
          {availableProviders.map(p => {
            const connected = integrations.find(i => i.provider === p.id);
            return (
              <div
                key={p.id}
                className="p-4 bg-slate-950 border border-slate-800/80 rounded-xl flex items-center justify-between"
              >
                <div>
                  <div className="text-sm font-semibold text-white flex items-center gap-2">
                    <span>{p.name}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider ${connected ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-500'}`}>
                      {connected ? 'Active / Encrypted' : 'Disconnected'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 mt-1">{p.desc}</div>
                </div>

                {connected && (
                  <button
                    onClick={() => handleDisconnect(p.id)}
                    className="p-2 text-slate-500 hover:text-rose-400 transition"
                    title="Disconnect"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
