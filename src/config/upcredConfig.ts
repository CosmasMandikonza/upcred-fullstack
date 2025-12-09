/**
 * Upcred Configuration Module
 * 
 * Centralized configuration for all environment variables and app settings.
 * This module validates that required configs are present and provides
 * type-safe access to configuration values.
 */

import { FUJI_CHAIN_ID, FUJI_USDC_ADDRESS } from '@/lib/avalanche';

// ============================================
// Environment Variable Helpers
// ============================================

function getEnvVar(key: string, defaultValue?: string): string {
  const value = process.env[key];
  if (value !== undefined) return value;
  if (defaultValue !== undefined) return defaultValue;
  console.warn(`[Config] Missing environment variable: ${key}`);
  return '';
}

function getEnvVarRequired(key: string): string {
  const value = process.env[key];
  if (!value) {
    console.error(`[Config] Required environment variable missing: ${key}`);
  }
  return value || '';
}

// ============================================
// Configuration Object
// ============================================

export const upcredConfig = {
  // Avalanche Fuji
  avalanche: {
    rpcUrl: getEnvVar('FUJI_RPC_URL', 'https://api.avax-test.network/ext/bc/C/rpc'),
    chainId: parseInt(getEnvVar('FUJI_CHAIN_ID', String(FUJI_CHAIN_ID)), 10),
    usdcAddress: getEnvVar('FUJI_USDC_ADDRESS', FUJI_USDC_ADDRESS),
  },
  
  // x402 / Thirdweb
  x402: {
    gatewayUrl: getEnvVar('X402_GATEWAY_URL', ''),
    facilitatorUrl: getEnvVar('X402_FACILITATOR_URL', ''),
    facilitatorAddress: getEnvVar('X402_FACILITATOR_ADDRESS', getEnvVar('FACILITATOR_ADDRESS', '')),
    // ERC-4337 vs ERC-7702 mode
    useErc4337: getEnvVar('X402_USE_ERC4337', 'true') === 'true',
  },
  
  // Thirdweb
  thirdweb: {
    clientId: getEnvVar('THIRDWEB_CLIENT_ID', ''),
  },
  
  // Reap Protocol
  reap: {
    baseUrl: getEnvVar('REAP_BASE_URL', getEnvVar('REAP_API_URL', 'https://api.reap.network')),
    apiKey: getEnvVar('REAP_API_KEY', ''),
    isConfigured: Boolean(getEnvVar('REAP_API_KEY', '')),
  },
  
  // Application
  app: {
    baseUrl: getEnvVar('NEXT_PUBLIC_BASE_URL', 'http://localhost:3000'),
    nodeEnv: getEnvVar('NODE_ENV', 'development'),
    isDev: getEnvVar('NODE_ENV', 'development') === 'development',
  },
} as const;

// ============================================
// Validation Helpers
// ============================================

export interface ConfigValidationResult {
  isValid: boolean;
  missingRequired: string[];
  warnings: string[];
}

/**
 * Validates that required configuration is present
 */
export function validateConfig(): ConfigValidationResult {
  const missingRequired: string[] = [];
  const warnings: string[] = [];
  
  // Check RPC URL
  if (!upcredConfig.avalanche.rpcUrl) {
    missingRequired.push('FUJI_RPC_URL');
  }
  
  // Check facilitator address
  if (!upcredConfig.x402.facilitatorAddress) {
    warnings.push('No facilitator address configured (X402_FACILITATOR_ADDRESS or FACILITATOR_ADDRESS)');
  }
  
  // Check Thirdweb
  if (!upcredConfig.thirdweb.clientId) {
    warnings.push('No Thirdweb client ID configured (THIRDWEB_CLIENT_ID) - some features may be limited');
  }
  
  // Check Reap
  if (!upcredConfig.reap.isConfigured) {
    warnings.push('Reap Protocol not configured (REAP_API_KEY) - trust metrics will use mock data');
  }
  
  return {
    isValid: missingRequired.length === 0,
    missingRequired,
    warnings,
  };
}

/**
 * Checks if x402 live mode is possible
 */
export function canRunLiveMode(): { canRun: boolean; missingConfig: string[] } {
  const missingConfig: string[] = [];
  
  if (!upcredConfig.x402.gatewayUrl) {
    missingConfig.push('X402_GATEWAY_URL');
  }
  if (!upcredConfig.x402.facilitatorUrl) {
    missingConfig.push('X402_FACILITATOR_URL');
  }
  if (!upcredConfig.x402.facilitatorAddress) {
    missingConfig.push('X402_FACILITATOR_ADDRESS');
  }
  
  return {
    canRun: missingConfig.length === 0,
    missingConfig,
  };
}

export default upcredConfig;
