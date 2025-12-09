'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  Info,
  ExternalLink,
  Star,
  Wallet,
  Globe,
  Cpu,
} from 'lucide-react';
import type { SetupValidationOutput, ValidationIssue } from '@/lib/validation';

interface FormData {
  rpcUrl: string;
  chainId: string;
  facilitatorAddress: string;
  agentAddress: string;
  usesErc4337: boolean;
}

const DEFAULT_FORM: FormData = {
  rpcUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
  chainId: '43113',
  facilitatorAddress: '',
  agentAddress: '',
  usesErc4337: true,
};

// Sample config for easy demo
const EXAMPLE_CONFIG: FormData = {
  rpcUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
  chainId: '43113',
  facilitatorAddress: '0x742d35Cc6634C0532925a3b844Bc9e7595f12345',
  agentAddress: '0xABcD123456789012345678901234567890abCDeF',
  usesErc4337: true,
};

export default function SetupWizard() {
  const [formData, setFormData] = useState<FormData>(DEFAULT_FORM);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<SetupValidationOutput | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Load example config for easy demo
  const loadExampleConfig = () => {
    setFormData(EXAMPLE_CONFIG);
    setResult(null);
    setError(null);
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setResult(null);
    
    try {
      const response = await fetch('/api/setup/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rpcUrl: formData.rpcUrl,
          chainId: parseInt(formData.chainId, 10),
          facilitatorAddress: formData.facilitatorAddress,
          agentAddress: formData.agentAddress || null,
          usesErc4337: formData.usesErc4337,
        }),
      });
      
      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || 'Validation failed');
      }
      
      setResult(data.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <div>
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-white mb-2">Setup Wizard</h2>
        <p className="text-gray-400 mb-4">
          Validate your Avalanche Fuji + Thirdweb + x402 configuration before you start building.
        </p>
        <button
          onClick={loadExampleConfig}
          className="inline-flex items-center gap-2 px-4 py-2 bg-upcred-accent/10 text-upcred-accent border border-upcred-accent/30 rounded-lg hover:bg-upcred-accent/20 transition-colors text-sm font-medium"
        >
          <Cpu className="w-4 h-4" />
          Load Example Config (For Judges)
        </button>
      </div>
      
      <div className="grid lg:grid-cols-2 gap-8">
        {/* Form */}
        <div className="bg-upcred-surface border border-upcred-border rounded-2xl p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* RPC URL */}
            <div>
              <label className="input-label flex items-center gap-2">
                <Globe className="w-4 h-4" />
                Fuji RPC URL
              </label>
              <input
                type="url"
                value={formData.rpcUrl}
                onChange={(e) => setFormData({ ...formData, rpcUrl: e.target.value })}
                className="input-field font-mono text-sm"
                placeholder="https://api.avax-test.network/ext/bc/C/rpc"
                required
              />
              <p className="mt-1 text-xs text-gray-500">
                We recommend using Alchemy or Infura instead of public endpoints.
              </p>
            </div>
            
            {/* Chain ID */}
            <div>
              <label className="input-label flex items-center gap-2">
                <Cpu className="w-4 h-4" />
                Chain ID
              </label>
              <input
                type="number"
                value={formData.chainId}
                onChange={(e) => setFormData({ ...formData, chainId: e.target.value })}
                className="input-field"
                placeholder="43113"
                required
              />
              <p className="mt-1 text-xs text-gray-500">
                Must be 43113 for Avalanche Fuji testnet.
              </p>
            </div>
            
            {/* Facilitator Address */}
            <div>
              <label className="input-label flex items-center gap-2">
                <Wallet className="w-4 h-4" />
                Facilitator / Server Wallet Address
              </label>
              <input
                type="text"
                value={formData.facilitatorAddress}
                onChange={(e) => setFormData({ ...formData, facilitatorAddress: e.target.value })}
                className="input-field font-mono text-sm"
                placeholder="0x..."
                pattern="^0x[a-fA-F0-9]{40}$"
                required
              />
              <p className="mt-1 text-xs text-gray-500">
                The wallet that sponsors gas for x402 transactions.
              </p>
            </div>
            
            {/* Agent Address (optional) */}
            <div>
              <label className="input-label flex items-center gap-2">
                <Star className="w-4 h-4" />
                Agent Address (optional)
              </label>
              <input
                type="text"
                value={formData.agentAddress}
                onChange={(e) => setFormData({ ...formData, agentAddress: e.target.value })}
                className="input-field font-mono text-sm"
                placeholder="0x..."
                pattern="^0x[a-fA-F0-9]{40}$"
              />
              <p className="mt-1 text-xs text-gray-500">
                Enter to fetch Reap Protocol trust metrics (ERC-8004).
              </p>
            </div>
            
            {/* ERC-4337 Toggle */}
            <div>
              <label className="input-label">Smart Account Type</label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    checked={formData.usesErc4337}
                    onChange={() => setFormData({ ...formData, usesErc4337: true })}
                    className="w-4 h-4 text-upcred-accent"
                  />
                  <span className="text-sm text-gray-300">
                    ERC-4337 <span className="text-upcred-accent">(recommended)</span>
                  </span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    checked={!formData.usesErc4337}
                    onChange={() => setFormData({ ...formData, usesErc4337: false })}
                    className="w-4 h-4 text-red-500"
                  />
                  <span className="text-sm text-gray-300">
                    ERC-7702 <span className="text-red-400">(not supported on Fuji!)</span>
                  </span>
                </label>
              </div>
            </div>
            
            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full btn-primary flex items-center justify-center gap-2 py-3"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Validating...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-5 h-5" />
                  Validate Setup
                </>
              )}
            </button>
          </form>
        </div>
        
        {/* Results */}
        <div className="space-y-6">
          {error && (
            <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl">
              <div className="flex items-center gap-2 text-red-400">
                <XCircle className="w-5 h-5" />
                <span className="font-medium">Error</span>
              </div>
              <p className="mt-2 text-sm text-gray-300">{error}</p>
            </div>
          )}
          
          {result && (
            <>
              {/* Status Banner */}
              <div 
                className={`p-6 rounded-2xl border ${
                  result.isValid
                    ? 'bg-upcred-accent/10 border-upcred-accent/30'
                    : 'bg-red-500/10 border-red-500/30'
                }`}
              >
                <div className="flex items-center gap-3">
                  {result.isValid ? (
                    <CheckCircle2 className="w-8 h-8 text-upcred-accent" />
                  ) : (
                    <XCircle className="w-8 h-8 text-red-400" />
                  )}
                  <div>
                    <h3 className={`text-xl font-bold ${result.isValid ? 'text-upcred-accent' : 'text-red-400'}`}>
                      {result.isValid ? 'Configuration Valid!' : 'Issues Found'}
                    </h3>
                    <p className="text-sm text-gray-400">
                      {result.issues.filter(i => i.severity === 'error').length} errors,{' '}
                      {result.issues.filter(i => i.severity === 'warning').length} warnings
                    </p>
                  </div>
                </div>
              </div>
              
              {/* Issues List */}
              {result.issues.length > 0 && (
                <div className="space-y-4">
                  <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wide">
                    Issues
                  </h4>
                  {result.issues.map((issue, idx) => (
                    <IssueCard key={idx} issue={issue} />
                  ))}
                </div>
              )}
              
              {/* Facilitator Balance */}
              {result.facilitatorBalance && (
                <div className="p-4 bg-upcred-surface border border-upcred-border rounded-xl">
                  <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">
                    Facilitator Balance
                  </h4>
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-bold text-white">
                      {result.facilitatorBalance.avax.toFixed(4)} AVAX
                    </span>
                    <span 
                      className={`px-3 py-1 rounded-full text-sm font-medium ${
                        result.facilitatorBalance.isLow
                          ? 'bg-red-500/20 text-red-400'
                          : 'bg-upcred-accent/20 text-upcred-accent'
                      }`}
                    >
                      {result.facilitatorBalance.isLow ? 'Low Balance' : 'Healthy'}
                    </span>
                  </div>
                </div>
              )}
              
              {/* RPC Health */}
              {result.rpcHealth && (
                <div className="p-4 bg-upcred-surface border border-upcred-border rounded-xl">
                  <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">
                    RPC Health
                  </h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-xs text-gray-500">Status</span>
                      <div className="flex items-center gap-2 mt-1">
                        <div className={`status-dot ${result.rpcHealth.isReachable ? 'ok' : 'error'}`} />
                        <span className="text-white">
                          {result.rpcHealth.isReachable ? 'Connected' : 'Unreachable'}
                        </span>
                      </div>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">Latency</span>
                      <div className="text-white mt-1">
                        {result.rpcHealth.latencyMs ? `${result.rpcHealth.latencyMs}ms` : 'N/A'}
                      </div>
                    </div>
                  </div>
                  {result.rpcHealth.isPublicEndpoint && (
                    <div className="mt-3 flex items-center gap-2 text-yellow-400 text-sm">
                      <AlertTriangle className="w-4 h-4" />
                      Using public endpoint (may be rate limited)
                    </div>
                  )}
                </div>
              )}
              
              {/* Agent Trust */}
              {result.agentTrust && (
                <div className="p-4 bg-purple-500/10 border border-purple-500/30 rounded-xl">
                  <div className="flex items-center gap-2 mb-3">
                    <Star className="w-5 h-5 text-purple-400" />
                    <h4 className="text-sm font-semibold text-purple-300">
                      Reap Protocol Trust Metrics
                    </h4>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <span className="text-xs text-gray-500">Rating</span>
                      <div className="text-xl font-bold text-white">
                        {result.agentTrust.avgRating.toFixed(1)} / 5.0
                      </div>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">Jobs</span>
                      <div className="text-xl font-bold text-white">
                        {result.agentTrust.totalJobs}
                      </div>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">Volume</span>
                      <div className="text-xl font-bold text-white">
                        ${result.agentTrust.totalVolumeUsd.toLocaleString()}
                      </div>
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-gray-500">
                    Powered by ERC-8004 • Data from Reap Protocol
                  </p>
                  <p className="mt-2 text-xs text-yellow-500/80 bg-yellow-500/10 p-2 rounded">
                    ⚠️ <strong>Demo/mock data</strong> in this MVP. The client adapter is ready to wire to real ERC-8004 contracts or the Reap API.
                  </p>
                </div>
              )}
            </>
          )}
          
          {/* Placeholder when no results */}
          {!result && !error && (
            <div className="p-8 bg-upcred-surface border border-upcred-border border-dashed rounded-2xl text-center">
              <Info className="w-12 h-12 text-gray-600 mx-auto mb-4" />
              <p className="text-gray-400">
                Fill in your configuration and click &quot;Validate Setup&quot; to check for issues.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function IssueCard({ issue }: { issue: ValidationIssue }) {
  const [expanded, setExpanded] = useState(false);
  const isError = issue.severity === 'error';
  
  return (
    <div 
      className={`p-4 rounded-xl border ${
        isError
          ? 'bg-red-500/5 border-red-500/30'
          : 'bg-yellow-500/5 border-yellow-500/30'
      }`}
    >
      <div className="flex items-start gap-3">
        {isError ? (
          <XCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
        ) : (
          <AlertTriangle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
        )}
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h5 className={`font-semibold ${isError ? 'text-red-400' : 'text-yellow-400'}`}>
              {issue.title}
            </h5>
            <span className="px-2 py-0.5 bg-upcred-surface rounded text-xs text-gray-500 font-mono">
              {issue.code}
            </span>
          </div>
          <p className="text-sm text-gray-300 mt-1">{issue.description}</p>
          
          {expanded && (
            <div className="mt-3 p-3 bg-upcred-bg rounded-lg">
              <p className="text-sm text-gray-400 mb-2">
                <strong className="text-white">Recommendation:</strong>
              </p>
              <p className="text-sm text-gray-300 whitespace-pre-wrap">
                {issue.recommendation}
              </p>
              {issue.docsLink && (
                <a
                  href={issue.docsLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 mt-2 text-sm text-upcred-accent hover:underline"
                >
                  View Documentation
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          )}
          
          <button
            onClick={() => setExpanded(!expanded)}
            className="mt-2 text-sm text-gray-500 hover:text-white transition-colors"
          >
            {expanded ? 'Show less' : 'Show fix →'}
          </button>
        </div>
      </div>
    </div>
  );
}
