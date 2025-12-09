/**
 * x402 Error Interpreter
 * 
 * Parses and interprets common x402 payment errors, especially those
 * encountered when using Thirdweb with Avalanche Fuji and ERC-4337.
 * 
 * Common error patterns from hackathon builders:
 * - "Chain does not support EIP-7702" (Fuji doesn't support 7702)
 * - "BUNDLER_CALL_FAILED" (Thirdweb bundler issues)
 * - Rate limiting from public RPCs
 * - Underfunded facilitator wallets
 */

import type { UpcredErrorCategory, UpcredErrorInsight } from '@/lib/validation';

// ============================================
// Error Pattern Definitions
// ============================================

interface ErrorPattern {
  // Patterns to match in the error JSON (case-insensitive)
  patterns: (string | RegExp)[];
  
  // The category this error belongs to
  category: UpcredErrorCategory;
  
  // Human-friendly summary
  summary: string;
  
  // Detailed explanation
  details: string;
  
  // Concrete steps to fix
  recommendedActions: string[];
}

/**
 * Error patterns we can detect and interpret
 * Add new patterns here as we discover them from builder feedback
 */
const ERROR_PATTERNS: ErrorPattern[] = [
  // ============================================
  // Pattern 1: ERC-7702 on Fuji (VERY COMMON)
  // ============================================
  {
    patterns: [
      'Chain does not support EIP-7702',
      'EIP-7702',
      'eip7702',
      '7702',
      'does not support EIP',
    ],
    category: 'FUJI_7702_UNSUPPORTED',
    summary: 'Avalanche Fuji does not support ERC-7702 smart accounts yet.',
    details: `You're trying to use ERC-7702 (the new native account abstraction) on Avalanche Fuji, but Fuji hasn't enabled this feature yet. This is one of the most common errors in the x402 hackathon. ERC-7702 allows EOAs to temporarily act as smart contracts, but it requires a network upgrade that Fuji hasn't implemented.`,
    recommendedActions: [
      'Switch to ERC-4337 smart accounts in your Thirdweb configuration',
      'In your Thirdweb SDK setup, use: smartAccount: { type: "safe" } or similar 4337-compatible config',
      'Remove any references to 7702 or native account abstraction',
      'After switching, test with a fresh transaction to confirm',
    ],
  },

  // ============================================
  // Pattern 2: Thirdweb Bundler Errors
  // ============================================
  {
    patterns: [
      'BUNDLER_CALL_FAILED',
      'bundler',
      'UserOperation',
      'userOp',
      'aa21',
      'aa22',
      'aa23',
      'aa24',
      'aa25',
      /AA\d{2}/i,
    ],
    category: 'THIRDWEB_BUNDLER_ERROR',
    summary: 'The Thirdweb bundler failed to process your transaction.',
    details: `The ERC-4337 bundler (which submits UserOperations on behalf of smart accounts) rejected or failed to process your transaction. This could be due to: invalid UserOperation parameters, insufficient gas estimation, nonce issues, or paymaster configuration problems.`,
    recommendedActions: [
      'Ensure your facilitator/server wallet has sufficient AVAX for gas',
      'Check that your Thirdweb client ID is valid and has Fuji enabled',
      'Verify your smart account is properly initialized',
      'Try increasing gas limits in your transaction config',
      'Check Thirdweb dashboard for any service alerts',
    ],
  },

  // ============================================
  // Pattern 3: RPC Rate Limiting / Unavailability
  // ============================================
  {
    patterns: [
      'rate limit',
      'too many requests',
      '429',
      'ECONNREFUSED',
      'ETIMEDOUT',
      'socket hang up',
      'network error',
      'fetch failed',
      'connection refused',
      /exceeded.*quota/i,
    ],
    category: 'RPC_RATE_LIMIT_OR_UNAVAILABLE',
    summary: 'Your RPC endpoint is rate-limited or unavailable.',
    details: `The RPC endpoint you're using is either rate limiting your requests or is temporarily unavailable. Public Fuji RPC endpoints have strict rate limits that are easily exceeded during development. This causes intermittent failures that are hard to debug.`,
    recommendedActions: [
      'Use a dedicated RPC provider (Alchemy, Infura, QuickNode) for Fuji',
      'Sign up for a free Alchemy account and create an Avalanche Fuji app',
      'Replace public RPC URLs with your dedicated endpoint',
      'Add retry logic with exponential backoff in your client',
      'Consider caching RPC responses where appropriate',
    ],
  },

  // ============================================
  // Pattern 4: Underfunded Facilitator
  // ============================================
  {
    patterns: [
      'insufficient funds',
      'insufficient balance',
      'not enough',
      'balance too low',
      'gas required exceeds',
      'out of gas',
      /balance.*0x0{40}/i,
    ],
    category: 'FACILITATOR_UNDERFUNDED',
    summary: 'Your facilitator wallet does not have enough AVAX for gas.',
    details: `The facilitator/server wallet that pays for gas on behalf of users doesn't have enough AVAX. In x402 flows, the facilitator sponsors transaction costs, but it needs real AVAX (even on testnet) to pay miners.`,
    recommendedActions: [
      'Check your facilitator wallet balance on Snowtrace (testnet explorer)',
      'Visit the Avalanche Fuji faucet: https://core.app/tools/testnet-faucet/',
      'Use coupon code "Hack2Build_payments" for extra AVAX',
      'Fund with at least 0.5 AVAX for comfortable testing',
      'Set up balance alerts to avoid running dry during demos',
    ],
  },

  // ============================================
  // Pattern 5: Invalid Chain ID
  // ============================================
  {
    patterns: [
      'invalid chain',
      'wrong chain',
      'chain id',
      'chainId',
      'unsupported chain',
      '43114', // Mainnet chain ID in error context
    ],
    category: 'INVALID_CHAIN_ID',
    summary: 'The chain ID in your configuration does not match Avalanche Fuji.',
    details: `Your application is configured for a different chain than Avalanche Fuji (chain ID 43113). This commonly happens when copying config from mainnet examples or other testnets. Fuji requires chain ID 43113.`,
    recommendedActions: [
      'Set chainId to 43113 in your Thirdweb/viem/ethers config',
      'Verify your .env file has FUJI_CHAIN_ID=43113',
      'Check that your wallet (MetaMask, etc.) is connected to Fuji',
      'Double-check any hardcoded chain IDs in your codebase',
    ],
  },

  // ============================================
  // Pattern 6: Smart Account Initialization Errors
  // ============================================
  {
    patterns: [
      'smart account',
      'account not deployed',
      'contract not deployed',
      'account factory',
      'counterfactual',
    ],
    category: 'SMART_ACCOUNT_ERROR',
    summary: 'There was an issue with smart account creation or deployment.',
    details: `Smart accounts (ERC-4337) need to be deployed before they can execute transactions. The first transaction typically deploys the account, but this can fail if the factory address is wrong, the initialization data is invalid, or there's not enough gas.`,
    recommendedActions: [
      'Ensure you\'re using the correct account factory for Fuji',
      'Verify the owner address is a valid EOA with signing capability',
      'Check that the first transaction includes enough gas for deployment',
      'Use Thirdweb\'s built-in smart account deployment flow',
    ],
  },

  // ============================================
  // Pattern 7: Signature Errors
  // ============================================
  {
    patterns: [
      'signature',
      'invalid sig',
      'ecrecover',
      'ECDSA',
      'v, r, s',
      'signer',
    ],
    category: 'SIGNATURE_ERROR',
    summary: 'Transaction signature validation failed.',
    details: `The cryptographic signature on your transaction or UserOperation is invalid. This can happen with malformed signing requests, incorrect signer addresses, or chain ID mismatches during signing.`,
    recommendedActions: [
      'Ensure the signer address matches the account owner',
      'Verify you\'re signing for the correct chain ID (43113)',
      'Check that the message being signed matches what the contract expects',
      'Use Thirdweb\'s built-in signing utilities for proper formatting',
    ],
  },
];

// ============================================
// Interpreter Logic
// ============================================

/**
 * Attempts to parse a string as JSON
 * Returns the parsed object or null if invalid
 */
function safeParseJson(input: string): unknown {
  try {
    return JSON.parse(input);
  } catch {
    return null;
  }
}

/**
 * Recursively extracts all string values from an object
 */
function extractAllStrings(obj: unknown, depth = 0): string[] {
  if (depth > 10) return []; // Prevent infinite recursion
  
  if (typeof obj === 'string') {
    return [obj];
  }
  
  if (Array.isArray(obj)) {
    return obj.flatMap((item) => extractAllStrings(item, depth + 1));
  }
  
  if (typeof obj === 'object' && obj !== null) {
    return Object.values(obj).flatMap((value) => extractAllStrings(value, depth + 1));
  }
  
  return [];
}

/**
 * Checks if any pattern matches any of the strings
 */
function matchesPattern(strings: string[], pattern: string | RegExp): boolean {
  const lowerStrings = strings.map((s) => s.toLowerCase());
  
  if (typeof pattern === 'string') {
    const lowerPattern = pattern.toLowerCase();
    return lowerStrings.some((s) => s.includes(lowerPattern));
  }
  
  return strings.some((s) => pattern.test(s));
}

/**
 * Main interpreter function
 * Takes raw error JSON string and returns structured insight
 */
export function interpretX402Error(errorJsonString: string): UpcredErrorInsight {
  // Try to parse as JSON
  const parsed = safeParseJson(errorJsonString);
  
  // Extract all string values for pattern matching
  const allStrings = parsed 
    ? extractAllStrings(parsed)
    : [errorJsonString]; // Use raw string if not valid JSON
  
  // Add the raw input to search space
  allStrings.push(errorJsonString);
  
  // Find matching patterns (first match wins, ordered by specificity)
  for (const errorPattern of ERROR_PATTERNS) {
    const hasMatch = errorPattern.patterns.some((pattern) =>
      matchesPattern(allStrings, pattern)
    );
    
    if (hasMatch) {
      return {
        category: errorPattern.category,
        summary: errorPattern.summary,
        details: errorPattern.details,
        recommendedActions: errorPattern.recommendedActions,
        rawErrorPreview: errorJsonString.slice(0, 500),
      };
    }
  }
  
  // No pattern matched - return unknown
  return {
    category: 'UNKNOWN',
    summary: 'Unable to automatically interpret this error.',
    details: `The error doesn't match any known patterns in our database. This could be a new type of error or a custom error from your application code. Review the raw error details and check Thirdweb/x402 documentation.`,
    recommendedActions: [
      'Check the raw error message for specific error codes',
      'Search the Thirdweb Discord for similar errors',
      'Verify your entire x402 setup with Upcred\'s Setup Wizard',
      'Try the operation again - some errors are transient',
      'Share this error in the hackathon Discord for community help',
    ],
    rawErrorPreview: errorJsonString.slice(0, 500),
  };
}

/**
 * Returns all known error categories with descriptions
 * Useful for documentation/UI
 */
export function getErrorCategories(): Array<{
  category: UpcredErrorCategory;
  description: string;
  commonCauses: string[];
}> {
  return [
    {
      category: 'FUJI_7702_UNSUPPORTED',
      description: 'ERC-7702 is not supported on Avalanche Fuji',
      commonCauses: [
        'Using Thirdweb with 7702 mode on Fuji',
        'Following examples from 7702-enabled networks',
      ],
    },
    {
      category: 'THIRDWEB_BUNDLER_ERROR',
      description: 'The ERC-4337 bundler rejected the transaction',
      commonCauses: [
        'Invalid UserOperation parameters',
        'Gas estimation issues',
        'Paymaster configuration problems',
      ],
    },
    {
      category: 'RPC_RATE_LIMIT_OR_UNAVAILABLE',
      description: 'RPC endpoint is rate-limited or down',
      commonCauses: [
        'Using public RPC endpoints',
        'Exceeded free tier limits',
        'Network connectivity issues',
      ],
    },
    {
      category: 'FACILITATOR_UNDERFUNDED',
      description: 'Facilitator wallet lacks AVAX for gas',
      commonCauses: [
        'Forgot to fund facilitator',
        'Ran out of testnet AVAX',
        'Wrong facilitator address in config',
      ],
    },
    {
      category: 'INVALID_CHAIN_ID',
      description: 'Wrong chain ID configured',
      commonCauses: [
        'Using mainnet config on testnet',
        'Hardcoded wrong chain ID',
        'Wallet on wrong network',
      ],
    },
    {
      category: 'SMART_ACCOUNT_ERROR',
      description: 'Smart account deployment or usage failed',
      commonCauses: [
        'Account not yet deployed',
        'Wrong factory address',
        'Initialization failed',
      ],
    },
    {
      category: 'SIGNATURE_ERROR',
      description: 'Transaction signature is invalid',
      commonCauses: [
        'Wrong signer',
        'Chain ID mismatch',
        'Malformed message',
      ],
    },
    {
      category: 'UNKNOWN',
      description: 'Error type not recognized',
      commonCauses: [
        'New or custom error type',
        'Application-specific error',
      ],
    },
  ];
}
