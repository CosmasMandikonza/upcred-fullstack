/**
 * Avalanche Fuji RPC Helpers
 * Using viem for type-safe Ethereum/Avalanche interactions
 */

import { createPublicClient, http, formatEther, type PublicClient } from 'viem';
import { avalancheFuji } from 'viem/chains';

// ============================================
// Constants
// ============================================

// Fuji testnet chain ID
export const FUJI_CHAIN_ID = 43113;

// Fuji testnet USDC address (Circle)
export const FUJI_USDC_ADDRESS = '0x5425890298aed601595a70AB815c96711a31Bc65';

// Minimum recommended AVAX balance for facilitator wallets
// This covers approximately 50-100 typical x402 transactions
export const MIN_FACILITATOR_BALANCE_AVAX = 0.2;

// Known public RPC endpoints that are often rate-limited
export const KNOWN_PUBLIC_ENDPOINTS = [
  'api.avax-test.network',
  'rpc.ankr.com/avalanche_fuji',
  'avalanche-fuji-c-chain.publicnode.com',
];

// RPC Risk levels
export type RpcRiskLevel = 'rate_limited_public' | 'dedicated' | 'unknown';

/**
 * Determines the risk level of an RPC endpoint
 */
export function getRpcRiskLevel(rpcUrl: string): RpcRiskLevel {
  const isPublic = KNOWN_PUBLIC_ENDPOINTS.some(
    (endpoint) => rpcUrl.toLowerCase().includes(endpoint.toLowerCase())
  );
  
  if (isPublic) {
    return 'rate_limited_public';
  }
  
  // Check for known dedicated providers
  const dedicatedProviders = ['alchemy', 'infura', 'quicknode', 'chainstack'];
  const isDedicated = dedicatedProviders.some(
    (provider) => rpcUrl.toLowerCase().includes(provider)
  );
  
  return isDedicated ? 'dedicated' : 'unknown';
}

/**
 * Returns guidance about recommended Fuji RPCs
 */
export function getRecommendedFujiRpc(): string {
  return `
For reliable Fuji RPC access, we recommend using a dedicated provider:
• Alchemy: https://dashboard.alchemy.com/ (free tier available)
• Infura: https://infura.io/ (requires signup)
• QuickNode: https://quicknode.com/

Public endpoints like api.avax-test.network are rate-limited and may cause
intermittent failures during high traffic periods (e.g., hackathons).
`.trim();
}

// ============================================
// Client Factory
// ============================================

/**
 * Creates a viem public client for the specified RPC URL
 * Defaults to Fuji testnet configuration
 */
export function createFujiClient(rpcUrl: string): PublicClient {
  return createPublicClient({
    chain: avalancheFuji,
    transport: http(rpcUrl, {
      timeout: 10_000, // 10 second timeout
      retryCount: 2,
    }),
  });
}

// ============================================
// RPC Health Checks
// ============================================

export interface RpcHealthResult {
  isReachable: boolean;
  latencyMs: number | null;
  isPublicEndpoint: boolean;
  error?: string;
}

/**
 * Checks if an RPC endpoint is reachable and measures latency
 */
export async function checkRpcHealth(rpcUrl: string): Promise<RpcHealthResult> {
  const isPublicEndpoint = KNOWN_PUBLIC_ENDPOINTS.some(
    (endpoint) => rpcUrl.toLowerCase().includes(endpoint.toLowerCase())
  );

  const startTime = Date.now();

  try {
    const client = createFujiClient(rpcUrl);
    
    // Simple health check: get the latest block number
    await client.getBlockNumber();
    
    const latencyMs = Date.now() - startTime;

    return {
      isReachable: true,
      latencyMs,
      isPublicEndpoint,
    };
  } catch (error) {
    return {
      isReachable: false,
      latencyMs: null,
      isPublicEndpoint,
      error: error instanceof Error ? error.message : 'Unknown RPC error',
    };
  }
}

// ============================================
// Balance Queries
// ============================================

export interface BalanceResult {
  wei: string;
  avax: number;
  isLow: boolean;
  error?: string;
}

/**
 * Gets the AVAX balance of an address on Fuji
 */
export async function getAvaxBalance(
  rpcUrl: string,
  address: `0x${string}`
): Promise<BalanceResult> {
  try {
    const client = createFujiClient(rpcUrl);
    
    const balanceWei = await client.getBalance({ address });
    const balanceAvax = parseFloat(formatEther(balanceWei));
    
    return {
      wei: balanceWei.toString(),
      avax: balanceAvax,
      isLow: balanceAvax < MIN_FACILITATOR_BALANCE_AVAX,
    };
  } catch (error) {
    return {
      wei: '0',
      avax: 0,
      isLow: true,
      error: error instanceof Error ? error.message : 'Failed to fetch balance',
    };
  }
}

// ============================================
// Chain ID Validation
// ============================================

/**
 * Validates that the provided chain ID matches Fuji
 */
export function validateFujiChainId(chainId: number): {
  isValid: boolean;
  message?: string;
} {
  if (chainId === FUJI_CHAIN_ID) {
    return { isValid: true };
  }

  // Provide helpful messages for common misconfigurations
  const knownChains: Record<number, string> = {
    43114: 'Avalanche Mainnet (C-Chain)',
    1: 'Ethereum Mainnet',
    11155111: 'Ethereum Sepolia',
    137: 'Polygon Mainnet',
    80001: 'Polygon Mumbai',
  };

  const chainName = knownChains[chainId] || 'Unknown chain';

  return {
    isValid: false,
    message: `Chain ID ${chainId} (${chainName}) is not Avalanche Fuji. Use chain ID ${FUJI_CHAIN_ID} for Fuji testnet.`,
  };
}

// ============================================
// ERC-4337 vs ERC-7702 Guidance
// ============================================

/**
 * Returns guidance about smart account compatibility on Fuji
 */
export function getSmartAccountGuidance(usesErc4337: boolean): {
  isSupported: boolean;
  message: string;
  recommendation?: string;
} {
  if (usesErc4337) {
    return {
      isSupported: true,
      message: 'ERC-4337 smart accounts are fully supported on Avalanche Fuji.',
    };
  }

  // ERC-7702 is NOT supported on Fuji yet
  return {
    isSupported: false,
    message:
      'ERC-7702 is NOT supported on Avalanche Fuji. This is a common source of errors.',
    recommendation:
      'Switch to ERC-4337 smart accounts in your Thirdweb configuration. Update your Thirdweb SDK config to use 4337 mode instead of 7702.',
  };
}

// ============================================
// Testnet Faucet Information
// ============================================

export const FAUCET_INFO = {
  avaxFaucet: {
    url: 'https://core.app/tools/testnet-faucet/',
    description: 'Avalanche Fuji AVAX Faucet',
    couponCodes: ['Hack2Build_payments', 'avalanche-x402'],
    notes: 'Use coupon codes to get extra AVAX. May have daily limits.',
  },
  usdcFaucet: {
    url: 'https://faucet.circle.com/',
    description: 'Circle USDC Testnet Faucet',
    notes: 'Limited to 1 claim per day. Select Avalanche Fuji network.',
  },
};

/**
 * Returns faucet information for underfunded wallets
 */
export function getFaucetGuidance(): string {
  return `
To fund your facilitator wallet:
1. Visit ${FAUCET_INFO.avaxFaucet.url}
2. Connect your facilitator wallet
3. Use coupon code: ${FAUCET_INFO.avaxFaucet.couponCodes[0]}
4. Request at least ${MIN_FACILITATOR_BALANCE_AVAX} AVAX

For USDC (if needed):
1. Visit ${FAUCET_INFO.usdcFaucet.url}
2. Select Avalanche Fuji
3. Claim once per day
`.trim();
}
