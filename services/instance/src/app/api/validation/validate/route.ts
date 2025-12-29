/**
 * API route for standalone validation
 * POST /api/validation/validate - Validate instance data without persisting
 */

import { NextRequest, NextResponse } from 'next/server';
import { ValidationEngine } from '@/validation/engine/ValidationEngine';
import { InMemoryRuleRepository } from '@/validation/rules/RuleRepository';
import { createDefaultRegistry } from '@/validation/validators/createDefaultRegistry';
import { ValidationContext, ValidationResult } from '@/validation/types';

// Create singleton instances
// In a real application, these would be dependency injected
const ruleRepository = new InMemoryRuleRepository();
const validatorRegistry = createDefaultRegistry();
const validationEngine = new ValidationEngine(ruleRepository, validatorRegistry);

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
 * Request body interface for validation
 */
interface ValidationRequest {
  operation: 'create' | 'update' | 'delete' | 'state_transition';
  instance: Record<string, unknown>;
  originalInstance?: Record<string, unknown>; // For updates
  modifiedProperties?: string[]; // For updates
  currentState?: string; // For state transitions
  targetState?: string; // For state transitions
  metadata?: Record<string, unknown>;
}

/**
 * Validate instance data without persisting
 * Supports all operation types: create, update, delete, state_transition
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body: ValidationRequest = await request.json();
    
    // Validate required fields
    if (!body || typeof body !== 'object') {
      return NextResponse.json<ErrorResponse>({
        error: {
          code: 'INVALID_REQUEST',
          message: 'Request body is required and must be an object',
        },
      }, { status: 400 });
    }

    if (!body.operation) {
      return NextResponse.json<ErrorResponse>({
        error: {
          code: 'INVALID_REQUEST',
          message: 'Operation type is required (create, update, delete, state_transition)',
        },
      }, { status: 400 });
    }

    if (!['create', 'update', 'delete', 'state_transition'].includes(body.operation)) {
      return NextResponse.json<ErrorResponse>({
        error: {
          code: 'INVALID_REQUEST',
          message: 'Operation must be one of: create, update, delete, state_transition',
        },
      }, { status: 400 });
    }

    if (!body.instance || typeof body.instance !== 'object') {
      return NextResponse.json<ErrorResponse>({
        error: {
          code: 'INVALID_REQUEST',
          message: 'Instance data is required and must be an object',
        },
      }, { status: 400 });
    }

    // Validate operation-specific requirements
    if (body.operation === 'update') {
      if (body.originalInstance && typeof body.originalInstance !== 'object') {
        return NextResponse.json<ErrorResponse>({
          error: {
            code: 'INVALID_REQUEST',
            message: 'Original instance must be an object when provided',
          },
        }, { status: 400 });
      }

      if (body.modifiedProperties && !Array.isArray(body.modifiedProperties)) {
        return NextResponse.json<ErrorResponse>({
          error: {
            code: 'INVALID_REQUEST',
            message: 'Modified properties must be an array when provided',
          },
        }, { status: 400 });
      }
    }

    if (body.operation === 'state_transition') {
      if (!body.currentState || typeof body.currentState !== 'string') {
        return NextResponse.json<ErrorResponse>({
          error: {
            code: 'INVALID_REQUEST',
            message: 'Current state is required for state transition operations',
          },
        }, { status: 400 });
      }

      if (!body.targetState || typeof body.targetState !== 'string') {
        return NextResponse.json<ErrorResponse>({
          error: {
            code: 'INVALID_REQUEST',
            message: 'Target state is required for state transition operations',
          },
        }, { status: 400 });
      }
    }

    // Build validation context
    const context: ValidationContext = {
      operation: body.operation,
      instance: body.instance,
      originalInstance: body.originalInstance,
      modifiedProperties: body.modifiedProperties,
      currentState: body.currentState,
      targetState: body.targetState,
      metadata: body.metadata,
    };

    // Execute validation based on operation type
    let validationResult: ValidationResult;

    if (body.operation === 'state_transition' && body.currentState && body.targetState) {
      // Use state transition validation for state_transition operations
      validationResult = await validationEngine.validateStateTransition(
        body.currentState,
        body.targetState,
        context
      );
    } else {
      // Use regular validation for create, update, delete operations
      validationResult = await validationEngine.validate(context);
    }

    // Return validation result without persisting data
    return NextResponse.json(validationResult);
  } catch (error) {
    console.error('Error during validation:', error);
    
    // Handle specific validation errors
    if (error instanceof Error) {
      if (error.message.includes('timeout')) {
        return NextResponse.json<ErrorResponse>({
          error: {
            code: 'VALIDATION_TIMEOUT',
            message: 'Validation exceeded maximum execution time',
          },
        }, { status: 408 });
      }

      if (error.message.includes('expression')) {
        return NextResponse.json<ErrorResponse>({
          error: {
            code: 'EXPRESSION_ERROR',
            message: 'Error evaluating validation expression',
            details: error.message,
          },
        }, { status: 400 });
      }
    }

    return NextResponse.json<ErrorResponse>({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to execute validation',
      },
    }, { status: 500 });
  }
}