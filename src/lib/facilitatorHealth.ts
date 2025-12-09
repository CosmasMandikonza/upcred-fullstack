/**
 * Facilitator Health Module
 * 
 * SRE-grade health monitoring for x402 facilitator wallets.
 * Provides real-time balance, gas estimates, and reliability metrics.
 */

import { createFujiClient, FUJI_CHAIN_ID, MIN_FACILITATOR_BALANCE_AVAX, getRpcRiskLevel, type RpcRiskLevel } from './avalanche';
import { formatEther } from 'viem';

// ============================================
// Types
// ============================================

export interface FacilitatorHealth {
  // Identity
  address: string;
  
  // Balance metrics
  avaxBalance: number;
  avaxBalanceWei: string;
  estimatedTxLeft: number;
  isLow: boolean;
  
  // RPC metrics
  rpcUrl: string;
  rpcLatencyMs: number;
  rpcHealthy: boolean;
  rpcRisk: RpcRiskLevel;
  chainId: number;
  
  // Status
  status: 'healthy' | 'degraded' | 'critical' | 'unknown';
  statusMessage: string;
  warnings: string[];
  
  // Metadata
  lastCheckedAt: string;
  mock?: boolean;
}

export interface HealthCheckOptions {
  rpcUrl?: string;
  usesErc7702?: boolean;
  includeHistory?: boolean;
}

// ============================================
// Constants
// ============================================

// Average gas cost per x402 transaction on Fuji (in AVAX)
// Based on typical ERC-4337 UserOperation gas costs
const AVG_GAS_PER_TX_AVAX = 0.002; // ~0.002 AVAX per tx

// Health thresholds
const BALANCE_CRITICAL_AVAX = 0.05;
const BALANCE_WARNING_AVAX = MIN_FACILITATOR_BALANCE_AVAX; // 0.2 AVAX
const BALANCE_HEALTHY_AVAX = 0.5;

// RPC latency thresholds (ms)
const LATENCY_HEALTHY_MS = 500;
const LATENCY_WARNING_MS = 1500;
const LATENCY_CRITICAL_MS = 3000;

// ============================================
// Health Check Logic
// ============================================

/**
 * Performs a comprehensive health check on a facilitator wallet
 */
export async function checkFacilitatorHealth(
  facilitatorAddress: string,
  options: HealthCheckOptions = {}
): Promise<FacilitatorHealth> {
  const rpcUrl = options.rpcUrl || process.env.FUJI_RPC_URL || 'https://api.avax-test.network/ext/bc/C/rpc';
  const usesErc7702 = options.usesErc7702 || false;
  
  const normalizedAddress = facilitatorAddress.toLowerCase() as `0x${string}`;
  const warnings: string[] = [];
  
  // Check RPC risk level
  const rpcRisk = getRpcRiskLevel(rpcUrl);
  if (rpcRisk === 'rate_limited_public') {
    warnings.push('Using a public RPC endpoint that may be rate-limited. Consider using Alchemy or Infura for production.');
  }
  
  // Check for 7702 on Fuji
  if (usesErc7702) {
    warnings.push('ERC-7702 is enabled but Fuji does not support it. Switch to ERC-4337 smart accounts.');
  }
  
  try {
    const client = createFujiClient(rpcUrl);
    
    // Measure RPC latency
    const startTime = Date.now();
    const chainId = await client.getChainId();
    const rpcLatencyMs = Date.now() - startTime;
    
    // Get balance
    const balanceWei = await client.getBalance({ address: normalizedAddress });
    const avaxBalance = parseFloat(formatEther(balanceWei));
    
    // Calculate estimated transactions left
    const estimatedTxLeft = Math.floor(avaxBalance / AVG_GAS_PER_TX_AVAX);
    
    // Determine if balance is low
    const isLow = avaxBalance < BALANCE_WARNING_AVAX;
    
    // Build warnings based on metrics
    if (avaxBalance < BALANCE_CRITICAL_AVAX) {
      warnings.push(`Critical: Balance (${avaxBalance.toFixed(4)} AVAX) is nearly depleted. Fund immediately!`);
    } else if (isLow) {
      warnings.push(`Warning: Balance (${avaxBalance.toFixed(4)} AVAX) is below recommended threshold (${BALANCE_WARNING_AVAX} AVAX).`);
    }
    
    if (rpcLatencyMs > LATENCY_WARNING_MS) {
      warnings.push(`RPC latency is high (${rpcLatencyMs}ms). This may cause timeout issues.`);
    }
    
    if (chainId !== FUJI_CHAIN_ID) {
      warnings.push(`Chain ID mismatch: Expected ${FUJI_CHAIN_ID} (Fuji), got ${chainId}.`);
    }
    
    // Determine overall status
    const status = determineStatus(avaxBalance, rpcLatencyMs, chainId, usesErc7702);
    const statusMessage = generateStatusMessage(status, avaxBalance, estimatedTxLeft);
    
    return {
      address: normalizedAddress,
      avaxBalance,
      avaxBalanceWei: balanceWei.toString(),
      estimatedTxLeft,
      isLow,
      rpcUrl,
      rpcLatencyMs,
      rpcHealthy: rpcLatencyMs < LATENCY_CRITICAL_MS,
      rpcRisk,
      chainId,
      status,
      statusMessage,
      warnings,
      lastCheckedAt: new Date().toISOString(),
    };
    
  } catch (error) {
    // Return degraded status on error
    return {
      address: normalizedAddress,
      avaxBalance: 0,
      avaxBalanceWei: '0',
      estimatedTxLeft: 0,
      isLow: true,
      rpcUrl,
      rpcLatencyMs: -1,
      rpcHealthy: false,
      rpcRisk,
      chainId: 0,
      status: 'unknown',
      statusMessage: `Health check failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      warnings: [...warnings, `Failed to connect to RPC: ${error instanceof Error ? error.message : 'Unknown error'}`],
      lastCheckedAt: new Date().toISOString(),
    };
  }
}

/**
 * Determines overall health status
 */
function determineStatus(
  balance: number,
  latencyMs: number,
  chainId: number,
  usesErc7702: boolean
): FacilitatorHealth['status'] {
  // Critical conditions
  if (balance < BALANCE_CRITICAL_AVAX) return 'critical';
  if (latencyMs > LATENCY_CRITICAL_MS || latencyMs < 0) return 'critical';
  if (chainId !== FUJI_CHAIN_ID) return 'critical';
  if (usesErc7702) return 'critical'; // 7702 on Fuji is always critical
  
  // Warning conditions
  if (balance < BALANCE_WARNING_AVAX) return 'degraded';
  if (latencyMs > LATENCY_WARNING_MS) return 'degraded';
  
  return 'healthy';
}

/**
 * Generates human-readable status message
 */
function generateStatusMessage(
  status: FacilitatorHealth['status'],
  balance: number,
  estimatedTxLeft: number
): string {
  switch (status) {
    case 'healthy':
      return `Facilitator is healthy with ${balance.toFixed(4)} AVAX (~${estimatedTxLeft} transactions remaining).`;
    case 'degraded':
      return `Facilitator needs attention. ${estimatedTxLeft} transactions remaining before gas runs out.`;
    case 'critical':
      return `CRITICAL: Facilitator cannot process transactions. Immediate action required.`;
    case 'unknown':
    default:
      return `Unable to determine facilitator status. Check RPC connection and address.`;
  }
}

/**
 * Quick health check - returns just status and warnings
 */
export async function quickHealthCheck(
  facilitatorAddress: string,
  rpcUrl?: string
): Promise<{
  status: FacilitatorHealth['status'];
  ready: boolean;
  warnings: string[];
}> {
  const health = await checkFacilitatorHealth(facilitatorAddress, { rpcUrl });
  
  return {
    status: health.status,
    ready: health.status === 'healthy',
    warnings: health.warnings,
  };
}

/**
 * Estimate how long until facilitator runs out of gas
 * Based on average transactions per hour assumption
 */
export function estimateTimeUntilEmpty(
  avaxBalance: number,
  avgTxPerHour: number = 10
): {
  hours: number;
  formattedTime: string;
} {
  const txLeft = Math.floor(avaxBalance / AVG_GAS_PER_TX_AVAX);
  const hours = txLeft / avgTxPerHour;
  
  if (hours < 1) {
    return {
      hours,
      formattedTime: `${Math.round(hours * 60)} minutes`,
    };
  } else if (hours < 24) {
    return {
      hours,
      formattedTime: `${Math.round(hours)} hours`,
    };
  } else {
    return {
      hours,
      formattedTime: `${Math.round(hours / 24)} days`,
    };
  }
}

/**
 * Get recommended balance based on expected usage
 */
export function getRecommendedBalance(
  expectedTxPerDay: number = 100
): {
  minimumAvax: number;
  recommendedAvax: number;
  bufferDays: number;
} {
  const dailyGasCost = expectedTxPerDay * AVG_GAS_PER_TX_AVAX;
  const bufferDays = 7; // One week buffer
  
  return {
    minimumAvax: dailyGasCost * 2, // 2 days minimum
    recommendedAvax: dailyGasCost * bufferDays,
    bufferDays,
  };
}
