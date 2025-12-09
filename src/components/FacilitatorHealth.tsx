'use client';

import { useState, useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';

// Types matching our API responses
interface FacilitatorCheck {
  id: string;
  address: string;
  balanceAvax: number;
  rpcLatencyMs: number;
  status: 'OK' | 'LOW_BALANCE' | 'RPC_FAIL' | 'CONFIG_ERROR';
  errorMessage: string | null;
  createdAt: string;
}

interface HealthCheckResponse {
  check: FacilitatorCheck;
  stats: {
    totalChecks: number;
    okCount: number;
    failCount: number;
    avgLatencyMs: number;
  };
}

interface HistoryResponse {
  checks: FacilitatorCheck[];
  total: number;
}

interface ChartDataPoint {
  timestamp: string;
  status: string;
  balanceAvax: number;
  rpcLatencyMs: number;
}

interface ChartResponse {
  data: ChartDataPoint[];
}

export default function FacilitatorHealth() {
  const [facilitatorAddress, setFacilitatorAddress] = useState('');
  const [rpcUrl, setRpcUrl] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [latestCheck, setLatestCheck] = useState<FacilitatorCheck | null>(null);
  const [stats, setStats] = useState<HealthCheckResponse['stats'] | null>(null);
  const [history, setHistory] = useState<FacilitatorCheck[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showAllHistory, setShowAllHistory] = useState(false);
  
  const chartRef = useRef<HTMLCanvasElement>(null);
  const chartInstance = useRef<Chart | null>(null);

  // Load history on mount
  useEffect(() => {
    loadHistory();
  }, []);

  // Update chart when history changes
  useEffect(() => {
    if (history.length > 0) {
      updateChart();
    }
    return () => {
      if (chartInstance.current) {
        chartInstance.current.destroy();
      }
    };
  }, [history]);

  const loadHistory = async () => {
    try {
      const res = await fetch('/api/facilitator/check?limit=20');
      if (res.ok) {
        const data: HistoryResponse = await res.json();
        setHistory(data.checks || []);
      }
    } catch (err) {
      console.error('Failed to load history:', err);
    }
  };

  const runHealthCheck = async () => {
    if (!facilitatorAddress.trim()) {
      setError('Please enter a facilitator address');
      return;
    }

    setIsChecking(true);
    setError(null);

    try {
      const res = await fetch('/api/facilitator/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          address: facilitatorAddress.trim(),
          rpcUrl: rpcUrl.trim() || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Health check failed');
        return;
      }

      const response = data as HealthCheckResponse;
      setLatestCheck(response.check);
      setStats(response.stats);
      
      // Refresh history
      await loadHistory();
    } catch (err) {
      setError('Network error. Please try again.');
      console.error(err);
    } finally {
      setIsChecking(false);
    }
  };

  const updateChart = () => {
    if (!chartRef.current) return;

    // Destroy existing chart
    if (chartInstance.current) {
      chartInstance.current.destroy();
    }

    const ctx = chartRef.current.getContext('2d');
    if (!ctx) return;

    // Prepare data for chart (last 10 checks, oldest first)
    const chartData = [...history].reverse().slice(-10);
    
    const labels = chartData.map(check => {
      const date = new Date(check.createdAt);
      return date.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
      });
    });

    const balances = chartData.map(check => check.balanceAvax);
    const latencies = chartData.map(check => check.rpcLatencyMs);
    const statusColors = chartData.map(check => {
      switch (check.status) {
        case 'OK': return '#22C55E';
        case 'LOW_BALANCE': return '#F59E0B';
        case 'RPC_FAIL': return '#EF4444';
        default: return '#6B7280';
      }
    });

    chartInstance.current = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'AVAX Balance',
            data: balances,
            backgroundColor: statusColors,
            borderColor: statusColors,
            borderWidth: 1,
            yAxisID: 'y',
          },
          {
            label: 'RPC Latency (ms)',
            data: latencies,
            type: 'line',
            borderColor: '#E84142',
            backgroundColor: 'rgba(232, 65, 66, 0.1)',
            borderWidth: 2,
            pointBackgroundColor: '#E84142',
            pointRadius: 4,
            yAxisID: 'y1',
            tension: 0.3,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'index',
          intersect: false,
        },
        plugins: {
          legend: {
            position: 'top',
            labels: {
              color: '#A1A1AA',
              font: { size: 11 },
            },
          },
          tooltip: {
            backgroundColor: '#1E1E24',
            titleColor: '#FAFAFA',
            bodyColor: '#A1A1AA',
            borderColor: '#27272A',
            borderWidth: 1,
          },
        },
        scales: {
          x: {
            grid: { color: '#27272A' },
            ticks: { color: '#71717A', font: { size: 10 } },
          },
          y: {
            type: 'linear',
            position: 'left',
            title: {
              display: true,
              text: 'AVAX Balance',
              color: '#A1A1AA',
            },
            grid: { color: '#27272A' },
            ticks: { color: '#71717A' },
            min: 0,
          },
          y1: {
            type: 'linear',
            position: 'right',
            title: {
              display: true,
              text: 'Latency (ms)',
              color: '#A1A1AA',
            },
            grid: { drawOnChartArea: false },
            ticks: { color: '#71717A' },
            min: 0,
          },
        },
      },
    });
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      OK: 'bg-green-500/20 text-green-400 border-green-500/30',
      LOW_BALANCE: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
      RPC_FAIL: 'bg-red-500/20 text-red-400 border-red-500/30',
      CONFIG_ERROR: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
    };
    return styles[status] || styles.CONFIG_ERROR;
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const displayedHistory = showAllHistory ? (history || []) : (history || []).slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-white mb-2">Facilitator Health</h2>
        <p className="text-zinc-400">
          Monitor your x402 facilitator wallet balance and RPC health on Avalanche Fuji.
        </p>
      </div>

      {/* Health Check Form */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Run Health Check</h3>
        
        <div className="grid md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-2">
              Facilitator Address <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={facilitatorAddress}
              onChange={(e) => setFacilitatorAddress(e.target.value)}
              placeholder="0x..."
              className="input w-full"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-2">
              RPC URL <span className="text-zinc-500">(optional)</span>
            </label>
            <input
              type="text"
              value={rpcUrl}
              onChange={(e) => setRpcUrl(e.target.value)}
              placeholder="https://api.avax-test.network/ext/bc/C/rpc"
              className="input w-full"
            />
            <p className="text-xs text-zinc-500 mt-1">Leave empty to use default Fuji RPC</p>
          </div>
        </div>

        <button
          onClick={runHealthCheck}
          disabled={isChecking}
          className="btn-primary"
        >
          {isChecking ? (
            <>
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Checking...
            </>
          ) : (
            <>
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Run Health Check
            </>
          )}
        </button>

        {error && (
          <div className="mt-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
            {error}
          </div>
        )}
      </div>

      {/* Latest Check Result */}
      {latestCheck && (
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Latest Check Result</h3>
          
          <div className="grid md:grid-cols-4 gap-4">
            {/* Status */}
            <div className="bg-zinc-800/50 rounded-lg p-4">
              <p className="text-xs text-zinc-500 uppercase tracking-wide mb-1">Status</p>
              <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getStatusBadge(latestCheck.status)}`}>
                {latestCheck.status === 'OK' && (
                  <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                )}
                {latestCheck.status}
              </span>
            </div>

            {/* Balance */}
            <div className="bg-zinc-800/50 rounded-lg p-4">
              <p className="text-xs text-zinc-500 uppercase tracking-wide mb-1">AVAX Balance</p>
              <p className={`text-2xl font-bold ${latestCheck.balanceAvax < 0.2 ? 'text-yellow-400' : 'text-green-400'}`}>
                {latestCheck.balanceAvax.toFixed(4)}
              </p>
              {latestCheck.balanceAvax < 0.2 && (
                <p className="text-xs text-yellow-400 mt-1">⚠️ Low balance warning</p>
              )}
            </div>

            {/* Latency */}
            <div className="bg-zinc-800/50 rounded-lg p-4">
              <p className="text-xs text-zinc-500 uppercase tracking-wide mb-1">RPC Latency</p>
              <p className={`text-2xl font-bold ${latestCheck.rpcLatencyMs > 1000 ? 'text-yellow-400' : 'text-white'}`}>
                {latestCheck.rpcLatencyMs}
                <span className="text-sm text-zinc-500 ml-1">ms</span>
              </p>
            </div>

            {/* Address */}
            <div className="bg-zinc-800/50 rounded-lg p-4">
              <p className="text-xs text-zinc-500 uppercase tracking-wide mb-1">Facilitator</p>
              <p className="text-sm font-mono text-zinc-300 truncate" title={latestCheck.address}>
                {latestCheck.address.slice(0, 10)}...{latestCheck.address.slice(-8)}
              </p>
              <a 
                href={`https://testnet.snowtrace.io/address/${latestCheck.address}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-upcred-accent hover:underline"
              >
                View on Explorer →
              </a>
            </div>
          </div>

          {latestCheck.errorMessage && (
            <div className="mt-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
              <p className="text-sm text-red-400">{latestCheck.errorMessage}</p>
            </div>
          )}
        </div>
      )}

      {/* Stats Overview */}
      {stats && stats.totalChecks > 0 && (
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Session Statistics</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <p className="text-3xl font-bold text-white">{stats.totalChecks}</p>
              <p className="text-sm text-zinc-500">Total Checks</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-green-400">{stats.okCount}</p>
              <p className="text-sm text-zinc-500">Passed</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-red-400">{stats.failCount}</p>
              <p className="text-sm text-zinc-500">Failed</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-white">{stats.avgLatencyMs}</p>
              <p className="text-sm text-zinc-500">Avg Latency (ms)</p>
            </div>
          </div>
        </div>
      )}

      {/* Chart */}
      {history.length > 0 && (
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Health History Chart</h3>
          <div className="h-64">
            <canvas ref={chartRef}></canvas>
          </div>
          <p className="text-xs text-zinc-500 mt-2 text-center">
            Bar color indicates status: 
            <span className="text-green-400 ml-2">● OK</span>
            <span className="text-yellow-400 ml-2">● Low Balance</span>
            <span className="text-red-400 ml-2">● RPC Fail</span>
          </p>
        </div>
      )}

      {/* History Table */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">Check History</h3>
          {history.length > 5 && (
            <button
              onClick={() => setShowAllHistory(!showAllHistory)}
              className="text-sm text-upcred-accent hover:underline"
            >
              {showAllHistory ? 'Show Less' : `Show All (${history.length})`}
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <div className="text-center py-8 text-zinc-500">
            <svg className="w-12 h-12 mx-auto mb-3 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p>No health checks yet</p>
            <p className="text-sm">Run your first check above to start monitoring</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Status</th>
                  <th>Balance (AVAX)</th>
                  <th>Latency</th>
                  <th>Address</th>
                </tr>
              </thead>
              <tbody>
                {displayedHistory.map((check) => (
                  <tr key={check.id}>
                    <td className="text-zinc-400">{formatDate(check.createdAt)}</td>
                    <td>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${getStatusBadge(check.status)}`}>
                        {check.status}
                      </span>
                    </td>
                    <td className={check.balanceAvax < 0.2 ? 'text-yellow-400' : 'text-zinc-300'}>
                      {check.balanceAvax.toFixed(4)}
                    </td>
                    <td className="text-zinc-400">{check.rpcLatencyMs} ms</td>
                    <td className="font-mono text-xs text-zinc-500">
                      {check.address.slice(0, 8)}...{check.address.slice(-6)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Tips */}
      <div className="card p-6 border-l-4 border-l-upcred-accent">
        <h3 className="text-lg font-semibold text-white mb-2">💡 Facilitator Tips</h3>
        <ul className="space-y-2 text-sm text-zinc-400">
          <li>• Keep at least <span className="text-white font-medium">0.5 AVAX</span> in your facilitator wallet for reliable gas coverage</li>
          <li>• Use the <a href="https://core.app/tools/testnet-faucet/?subnet=c&token=c" target="_blank" rel="noopener noreferrer" className="text-upcred-accent hover:underline">Core Faucet</a> with coupon code <code className="bg-zinc-800 px-1 rounded">Hack2Build_payments</code></li>
          <li>• High latency (&gt;1000ms) may indicate RPC rate limiting — consider using Alchemy or another dedicated provider</li>
          <li>• Run health checks periodically during testing to catch issues early</li>
        </ul>
      </div>
    </div>
  );
}
