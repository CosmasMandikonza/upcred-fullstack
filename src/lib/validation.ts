/**
 * Upcred Validation Schemas
 * Using Zod for runtime type validation of API inputs/outputs
 */

import { z } from 'zod';

// ============================================
// Setup Wizard Validation Schemas
// ============================================

/**
 * Input schema for the Fuji Setup Wizard validation endpoint
 */
export const SetupValidationInputSchema = z.object({
  // Network configuration
  rpcUrl: z.string().url('Must be a valid URL').min(1, 'RPC URL is required'),
  chainId: z.number().int().positive('Chain ID must be a positive integer'),
  
  // Thirdweb / x402 configuration
  facilitatorAddress: z.string()
    .regex(/^0x[a-fA-F0-9]{40}$/, 'Must be a valid Ethereum address'),
  
  // Optional agent address for Reap integration
  agentAddress: z.string()
    .regex(/^0x[a-fA-F0-9]{40}$/, 'Must be a valid Ethereum address')
    .optional()
    .nullable(),
  
  // ERC-4337 vs ERC-7702 selection
  // CRITICAL: Fuji does NOT support ERC-7702 yet
  usesErc4337: z.boolean(),
});

export type SetupValidationInput = z.infer<typeof SetupValidationInputSchema>;

/**
 * Issue object returned when validation finds problems
 */
export const ValidationIssueSchema = z.object({
  code: z.string(),
  severity: z.enum(['error', 'warning']),
  title: z.string(),
  description: z.string(),
  recommendation: z.string(),
  docsLink: z.string().optional(),
});

export type ValidationIssue = z.infer<typeof ValidationIssueSchema>;

/**
 * Output schema for setup validation
 */
export const SetupValidationOutputSchema = z.object({
  isValid: z.boolean(),
  issues: z.array(ValidationIssueSchema),
  facilitatorBalance: z.object({
    wei: z.string(),
    avax: z.number(),
    isLow: z.boolean(),
  }).optional(),
  rpcHealth: z.object({
    isReachable: z.boolean(),
    latencyMs: z.number().optional(),
    isPublicEndpoint: z.boolean(),
  }).optional(),
  agentTrust: z.object({
    avgRating: z.number(),
    totalJobs: z.number(),
    totalVolumeUsd: z.number(),
    lastFeedbackAt: z.string().optional(),
  }).optional().nullable(),
});

export type SetupValidationOutput = z.infer<typeof SetupValidationOutputSchema>;

// ============================================
// x402 Error Interpreter Schemas
// ============================================

/**
 * Categories of x402 errors we can identify
 */
export const UpcredErrorCategorySchema = z.enum([
  'FUJI_7702_UNSUPPORTED',
  'THIRDWEB_BUNDLER_ERROR',
  'RPC_RATE_LIMIT_OR_UNAVAILABLE',
  'FACILITATOR_UNDERFUNDED',
  'INVALID_CHAIN_ID',
  'SMART_ACCOUNT_ERROR',
  'SIGNATURE_ERROR',
  'UNKNOWN',
]);

export type UpcredErrorCategory = z.infer<typeof UpcredErrorCategorySchema>;

/**
 * Input for error interpretation
 */
export const ErrorInterpretInputSchema = z.object({
  errorJson: z.string().min(1, 'Error JSON is required'),
});

export type ErrorInterpretInput = z.infer<typeof ErrorInterpretInputSchema>;

/**
 * Structured error insight returned by interpreter
 */
export const UpcredErrorInsightSchema = z.object({
  category: UpcredErrorCategorySchema,
  summary: z.string(),
  details: z.string(),
  recommendedActions: z.array(z.string()),
  rawErrorPreview: z.string().optional(),
});

export type UpcredErrorInsight = z.infer<typeof UpcredErrorInsightSchema>;

// ============================================
// Facilitator Health Check Schemas
// ============================================

export const FacilitatorCheckInputSchema = z.object({
  facilitatorAddress: z.string()
    .regex(/^0x[a-fA-F0-9]{40}$/, 'Must be a valid Ethereum address'),
  rpcUrl: z.string().url('Must be a valid URL').optional(),
  // Flag to indicate if ERC-7702 mode is enabled (will trigger warning on Fuji)
  usesErc7702: z.boolean().optional(),
});

export type FacilitatorCheckInput = z.infer<typeof FacilitatorCheckInputSchema>;

export const FacilitatorCheckStatusSchema = z.enum([
  'OK',
  'LOW_BALANCE',
  'RPC_FAIL',
  'CONFIG_ERROR',
]);

export type FacilitatorCheckStatus = z.infer<typeof FacilitatorCheckStatusSchema>;

export const FacilitatorCheckResultSchema = z.object({
  id: z.string(),
  facilitatorAddr: z.string(),
  status: FacilitatorCheckStatusSchema,
  balanceAvax: z.number().nullable(),
  latencyMs: z.number().nullable(),
  errorMessage: z.string().nullable(),
  createdAt: z.string(),
});

export type FacilitatorCheckResult = z.infer<typeof FacilitatorCheckResultSchema>;

// ============================================
// Reap Trust Metrics Schemas
// ============================================

export const AgentTrustMetricsSchema = z.object({
  agentAddress: z.string(),
  avgRating: z.number().min(0).max(5),
  totalJobs: z.number().int().nonnegative(),
  totalVolumeUsd: z.number().nonnegative(),
  lastFeedbackAt: z.string().optional(),
  isRegistered: z.boolean(),
});

export type AgentTrustMetrics = z.infer<typeof AgentTrustMetricsSchema>;

// ============================================
// API Response Wrapper
// ============================================

export const ApiResponseSchema = <T extends z.ZodTypeAny>(dataSchema: T) =>
  z.object({
    success: z.boolean(),
    data: dataSchema.optional(),
    error: z.string().optional(),
  });

export type ApiResponse<T> = {
  success: boolean;
  data?: T;
  error?: string;
};
