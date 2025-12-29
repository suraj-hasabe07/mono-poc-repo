/**
 * API routes for individual validation rule management
 * GET /api/validation/rules/[id] - Get a specific rule
 * PATCH /api/validation/rules/[id] - Update a specific rule
 * DELETE /api/validation/rules/[id] - Delete a specific rule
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
 * Get a specific validation rule
 */
export async function GET(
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

    const rule = await ruleManager.getRule(id);
    
    if (!rule) {
      return NextResponse.json<ErrorResponse>({
        error: {
          code: 'NOT_FOUND',
          message: `Rule with id ${id} not found`,
        },
      }, { status: 404 });
    }

    return NextResponse.json(rule);
  } catch (error) {
    console.error('Error getting rule:', error);
    
    return NextResponse.json<ErrorResponse>({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to get rule',
      },
    }, { status: 500 });
  }
}

/**
 * Update a specific validation rule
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
    
    // Validate that we're not trying to update immutable fields
    if (body.id && body.id !== id) {
      return NextResponse.json<ErrorResponse>({
        error: {
          code: 'INVALID_REQUEST',
          message: 'Cannot update rule ID',
        },
      }, { status: 400 });
    }

    if (body.createdAt || body.updatedAt) {
      return NextResponse.json<ErrorResponse>({
        error: {
          code: 'INVALID_REQUEST',
          message: 'Cannot update timestamp fields',
        },
      }, { status: 400 });
    }

    // Remove immutable fields from updates
    const { id: _, createdAt, updatedAt, ...updates } = body;

    const updatedRule = await ruleManager.updateRule(id, updates);
    
    return NextResponse.json(updatedRule);
  } catch (error) {
    console.error('Error updating rule:', error);
    
    if (error instanceof Error) {
      if (error.message.includes('not found')) {
        return NextResponse.json<ErrorResponse>({
          error: {
            code: 'NOT_FOUND',
            message: error.message,
          },
        }, { status: 404 });
      }
      
      if (error.message.includes('Invalid rule definition')) {
        return NextResponse.json<ErrorResponse>({
          error: {
            code: 'VALIDATION_FAILED',
            message: error.message,
          },
        }, { status: 400 });
      }
    }

    return NextResponse.json<ErrorResponse>({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to update rule',
      },
    }, { status: 500 });
  }
}

/**
 * Delete a specific validation rule
 */
export async function DELETE(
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

    await ruleManager.deleteRule(id);
    
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error('Error deleting rule:', error);
    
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
        message: 'Failed to delete rule',
      },
    }, { status: 500 });
  }
}