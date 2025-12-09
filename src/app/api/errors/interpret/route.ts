/**
 * x402 Error Interpretation API Route
 * POST /api/errors/interpret
 * 
 * Parses and interprets x402/Thirdweb error JSON into
 * human-readable guidance with recommended fixes.
 */

import { NextRequest, NextResponse } from 'next/server';
import { ErrorInterpretInputSchema, type UpcredErrorInsight } from '@/lib/validation';
import { interpretX402Error } from '@/server/errors/x402Interpreter';
import prisma from '@/lib/prisma';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate input
    const parseResult = ErrorInterpretInputSchema.safeParse(body);
    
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
    
    const { errorJson } = parseResult.data;
    
    // Interpret the error using pattern matching
    const insight: UpcredErrorInsight = interpretX402Error(errorJson);
    
    // Persist to database for analytics
    await prisma.errorInterpretation.create({
      data: {
        rawErrorJson: errorJson.slice(0, 5000), // Limit stored size
        category: insight.category,
        summary: insight.summary,
        details: insight.details,
        recommendedActions: JSON.stringify(insight.recommendedActions),
      },
    });
    
    // Add severity and impact based on category
    const severityMap: Record<string, string> = {
      FUJI_7702_UNSUPPORTED: 'critical',
      THIRDWEB_BUNDLER_ERROR: 'high',
      RPC_RATE_LIMIT_OR_UNAVAILABLE: 'medium',
      FACILITATOR_UNDERFUNDED: 'high',
      INVALID_CHAIN_ID: 'high',
      SMART_ACCOUNT_ERROR: 'high',
      SIGNATURE_ERROR: 'medium',
      UNKNOWN: 'low',
    };
    
    const impactMap: Record<string, string> = {
      FUJI_7702_UNSUPPORTED: 'All x402 payments will fail until you switch to ERC-4337.',
      THIRDWEB_BUNDLER_ERROR: 'Transactions are being rejected. Users cannot complete payments.',
      RPC_RATE_LIMIT_OR_UNAVAILABLE: 'Intermittent failures during high traffic.',
      FACILITATOR_UNDERFUNDED: 'Facilitator cannot sponsor gas. All transactions will fail.',
      INVALID_CHAIN_ID: 'Transactions sent to wrong network. No payments will succeed.',
      SMART_ACCOUNT_ERROR: 'Smart account operations failing. User onboarding blocked.',
      SIGNATURE_ERROR: 'Signatures invalid. Transactions cannot be verified.',
      UNKNOWN: 'Unknown error type. Manual investigation required.',
    };
    
    return NextResponse.json({
      success: true,
      data: {
        ...insight,
        severity: severityMap[insight.category] || 'low',
        impact: impactMap[insight.category] || 'Unknown impact',
      },
    });
    
  } catch (error) {
    console.error('[Error Interpret] Error:', error);
    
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
 * GET /api/errors/interpret
 * Returns recent error interpretations for analytics
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    
    const interpretations = await prisma.errorInterpretation.findMany({
      orderBy: { createdAt: 'desc' },
      take: Math.min(limit, 100),
      select: {
        id: true,
        category: true,
        summary: true,
        createdAt: true,
      },
    });
    
    // Group by category for stats
    const categoryStats = interpretations.reduce((acc: Record<string, number>, item: { category: string }) => {
      acc[item.category] = (acc[item.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    return NextResponse.json({
      success: true,
      data: {
        interpretations,
        stats: categoryStats,
      },
    });
    
  } catch (error) {
    console.error('[Error Interpret GET] Error:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}
