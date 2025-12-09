/**
 * Error Interpreter Module
 * 
 * AI-ready error interpretation system for x402 payment errors.
 * Uses pattern matching first, with optional LLM enhancement.
 * 
 * This is the core intelligence layer that makes Upcred valuable
 * to the Avalanche x402 ecosystem.
 */

import { interpretX402Error } from '@/server/errors/x402Interpreter';
import type { UpcredErrorCategory, UpcredErrorInsight } from '@/lib/validation';

// ============================================
// Types
// ============================================

export interface ErrorInterpretation {
  title: string;
  probableCause: string;
  impact: string;
  stepByStepFix: string[];
  references?: string[];
  severity: 'low' | 'medium' | 'high' | 'critical';
  matchedRules: string[];
  category: UpcredErrorCategory;
  rawErrorPreview?: string;
  // AI enhancement metadata
  aiEnhanced?: boolean;
  confidence?: number;
}

// Severity mapping for categories
const CATEGORY_SEVERITY: Record<UpcredErrorCategory, ErrorInterpretation['severity']> = {
  FUJI_7702_UNSUPPORTED: 'critical',
  THIRDWEB_BUNDLER_ERROR: 'high',
  RPC_RATE_LIMIT_OR_UNAVAILABLE: 'medium',
  FACILITATOR_UNDERFUNDED: 'high',
  INVALID_CHAIN_ID: 'high',
  SMART_ACCOUNT_ERROR: 'high',
  SIGNATURE_ERROR: 'medium',
  UNKNOWN: 'low',
};

// Impact descriptions
const CATEGORY_IMPACT: Record<UpcredErrorCategory, string> = {
  FUJI_7702_UNSUPPORTED: 'All x402 payments will fail until you switch to ERC-4337. This is a blocking issue.',
  THIRDWEB_BUNDLER_ERROR: 'Transactions are being rejected by the bundler. Users cannot complete payments.',
  RPC_RATE_LIMIT_OR_UNAVAILABLE: 'Intermittent failures during high traffic. May cause demo failures.',
  FACILITATOR_UNDERFUNDED: 'Facilitator cannot sponsor gas. All sponsored transactions will fail.',
  INVALID_CHAIN_ID: 'Transactions are being sent to the wrong network. No payments will succeed.',
  SMART_ACCOUNT_ERROR: 'Smart account operations are failing. User onboarding may be blocked.',
  SIGNATURE_ERROR: 'Signatures are invalid. Transactions cannot be verified.',
  UNKNOWN: 'Unknown error type. Manual investigation required.',
};

// Reference links
const CATEGORY_REFERENCES: Record<UpcredErrorCategory, string[]> = {
  FUJI_7702_UNSUPPORTED: [
    'https://eips.ethereum.org/EIPS/eip-7702',
    'https://portal.thirdweb.com/connect/account-abstraction',
    'https://docs.avax.network/build/dapp/smart-contracts/erc-4337',
  ],
  THIRDWEB_BUNDLER_ERROR: [
    'https://portal.thirdweb.com/connect/account-abstraction/bundler',
    'https://eips.ethereum.org/EIPS/eip-4337#definitions',
  ],
  RPC_RATE_LIMIT_OR_UNAVAILABLE: [
    'https://docs.alchemy.com/docs/avalanche-fuji-chain-api',
    'https://docs.avax.network/tooling/rpc-providers',
  ],
  FACILITATOR_UNDERFUNDED: [
    'https://core.app/tools/testnet-faucet/',
    'https://portal.thirdweb.com/engine/features/server-wallet',
  ],
  INVALID_CHAIN_ID: [
    'https://chainlist.org/?search=avalanche&testnets=true',
    'https://docs.avax.network/build/dapp/fuji-workflow',
  ],
  SMART_ACCOUNT_ERROR: [
    'https://portal.thirdweb.com/connect/account-abstraction/overview',
    'https://safe.global/wallet',
  ],
  SIGNATURE_ERROR: [
    'https://eips.ethereum.org/EIPS/eip-712',
    'https://portal.thirdweb.com/connect/sign-in',
  ],
  UNKNOWN: [
    'https://discord.gg/thirdweb',
    'https://docs.x402.org/',
  ],
};

// ============================================
// AI Enhancement (Optional)
// ============================================

/**
 * Optionally enhance interpretation with LLM
 * Only called if LLM_API_KEY is configured
 */
async function enhanceWithLLM(
  rawError: string,
  baseInterpretation: ErrorInterpretation
): Promise<ErrorInterpretation> {
  const llmApiKey = process.env.LLM_API_KEY;
  const llmEndpoint = process.env.LLM_ENDPOINT || 'https://api.openai.com/v1/chat/completions';
  
  if (!llmApiKey) {
    return baseInterpretation;
  }
  
  try {
    const prompt = `You are an expert in Avalanche blockchain, x402 protocol, Thirdweb, and ERC-4337.

Analyze this error from an x402 payment flow:
\`\`\`
${rawError.slice(0, 2000)}
\`\`\`

Current interpretation:
- Category: ${baseInterpretation.category}
- Title: ${baseInterpretation.title}
- Probable Cause: ${baseInterpretation.probableCause}

Provide a more detailed, developer-friendly explanation in 2-3 sentences. Focus on:
1. The exact technical reason this failed
2. One specific code change or config fix
3. Any Avalanche Fuji-specific considerations

Keep it concise and actionable.`;

    const response = await fetch(llmEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${llmApiKey}`,
      },
      body: JSON.stringify({
        model: process.env.LLM_MODEL || 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 300,
        temperature: 0.3,
      }),
    });
    
    if (!response.ok) {
      console.warn('[ErrorInterpreter] LLM enhancement failed:', response.status);
      return baseInterpretation;
    }
    
    const data = await response.json();
    const enhancedExplanation = data.choices?.[0]?.message?.content;
    
    if (enhancedExplanation) {
      return {
        ...baseInterpretation,
        probableCause: `${baseInterpretation.probableCause}\n\n**AI Analysis:** ${enhancedExplanation}`,
        aiEnhanced: true,
        confidence: 0.85,
      };
    }
  } catch (error) {
    console.warn('[ErrorInterpreter] LLM enhancement error:', error);
  }
  
  return baseInterpretation;
}

// ============================================
// Main Interpreter Function
// ============================================

/**
 * Main error interpretation function
 * Uses pattern matching first, then optionally enhances with LLM
 */
export async function interpretError(raw: string): Promise<ErrorInterpretation> {
  // Get base interpretation from pattern matching
  const baseInsight = interpretX402Error(raw);
  
  // Build structured interpretation
  const interpretation: ErrorInterpretation = {
    title: baseInsight.summary,
    probableCause: baseInsight.details,
    impact: CATEGORY_IMPACT[baseInsight.category],
    stepByStepFix: baseInsight.recommendedActions,
    references: CATEGORY_REFERENCES[baseInsight.category],
    severity: CATEGORY_SEVERITY[baseInsight.category],
    matchedRules: [baseInsight.category],
    category: baseInsight.category,
    rawErrorPreview: baseInsight.rawErrorPreview,
    aiEnhanced: false,
    confidence: baseInsight.category === 'UNKNOWN' ? 0.3 : 0.9,
  };
  
  // Optionally enhance with LLM
  if (process.env.LLM_API_KEY) {
    return enhanceWithLLM(raw, interpretation);
  }
  
  return interpretation;
}

/**
 * Synchronous interpretation (no AI enhancement)
 * Use this for immediate UI feedback
 */
export function interpretErrorSync(raw: string): ErrorInterpretation {
  const baseInsight = interpretX402Error(raw);
  
  return {
    title: baseInsight.summary,
    probableCause: baseInsight.details,
    impact: CATEGORY_IMPACT[baseInsight.category],
    stepByStepFix: baseInsight.recommendedActions,
    references: CATEGORY_REFERENCES[baseInsight.category],
    severity: CATEGORY_SEVERITY[baseInsight.category],
    matchedRules: [baseInsight.category],
    category: baseInsight.category,
    rawErrorPreview: baseInsight.rawErrorPreview,
    aiEnhanced: false,
    confidence: baseInsight.category === 'UNKNOWN' ? 0.3 : 0.9,
  };
}

/**
 * Get all known error patterns for documentation
 */
export function getKnownPatterns(): Array<{
  category: UpcredErrorCategory;
  severity: string;
  description: string;
  impact: string;
}> {
  return Object.entries(CATEGORY_SEVERITY).map(([category, severity]) => ({
    category: category as UpcredErrorCategory,
    severity,
    description: CATEGORY_IMPACT[category as UpcredErrorCategory].split('.')[0],
    impact: CATEGORY_IMPACT[category as UpcredErrorCategory],
  }));
}
