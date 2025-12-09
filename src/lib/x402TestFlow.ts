/**
 * x402 Test Flow Module
 * 
 * Tests x402 payment flows against real or mock endpoints.
 * Used by Setup Wizard to validate complete payment stack.
 */

// ============================================
// Types
// ============================================

export interface X402TestConfig {
  // Endpoint to test (should return 402 for protected resources)
  protectedEndpoint?: string;
  
  // RPC and chain configuration
  rpcUrl: string;
  chainId: number;
  
  // Facilitator configuration
  facilitatorAddress: string;
  usesErc4337: boolean;
  
  // Optional agent for trust metrics
  agentAddress?: string;
}

export interface X402TestStep {
  name: string;
  status: 'pending' | 'running' | 'passed' | 'failed' | 'skipped';
  message?: string;
  durationMs?: number;
}

export interface X402TestResult {
  // Overall result
  success: boolean;
  ready: boolean;
  score: number; // 0-100
  
  // Individual test steps
  steps: X402TestStep[];
  
  // Summary
  passedSteps: number;
  totalSteps: number;
  
  // Issues found
  errors: string[];
  warnings: string[];
  
  // Recommendations
  recommendations: string[];
  
  // Timestamp
  testedAt: string;
}

// ============================================
// Test Flow Implementation
// ============================================

/**
 * Runs complete x402 setup validation
 */
export async function runX402TestFlow(
  config: X402TestConfig
): Promise<X402TestResult> {
  const steps: X402TestStep[] = [
    { name: 'Chain ID Validation', status: 'pending' },
    { name: 'RPC Connectivity', status: 'pending' },
    { name: 'ERC-4337 Mode Check', status: 'pending' },
    { name: 'Facilitator Balance', status: 'pending' },
    { name: 'x402 Endpoint Test', status: 'pending' },
  ];
  
  const errors: string[] = [];
  const warnings: string[] = [];
  const recommendations: string[] = [];
  
  let currentStep = 0;
  
  // Step 1: Chain ID Validation
  steps[currentStep].status = 'running';
  const chainStart = Date.now();
  
  if (config.chainId !== 43113) {
    steps[currentStep].status = 'failed';
    steps[currentStep].message = `Chain ID is ${config.chainId}, expected 43113 (Avalanche Fuji)`;
    errors.push('Invalid chain ID - must be 43113 for Fuji testnet');
  } else {
    steps[currentStep].status = 'passed';
    steps[currentStep].message = 'Chain ID 43113 (Avalanche Fuji) ✓';
  }
  steps[currentStep].durationMs = Date.now() - chainStart;
  currentStep++;
  
  // Step 2: RPC Connectivity
  steps[currentStep].status = 'running';
  const rpcStart = Date.now();
  
  try {
    const rpcResponse = await fetch(config.rpcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method: 'eth_chainId',
        params: [],
        id: 1,
      }),
    });
    
    if (rpcResponse.ok) {
      const rpcData = await rpcResponse.json();
      const returnedChainId = parseInt(rpcData.result, 16);
      
      if (returnedChainId === 43113) {
        steps[currentStep].status = 'passed';
        steps[currentStep].message = `RPC responding correctly (${Date.now() - rpcStart}ms)`;
      } else {
        steps[currentStep].status = 'failed';
        steps[currentStep].message = `RPC returned wrong chain ID: ${returnedChainId}`;
        errors.push('RPC endpoint is connected to wrong network');
      }
      
      // Check if public RPC
      const publicEndpoints = ['api.avax-test.network', 'rpc.ankr.com', 'publicnode.com'];
      const isPublic = publicEndpoints.some(ep => config.rpcUrl.includes(ep));
      if (isPublic) {
        warnings.push('Using public RPC endpoint - may experience rate limiting');
        recommendations.push('Consider using a dedicated RPC provider (Alchemy, Infura) for production');
      }
    } else {
      steps[currentStep].status = 'failed';
      steps[currentStep].message = `RPC request failed: ${rpcResponse.status}`;
      errors.push('RPC endpoint is not responding');
    }
  } catch (error) {
    steps[currentStep].status = 'failed';
    steps[currentStep].message = `RPC connection error: ${error instanceof Error ? error.message : 'Unknown'}`;
    errors.push('Cannot connect to RPC endpoint');
  }
  steps[currentStep].durationMs = Date.now() - rpcStart;
  currentStep++;
  
  // Step 3: ERC-4337 Mode Check
  steps[currentStep].status = 'running';
  const modeStart = Date.now();
  
  if (!config.usesErc4337) {
    steps[currentStep].status = 'failed';
    steps[currentStep].message = 'ERC-4337 is disabled - Fuji requires ERC-4337 (not 7702)';
    errors.push('CRITICAL: ERC-4337 must be enabled. Fuji does not support ERC-7702.');
    recommendations.push('In your Thirdweb config, set smartAccount mode to ERC-4337');
  } else {
    steps[currentStep].status = 'passed';
    steps[currentStep].message = 'ERC-4337 smart accounts enabled ✓';
  }
  steps[currentStep].durationMs = Date.now() - modeStart;
  currentStep++;
  
  // Step 4: Facilitator Balance
  steps[currentStep].status = 'running';
  const balanceStart = Date.now();
  
  if (steps[1].status === 'passed') {
    try {
      const balanceResponse = await fetch(config.rpcUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          method: 'eth_getBalance',
          params: [config.facilitatorAddress, 'latest'],
          id: 1,
        }),
      });
      
      if (balanceResponse.ok) {
        const balanceData = await balanceResponse.json();
        const balanceWei = BigInt(balanceData.result || '0');
        const balanceAvax = Number(balanceWei) / 1e18;
        
        if (balanceAvax >= 0.5) {
          steps[currentStep].status = 'passed';
          steps[currentStep].message = `Balance: ${balanceAvax.toFixed(4)} AVAX (~${Math.floor(balanceAvax / 0.002)} transactions)`;
        } else if (balanceAvax >= 0.1) {
          steps[currentStep].status = 'passed';
          steps[currentStep].message = `Balance: ${balanceAvax.toFixed(4)} AVAX (low but functional)`;
          warnings.push(`Facilitator balance is low (${balanceAvax.toFixed(4)} AVAX) - consider adding more`);
        } else if (balanceAvax > 0) {
          steps[currentStep].status = 'failed';
          steps[currentStep].message = `Balance critically low: ${balanceAvax.toFixed(6)} AVAX`;
          errors.push('Facilitator balance is too low for reliable operation');
          recommendations.push('Fund facilitator with at least 0.2 AVAX from Core testnet faucet');
        } else {
          steps[currentStep].status = 'failed';
          steps[currentStep].message = 'Facilitator has zero balance';
          errors.push('Facilitator wallet is empty');
          recommendations.push('Use Core testnet faucet with coupon code "Hack2Build_payments"');
        }
      } else {
        steps[currentStep].status = 'failed';
        steps[currentStep].message = 'Failed to query balance';
        errors.push('Could not check facilitator balance');
      }
    } catch (error) {
      steps[currentStep].status = 'failed';
      steps[currentStep].message = `Balance check error: ${error instanceof Error ? error.message : 'Unknown'}`;
    }
  } else {
    steps[currentStep].status = 'skipped';
    steps[currentStep].message = 'Skipped - RPC connectivity failed';
  }
  steps[currentStep].durationMs = Date.now() - balanceStart;
  currentStep++;
  
  // Step 5: x402 Endpoint Test (if provided)
  steps[currentStep].status = 'running';
  const x402Start = Date.now();
  
  if (config.protectedEndpoint) {
    try {
      const x402Response = await fetch(config.protectedEndpoint, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
      });
      
      if (x402Response.status === 402) {
        // Check for proper x402 headers/body
        const contentType = x402Response.headers.get('content-type');
        
        if (contentType?.includes('json')) {
          const x402Body = await x402Response.json();
          
          if (x402Body.accepts || x402Body.paymentDetails) {
            steps[currentStep].status = 'passed';
            steps[currentStep].message = 'x402 endpoint responding with valid payment request';
          } else {
            steps[currentStep].status = 'passed';
            steps[currentStep].message = 'x402 endpoint returning 402 (response format may vary)';
            warnings.push('x402 response format is non-standard - verify payment flow works');
          }
        } else {
          steps[currentStep].status = 'passed';
          steps[currentStep].message = 'Endpoint returns 402 status';
        }
      } else if (x402Response.status === 200) {
        steps[currentStep].status = 'failed';
        steps[currentStep].message = 'Endpoint returned 200 (not protected by x402)';
        errors.push('x402 endpoint is not returning 402 - check endpoint configuration');
      } else {
        steps[currentStep].status = 'failed';
        steps[currentStep].message = `Unexpected status: ${x402Response.status}`;
        warnings.push(`x402 endpoint returned ${x402Response.status} - expected 402`);
      }
    } catch (error) {
      steps[currentStep].status = 'failed';
      steps[currentStep].message = `Cannot reach endpoint: ${error instanceof Error ? error.message : 'Unknown'}`;
      errors.push('x402 endpoint is not reachable');
    }
  } else {
    steps[currentStep].status = 'skipped';
    steps[currentStep].message = 'No x402 endpoint provided - skipped';
    recommendations.push('Provide an x402-protected endpoint URL to test complete payment flow');
  }
  steps[currentStep].durationMs = Date.now() - x402Start;
  
  // Calculate results
  const passedSteps = steps.filter(s => s.status === 'passed').length;
  const failedSteps = steps.filter(s => s.status === 'failed').length;
  const totalSteps = steps.filter(s => s.status !== 'skipped').length;
  
  const score = Math.round((passedSteps / totalSteps) * 100);
  const success = failedSteps === 0;
  const ready = success && passedSteps >= 4;
  
  return {
    success,
    ready,
    score,
    steps,
    passedSteps,
    totalSteps,
    errors,
    warnings,
    recommendations,
    testedAt: new Date().toISOString(),
  };
}

/**
 * Quick validation for UI feedback
 */
export async function quickValidate(
  config: Partial<X402TestConfig>
): Promise<{
  valid: boolean;
  errors: string[];
}> {
  const errors: string[] = [];
  
  if (config.chainId && config.chainId !== 43113) {
    errors.push('Chain ID must be 43113 for Fuji');
  }
  
  if (config.usesErc4337 === false) {
    errors.push('ERC-4337 must be enabled on Fuji');
  }
  
  if (config.facilitatorAddress && !/^0x[a-fA-F0-9]{40}$/.test(config.facilitatorAddress)) {
    errors.push('Invalid facilitator address format');
  }
  
  return {
    valid: errors.length === 0,
    errors,
  };
}
