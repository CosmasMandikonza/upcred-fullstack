/**
 * Agent Trust Module
 * 
 * Fetches and calculates trust metrics for AI agents using Reap Protocol (ERC-8004).
 * Combines on-chain reputation with payment reliability into an Upcred Trust Score.
 */

import { createFujiClient, FUJI_CHAIN_ID } from './avalanche';
import { checkFacilitatorHealth, type FacilitatorHealth } from './facilitatorHealth';

// ============================================
// Types
// ============================================

export interface AgentTrustMetrics {
  // Identity
  agentAddress: string;
  
  // Reap Protocol metrics (ERC-8004)
  jobsCount: number;
  totalVolumeUSDC: number;
  averageRating: number; // 1-5 scale
  lastJobAt?: string;
  isRegistered: boolean;
  
  // Derived metrics
  completionRate: number; // 0-100%
  disputeRate: number; // 0-100%
  responseTimeHours: number; // Average response time
  
  // Source
  source: 'reap' | 'mock';
  lastFetchedAt: string;
}

export interface UpcredTrustScore {
  // Overall score (0-100)
  score: number;
  
  // Star rating (1-5)
  stars: number;
  
  // Grade (A-F)
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  
  // Status label
  label: 'Excellent' | 'Good' | 'Fair' | 'Poor' | 'Unverified';
  
  // Component scores
  reputationScore: number; // From Reap
  reliabilityScore: number; // From payment history
  volumeScore: number; // From transaction volume
  
  // Combined assessment
  trustworthy: boolean;
  badges: string[];
  warnings: string[];
}

export interface AgentTrustResult {
  metrics: AgentTrustMetrics;
  trustScore: UpcredTrustScore;
  facilitatorHealth?: FacilitatorHealth;
}

// ============================================
// Reap Protocol Integration
// ============================================

// Reap Protocol contract addresses on Fuji (placeholder - update with real addresses)
const REAP_CONTRACTS = {
  registry: process.env.REAP_REGISTRY_ADDRESS || '0x0000000000000000000000000000000000000000',
  reputation: process.env.REAP_REPUTATION_ADDRESS || '0x0000000000000000000000000000000000000000',
};

// Reap API endpoint
const REAP_API_URL = process.env.REAP_BASE_URL || process.env.REAP_API_URL || 'https://api.reap.network';
const REAP_API_KEY = process.env.REAP_API_KEY;

/**
 * Fetches agent trust metrics from Reap Protocol
 * Falls back to mock data if API is not configured
 */
export async function fetchAgentTrustMetrics(
  agentAddress: string
): Promise<AgentTrustMetrics> {
  const normalizedAddress = agentAddress.toLowerCase();
  
  // Try to fetch from Reap API if configured
  if (REAP_API_KEY) {
    try {
      const response = await fetch(`${REAP_API_URL}/agents/${normalizedAddress}`, {
        headers: {
          'Authorization': `Bearer ${REAP_API_KEY}`,
          'Content-Type': 'application/json',
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        return {
          agentAddress: normalizedAddress,
          jobsCount: data.jobsCount || 0,
          totalVolumeUSDC: data.totalVolume || 0,
          averageRating: data.averageRating || 0,
          lastJobAt: data.lastJobAt,
          isRegistered: true,
          completionRate: data.completionRate || 95,
          disputeRate: data.disputeRate || 2,
          responseTimeHours: data.avgResponseTime || 4,
          source: 'reap',
          lastFetchedAt: new Date().toISOString(),
        };
      }
    } catch (error) {
      console.warn('[AgentTrust] Reap API fetch failed:', error);
    }
  }
  
  // Fall back to mock data based on address hash
  return generateMockMetrics(normalizedAddress);
}

/**
 * Generates deterministic mock metrics for demo purposes
 */
function generateMockMetrics(address: string): AgentTrustMetrics {
  // Use address hash for deterministic but varied mock data
  const hash = address.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  
  // Determine if "registered" (60% chance)
  const isRegistered = hash % 10 < 6;
  
  if (!isRegistered) {
    return {
      agentAddress: address,
      jobsCount: 0,
      totalVolumeUSDC: 0,
      averageRating: 0,
      isRegistered: false,
      completionRate: 0,
      disputeRate: 0,
      responseTimeHours: 0,
      source: 'mock',
      lastFetchedAt: new Date().toISOString(),
    };
  }
  
  // Generate realistic metrics
  const jobsCount = (hash % 150) + 10; // 10-159 jobs
  const avgJobValue = 50 + (hash % 300); // $50-$350 per job
  const totalVolumeUSDC = jobsCount * avgJobValue;
  const averageRating = 3.5 + (hash % 15) / 10; // 3.5-5.0
  
  // Generate last job date (0-30 days ago)
  const daysAgo = hash % 30;
  const lastJobDate = new Date();
  lastJobDate.setDate(lastJobDate.getDate() - daysAgo);
  
  return {
    agentAddress: address,
    jobsCount,
    totalVolumeUSDC,
    averageRating: Math.min(5, Math.round(averageRating * 10) / 10),
    lastJobAt: lastJobDate.toISOString(),
    isRegistered: true,
    completionRate: 85 + (hash % 15), // 85-99%
    disputeRate: hash % 8, // 0-7%
    responseTimeHours: 1 + (hash % 12), // 1-12 hours
    source: 'mock',
    lastFetchedAt: new Date().toISOString(),
  };
}

// ============================================
// Trust Score Calculation
// ============================================

/**
 * Calculates Upcred Trust Score from metrics
 */
export function calculateTrustScore(
  metrics: AgentTrustMetrics,
  facilitatorHealth?: FacilitatorHealth
): UpcredTrustScore {
  // Return unverified score for unregistered agents
  if (!metrics.isRegistered) {
    return {
      score: 0,
      stars: 0,
      grade: 'F',
      label: 'Unverified',
      reputationScore: 0,
      reliabilityScore: 0,
      volumeScore: 0,
      trustworthy: false,
      badges: [],
      warnings: ['Agent is not registered with Reap Protocol (ERC-8004)'],
    };
  }
  
  // Calculate component scores (0-100 scale)
  
  // Reputation score based on rating and jobs
  const ratingScore = (metrics.averageRating / 5) * 100;
  const jobsScore = Math.min(100, (metrics.jobsCount / 100) * 100);
  const reputationScore = Math.round(ratingScore * 0.6 + jobsScore * 0.4);
  
  // Reliability score based on completion and dispute rates
  const completionScore = metrics.completionRate;
  const disputePenalty = metrics.disputeRate * 5; // 5 points per % dispute rate
  const reliabilityScore = Math.max(0, Math.round(completionScore - disputePenalty));
  
  // Volume score based on total transaction volume
  const volumeScore = Math.min(100, Math.round((metrics.totalVolumeUSDC / 50000) * 100));
  
  // Calculate overall score with weights
  const overallScore = Math.round(
    reputationScore * 0.4 + 
    reliabilityScore * 0.4 + 
    volumeScore * 0.2
  );
  
  // Apply facilitator health penalty if provided
  let finalScore = overallScore;
  const warnings: string[] = [];
  
  if (facilitatorHealth) {
    if (facilitatorHealth.status === 'critical') {
      finalScore = Math.round(finalScore * 0.5);
      warnings.push('Payment infrastructure is critical - may fail transactions');
    } else if (facilitatorHealth.status === 'degraded') {
      finalScore = Math.round(finalScore * 0.8);
      warnings.push('Payment infrastructure needs attention');
    }
  }
  
  // Calculate stars (1-5)
  const stars = Math.max(1, Math.min(5, Math.round(finalScore / 20)));
  
  // Determine grade
  const grade = getGrade(finalScore);
  
  // Determine label
  const label = getLabel(finalScore);
  
  // Determine badges
  const badges = getBadges(metrics, finalScore);
  
  // Add warnings for low metrics
  if (metrics.averageRating < 3.5) {
    warnings.push('Below average rating - may need improvement');
  }
  if (metrics.jobsCount < 10) {
    warnings.push('Limited job history - new agent');
  }
  if (metrics.disputeRate > 5) {
    warnings.push('Higher than average dispute rate');
  }
  
  return {
    score: finalScore,
    stars,
    grade,
    label,
    reputationScore,
    reliabilityScore,
    volumeScore,
    trustworthy: finalScore >= 60 && warnings.length <= 1,
    badges,
    warnings,
  };
}

function getGrade(score: number): 'A' | 'B' | 'C' | 'D' | 'F' {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  return 'F';
}

function getLabel(score: number): UpcredTrustScore['label'] {
  if (score >= 85) return 'Excellent';
  if (score >= 70) return 'Good';
  if (score >= 50) return 'Fair';
  if (score > 0) return 'Poor';
  return 'Unverified';
}

function getBadges(metrics: AgentTrustMetrics, score: number): string[] {
  const badges: string[] = [];
  
  if (score >= 90) badges.push('⭐ Top Rated');
  if (metrics.jobsCount >= 100) badges.push('💼 100+ Jobs');
  if (metrics.totalVolumeUSDC >= 10000) badges.push('💰 High Volume');
  if (metrics.completionRate >= 98) badges.push('✓ Reliable');
  if (metrics.disputeRate === 0) badges.push('🛡️ No Disputes');
  if (metrics.averageRating >= 4.8) badges.push('🏆 Highly Rated');
  
  return badges;
}

// ============================================
// Combined Trust Check
// ============================================

/**
 * Performs a complete trust assessment for an agent
 * Combines Reap metrics with payment reliability
 */
export async function getAgentTrust(
  agentAddress: string,
  facilitatorAddress?: string
): Promise<AgentTrustResult> {
  // Fetch agent metrics
  const metrics = await fetchAgentTrustMetrics(agentAddress);
  
  // Optionally check facilitator health
  let facilitatorHealth: FacilitatorHealth | undefined;
  if (facilitatorAddress) {
    facilitatorHealth = await checkFacilitatorHealth(facilitatorAddress);
  }
  
  // Calculate trust score
  const trustScore = calculateTrustScore(metrics, facilitatorHealth);
  
  return {
    metrics,
    trustScore,
    facilitatorHealth,
  };
}

/**
 * Quick trust check - returns just the score and trustworthy flag
 */
export async function quickTrustCheck(
  agentAddress: string
): Promise<{
  trustworthy: boolean;
  score: number;
  label: string;
}> {
  const metrics = await fetchAgentTrustMetrics(agentAddress);
  const trustScore = calculateTrustScore(metrics);
  
  return {
    trustworthy: trustScore.trustworthy,
    score: trustScore.score,
    label: trustScore.label,
  };
}
