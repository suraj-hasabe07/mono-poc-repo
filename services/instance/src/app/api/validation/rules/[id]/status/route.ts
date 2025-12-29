/**
 * API route for validation rule status management
 * PATCH /api/validation/rules/[id]/status - Enable or disable a specific rule
 */

import { NextRequest, NextResponse } from 'next/server';
import { RuleManager } from '@/validation/rules/RuleManager';
import { InMemoryRuleRepository } from '@/validation/rules/RuleRepository';

// Create a singleton instance of RuleManager
// In a real application, this would be dependency injected
const ruleRepository = new InMemoryRuleRepository();
const ruleManager = new RuleManager(ruleRepository);

/**
 * Error response format
 */
interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details?: any;
  };
}

/**
 * Enable or disable a specific validation rule
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
): Promise<NextResponse> {
  try {
    const { id } = params;
    
    if (!id) {
      return NextResponse.json<ErrorResponse>({
        error: {
          code: 'INVALID_REQUEST',
          message: 'Rule ID is required',
        },
      }, { status: 400 });
    }

    const body = await request.json();
    
    // Validate request body
    if (typeof body.enabled !== 'boolean') {
      return NextResponse.json<ErrorResponse>({
        error: {
          code: 'INVALID_REQUEST',
          message: 'enabled field is required and must be a boolean',
        },
      }, { status: 400 });
    }

    // Update rule status
    await ruleManager.setRuleStatus(id, body.enabled);
    
    // Return the updated rule
    const updatedRule = await ruleManager.getRule(id);
    
    if (!updatedRule) {
      return NextResponse.json<ErrorResponse>({
        error: {
          code: 'NOT_FOUND',
          message: `Rule with id ${id} not found`,
        },
      }, { status: 404 });
    }

    return NextResponse.json(updatedRule);
  } catch (error) {
    console.error('Error updating rule status:', error);
    
    if (error instanceof Error && error.message.includes('not found')) {
      return NextResponse.json<ErrorResponse>({
        error: {
          code: 'NOT_FOUND',
          message: error.message,
        },
      }, { status: 404 });
    }

    return NextResponse.json<ErrorResponse>({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to update rule status',
      },
    }, { status: 500 });
  }
}