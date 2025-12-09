'use client';

import { useState } from 'react';
import {
  Zap,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Play,
  RotateCcw,
} from 'lucide-react';
import type { UpcredErrorInsight, UpcredErrorCategory } from '@/lib/validation';

// Extended result type with AI enhancement fields
interface EnhancedErrorResult extends UpcredErrorInsight {
  severity?: 'critical' | 'high' | 'medium' | 'low';
  impact?: string;
  aiEnhanced?: boolean;
  aiConfidence?: number;
}

const SEVERITY_INFO: Record<string, { label: string; color: string; bgColor: string }> = {
  critical: { label: '🔴 Critical', color: 'text-red-400', bgColor: 'bg-red-500/20' },
  high: { label: '🟠 High', color: 'text-orange-400', bgColor: 'bg-orange-500/20' },
  medium: { label: '🟡 Medium', color: 'text-yellow-400', bgColor: 'bg-yellow-500/20' },
  low: { label: '🟢 Low', color: 'text-green-400', bgColor: 'bg-green-500/20' },
};

const CATEGORY_INFO: Record<UpcredErrorCategory, { label: string; color: string; bgColor: string }> = {
  FUJI_7702_UNSUPPORTED: {
    label: 'ERC-7702 Not Supported',
    color: 'text-red-400',
    bgColor: 'bg-red-500/10',
  },
  THIRDWEB_BUNDLER_ERROR: {
    label: 'Bundler Error',
    color: 'text-orange-400',
    bgColor: 'bg-orange-500/10',
  },
  RPC_RATE_LIMIT_OR_UNAVAILABLE: {
    label: 'RPC Issue',
    color: 'text-yellow-400',
    bgColor: 'bg-yellow-500/10',
  },
  FACILITATOR_UNDERFUNDED: {
    label: 'Insufficient Funds',
    color: 'text-red-400',
    bgColor: 'bg-red-500/10',
  },
  INVALID_CHAIN_ID: {
    label: 'Wrong Chain',
    color: 'text-purple-400',
    bgColor: 'bg-purple-500/10',
  },
  SMART_ACCOUNT_ERROR: {
    label: 'Smart Account Error',
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/10',
  },
  SIGNATURE_ERROR: {
    label: 'Signature Error',
    color: 'text-pink-400',
    bgColor: 'bg-pink-500/10',
  },
  UNKNOWN: {
    label: 'Unknown Error',
    color: 'text-gray-400',
    bgColor: 'bg-gray-500/10',
  },
};

const SAMPLE_ERRORS = [
  {
    name: 'ERC-7702 Error (Most Common on Fuji)',
    json: JSON.stringify({
      error: 'Settlement error',
      code: 'BUNDLER_CALL_FAILED',
      details: {
        code: 'UNSUPPORTED_FEATURE',
        message: 'Chain does not support EIP-7702',
        chain: { id: 43113, name: 'Avalanche Fuji' },
        bundlerUrl: 'https://bundler.thirdweb.com/43113',
        innerError: {
          code: -32603,
          message: 'EIP-7702 delegation is not supported on this chain',
          data: {
            chainId: 43113,
            supportedModes: ['ERC-4337'],
            requestedMode: 'ERC-7702',
          },
        },
        suggestion: 'Use ERC-4337 smart accounts instead',
      },
      timestamp: new Date().toISOString(),
    }, null, 2),
  },
  {
    name: 'Thirdweb Bundler Error (AA21)',
    json: JSON.stringify({
      error: 'UserOperation failed',
      code: 'BUNDLER_CALL_FAILED',
      details: {
        bundlerUrl: 'https://bundler.thirdweb.com/43113',
        userOpHash: '0x1234567890abcdef1234567890abcdef12345678',
        reason: "AA21 didn't pay prefund",
        innerError: {
          code: -32500,
          message: 'execution reverted',
        },
      },
    }, null, 2),
  },
  {
    name: 'RPC Rate Limit Error',
    json: JSON.stringify({
      error: 'RPC Error',
      code: 'NETWORK_ERROR',
      details: {
        reason: 'rate limit exceeded',
        retryAfter: 60,
        endpoint: 'api.avax-test.network',
        statusCode: 429,
        message: 'Too Many Requests - reduce your request rate',
        suggestion: 'Use a dedicated RPC provider like Alchemy or Infura',
      },
    }, null, 2),
  },
  {
    name: 'Facilitator Underfunded',
    json: JSON.stringify({
      error: 'Transaction failed',
      code: 'INSUFFICIENT_FUNDS',
      details: {
        account: '0x1234567890123456789012345678901234567890',
        required: '0.001 AVAX',
        available: '0.0001 AVAX',
        message: 'insufficient funds for gas * price + value',
        suggestion: 'Fund your facilitator wallet with at least 0.2 AVAX',
      },
    }, null, 2),
  },
  {
    name: 'Thirdweb 500 Internal Error',
    json: JSON.stringify({
      error: 'Settlement error',
      statusCode: 500,
      message: 'Internal Server Error',
      details: {
        bundlerUrl: 'https://bundler.thirdweb.com/43113',
        timestamp: new Date().toISOString(),
      },
    }, null, 2),
  },
];

export default function ErrorInterpreter() {
  const [errorJson, setErrorJson] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isTestLoading, setIsTestLoading] = useState(false);
  const [result, setResult] = useState<EnhancedErrorResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Load sample error for easy demo
  const loadSampleError = () => {
    setErrorJson(SAMPLE_ERRORS[0].json);
    setResult(null);
    setError(null);
  };
  
  const handleInterpret = async () => {
    if (!errorJson.trim()) {
      setError('Please enter an error JSON');
      return;
    }
    
    setIsLoading(true);
    setError(null);
    setResult(null);
    
    try {
      const response = await fetch('/api/errors/interpret', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ errorJson }),
      });
      
      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || 'Interpretation failed');
      }
      
      setResult(data.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleTestX402 = async (scenario: string) => {
    setIsTestLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/test-x402', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scenario }),
      });
      
      const data = await response.json();
      
      // If it's an error response, use it for interpretation
      if (!response.ok || data.error) {
        setErrorJson(JSON.stringify(data, null, 2));
        // Auto-interpret
        setTimeout(() => handleInterpret(), 100);
      } else {
        setError('Test succeeded - no error to interpret');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Test failed');
    } finally {
      setIsTestLoading(false);
    }
  };
  
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };
  
  return (
    <div>
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-white mb-2">Error Interpreter</h2>
        <p className="text-gray-400 mb-4">
          Paste your x402 / Thirdweb error JSON to get human-readable explanations and fixes.
        </p>
        <button
          onClick={loadSampleError}
          className="inline-flex items-center gap-2 px-4 py-2 bg-upcred-accent/10 text-upcred-accent border border-upcred-accent/30 rounded-lg hover:bg-upcred-accent/20 transition-colors text-sm font-medium"
        >
          <Play className="w-4 h-4" />
          Load Sample Error (For Judges)
        </button>
      </div>
      
      <div className="grid lg:grid-cols-2 gap-8">
        {/* Input Section */}
        <div className="space-y-6">
          {/* Error Input */}
          <div className="bg-upcred-surface border border-upcred-border rounded-2xl p-6">
            <label className="input-label flex items-center gap-2 mb-3">
              <AlertTriangle className="w-4 h-4" />
              Paste Error JSON
            </label>
            <textarea
              value={errorJson}
              onChange={(e) => setErrorJson(e.target.value)}
              className="input-field font-mono text-sm h-64 resize-none"
              placeholder={`{
  "error": "Settlement error",
  "details": {
    "message": "Chain does not support EIP-7702"
  }
}`}
            />
            
            <div className="flex gap-3 mt-4">
              <button
                onClick={handleInterpret}
                disabled={isLoading}
                className="flex-1 btn-primary flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Interpreting...
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    Interpret Error
                  </>
                )}
              </button>
              <button
                onClick={() => {
                  setErrorJson('');
                  setResult(null);
                  setError(null);
                }}
                className="btn-secondary px-3"
                title="Clear"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
          
          {/* Sample Errors */}
          <div className="bg-upcred-surface border border-upcred-border rounded-2xl p-6">
            <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-4">
              Try Sample Errors
            </h4>
            <div className="space-y-2">
              {SAMPLE_ERRORS.map((sample) => (
                <button
                  key={sample.name}
                  onClick={() => setErrorJson(sample.json)}
                  className="w-full text-left p-3 bg-upcred-bg border border-upcred-border rounded-lg hover:border-upcred-accent/50 transition-colors"
                >
                  <span className="text-sm text-white">{sample.name}</span>
                </button>
              ))}
            </div>
          </div>
          
          {/* Test x402 Endpoint */}
          <div className="bg-upcred-surface border border-upcred-border rounded-2xl p-6">
            <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-4">
              Simulate x402 Errors
            </h4>
            <p className="text-xs text-gray-500 mb-4">
              Test the interpreter with simulated x402 errors from our mock endpoint.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { scenario: '7702_error', label: 'ERC-7702 Error' },
                { scenario: 'bundler_error', label: 'Bundler Error' },
                { scenario: 'rpc_error', label: 'RPC Error' },
                { scenario: 'underfunded', label: 'Underfunded' },
              ].map(({ scenario, label }) => (
                <button
                  key={scenario}
                  onClick={() => handleTestX402(scenario)}
                  disabled={isTestLoading}
                  className="flex items-center justify-center gap-2 p-2 bg-upcred-bg border border-upcred-border rounded-lg text-sm text-gray-300 hover:text-white hover:border-upcred-accent/50 transition-colors disabled:opacity-50"
                >
                  <Play className="w-3 h-3" />
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
        
        {/* Results Section */}
        <div className="space-y-6">
          {error && (
            <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl">
              <div className="flex items-center gap-2 text-red-400">
                <AlertTriangle className="w-5 h-5" />
                <span className="font-medium">{error}</span>
              </div>
            </div>
          )}
          
          {result && (
            <>
              {/* Category Badge */}
              <div className={`p-6 rounded-2xl border ${CATEGORY_INFO[result.category].bgColor} border-upcred-border`}>
                <div className="flex items-center flex-wrap gap-3 mb-4">
                  <span className={`px-3 py-1 rounded-full text-sm font-semibold ${CATEGORY_INFO[result.category].color} ${CATEGORY_INFO[result.category].bgColor}`}>
                    {CATEGORY_INFO[result.category].label}
                  </span>
                  {/* Severity Badge */}
                  {result.severity && SEVERITY_INFO[result.severity] && (
                    <span className={`px-3 py-1 rounded-full text-sm font-semibold ${SEVERITY_INFO[result.severity].color} ${SEVERITY_INFO[result.severity].bgColor}`}>
                      {SEVERITY_INFO[result.severity].label}
                    </span>
                  )}
                  {/* AI Enhanced Badge */}
                  {result.aiEnhanced && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-purple-500/20 text-purple-400 border border-purple-500/30">
                      <Zap className="w-3 h-3" />
                      AI-enhanced explanation
                      {result.aiConfidence && (
                        <span className="text-purple-500 ml-1">
                          ({Math.round(result.aiConfidence * 100)}% confidence)
                        </span>
                      )}
                    </span>
                  )}
                  <span className="text-xs text-gray-500 font-mono">{result.category}</span>
                </div>
                
                <h3 className="text-xl font-bold text-white mb-2">{result.summary}</h3>
                <p className="text-gray-300 leading-relaxed">{result.details}</p>
                
                {/* Impact section if available */}
                {result.impact && (
                  <div className="mt-4 p-3 bg-upcred-bg/50 rounded-lg border border-upcred-border">
                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Impact: </span>
                    <span className="text-sm text-gray-300">{result.impact}</span>
                  </div>
                )}
              </div>
              
              {/* Recommended Actions */}
              <div className="bg-upcred-surface border border-upcred-border rounded-2xl p-6">
                <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-4 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-upcred-accent" />
                  Recommended Actions
                </h4>
                <ol className="space-y-3">
                  {result.recommendedActions.map((action, idx) => (
                    <li key={idx} className="flex gap-3">
                      <span className="flex-shrink-0 w-6 h-6 rounded-full bg-upcred-accent/20 text-upcred-accent text-sm font-semibold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span className="text-gray-300">{action}</span>
                    </li>
                  ))}
                </ol>
              </div>
              
              {/* Raw Error Preview */}
              {result.rawErrorPreview && (
                <div className="bg-upcred-surface border border-upcred-border rounded-2xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wide">
                      Raw Error Preview
                    </h4>
                    <button
                      onClick={() => copyToClipboard(result.rawErrorPreview || '')}
                      className="flex items-center gap-1 text-xs text-gray-500 hover:text-white transition-colors"
                    >
                      <Copy className="w-3 h-3" />
                      Copy
                    </button>
                  </div>
                  <pre className="text-xs text-gray-400 font-mono overflow-x-auto p-3 bg-upcred-bg rounded-lg">
                    {result.rawErrorPreview}
                  </pre>
                </div>
              )}
            </>
          )}
          
          {/* Placeholder */}
          {!result && !error && (
            <div className="p-12 bg-upcred-surface border border-upcred-border border-dashed rounded-2xl text-center">
              <Zap className="w-12 h-12 text-gray-600 mx-auto mb-4" />
              <p className="text-gray-400 mb-2">
                Paste an error JSON or try a sample to get started.
              </p>
              <p className="text-xs text-gray-500">
                Supports Thirdweb bundler errors, x402 settlement errors, RPC errors, and more.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
