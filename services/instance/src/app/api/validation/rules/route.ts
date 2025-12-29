/**
 * API routes for validation rule management
 * POST /api/validation/rules - Create a new rule
 * GET /api/validation/rules - List all rules with optional filtering
 */

import { NextRequest, NextResponse } from 'next/server';
import { RuleManager } from '@/validation/rules/RuleManager';
import { InMemoryRuleRepository } from '@/validation/rules/RuleRepository';
import { ValidationRule, RuleFilter } from '@/validation/types';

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
 * Create a new validation rule
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();
    
    // Validate required fields
    if (!body.name || typeof body.name !== 'string') {
      return NextResponse.json<ErrorResponse>({
        error: {
          code: 'INVALID_REQUEST',
          message: 'Rule name is required and must be a string',
        },
      }, { status: 400 });
    }

    if (!body.targetProperties || !Array.isArray(body.targetProperties) || body.targetProperties.length === 0) {
      return NextResponse.json<ErrorResponse>({
        error: {
          code: 'INVALID_REQUEST',
          message: 'Target properties are required and must be a non-empty array',
        },
      }, { status: 400 });
    }

    if (!body.validator || typeof body.validator !== 'object') {
      return NextResponse.json<ErrorResponse>({
        error: {
          code: 'INVALID_REQUEST',
          message: 'Validator definition is required',
        },
      }, { status: 400 });
    }

    // Create the rule
    const rule = await ruleManager.createRule({
      name: body.name,
      description: body.description,
      enabled: body.enabled ?? true,
      priority: body.priority ?? 0,
      severity: body.severity ?? 'error',
      targetProperties: body.targetProperties,
      conditions: body.conditions,
      validator: body.validator,
      errorMessage: body.errorMessage,
      metadata: body.metadata,
    });

    return NextResponse.json(rule, { status: 201 });
  } catch (error) {
    console.error('Error creating rule:', error);
    
    if (error instanceof Error && error.message.includes('Invalid rule definition')) {
      return NextResponse.json<ErrorResponse>({
        error: {
          code: 'VALIDATION_FAILED',
          message: error.message,
        },
      }, { status: 400 });
    }

    return NextResponse.json<ErrorResponse>({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to create rule',
      },
    }, { status: 500 });
  }
}

/**
 * List validation rules with optional filtering
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    
    // Build filter from query parameters
    const filter: RuleFilter = {};
    
    const enabledParam = searchParams.get('enabled');
    if (enabledParam !== null) {
      filter.enabled = enabledParam === 'true';
    }
    
    const severityParam = searchParams.get('severity');
    if (severityParam && (severityParam === 'error' || severityParam === 'warning')) {
      filter.severity = severityParam;
    }
    
    const targetPropertyParam = searchParams.get('targetProperty');
    if (targetPropertyParam) {
      filter.targetProperty = targetPropertyParam;
    }

    const rules = await ruleManager.listRules(filter);
    
    return NextResponse.json(rules);
  } catch (error) {
    console.error('Error listing rules:', error);
    
    return NextResponse.json<ErrorResponse>({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to list rules',
      },
    }, { status: 500 });
  }
}