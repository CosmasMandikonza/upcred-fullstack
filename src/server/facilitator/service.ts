/**
 * Facilitator Health Service
 * 
 * Manages health checks and monitoring for x402 facilitator wallets.
 * Facilitators are the server-side wallets that pay for gas on behalf
 * of users in x402 payment flows.
 */

import prisma from '@/lib/prisma';
import {
  checkRpcHealth,
  getAvaxBalance,
  MIN_FACILITATOR_BALANCE_AVAX,
  type RpcHealthResult,
  type BalanceResult,
} from '@/lib/avalanche';
import type { FacilitatorCheckStatus, FacilitatorCheckResult } from '@/lib/validation';

// Local type for Prisma FacilitatorCheck model
interface PrismaFacilitatorCheck {
  id: string;
  facilitatorAddr: string;
  status: string;
  balanceAvax: number;
  balanceWei: string | null;
  latencyMs: number;
  errorMessage: string | null;
  rpcUrl: string | null;
  createdAt: Date;
}

// ============================================
// Types
// ============================================

export interface FacilitatorHealthCheckResult {
  id: string;
  facilitatorAddr: string;
  status: FacilitatorCheckStatus;
  balanceAvax: number | null;
  balanceWei: string | null;
  latencyMs: number | null;
  errorMessage: string | null;
  createdAt: Date;
  rpcHealth: RpcHealthResult;
  balanceInfo: BalanceResult;
}

export interface HealthCheckHistory {
  checks: FacilitatorCheckResult[];
  stats: {
    total: number;
    okCount: number;
    lowBalanceCount: number;
    failCount: number;
    avgLatencyMs: number | null;
  };
}

// ============================================
// Configuration
// ============================================

const DEFAULT_RPC_URL = process.env.FUJI_RPC_URL || 'https://api.avax-test.network/ext/bc/C/rpc';

// ============================================
// Health Check Logic
// ============================================

/**
 * Performs a comprehensive health check on a facilitator wallet
 * and persists the result to the database
 */
export async function runFacilitatorHealthCheck(
  facilitatorAddress: string,
  rpcUrl: string = DEFAULT_RPC_URL
): Promise<FacilitatorHealthCheckResult> {
  const normalizedAddress = facilitatorAddress.toLowerCase() as `0x${string}`;
  
  // Run RPC health check
  const rpcHealth = await checkRpcHealth(rpcUrl);
  
  // Determine initial status
  let status: FacilitatorCheckStatus = 'OK';
  let errorMessage: string | null = null;
  let balanceInfo: BalanceResult = { wei: '0', avax: 0, isLow: true };
  
  if (!rpcHealth.isReachable) {
    status = 'RPC_FAIL';
    errorMessage = rpcHealth.error || 'RPC endpoint unreachable';
  } else {
    // RPC is healthy, check balance
    balanceInfo = await getAvaxBalance(rpcUrl, normalizedAddress);
    
    if (balanceInfo.error) {
      status = 'CONFIG_ERROR';
      errorMessage = balanceInfo.error;
    } else if (balanceInfo.isLow) {
      status = 'LOW_BALANCE';
      errorMessage = `Balance (${balanceInfo.avax.toFixed(4)} AVAX) is below minimum threshold (${MIN_FACILITATOR_BALANCE_AVAX} AVAX)`;
    }
  }
  
  // Persist to database
  const savedCheck = await prisma.facilitatorCheck.create({
    data: {
      facilitatorAddr: normalizedAddress,
      rpcUrl,
      chainId: 43113, // Fuji
      status,
      balanceWei: balanceInfo.wei,
      balanceAvax: status === 'RPC_FAIL' ? null : balanceInfo.avax,
      latencyMs: rpcHealth.latencyMs,
      errorMessage,
    },
  });
  
  return {
    id: savedCheck.id,
    facilitatorAddr: savedCheck.facilitatorAddr,
    status: status,
    balanceAvax: savedCheck.balanceAvax,
    balanceWei: savedCheck.balanceWei,
    latencyMs: savedCheck.latencyMs,
    errorMessage: savedCheck.errorMessage,
    createdAt: savedCheck.createdAt,
    rpcHealth,
    balanceInfo,
  };
}

/**
 * Gets historical health check records for a facilitator
 */
export async function getFacilitatorHistory(
  facilitatorAddress: string,
  limit: number = 20
): Promise<HealthCheckHistory> {
  const normalizedAddress = facilitatorAddress.toLowerCase();
  
  const checks = await prisma.facilitatorCheck.findMany({
    where: { facilitatorAddr: normalizedAddress },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });
  
  // Calculate stats
  const okChecks = checks.filter((c: { status: string }) => c.status === 'OK');
  const lowBalanceChecks = checks.filter((c: { status: string }) => c.status === 'LOW_BALANCE');
  const failChecks = checks.filter((c: { status: string }) => 
    c.status === 'RPC_FAIL' || c.status === 'CONFIG_ERROR'
  );
  
  const latencies = checks
    .map((c: { latencyMs: number | null }) => c.latencyMs)
    .filter((l: number | null): l is number => l !== null);
  
  const avgLatencyMs = latencies.length > 0
    ? latencies.reduce((a: number, b: number) => a + b, 0) / latencies.length
    : null;
  
  return {
    checks: checks.map((c: {
      id: string;
      facilitatorAddr: string;
      status: string;
      balanceAvax: number | null;
      latencyMs: number | null;
      errorMessage: string | null;
      createdAt: Date;
    }) => ({
      id: c.id,
      facilitatorAddr: c.facilitatorAddr,
      status: c.status as FacilitatorCheckStatus,
      balanceAvax: c.balanceAvax,
      latencyMs: c.latencyMs,
      errorMessage: c.errorMessage,
      createdAt: c.createdAt.toISOString(),
    })),
    stats: {
      total: checks.length,
      okCount: okChecks.length,
      lowBalanceCount: lowBalanceChecks.length,
      failCount: failChecks.length,
      avgLatencyMs,
    },
  };
}

/**
 * Gets all health checks across all facilitators (for dashboard overview)
 */
export async function getAllRecentChecks(
  limit: number = 50
): Promise<FacilitatorCheckResult[]> {
  const checks = await prisma.facilitatorCheck.findMany({
    orderBy: { createdAt: 'desc' },
    take: limit,
  });
  
  return checks.map((c: PrismaFacilitatorCheck) => ({
    id: c.id,
    facilitatorAddr: c.facilitatorAddr,
    status: c.status as FacilitatorCheckStatus,
    balanceAvax: c.balanceAvax,
    latencyMs: c.latencyMs,
    errorMessage: c.errorMessage,
    createdAt: c.createdAt.toISOString(),
  }));
}

/**
 * Cleans up old health check records
 * Keeps records from the last N days
 */
export async function cleanupOldChecks(daysToKeep: number = 7): Promise<number> {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - daysToKeep);
  
  const result = await prisma.facilitatorCheck.deleteMany({
    where: {
      createdAt: { lt: cutoff },
    },
  });
  
  return result.count;
}

/**
 * Gets chart-ready data for health visualization
 */
export async function getHealthChartData(
  facilitatorAddress: string,
  hours: number = 24
): Promise<{
  labels: string[];
  okData: number[];
  failData: number[];
}> {
  const cutoff = new Date();
  cutoff.setHours(cutoff.getHours() - hours);
  
  const checks = await prisma.facilitatorCheck.findMany({
    where: {
      facilitatorAddr: facilitatorAddress.toLowerCase(),
      createdAt: { gte: cutoff },
    },
    orderBy: { createdAt: 'asc' },
  });
  
  // Group by hour
  const hourlyData = new Map<string, { ok: number; fail: number }>();
  
  for (const check of checks) {
    const hourKey = check.createdAt.toISOString().slice(0, 13); // YYYY-MM-DDTHH
    const existing = hourlyData.get(hourKey) || { ok: 0, fail: 0 };
    
    if (check.status === 'OK') {
      existing.ok++;
    } else {
      existing.fail++;
    }
    
    hourlyData.set(hourKey, existing);
  }
  
  const labels = Array.from(hourlyData.keys()).map((k) => k.slice(11)); // Just HH
  const okData = Array.from(hourlyData.values()).map((v) => v.ok);
  const failData = Array.from(hourlyData.values()).map((v) => v.fail);
  
  return { labels, okData, failData };
}
