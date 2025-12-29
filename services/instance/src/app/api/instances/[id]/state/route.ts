/**
 * API route for instance state transitions with validation
 * PATCH /api/instances/[id]/state - Update instance state with validation
 */

import { NextRequest, NextResponse } from 'next/server';
import { ValidationEngine } from '@/validation/engine/ValidationEngine';
import { InMemoryRuleRepository } from '@/validation/rules/RuleRepository';
import { createDefaultRegistry } from '@/validation/validators/createDefaultRegistry';
import { ValidationMiddleware } from '@/validation/middleware/ValidationMiddleware';
import { ValidationResult } from '@/validation/types';

// Create singleton instances
// In a real application, these would be dependency injected
const ruleRepository = new InMemoryRuleRepository();
const validatorRegistry = createDefaultRegistry();
const validationEngine = new ValidationEngine(ruleRepository, validatorRegistry);
const validationMiddleware = new ValidationMiddleware(validationEngine);

/**
 * Error response format
 */
interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details?: ValidationResult;
  };
}

/**
 * Instance data interface
 */
interface InstanceData {
  [key: string]: unknown;
  state?: string;
}

/**
 * Instance response interface
 */
interface Instance {
  id: string;
  data: InstanceData;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * State transition request interface
 */
interface StateTransitionRequest {
  state: string;
  metadata?: Record<string, unknown>;
}

/**
 * Update instance state with validation
 * Validates the state transition against defined state machine rules
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
): Promise<NextResponse> {
  try {
    const { id } = params;
    const transitionRequest: StateTransitionRequest = await request.json();
    
    // Validate request body
    if (!transitionRequest || typeof transitionRequest !== 'object') {
      return NextResponse.json<ErrorResponse>({
        error: {
          code: 'INVALID_REQUEST',
          message: 'State transition data is required and must be an object',
        },
      }, { status: 400 });
    }

    if (!transitionRequest.state || typeof transitionRequest.state !== 'string') {
      return NextResponse.json<ErrorResponse>({
        error: {
          code: 'INVALID_REQUEST',
          message: 'Target state is required and must be a string',
        },
      }, { status: 400 });
    }

    // Mock fetching existing instance - in a real app, this would query database
    const existingInstance: Instance = {
      id,
      data: {
        name: 'Existing Instance',
        email: 'existing@example.com',
        state: 'active', // Current state
        type: 'user_account',
        // ... other existing properties
      },
      createdAt: new Date(Date.now() - 86400000), // 1 day ago
      updatedAt: new Date(Date.now() - 3600000), // 1 hour ago
    };

    // Check if instance exists
    if (!existingInstance) {
      return NextResponse.json<ErrorResponse>({
        error: {
          code: 'NOT_FOUND',
          message: `Instance with id ${id} not found`,
        },
      }, { status: 404 });
    }

    // Get current state
    const currentState = existingInstance.data.state as string || 'unknown';
    const targetState = transitionRequest.state;

    // Check if state is actually changing
    if (currentState === targetState) {
      return NextResponse.json<ErrorResponse>({
        error: {
          code: 'INVALID_TRANSITION',
          message: `Instance is already in state '${targetState}'`,
        },
      }, { status: 400 });
    }

    // Create updated instance data with new state
    const updatedData = {
      ...existingInstance.data,
      state: targetState,
    };

    // Use validation middleware to validate state transition before persistence
    const stateTransitionHook = validationMiddleware.createStateTransitionHook();
    
    // Mock persistence operation - in a real app, this would update database
    const persistenceOperation = {
      execute: async (): Promise<Instance> => {
        // Create updated instance object
        const updatedInstance: Instance = {
          ...existingInstance,
          data: updatedData,
          updatedAt: new Date(),
        };
        
        // In a real application, this would update the database
        console.log('Updating instance state in database:', {
          id: updatedInstance.id,
          fromState: currentState,
          toState: targetState,
          instance: updatedInstance,
        });
        
        return updatedInstance;
      }
    };

    // Execute validation and persistence through middleware
    const { result, validationResult } = await stateTransitionHook(
      updatedData,
      currentState,
      targetState,
      persistenceOperation
    );

    // If validation failed, return error response
    if (!validationResult.valid) {
      // For state transitions, include additional context about valid states
      const errorResponse: ErrorResponse = {
        error: {
          code: 'STATE_TRANSITION_FAILED',
          message: `State transition from '${currentState}' to '${targetState}' is not allowed`,
          details: validationResult,
        },
      };

      // Add valid target states if available in validation errors
      const stateErrors = validationResult.errors.filter(error => 
        error.code === 'INVALID_STATE_TRANSITION'
      );
      
      if (stateErrors.length > 0) {
        // Extract valid states from error messages if available
        // This is a simplified implementation - in a real system, 
        // the validation engine would provide structured valid states
        errorResponse.error.message += '. Check validation details for valid target states.';
      }

      return NextResponse.json(errorResponse, { status: 400 });
    }

    // Return updated instance
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error updating instance state:', error);
    
    // Handle specific validation errors
    if (error instanceof Error) {
      if (error.message.includes('timeout')) {
        return NextResponse.json<ErrorResponse>({
          error: {
            code: 'VALIDATION_TIMEOUT',
            message: 'State transition validation exceeded maximum execution time',
          },
        }, { status: 408 });
      }

      if (error.message.includes('expression')) {
        return NextResponse.json<ErrorResponse>({
          error: {
            code: 'EXPRESSION_ERROR',
            message: 'Error evaluating state transition validation expression',
          },
        }, { status: 400 });
      }
    }

    return NextResponse.json<ErrorResponse>({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to update instance state',
      },
    }, { status: 500 });
  }
}