/**
 * API route for individual instance operations with validation
 * PATCH /api/instances/[id] - Update instance with validation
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
 * Update request interface
 */
interface UpdateRequest {
  data: Partial<InstanceData>;
  modifiedProperties?: string[];
}

/**
 * Update an existing instance with validation
 * Validates only the modified properties before persisting changes
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
): Promise<NextResponse> {
  try {
    const { id } = params;
    const updateRequest: UpdateRequest = await request.json();
    
    // Validate request body
    if (!updateRequest || typeof updateRequest !== 'object') {
      return NextResponse.json<ErrorResponse>({
        error: {
          code: 'INVALID_REQUEST',
          message: 'Update data is required and must be an object',
        },
      }, { status: 400 });
    }

    if (!updateRequest.data || typeof updateRequest.data !== 'object') {
      return NextResponse.json<ErrorResponse>({
        error: {
          code: 'INVALID_REQUEST',
          message: 'Update data.data field is required and must be an object',
        },
      }, { status: 400 });
    }

    // Mock fetching existing instance - in a real app, this would query database
    const existingInstance: Instance = {
      id,
      data: {
        name: 'Existing Instance',
        email: 'existing@example.com',
        status: 'active',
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

    // Merge update data with existing data
    const updatedData = { ...existingInstance.data, ...updateRequest.data };
    
    // Determine modified properties if not provided
    const modifiedProperties = updateRequest.modifiedProperties || 
      Object.keys(updateRequest.data);

    // Use validation middleware to validate before persistence
    const updateHook = validationMiddleware.createInstanceUpdateHook();
    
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
        console.log('Updating instance in database:', updatedInstance);
        
        return updatedInstance;
      }
    };

    // Execute validation and persistence through middleware
    const { result, validationResult } = await updateHook(
      updatedData,
      existingInstance.data,
      modifiedProperties,
      persistenceOperation
    );

    // If validation failed, return error response
    if (!validationResult.valid) {
      return NextResponse.json<ErrorResponse>({
        error: {
          code: 'VALIDATION_FAILED',
          message: 'Instance update validation failed',
          details: validationResult,
        },
      }, { status: 400 });
    }

    // Return updated instance
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error updating instance:', error);
    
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
          },
        }, { status: 400 });
      }
    }

    return NextResponse.json<ErrorResponse>({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to update instance',
      },
    }, { status: 500 });
  }
}