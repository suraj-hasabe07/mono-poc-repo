/**
 * API route for instance operations with validation
 * POST /api/instances - Create instance with validation
 */

import { NextRequest, NextResponse } from 'next/server';
import { ValidationEngine } from '@/validation/engine/ValidationEngine';
import { InMemoryRuleRepository } from '@/validation/rules/RuleRepository';
import { createDefaultRegistry } from '@/validation/validators/createDefaultRegistry';
import { ValidationMiddleware } from '@/validation/middleware/ValidationMiddleware';
import { ValidationContext, ValidationResult } from '@/validation/types';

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
 * Create a new instance with validation
 * Validates the instance data before persisting to storage
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const instanceData: InstanceData = await request.json();
    
    // Validate request body
    if (!instanceData || typeof instanceData !== 'object') {
      return NextResponse.json<ErrorResponse>({
        error: {
          code: 'INVALID_REQUEST',
          message: 'Instance data is required and must be an object',
        },
      }, { status: 400 });
    }

    // Use validation middleware to validate before persistence
    const createHook = validationMiddleware.createInstanceCreationHook();
    
    // Mock persistence operation - in a real app, this would save to database
    const persistenceOperation = {
      execute: async (): Promise<Instance> => {
        // Generate unique ID
        const id = `instance_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        // Create instance object
        const instance: Instance = {
          id,
          data: instanceData,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        
        // In a real application, this would save to database
        console.log('Persisting instance to database:', instance);
        
        return instance;
      }
    };

    // Execute validation and persistence through middleware
    const { result, validationResult } = await createHook(
      instanceData,
      persistenceOperation
    );

    // If validation failed, return error response
    if (!validationResult.valid) {
      return NextResponse.json<ErrorResponse>({
        error: {
          code: 'VALIDATION_FAILED',
          message: 'Instance validation failed',
          details: validationResult,
        },
      }, { status: 400 });
    }

    // Return created instance
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error('Error creating instance:', error);
    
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
        message: 'Failed to create instance',
      },
    }, { status: 500 });
  }
}