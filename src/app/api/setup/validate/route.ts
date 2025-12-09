/**
 * Setup Validation API Route
 * POST /api/setup/validate
 * 
 * Validates a builder's Fuji + x402 + Thirdweb configuration
 * and returns actionable guidance for any issues found.
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  SetupValidationInputSchema,
  type SetupValidationOutput,
  type ValidationIssue,
} from '@/lib/validation';
import {
  FUJI_CHAIN_ID,
  checkRpcHealth,
  getAvaxBalance,
  validateFujiChainId,
  getSmartAccountGuidance,
  MIN_FACILITATOR_BALANCE_AVAX,
  KNOWN_PUBLIC_ENDPOINTS,
  getFaucetGuidance,
} from '@/lib/avalanche';
import { fetchAgentTrust, registerAgentIfMissing } from '@/server/reap/reapClient';
import prisma from '@/lib/prisma';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate input
    const parseResult = SetupValidationInputSchema.safeParse(body);
    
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
    
    const input = parseResult.data;
    const issues: ValidationIssue[] = [];
    
    // ========================================
    // Check 1: Chain ID Validation
    // ========================================
    const chainIdCheck = validateFujiChainId(input.chainId);
    
    if (!chainIdCheck.isValid) {
      issues.push({
        code: 'INVALID_CHAIN_ID',
        severity: 'error',
        title: 'Wrong Chain ID',
        description: chainIdCheck.message || `Chain ID ${input.chainId} is not Avalanche Fuji.`,
        recommendation: `Set your chain ID to ${FUJI_CHAIN_ID} (Avalanche Fuji testnet).`,
        docsLink: 'https://docs.avax.network/apis/avalanchego/apis/c-chain',
      });
    }
    
    // ========================================
    // Check 2: ERC-7702 vs ERC-4337
    // ========================================
    const smartAccountGuidance = getSmartAccountGuidance(input.usesErc4337);
    
    if (!smartAccountGuidance.isSupported) {
      issues.push({
        code: 'FUJI_7702_UNSUPPORTED',
        severity: 'error',
        title: 'ERC-7702 Not Supported on Fuji',
        description: smartAccountGuidance.message,
        recommendation: smartAccountGuidance.recommendation || 
          'Switch to ERC-4337 smart accounts in your Thirdweb configuration.',
        docsLink: 'https://portal.thirdweb.com/connect/account-abstraction/overview',
      });
    }
    
    // ========================================
    // Check 3: RPC Endpoint Health
    // ========================================
    const rpcHealth = await checkRpcHealth(input.rpcUrl);
    
    if (!rpcHealth.isReachable) {
      issues.push({
        code: 'RPC_UNREACHABLE',
        severity: 'error',
        title: 'RPC Endpoint Unreachable',
        description: `Could not connect to RPC at ${input.rpcUrl}. Error: ${rpcHealth.error}`,
        recommendation: 'Verify the RPC URL is correct and the service is running. Try a different RPC provider.',
      });
    } else if (rpcHealth.isPublicEndpoint) {
      // Public endpoint warning
      issues.push({
        code: 'PUBLIC_RPC_WARNING',
        severity: 'warning',
        title: 'Using Public RPC Endpoint',
        description: 
          `You're using a public RPC endpoint that is known to have rate limits. ` +
          `Response latency: ${rpcHealth.latencyMs}ms. ` +
          `Public endpoints like ${KNOWN_PUBLIC_ENDPOINTS.join(', ')} can be unreliable under load.`,
        recommendation: 
          'Consider using a dedicated RPC provider like Alchemy, Infura, or QuickNode for better reliability.',
        docsLink: 'https://docs.alchemy.com/reference/avalanche-api-quickstart',
      });
    }
    
    // ========================================
    // Check 4: Facilitator Balance
    // ========================================
    let facilitatorBalance: SetupValidationOutput['facilitatorBalance'];
    
    if (rpcHealth.isReachable) {
      const balance = await getAvaxBalance(
        input.rpcUrl,
        input.facilitatorAddress as `0x${string}`
      );
      
      facilitatorBalance = {
        wei: balance.wei,
        avax: balance.avax,
        isLow: balance.isLow,
      };
      
      if (balance.error) {
        issues.push({
          code: 'BALANCE_CHECK_FAILED',
          severity: 'warning',
          title: 'Could Not Check Facilitator Balance',
          description: `Failed to query balance: ${balance.error}`,
          recommendation: 'Verify the facilitator address is correct.',
        });
      } else if (balance.isLow) {
        issues.push({
          code: 'LOW_FACILITATOR_BALANCE',
          severity: 'error',
          title: 'Facilitator Wallet Underfunded',
          description: 
            `Balance is ${balance.avax.toFixed(4)} AVAX, below the recommended minimum of ${MIN_FACILITATOR_BALANCE_AVAX} AVAX. ` +
            `Without sufficient AVAX, your x402 transactions will fail.`,
          recommendation: getFaucetGuidance(),
          docsLink: 'https://core.app/tools/testnet-faucet/',
        });
      }
    }
    
    // ========================================
    // Check 5: Agent Trust (if provided)
    // ========================================
    let agentTrust: SetupValidationOutput['agentTrust'] = null;
    
    if (input.agentAddress) {
      try {
        // Register agent if not already registered
        await registerAgentIfMissing(input.agentAddress);
        
        // Fetch trust metrics
        const trustMetrics = await fetchAgentTrust(input.agentAddress);
        
        if (trustMetrics) {
          agentTrust = {
            avgRating: trustMetrics.avgRating,
            totalJobs: trustMetrics.totalJobs,
            totalVolumeUsd: trustMetrics.totalVolumeUsd,
            lastFeedbackAt: trustMetrics.lastFeedbackAt || undefined,
          };
          
          if (!trustMetrics.isRegistered) {
            issues.push({
              code: 'AGENT_NOT_REGISTERED',
              severity: 'warning',
              title: 'Agent Not Registered with Reap',
              description: 
                'This agent is not yet registered with Reap Protocol (ERC-8004). ' +
                'Registration enables trust metrics and reputation building.',
              recommendation: 
                'We attempted to register the agent. Verify registration status and complete onboarding.',
            });
          }
        }
      } catch (error) {
        console.error('[Setup] Error fetching agent trust:', error);
      }
    }
    
    // ========================================
    // Persist validation result
    // ========================================
    await prisma.setupValidation.create({
      data: {
        rpcUrl: input.rpcUrl,
        chainId: input.chainId,
        facilitatorAddr: input.facilitatorAddress.toLowerCase(),
        agentAddr: input.agentAddress?.toLowerCase(),
        usesErc4337: input.usesErc4337,
        isValid: issues.filter((i) => i.severity === 'error').length === 0,
        issues: JSON.stringify(issues),
        warnings: JSON.stringify(issues.filter((i) => i.severity === 'warning')),
      },
    });
    
    // ========================================
    // Return result
    // ========================================
    const output: SetupValidationOutput = {
      isValid: issues.filter((i) => i.severity === 'error').length === 0,
      issues,
      facilitatorBalance,
      rpcHealth: {
        isReachable: rpcHealth.isReachable,
        latencyMs: rpcHealth.latencyMs ?? undefined,
        isPublicEndpoint: rpcHealth.isPublicEndpoint,
      },
      agentTrust,
    };
    
    return NextResponse.json({
      success: true,
      data: output,
    });
    
  } catch (error) {
    console.error('[Setup Validation] Error:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}
