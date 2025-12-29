/**
 * ValidationMiddleware
 * Integrates validation into API request handling with pre-persistence hooks
 */

import { ValidationEngine } from '../engine/ValidationEngine';
import { ValidationContext, ValidationResult } from '../types';

export interface PersistenceOperation<T = any> {
  execute(): Promise<T>;
}

export interface TransactionContext {
  rollback(): Promise<void>;
  commit(): Promise<void>;
}

export interface ValidationMiddlewareOptions {
  /**
   * Whether to automatically rollback transactions on validation failure
   * Default: true
   */
  autoRollback?: boolean;
  
  /**
   * Maximum validation execution time in milliseconds
   * Default: 100ms (per requirements)
   */
  validationTimeout?: number;
}

/**
 * Middleware that ensures validation executes before persistence operations
 * and handles transaction rollback on validation failure
 */
export class ValidationMiddleware {
  private validationEngine: ValidationEngine;
  private options: Required<ValidationMiddlewareOptions>;

  constructor(
    validationEngine: ValidationEngine,
    options: ValidationMiddlewareOptions = {}
  ) {
    this.validationEngine = validationEngine;
    this.options = {
      autoRollback: options.autoRollback ?? true,
      validationTimeout: options.validationTimeout ?? 100,
    };
  }

  /**
   * Validates data before executing a persistence operation
   * Ensures validation completes before any database writes occur
   */
  async validateBeforePersistence<T>(
    context: ValidationContext,
    persistenceOperation: PersistenceOperation<T>,
    transactionContext?: TransactionContext
  ): Promise<{ result: T | null; validationResult: ValidationResult }> {
    let validationResult: ValidationResult;

    try {
      // Execute validation with timeout
      validationResult = await this.executeValidationWithTimeout(context);

      // If validation failed and we have error-severity failures, reject the operation
      if (!validationResult.valid) {
        // Rollback transaction if configured and transaction context is provided
        if (this.options.autoRollback && transactionContext) {
          await transactionContext.rollback();
        }

        return {
          result: null,
          validationResult,
        };
      }

      // Validation passed - execute persistence operation
      const persistenceResult = await persistenceOperation.execute();

      // Commit transaction if provided
      if (transactionContext) {
        await transactionContext.commit();
      }

      return {
        result: persistenceResult,
        validationResult,
      };
    } catch (error) {
      // If any error occurs, rollback transaction if configured
      if (this.options.autoRollback && transactionContext) {
        try {
          await transactionContext.rollback();
        } catch (rollbackError) {
          // Log rollback error but don't mask the original error
          console.error('Failed to rollback transaction:', rollbackError);
        }
      }

      // Re-throw the original error
      throw error;
    }
  }

  /**
   * Creates a pre-persistence hook for instance creation operations
   */
  createInstanceCreationHook() {
    return async <T>(
      instanceData: Record<string, unknown>,
      persistenceOperation: PersistenceOperation<T>,
      transactionContext?: TransactionContext
    ): Promise<{ result: T | null; validationResult: ValidationResult }> => {
      const context: ValidationContext = {
        operation: 'create',
        instance: instanceData,
      };

      return this.validateBeforePersistence(context, persistenceOperation, transactionContext);
    };
  }

  /**
   * Creates a pre-persistence hook for instance update operations
   */
  createInstanceUpdateHook() {
    return async <T>(
      instanceData: Record<string, unknown>,
      originalInstanceData: Record<string, unknown>,
      modifiedProperties: string[],
      persistenceOperation: PersistenceOperation<T>,
      transactionContext?: TransactionContext
    ): Promise<{ result: T | null; validationResult: ValidationResult }> => {
      const context: ValidationContext = {
        operation: 'update',
        instance: instanceData,
        originalInstance: originalInstanceData,
        modifiedProperties,
      };

      return this.validateBeforePersistence(context, persistenceOperation, transactionContext);
    };
  }

  /**
   * Creates a pre-persistence hook for state transition operations
   */
  createStateTransitionHook() {
    return async <T>(
      instanceData: Record<string, unknown>,
      fromState: string,
      toState: string,
      persistenceOperation: PersistenceOperation<T>,
      transactionContext?: TransactionContext
    ): Promise<{ result: T | null; validationResult: ValidationResult }> => {
      const context: ValidationContext = {
        operation: 'state_transition',
        instance: instanceData,
        currentState: fromState,
        targetState: toState,
      };

      // Use state transition validation
      const validationResult = await this.executeValidationWithTimeout(context, true);

      // If validation failed, reject the operation
      if (!validationResult.valid) {
        // Rollback transaction if configured and transaction context is provided
        if (this.options.autoRollback && transactionContext) {
          await transactionContext.rollback();
        }

        return {
          result: null,
          validationResult,
        };
      }

      try {
        // Validation passed - execute persistence operation
        const persistenceResult = await persistenceOperation.execute();

        // Commit transaction if provided
        if (transactionContext) {
          await transactionContext.commit();
        }

        return {
          result: persistenceResult,
          validationResult,
        };
      } catch (error) {
        // If persistence fails, rollback transaction if configured
        if (this.options.autoRollback && transactionContext) {
          try {
            await transactionContext.rollback();
          } catch (rollbackError) {
            console.error('Failed to rollback transaction:', rollbackError);
          }
        }
        throw error;
      }
    };
  }

  /**
   * Express/Next.js middleware function for API routes
   */
  validateRequest() {
    return async (req: any, res: any, next: any): Promise<void> => {
      try {
        // Extract validation context from request
        const context = this.extractValidationContext(req);
        
        if (!context) {
          // No validation needed for this request
          return next();
        }

        // Execute validation
        const validationResult = await this.executeValidationWithTimeout(context);

        // If validation failed, return error response
        if (!validationResult.valid) {
          return res.status(400).json({
            error: {
              code: 'VALIDATION_FAILED',
              message: 'Request validation failed',
              details: validationResult,
            },
          });
        }

        // Attach validation result to request for later use
        req.validationResult = validationResult;
        
        // Continue to next middleware
        next();
      } catch (error) {
        // Handle validation errors
        console.error('Validation middleware error:', error);
        res.status(500).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Internal validation error',
          },
        });
      }
    };
  }

  /**
   * Executes validation with timeout protection
   */
  private async executeValidationWithTimeout(
    context: ValidationContext,
    useStateTransition: boolean = false
  ): Promise<ValidationResult> {
    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        reject(new Error(`Validation timeout after ${this.options.validationTimeout}ms`));
      }, this.options.validationTimeout);

      const validationPromise = useStateTransition && context.currentState && context.targetState
        ? this.validationEngine.validateStateTransition(
            context.currentState,
            context.targetState,
            context
          )
        : this.validationEngine.validate(context);

      validationPromise
        .then((result) => {
          clearTimeout(timeoutId);
          resolve(result);
        })
        .catch((error) => {
          clearTimeout(timeoutId);
          reject(error);
        });
    });
  }

  /**
   * Extracts validation context from HTTP request
   */
  private extractValidationContext(req: any): ValidationContext | null {
    // This is a basic implementation - in a real system, you'd extract
    // the context based on the specific API route and request structure
    
    const method = req.method?.toLowerCase();
    const body = req.body;
    
    if (!body || typeof body !== 'object') {
      return null;
    }

    // Determine operation type based on HTTP method and route
    let operation: ValidationContext['operation'];
    
    if (method === 'post') {
      operation = 'create';
    } else if (method === 'patch' || method === 'put') {
      // Check if this is a state transition (common pattern: PATCH /api/instances/:id/state)
      if (req.url?.includes('/state') && body.state) {
        operation = 'state_transition';
      } else {
        operation = 'update';
      }
    } else {
      // No validation needed for GET, DELETE, etc.
      return null;
    }

    // Build validation context
    const context: ValidationContext = {
      operation,
      instance: body,
    };

    // Add additional context for updates and state transitions
    if (operation === 'update') {
      context.originalInstance = req.originalInstance; // Would be populated by previous middleware
      context.modifiedProperties = req.modifiedProperties; // Would be populated by previous middleware
    } else if (operation === 'state_transition') {
      context.currentState = req.currentState; // Would be populated by previous middleware
      context.targetState = body.state;
    }

    return context;
  }
}