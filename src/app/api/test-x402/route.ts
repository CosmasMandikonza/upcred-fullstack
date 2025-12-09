/**
 * Test x402 Endpoint
 * POST /api/test-x402
 * 
 * Simulates x402 payment flows and errors for testing the error interpreter.
 * Supports both dry-run (mocked) and live modes.
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { upcredConfig, canRunLiveMode } from '@/config/upcredConfig';

const TestScenarioSchema = z.object({
  mode: z.enum(['dry-run', 'live']).default('dry-run'),
  scenario: z.enum([
    'success',
    '7702_error',
    'bundler_error',
    'rpc_error',
    'underfunded',
    'chain_id_error',
    'random',
    'FACILITATOR_UNDERFUNDED',
    'UNSUPPORTED_7702',
    'RPC_RATE_LIMIT',
    'SUCCESS',
  ]),
  // Optional: custom error details
  customError: z.string().optional(),
});

type TestScenario = z.infer<typeof TestScenarioSchema>['scenario'];

// Map alternative scenario names to canonical names
function normalizeScenario(scenario: TestScenario): TestScenario {
  const mapping: Partial<Record<TestScenario, TestScenario>> = {
    'FACILITATOR_UNDERFUNDED': 'underfunded',
    'UNSUPPORTED_7702': '7702_error',
    'RPC_RATE_LIMIT': 'rpc_error',
    'SUCCESS': 'success',
  };
  return mapping[scenario] || scenario;
}

/**
 * Generates mock error responses matching real x402/Thirdweb error patterns
 */
function generateMockError(scenario: TestScenario): {
  statusCode: number;
  body: Record<string, unknown>;
} {
  const normalizedScenario = normalizeScenario(scenario);
  
  switch (normalizedScenario) {
    case 'success':
      return {
        statusCode: 200,
        body: {
          success: true,
          transactionHash: `0x${Math.random().toString(16).slice(2)}${'0'.repeat(40)}`.slice(0, 66),
          receipt: {
            status: 1,
            blockNumber: 12345678,
            gasUsed: '21000',
            chainId: 43113,
          },
          facilitator: upcredConfig.x402.facilitatorAddress || '0x1234567890123456789012345678901234567890',
        },
      };
    
    case '7702_error':
      // This matches the real error pattern seen in hackathon chats
      return {
        statusCode: 400,
        body: {
          error: 'Settlement error',
          code: 'BUNDLER_CALL_FAILED',
          details: {
            code: 'UNSUPPORTED_FEATURE',
            message: 'Chain does not support EIP-7702',
            chain: {
              id: 43113,
              name: 'Avalanche Fuji',
            },
            bundlerUrl: 'https://bundler.thirdweb.com/43113',
            innerError: {
              code: -32603,
              message: 'EIP-7702 delegation is not supported on this chain',
              data: {
                chainId: 43113,
                supportedModes: ['ERC-4337'],
                requestedMode: 'ERC-7702',
              },
            },
            suggestion: 'Use ERC-4337 smart accounts instead',
          },
          timestamp: new Date().toISOString(),
        },
      };
    
    case 'bundler_error':
      return {
        statusCode: 400,
        body: {
          error: 'UserOperation failed',
          code: 'BUNDLER_CALL_FAILED',
          details: {
            bundlerUrl: 'https://bundler.thirdweb.com/43113',
            userOpHash: `0x${Math.random().toString(16).slice(2)}`,
            reason: 'AA21 didn\'t pay prefund',
            innerError: {
              code: -32500,
              message: 'execution reverted',
            },
          },
        },
      };
    
    case 'rpc_error':
      return {
        statusCode: 503,
        body: {
          error: 'RPC Error',
          code: 'NETWORK_ERROR',
          details: {
            reason: 'rate limit exceeded',
            retryAfter: 60,
            endpoint: 'api.avax-test.network',
            statusCode: 429,
            message: 'Too Many Requests - reduce your request rate',
            suggestion: 'Use a dedicated RPC provider like Alchemy or Infura',
          },
        },
      };
    
    case 'underfunded':
      return {
        statusCode: 400,
        body: {
          error: 'Transaction failed',
          code: 'INSUFFICIENT_FUNDS',
          details: {
            account: upcredConfig.x402.facilitatorAddress || '0x1234567890123456789012345678901234567890',
            required: '0.001 AVAX',
            available: '0.0001 AVAX',
            message: 'insufficient funds for gas * price + value',
            suggestion: 'Fund your facilitator wallet with at least 0.2 AVAX using the Fuji faucet',
          },
        },
      };
    
    case 'chain_id_error':
      return {
        statusCode: 400,
        body: {
          error: 'Chain mismatch',
          code: 'INVALID_CHAIN_ID',
          details: {
            expected: 43114,
            received: 43113,
            message: 'Transaction signed for wrong chain',
            suggestion: 'Ensure your wallet and RPC are both configured for Fuji (chainId: 43113)',
          },
        },
      };
    
    case 'random':
    default: {
      const scenarios: TestScenario[] = [
        '7702_error',
        'bundler_error',
        'rpc_error',
        'underfunded',
        'chain_id_error',
      ];
      const randomScenario = scenarios[Math.floor(Math.random() * scenarios.length)];
      return generateMockError(randomScenario);
    }
  }
}

/**
 * Attempts a live x402 call (only if properly configured)
 */
async function attemptLiveCall(): Promise<{
  statusCode: number;
  body: Record<string, unknown>;
}> {
  const { canRun, missingConfig } = canRunLiveMode();
  
  if (!canRun) {
    return {
      statusCode: 400,
      body: {
        ok: false,
        reason: 'MISSING_CONFIG',
        missingConfig,
        message: `Cannot run live mode. Missing configuration: ${missingConfig.join(', ')}`,
      },
    };
  }
  
  try {
    // TODO: Implement actual x402 call when gateway is available
    // For now, return a clear message that live mode requires actual x402 setup
    return {
      statusCode: 501,
      body: {
        ok: false,
        reason: 'NOT_IMPLEMENTED',
        message: 'Live x402 calls require a running x402 gateway. Use dry-run mode for testing.',
        config: {
          gatewayUrl: upcredConfig.x402.gatewayUrl,
          facilitatorAddress: upcredConfig.x402.facilitatorAddress,
        },
      },
    };
  } catch (error) {
    return {
      statusCode: 500,
      body: {
        ok: false,
        reason: 'NETWORK_ERROR',
        message: error instanceof Error ? error.message : 'Unknown error during live call',
      },
    };
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate input
    const parseResult = TestScenarioSchema.safeParse(body);
    
    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid scenario',
          details: parseResult.error.flatten(),
          availableScenarios: [
            'success', 'SUCCESS',
            '7702_error', 'UNSUPPORTED_7702',
            'bundler_error',
            'rpc_error', 'RPC_RATE_LIMIT',
            'underfunded', 'FACILITATOR_UNDERFUNDED',
            'chain_id_error',
            'random',
          ],
          availableModes: ['dry-run', 'live'],
        },
        { status: 400 }
      );
    }
    
    const { mode, scenario, customError } = parseResult.data;
    
    // If custom error provided, return it directly
    if (customError) {
      try {
        const parsed = JSON.parse(customError);
        return NextResponse.json(parsed, { status: 400 });
      } catch {
        return NextResponse.json(
          { error: customError },
          { status: 400 }
        );
      }
    }
    
    // Handle live mode
    if (mode === 'live') {
      const liveResult = await attemptLiveCall();
      return NextResponse.json(liveResult.body, { status: liveResult.statusCode });
    }
    
    // Dry-run mode: Generate mock response
    const { statusCode, body: responseBody } = generateMockError(scenario);
    
    // Simulate network latency
    await new Promise((resolve) => setTimeout(resolve, 100 + Math.random() * 300));
    
    return NextResponse.json({
      _meta: {
        mode: 'dry-run',
        scenario: normalizeScenario(scenario),
        timestamp: new Date().toISOString(),
      },
      ...responseBody,
    }, { status: statusCode });
    
  } catch (error) {
    console.error('[Test x402] Error:', error);
    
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
 * GET /api/test-x402
 * Returns documentation for the test endpoint
 */
export async function GET() {
  const { canRun, missingConfig } = canRunLiveMode();
  
  return NextResponse.json({
    description: 'Test x402 endpoint for simulating payment errors',
    usage: {
      method: 'POST',
      body: {
        mode: 'dry-run (default) or live',
        scenario: 'One of the available scenarios',
        customError: '(optional) Custom error JSON string',
      },
    },
    modes: {
      'dry-run': 'Returns mocked responses matching real x402 error patterns (default)',
      'live': canRun 
        ? 'Attempts real x402 calls to configured gateway'
        : `Not available - missing config: ${missingConfig.join(', ')}`,
    },
    scenarios: {
      success: 'Simulates a successful x402 payment',
      SUCCESS: 'Alias for success',
      '7702_error': 'Simulates ERC-7702 unsupported error (most common on Fuji)',
      UNSUPPORTED_7702: 'Alias for 7702_error',
      bundler_error: 'Simulates Thirdweb bundler failure',
      rpc_error: 'Simulates RPC rate limiting or unavailability',
      RPC_RATE_LIMIT: 'Alias for rpc_error',
      underfunded: 'Simulates insufficient gas balance',
      FACILITATOR_UNDERFUNDED: 'Alias for underfunded',
      chain_id_error: 'Simulates wrong chain ID configuration',
      random: 'Returns a random error scenario',
    },
    example: {
      request: { mode: 'dry-run', scenario: '7702_error' },
      response: generateMockError('7702_error'),
    },
  });
}
