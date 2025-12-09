/**
 * Reap Protocol Trust Metrics API Route
 * GET /api/reap/trust?agent=0x...
 * 
 * Fetches trust metrics for an agent from Reap Protocol (ERC-8004)
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  fetchAgentTrust,
  registerAgentIfMissing,
  formatTrustMetrics,
  isTrustworthyAgent,
} from '@/server/reap/reapClient';
import prisma from '@/lib/prisma';

const QuerySchema = z.object({
  agent: z.string().regex(/^0x[a-fA-F0-9]{40}$/, 'Invalid Ethereum address'),
  register: z.enum(['true', 'false']).optional(),
});

/**
 * GET /api/reap/trust
 * Fetches trust metrics for an agent
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    // Validate query params
    const parseResult = QuerySchema.safeParse({
      agent: searchParams.get('agent'),
      register: searchParams.get('register'),
    });
    
    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid agent address',
          details: parseResult.error.flatten(),
        },
        { status: 400 }
      );
    }
    
    const { agent: agentAddress, register } = parseResult.data;
    
    // Check cache first
    const cached = await prisma.agentTrustCache.findUnique({
      where: { agentAddr: agentAddress.toLowerCase() },
    });
    
    const now = new Date();
    
    if (cached && cached.expiresAt > now) {
      // Return cached data
      const metrics = {
        agentAddress: cached.agentAddr,
        avgRating: cached.avgRating,
        totalJobs: cached.totalJobs,
        totalVolumeUsd: cached.totalVolumeUsd,
        lastFeedbackAt: cached.lastFeedbackAt?.toISOString() || null,
        isRegistered: true,
      };
      
      return NextResponse.json({
        success: true,
        data: {
          metrics,
          formatted: formatTrustMetrics(metrics),
          isTrustworthy: isTrustworthyAgent(metrics),
          cached: true,
          expiresAt: cached.expiresAt.toISOString(),
        },
      });
    }
    
    // Register if requested
    if (register === 'true') {
      await registerAgentIfMissing(agentAddress);
    }
    
    // Fetch fresh data
    const metrics = await fetchAgentTrust(agentAddress);
    
    if (!metrics) {
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to fetch agent trust metrics',
        },
        { status: 500 }
      );
    }
    
    // Update cache
    const expiresAt = new Date(now.getTime() + 5 * 60 * 1000); // 5 minute cache
    
    await prisma.agentTrustCache.upsert({
      where: { agentAddr: agentAddress.toLowerCase() },
      create: {
        agentAddr: agentAddress.toLowerCase(),
        avgRating: metrics.avgRating,
        totalJobs: metrics.totalJobs,
        totalVolumeUsd: metrics.totalVolumeUsd,
        lastFeedbackAt: metrics.lastFeedbackAt ? new Date(metrics.lastFeedbackAt) : null,
        expiresAt,
      },
      update: {
        avgRating: metrics.avgRating,
        totalJobs: metrics.totalJobs,
        totalVolumeUsd: metrics.totalVolumeUsd,
        lastFeedbackAt: metrics.lastFeedbackAt ? new Date(metrics.lastFeedbackAt) : null,
        cachedAt: now,
        expiresAt,
      },
    });
    
    return NextResponse.json({
      success: true,
      data: {
        metrics,
        formatted: formatTrustMetrics(metrics),
        isTrustworthy: isTrustworthyAgent(metrics),
        cached: false,
        expiresAt: expiresAt.toISOString(),
      },
    });
    
  } catch (error) {
    console.error('[Reap Trust] Error:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}
