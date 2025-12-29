/**
 * API route for validation rule definition validation
 * POST /api/validation/rules/validate - Validate a rule definition without creating it
 */

import { NextRequest, NextResponse } from 'next/server';
import { RuleManager } from '@/validation/rules/RuleManager';
import { InMemoryRuleRepository } from '@/validation/rules/RuleRepository';
import { RuleValidationResult } from '@/validation/types';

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
 * Validate a rule definition without creating it
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();
    
    // Validate that we have at least some rule definition to validate
    if (!body || typeof body !== 'object') {
      return NextResponse.json<ErrorResponse>({
        error: {
          code: 'INVALID_REQUEST',
          message: 'Rule definition is required',
        },
      }, { status: 400 });
    }

    // Validate the rule definition
    const validationResult: RuleValidationResult = await ruleManager.validateRuleDefinition(body);
    
    return NextResponse.json(validationResult);
  } catch (error) {
    console.error('Error validating rule definition:', error);
    
    return NextResponse.json<ErrorResponse>({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to validate rule definition',
      },
    }, { status: 500 });
  }
}