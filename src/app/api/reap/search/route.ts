/**
 * Reap Protocol Agent Search API Route
 * GET /api/reap/search?query=...
 * 
 * Searches for agents registered with Reap Protocol (ERC-8004)
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { searchAgents } from '@/server/reap/reapClient';
import { upcredConfig } from '@/config/upcredConfig';

const QuerySchema = z.object({
  query: z.string().optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  minJobs: z.coerce.number().int().min(0).optional(),
  category: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

/**
 * GET /api/reap/search
 * Searches for agents in the Reap registry
 */
export async function GET(request: NextRequest) {
  try {
    // Check if Reap is configured
    if (!upcredConfig.reap.isConfigured) {
      return NextResponse.json({
        success: true,
        data: {
          agents: [],
          total: 0,
          page: 1,
          pageSize: 10,
          notice: 'Reap Protocol is not configured. Using mock data. Set REAP_API_KEY in your environment to enable real search.',
          mock: true,
        },
      });
    }
    
    const { searchParams } = new URL(request.url);
    
    // Parse and validate query params
    const parseResult = QuerySchema.safeParse({
      query: searchParams.get('query') || undefined,
      minRating: searchParams.get('minRating') || undefined,
      minJobs: searchParams.get('minJobs') || undefined,
      category: searchParams.get('category') || undefined,
      page: searchParams.get('page') || 1,
      pageSize: searchParams.get('pageSize') || 10,
    });
    
    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid search parameters',
          details: parseResult.error.flatten(),
        },
        { status: 400 }
      );
    }
    
    const { minRating, minJobs, category, page, pageSize } = parseResult.data;
    
    // Search agents using the Reap client
    const results = await searchAgents(
      {
        minRating,
        minJobs,
        category,
      },
      page,
      pageSize
    );
    
    return NextResponse.json({
      success: true,
      data: {
        agents: results.agents,
        total: results.total,
        page: results.page,
        pageSize: results.pageSize,
        mock: !upcredConfig.reap.isConfigured,
      },
    });
    
  } catch (error) {
    console.error('[Reap Search] Error:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}
