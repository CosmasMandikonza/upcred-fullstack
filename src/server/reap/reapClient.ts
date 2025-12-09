/**
 * Reap Protocol Client Adapter
 * 
 * NOTE: This is a mock Reap client for Hack2Build.
 * It returns deterministic demo data for agent trust metrics.
 * The API is designed so we can swap in real ERC-8004 contract calls 
 * or Reap HTTP APIs post-hackathon.
 * 
 * This module provides a clean interface to the Reap Protocol (ERC-8004)
 * agent registry and reputation system on Avalanche Fuji.
 * 
 * Reap Protocol provides:
 * - Agent registration and discovery
 * - Job records and completion tracking
 * - Weighted reputation scores based on feedback
 * - ERC-8004 standard compliance
 * 
 * INTEGRATION POINTS:
 * - `getAgentTrust()`: Main entry point - swap mock logic with real API calls
 * - `searchAgents()`: Discovery endpoint - connect to Reap indexer
 * - Contract addresses: Update REAP_CONFIG when mainnet addresses available
 */

// ============================================
// Types
// ============================================

export interface AgentTrustMetrics {
  agentAddress: string;
  avgRating: number;          // 1-5 scale
  totalJobs: number;
  totalVolumeUsd: number;
  lastFeedbackAt: string | null;  // ISO date string
  isRegistered: boolean;
}

export interface AgentRegistrationResult {
  success: boolean;
  agentAddress: string;
  message: string;
  txHash?: string;  // Transaction hash if on-chain registration
}

export interface ReapSearchResult {
  agents: AgentTrustMetrics[];
  total: number;
  page: number;
  pageSize: number;
}

// ============================================
// Configuration
// ============================================

const REAP_CONFIG = {
  // TODO: Replace with actual Reap API URL when available
  apiUrl: process.env.REAP_API_URL || 'https://api.reap.network',
  apiKey: process.env.REAP_API_KEY || '',
  
  // Contract addresses on Fuji (placeholder)
  contracts: {
    registry: '0x0000000000000000000000000000000000000000', // TODO: Real address
    reputation: '0x0000000000000000000000000000000000000000', // TODO: Real address
  },
};

// ============================================
// Mock Data Generator
// ============================================

/**
 * Generates deterministic mock trust metrics based on address
 * This ensures consistent results for the same agent address
 */
function generateMockMetrics(agentAddress: string): AgentTrustMetrics {
  // Use address hash for deterministic but varied mock data
  const hash = agentAddress.toLowerCase().split('').reduce((acc, char) => {
    return acc + char.charCodeAt(0);
  }, 0);
  
  // Determine if this "agent" is registered (60% chance based on hash)
  const isRegistered = hash % 10 < 6;
  
  if (!isRegistered) {
    return {
      agentAddress,
      avgRating: 0,
      totalJobs: 0,
      totalVolumeUsd: 0,
      lastFeedbackAt: null,
      isRegistered: false,
    };
  }
  
  // Generate realistic-looking metrics
  const baseRating = 3.5 + (hash % 15) / 10; // 3.5-5.0 range
  const avgRating = Math.min(5, Math.round(baseRating * 10) / 10);
  
  const totalJobs = (hash % 100) + 5; // 5-104 jobs
  const avgJobValue = 50 + (hash % 200); // $50-$250 per job
  const totalVolumeUsd = totalJobs * avgJobValue;
  
  // Generate a recent feedback date
  const daysAgo = hash % 30; // 0-29 days ago
  const lastFeedbackDate = new Date();
  lastFeedbackDate.setDate(lastFeedbackDate.getDate() - daysAgo);
  
  return {
    agentAddress,
    avgRating,
    totalJobs,
    totalVolumeUsd,
    lastFeedbackAt: lastFeedbackDate.toISOString(),
    isRegistered: true,
  };
}

// ============================================
// Public API
// ============================================

/**
 * Fetches trust metrics for an agent from Reap Protocol
 * 
 * TODO: Replace mock implementation with real Reap API call:
 * ```ts
 * const response = await fetch(`${REAP_CONFIG.apiUrl}/agents/${agentAddress}`, {
 *   headers: { 'Authorization': `Bearer ${REAP_CONFIG.apiKey}` }
 * });
 * return await response.json();
 * ```
 */
export async function fetchAgentTrust(
  agentAddress: string
): Promise<AgentTrustMetrics | null> {
  // Validate address format
  if (!/^0x[a-fA-F0-9]{40}$/.test(agentAddress)) {
    console.error('[Reap] Invalid agent address format:', agentAddress);
    return null;
  }
  
  // Simulate network latency
  await new Promise((resolve) => setTimeout(resolve, 100 + Math.random() * 200));
  
  console.log('[Reap] Fetching trust metrics for:', agentAddress);
  
  // Return mock data for now
  return generateMockMetrics(agentAddress);
}

/**
 * Registers an agent with Reap Protocol if not already registered
 * 
 * TODO: Replace with real Reap registration call:
 * ```ts
 * const response = await fetch(`${REAP_CONFIG.apiUrl}/agents/register`, {
 *   method: 'POST',
 *   headers: {
 *     'Authorization': `Bearer ${REAP_CONFIG.apiKey}`,
 *     'Content-Type': 'application/json'
 *   },
 *   body: JSON.stringify({ agentAddress, metadata: {} })
 * });
 * ```
 */
export async function registerAgentIfMissing(
  agentAddress: string
): Promise<AgentRegistrationResult> {
  // Validate address format
  if (!/^0x[a-fA-F0-9]{40}$/.test(agentAddress)) {
    return {
      success: false,
      agentAddress,
      message: 'Invalid agent address format',
    };
  }
  
  // Simulate network latency
  await new Promise((resolve) => setTimeout(resolve, 150 + Math.random() * 300));
  
  // Check if already registered
  const existingMetrics = await fetchAgentTrust(agentAddress);
  
  if (existingMetrics?.isRegistered) {
    console.log('[Reap] Agent already registered:', agentAddress);
    return {
      success: true,
      agentAddress,
      message: 'Agent is already registered with Reap Protocol',
    };
  }
  
  // Mock registration
  console.log('[Reap] Registering new agent:', agentAddress);
  
  return {
    success: true,
    agentAddress,
    message: 'Agent registered successfully with Reap Protocol (ERC-8004)',
    txHash: `0x${Math.random().toString(16).slice(2)}${'0'.repeat(40)}`.slice(0, 66),
  };
}

/**
 * Searches for agents by criteria
 * 
 * TODO: Implement real search with Reap API
 */
export async function searchAgents(
  query: {
    minRating?: number;
    minJobs?: number;
    category?: string;
  },
  page: number = 1,
  pageSize: number = 10
): Promise<ReapSearchResult> {
  // Simulate search delay
  await new Promise((resolve) => setTimeout(resolve, 200));
  
  console.log('[Reap] Searching agents with criteria:', query);
  
  // Generate mock search results
  const mockAgents: AgentTrustMetrics[] = Array.from({ length: pageSize }, (_, i) => {
    const mockAddress = `0x${(page * pageSize + i).toString(16).padStart(40, '0')}`;
    return generateMockMetrics(mockAddress);
  }).filter((agent) => agent.isRegistered);
  
  return {
    agents: mockAgents,
    total: 1234, // Mock total
    page,
    pageSize,
  };
}

/**
 * Records a job completion for reputation tracking
 * 
 * TODO: Implement real job recording with Reap API
 */
export async function recordJobCompletion(
  agentAddress: string,
  jobDetails: {
    jobId: string;
    clientAddress: string;
    valueUsd: number;
    rating: number; // 1-5
    feedback?: string;
  }
): Promise<{ success: boolean; message: string }> {
  console.log('[Reap] Recording job completion:', { agentAddress, jobDetails });
  
  // Simulate network delay
  await new Promise((resolve) => setTimeout(resolve, 100));
  
  return {
    success: true,
    message: `Job ${jobDetails.jobId} recorded successfully`,
  };
}

// ============================================
// Utility Functions
// ============================================

/**
 * Formats trust metrics for display
 */
export function formatTrustMetrics(metrics: AgentTrustMetrics): {
  ratingDisplay: string;
  volumeDisplay: string;
  lastActivityDisplay: string;
} {
  return {
    ratingDisplay: metrics.avgRating > 0 
      ? `${metrics.avgRating.toFixed(1)} / 5.0`
      : 'No ratings yet',
    volumeDisplay: metrics.totalVolumeUsd > 0
      ? `$${metrics.totalVolumeUsd.toLocaleString()}`
      : '$0',
    lastActivityDisplay: metrics.lastFeedbackAt
      ? new Date(metrics.lastFeedbackAt).toLocaleDateString()
      : 'Never',
  };
}

/**
 * Checks if metrics indicate a trustworthy agent
 */
export function isTrustworthyAgent(
  metrics: AgentTrustMetrics,
  thresholds = { minRating: 3.5, minJobs: 5 }
): boolean {
  return (
    metrics.isRegistered &&
    metrics.avgRating >= thresholds.minRating &&
    metrics.totalJobs >= thresholds.minJobs
  );
}
