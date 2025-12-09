/**
 * Facilitator Health Check API Route
 * POST /api/facilitator/check - Run a new health check
 * GET /api/facilitator/check - Get historical checks
 */

import { NextRequest, NextResponse } from 'next/server';
import { FacilitatorCheckInputSchema } from '@/lib/validation';
import { getRpcRiskLevel, getRecommendedFujiRpc, type RpcRiskLevel } from '@/lib/avalanche';
import { upcredConfig } from '@/config/upcredConfig';
import {
  runFacilitatorHealthCheck,
  getFacilitatorHistory,
  getAllRecentChecks,
  getHealthChartData,
} from '@/server/facilitator/service';

/**
 * POST /api/facilitator/check
 * Runs a new health check on the specified facilitator wallet
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate input
    const parseResult = FacilitatorCheckInputSchema.safeParse(body);
    
    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid input',
          details: parseResult.error.flatten(),
        },
        { status: 400 }
      );
    }
    
    const { facilitatorAddress, rpcUrl, usesErc7702 } = parseResult.data;
    const effectiveRpcUrl = rpcUrl || upcredConfig.avalanche.rpcUrl;
    
    // Determine RPC risk level
    const rpcRisk: RpcRiskLevel = getRpcRiskLevel(effectiveRpcUrl);
    
    // Check for ERC-7702 on Fuji (not supported!)
    const unsupported7702OnFuji = usesErc7702 === true;
    
    // Run health check
    const result = await runFacilitatorHealthCheck(
      facilitatorAddress,
      effectiveRpcUrl
    );
    
    // Build warnings array
    const warnings: string[] = [];
    
    if (unsupported7702OnFuji) {
      warnings.push('You have ERC-7702 enabled on Fuji. This will fail – Fuji does not support EIP-7702. Switch to ERC-4337 smart accounts in your Thirdweb configuration.');
    }
    
    if (rpcRisk === 'rate_limited_public') {
      warnings.push('You are using a known public Fuji RPC endpoint which is rate-limited. Consider using a dedicated RPC provider (Alchemy, Infura, etc.) for better reliability.');
    }
    
    if (result.balanceAvax !== null && result.balanceAvax < 0.2) {
      warnings.push(`Facilitator balance is low (${result.balanceAvax.toFixed(4)} AVAX). Fund with at least 0.2 AVAX using the Core testnet faucet.`);
    }
    
    return NextResponse.json({
      success: true,
      data: {
        id: result.id,
        facilitatorAddr: result.facilitatorAddr,
        status: result.status,
        balanceAvax: result.balanceAvax,
        latencyMs: result.latencyMs,
        errorMessage: result.errorMessage,
        createdAt: result.createdAt.toISOString(),
        rpcHealth: {
          isReachable: result.rpcHealth.isReachable,
          latencyMs: result.rpcHealth.latencyMs,
          isPublicEndpoint: result.rpcHealth.isPublicEndpoint,
        },
        // Enhanced flags for hackathon-specific issues
        rpcRisk,
        unsupported7702OnFuji,
        networkHealthy: result.rpcHealth.isReachable && result.status !== 'RPC_FAIL',
        chainId: 43113,
        rpcUrl: effectiveRpcUrl,
        warnings,
        // Guidance if issues detected
        guidance: warnings.length > 0 ? {
          rpcRecommendation: rpcRisk === 'rate_limited_public' ? getRecommendedFujiRpc() : null,
          erc4337Note: unsupported7702OnFuji 
            ? 'Configure your Thirdweb SDK to use ERC-4337 mode instead of ERC-7702. In your config, set `smartAccount: { mode: "4337" }`.' 
            : null,
        } : null,
      },
    });
    
  } catch (error) {
    console.error('[Facilitator Check] Error:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/facilitator/check
 * Returns historical health check data
 * 
 * Query params:
 * - address: Filter by facilitator address
 * - limit: Number of records to return (default 20)
 * - chart: If "true", return chart-formatted data
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const address = searchParams.get('address');
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const wantChart = searchParams.get('chart') === 'true';
    
    if (address) {
      // Get history for specific facilitator
      const history = await getFacilitatorHistory(address, limit);
      
      let chartData = null;
      if (wantChart) {
        chartData = await getHealthChartData(address, 24);
      }
      
      return NextResponse.json({
        success: true,
        data: {
          ...history,
          chartData,
        },
      });
    } else {
      // Get all recent checks
      const checks = await getAllRecentChecks(limit);
      
      return NextResponse.json({
        success: true,
        data: { checks },
      });
    }
    
  } catch (error) {
    console.error('[Facilitator Check GET] Error:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}
