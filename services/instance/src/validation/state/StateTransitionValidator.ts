/**
 * StateTransitionValidator
 * Handles state machine validation and transition rules
 */

import { ValidationRule, ValidationContext, ValidationResult, ValidationError, ValidationWarning } from '../types';
import { ErrorMessageFormatter } from '../errors/ErrorMessageFormatter';

export interface StateTransition {
  from: string;
  to: string;
  condition?: string; // Optional expression that must evaluate to true
}

export interface StateMachineRule {
  id: string;
  name: string;
  enabled: boolean;
  priority: number;
  severity: 'error' | 'warning';
  transitions: StateTransition[];
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface StateTransitionResult {
  valid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
  validTargetStates?: string[]; // Available target states from current state
}

export class StateTransitionValidator {
  private stateMachineRules: Map<string, StateMachineRule> = new Map();

  /**
   * Registers a state machine rule
   */
  registerStateMachineRule(rule: StateMachineRule): void {
    this.stateMachineRules.set(rule.id, rule);
  }

  /**
   * Removes a state machine rule
   */
  removeStateMachineRule(ruleId: string): void {
    this.stateMachineRules.delete(ruleId);
  }

  /**
   * Gets all registered state machine rules
   */
  getStateMachineRules(): StateMachineRule[] {
    return Array.from(this.stateMachineRules.values());
  }

  /**
   * Validates a state transition against registered state machine rules
   */
  async validateStateTransition(
    fromState: string,
    toState: string,
    context: ValidationContext,
    expressionEvaluator?: any // ExpressionEvaluator for condition evaluation
  ): Promise<StateTransitionResult> {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];
    const validTargetStates = await this.getValidTargetStates(fromState, context, expressionEvaluator);

    // Get enabled state machine rules sorted by priority
    const enabledRules = Array.from(this.stateMachineRules.values())
      .filter(rule => rule.enabled)
      .sort((a, b) => a.priority - b.priority);

    // If no state machine rules are defined, allow all transitions (permissive default)
    if (enabledRules.length === 0) {
      return {
        valid: true,
        errors: [],
        warnings: [],
        validTargetStates
      };
    }

    // Check if the transition is allowed by any rule
    let transitionAllowed = false;
    
    for (const rule of enabledRules) {
      const ruleResult = await this.evaluateStateMachineRule(
        rule,
        fromState,
        toState,
        context,
        expressionEvaluator
      );

      if (ruleResult.allowed) {
        transitionAllowed = true;
        // Continue checking other rules for potential warnings
      } else if (ruleResult.error) {
        if (rule.severity === 'error') {
          errors.push(ruleResult.error);
        } else {
          warnings.push(ruleResult.error as ValidationWarning);
        }
      }
    }

    // If no rule explicitly allowed the transition and we have rules, it's invalid
    if (!transitionAllowed && enabledRules.length > 0) {
      // Only create a generic error if no specific rule errors were generated
      if (errors.length === 0) {
        const error = ErrorMessageFormatter.createCompleteError(
          {
            id: 'state-transition-default',
            name: 'State Transition Rule',
            severity: 'error',
            // Add other required fields with defaults
            enabled: true,
            priority: 0,
            targetProperties: [],
            validator: { type: 'built-in' },
            createdAt: new Date(),
            updatedAt: new Date()
          },
          `${fromState} -> ${toState}`,
          context,
          `Invalid state transition from ${fromState} to ${toState}. Valid target states: ${validTargetStates.join(', ')}`,
          'INVALID_STATE_TRANSITION',
          { fromState, toState, validTargetStates }
        ) as ValidationError;
        
        errors.push(error);
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      validTargetStates
    };
  }

  /**
   * Gets valid target states from the current state
   */
  async getValidTargetStates(
    fromState: string,
    context: ValidationContext,
    expressionEvaluator?: any
  ): Promise<string[]> {
    const validStates = new Set<string>();

    for (const rule of this.stateMachineRules.values()) {
      if (!rule.enabled) continue;

      for (const transition of rule.transitions) {
        if (transition.from === fromState) {
          // Check if condition is met (if any)
          if (transition.condition && expressionEvaluator) {
            try {
              const conditionMet = await expressionEvaluator.evaluateSafe(transition.condition, {
                instance: context.instance,
                originalInstance: context.originalInstance,
                operation: context.operation,
                state: fromState,
                targetState: transition.to,
                utils: {} // Utils provided by evaluator
              });
              
              if (conditionMet) {
                validStates.add(transition.to);
              }
            } catch (error) {
              // If condition evaluation fails, don't include this transition
              console.warn(`Failed to evaluate transition condition: ${transition.condition}`, error);
            }
          } else {
            // No condition, so transition is valid
            validStates.add(transition.to);
          }
        }
      }
    }

    return Array.from(validStates).sort();
  }

  /**
   * Evaluates a single state machine rule against a transition
   */
  private async evaluateStateMachineRule(
    rule: StateMachineRule,
    fromState: string,
    toState: string,
    context: ValidationContext,
    expressionEvaluator?: any
  ): Promise<{ allowed: boolean; error?: ValidationError | ValidationWarning }> {
    // Check if this rule has a transition that matches the requested transition
    for (const transition of rule.transitions) {
      if (transition.from === fromState && transition.to === toState) {
        // Check condition if present
        if (transition.condition && expressionEvaluator) {
          try {
            const conditionMet = await expressionEvaluator.evaluateSafe(transition.condition, {
              instance: context.instance,
              originalInstance: context.originalInstance,
              operation: context.operation,
              state: fromState,
              targetState: toState,
              utils: {} // Utils provided by evaluator
            });

            if (conditionMet) {
              return { allowed: true };
            } else {
              // Condition not met, create error
              const error = ErrorMessageFormatter.createCompleteError(
                {
                  id: rule.id,
                  name: rule.name,
                  severity: rule.severity,
                  // Add other required fields
                  enabled: rule.enabled,
                  priority: rule.priority,
                  targetProperties: [],
                  validator: { type: 'custom', expression: transition.condition },
                  errorMessage: rule.errorMessage,
                  createdAt: rule.createdAt,
                  updatedAt: rule.updatedAt
                },
                `${fromState} -> ${toState}`,
                context,
                rule.errorMessage || `Transition condition not met: ${transition.condition}`,
                'STATE_TRANSITION_CONDITION_FAILED',
                { fromState, toState, condition: transition.condition }
              );

              return { 
                allowed: false, 
                error: error as ValidationError | ValidationWarning 
              };
            }
          } catch (error) {
            // Condition evaluation failed
            const validationError = ErrorMessageFormatter.createCompleteError(
              {
                id: rule.id,
                name: rule.name,
                severity: rule.severity,
                // Add other required fields
                enabled: rule.enabled,
                priority: rule.priority,
                targetProperties: [],
                validator: { type: 'custom', expression: transition.condition },
                errorMessage: rule.errorMessage,
                createdAt: rule.createdAt,
                updatedAt: rule.updatedAt
              },
              `${fromState} -> ${toState}`,
              context,
              rule.errorMessage || `Failed to evaluate transition condition: ${error instanceof Error ? error.message : 'Unknown error'}`,
              'STATE_TRANSITION_CONDITION_ERROR',
              { fromState, toState, condition: transition.condition, error: error instanceof Error ? error.message : 'Unknown error' }
            );

            return { 
              allowed: false, 
              error: validationError as ValidationError | ValidationWarning 
            };
          }
        } else {
          // No condition, transition is allowed
          return { allowed: true };
        }
      }
    }

    // No matching transition found in this rule
    return { allowed: false };
  }

  /**
   * Creates a state machine rule from a validation rule
   * This allows existing validation rules to define state transitions
   */
  static fromValidationRule(rule: ValidationRule): StateMachineRule | null {
    // Check if this rule is a state transition rule
    if (rule.conditions?.type === 'state' || rule.validator.type === 'custom') {
      // Extract state transitions from rule metadata or conditions
      const transitions: StateTransition[] = [];
      
      // This is a simplified implementation - in practice, you might want
      // more sophisticated parsing of state transition rules
      if (rule.metadata?.transitions && Array.isArray(rule.metadata.transitions)) {
        for (const t of rule.metadata.transitions) {
          if (t.from && t.to) {
            transitions.push({
              from: t.from,
              to: t.to,
              condition: t.condition
            });
          }
        }
      }

      if (transitions.length > 0) {
        return {
          id: rule.id,
          name: rule.name,
          enabled: rule.enabled,
          priority: rule.priority,
          severity: rule.severity,
          transitions,
          errorMessage: rule.errorMessage,
          createdAt: rule.createdAt,
          updatedAt: rule.updatedAt
        };
      }
    }

    return null;
  }
}