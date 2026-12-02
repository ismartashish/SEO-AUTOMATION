import React from 'react';
import { ShieldCheck, Lock, AlertTriangle, Key } from 'lucide-react';

export const Settings: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <h1 className="text-2xl font-bold text-white tracking-tight">Security & Encryption Architecture</h1>
        <p className="text-sm text-slate-400 mt-1">
          Cryptographic threat model, WebCrypto implementation, and master key specifications.
        </p>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 lg:p-8 space-y-6 shadow-xl">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <ShieldCheck className="w-5 h-5 text-indigo-400" />
          <h2 className="text-base font-bold text-white">Cryptographic Threat Model & Guarantees</h2>
        </div>

        <div className="space-y-4 text-xs text-slate-300 leading-relaxed">
          <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
            <h3 className="font-bold text-indigo-400 uppercase tracking-wider">What Client-Side E2EE Protects</h3>
            <p>
              When a user encrypts an audit report in the browser using WebCrypto (PBKDF2 SHA-256 with 100,000 iterations + AES-256-GCM),
              only ciphertext, initialization vectors (IV), and salts are stored on the database server.
              The server, database administrators, and cloud backups cannot read the encrypted findings without your client passphrase.
            </p>
          </div>

          <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
            <h3 className="font-bold text-amber-400 uppercase tracking-wider">What E2EE Does Not Protect (Operational Reality)</h3>
            <p>
              The backend crawler worker must inspect website HTML in plaintext during the crawl phase to execute technical,
              on-page, and accessibility checks. Therefore, the live crawl process is NOT end-to-end encrypted; E2EE applies to
              the persisted report objects stored after browser-side encryption.
            </p>
          </div>

          <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
            <h3 className="font-bold text-emerald-400 uppercase tracking-wider">Data Sent to AI Provider (Anthropic)</h3>
            <p>
              Full website source code is NEVER transmitted to Anthropic. Only aggregated category scores, crawl statistics,
              and capped issue fingerprints are sent with strict schema validation to generate the 30/60/90-day improvement plan.
            </p>
          </div>

          <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
            <h3 className="font-bold text-rose-400 uppercase tracking-wider">Passphrase Loss Notice</h3>
            <p>
              Because decryption keys are never transmitted to or held by the backend, losing a report passphrase means encrypted
              report data is permanently unrecoverable.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
