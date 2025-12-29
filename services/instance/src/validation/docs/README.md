# Instance Validation System Documentation

Welcome to the comprehensive documentation for the Instance Validation System. This documentation provides everything you need to understand, implement, and maintain the validation system.

## 📚 Documentation Overview

### Getting Started
- **[Main README](../README.md)** - System overview and architecture
- **[Testing Guide](../TESTING_GUIDE.md)** - How to run and test validations
- **[Examples](../examples/)** - Working code examples

### Core Documentation
- **[API Reference](./API_REFERENCE.md)** - Complete API endpoint documentation
- **[Rule Definition Guide](./RULE_DEFINITION_GUIDE.md)** - How to create and configure validation rules
- **[Built-in Validators](./BUILT_IN_VALIDATORS.md)** - Reference for all built-in validators
- **[Expression Writing Guide](./EXPRESSION_WRITING_GUIDE.md)** - Custom JavaScript validation expressions
- **[Troubleshooting Guide](./TROUBLESHOOTING_GUIDE.md)** - Common issues and solutions

### Specialized Topics
- **[Monitoring Documentation](../monitoring/README.md)** - Logging and performance monitoring
- **[API Endpoints](../../../app/api/)** - Next.js API route implementations

## 🚀 Quick Start

### 1. Basic Setup

```typescript
import { ValidationEngine } from '@/validation';
import { InMemoryRuleRepository } from '@/validation/rules';
import { createDefaultRegistry } from '@/validation/validators';

// Set up the validation system
const ruleRepository = new InMemoryRuleRepository();
const validatorRegistry = createDefaultRegistry();
const engine = new ValidationEngine(ruleRepository, validatorRegistry);
```

### 2. Create Your First Rule

```typescript
// Create a simple email validation rule
const emailRule = await ruleRepository.create({
  name: 'Email Required',
  enabled: true,
  priority: 1,
  severity: 'error',
  targetProperties: ['email'],
  validator: {
    type: 'built-in',
    name: 'required'
  },
  errorMessage: 'Email address is required',
  createdAt: new Date(),
  updatedAt: new Date()
});
```

### 3. Validate Data

```typescript
// Validate instance data
const result = await engine.validate({
  operation: 'create',
  instance: {
    name: 'John Doe',
    email: 'john@example.com',
    age: 30
  }
});

console.log('Validation result:', {
  valid: result.valid,
  errors: result.errors,
  warnings: result.warnings
});
```

## 📖 Documentation Structure

### By User Type

#### **Developers**
Start with these documents:
1. [API Reference](./API_REFERENCE.md) - Understand the endpoints
2. [Rule Definition Guide](./RULE_DEFINITION_GUIDE.md) - Learn to create rules
3. [Testing Guide](../TESTING_GUIDE.md) - Test your implementation

#### **System Administrators**
Focus on these areas:
1. [Troubleshooting Guide](./TROUBLESHOOTING_GUIDE.md) - Diagnose issues
2. [Monitoring Documentation](../monitoring/README.md) - System health
3. [API Reference](./API_REFERENCE.md) - Manage rules via API

#### **Rule Authors**
Essential reading:
1. [Rule Definition Guide](./RULE_DEFINITION_GUIDE.md) - Rule creation
2. [Built-in Validators](./BUILT_IN_VALIDATORS.md) - Available validators
3. [Expression Writing Guide](./EXPRESSION_WRITING_GUIDE.md) - Custom logic

### By Feature

#### **Validation Rules**
- [Rule Definition Guide](./RULE_DEFINITION_GUIDE.md) - Complete rule creation guide
- [Built-in Validators](./BUILT_IN_VALIDATORS.md) - Reference for standard validators
- [Expression Writing Guide](./EXPRESSION_WRITING_GUIDE.md) - Custom validation logic

#### **API Integration**
- [API Reference](./API_REFERENCE.md) - All endpoints and examples
- [Testing Guide](../TESTING_GUIDE.md) - Testing validation flows
- [Troubleshooting Guide](./TROUBLESHOOTING_GUIDE.md) - API issues

#### **System Operations**
- [Monitoring Documentation](../monitoring/README.md) - Performance tracking
- [Troubleshooting Guide](./TROUBLESHOOTING_GUIDE.md) - Issue resolution
- [Testing Guide](../TESTING_GUIDE.md) - System validation

## 🔧 Common Use Cases

### Form Validation

```typescript
// Create comprehensive form validation rules
const formRules = [
  {
    name: 'Name Required',
    targetProperties: ['name'],
    validator: { type: 'built-in', name: 'required' }
  },
  {
    name: 'Email Format',
    targetProperties: ['email'],
    validator: { 
      type: 'built-in', 
      name: 'pattern',
      params: { pattern: '^[^@]+@[^@]+\\.[^@]+$' }
    }
  },
  {
    name: 'Age Range',
    targetProperties: ['age'],
    validator: {
      type: 'built-in',
      name: 'range',
      params: { min: 18, max: 120 }
    }
  }
];
```

**Documentation:** [Rule Definition Guide](./RULE_DEFINITION_GUIDE.md#complete-user-registration-validation)

### Business Logic Validation

```typescript
// Complex business rule with custom expression
const businessRule = {
  name: 'Discount Eligibility',
  targetProperties: ['membershipLevel', 'purchaseAmount'],
  validator: {
    type: 'custom',
    expression: `
      const membershipYears = (new Date() - new Date(instance.memberSince)) / (1000 * 60 * 60 * 24 * 365);
      return (instance.membershipLevel === 'gold' && membershipYears >= 2) ||
             (instance.purchaseAmount >= 1000);
    `
  }
};
```

**Documentation:** [Expression Writing Guide](./EXPRESSION_WRITING_GUIDE.md#complex-business-logic)

### State Machine Validation

```typescript
// State transition validation
const stateRule = {
  name: 'Document Workflow',
  conditions: { type: 'operation', operations: ['state_transition'] },
  validator: {
    type: 'custom',
    expression: `
      const validTransitions = {
        'draft': ['review', 'archived'],
        'review': ['approved', 'rejected'],
        'approved': ['published']
      };
      return validTransitions[context.currentState]?.includes(context.targetState);
    `
  }
};
```

**Documentation:** [Expression Writing Guide](./EXPRESSION_WRITING_GUIDE.md#state-machine-validation)

## 🛠️ Development Workflow

### 1. Design Phase
- Review [Rule Definition Guide](./RULE_DEFINITION_GUIDE.md) for patterns
- Plan rule structure and priorities
- Consider performance implications

### 2. Implementation Phase
- Use [Built-in Validators](./BUILT_IN_VALIDATORS.md) when possible
- Write [custom expressions](./EXPRESSION_WRITING_GUIDE.md) for complex logic
- Test with [Testing Guide](../TESTING_GUIDE.md) procedures

### 3. Integration Phase
- Implement using [API Reference](./API_REFERENCE.md)
- Set up monitoring per [Monitoring Documentation](../monitoring/README.md)
- Prepare for issues with [Troubleshooting Guide](./TROUBLESHOOTING_GUIDE.md)

### 4. Maintenance Phase
- Monitor system health
- Update rules as business requirements change
- Optimize performance based on metrics

## 📊 Performance Guidelines

### Rule Design
- **Priority**: Lower numbers execute first (1 = highest priority)
- **Severity**: Use "error" to block operations, "warning" for notifications
- **Targeting**: Be specific with `targetProperties` to avoid unnecessary execution

### Expression Optimization
- Prefer built-in validators over custom expressions
- Use early returns in complex expressions
- Avoid expensive operations (nested loops, large array operations)

### System Configuration
- Enable caching for better performance
- Monitor execution times and optimize slow rules
- Use incremental validation for updates

**Detailed guidance:** [Troubleshooting Guide - Performance Issues](./TROUBLESHOOTING_GUIDE.md#performance-issues)

## 🔍 Debugging and Troubleshooting

### Common Issues
1. **Rules not executing** → Check conditions and target properties
2. **Performance problems** → Review expression complexity and rule count
3. **Expression errors** → Validate syntax and handle null values
4. **API integration issues** → Verify endpoints and request format

### Diagnostic Tools
- Health check endpoint: `GET /health`
- Rule validation: `POST /api/validation/rules/validate`
- Expression testing: `POST /api/validation/validate`
- Performance monitoring: Enable debug logging

**Complete troubleshooting:** [Troubleshooting Guide](./TROUBLESHOOTING_GUIDE.md)

## 📈 Monitoring and Observability

### Key Metrics
- Validation execution time
- Rule success/failure rates
- Expression evaluation errors
- API response times

### Logging Configuration
```typescript
const logger = createLogger({
  logLevel: LogLevel.INFO,
  enableMetrics: true,
  maxExecutionMetrics: 10000
});
```

### Health Monitoring
```bash
# Check system health
curl -X GET /health

# Monitor validation performance
curl -X GET /api/validation/metrics
```

**Full monitoring setup:** [Monitoring Documentation](../monitoring/README.md)

## 🔗 Related Resources

### Code Examples
- **[Basic Usage](../examples/basic-usage.ts)** - Simple validation setup
- **[Monitoring Example](../examples/monitoring-example.ts)** - Performance tracking
- **[Persistence Hooks](../examples/persistence-hooks.ts)** - Integration patterns

### API Implementations
- **[Rule Management API](../../../app/api/validation/rules/)** - CRUD operations
- **[Validation API](../../../app/api/validation/validate/)** - Data validation
- **[Instance API](../../../app/api/instances/)** - Integrated validation

### Test Files
- **[Engine Tests](../engine/ValidationEngine.test.ts)** - Core functionality
- **[Integration Tests](../integration/)** - End-to-end scenarios
- **[Property Tests](../**/*.test.ts)** - Property-based testing

## 📝 Contributing to Documentation

### Documentation Standards
- Use clear, actionable language
- Include working code examples
- Provide troubleshooting steps
- Link to related documentation

### File Organization
```
docs/
├── README.md                    # This overview
├── API_REFERENCE.md            # Complete API documentation
├── RULE_DEFINITION_GUIDE.md    # Rule creation guide
├── BUILT_IN_VALIDATORS.md      # Validator reference
├── EXPRESSION_WRITING_GUIDE.md # Custom expression guide
└── TROUBLESHOOTING_GUIDE.md    # Issue resolution
```

### Updating Documentation
1. Keep examples current with code changes
2. Update API documentation when endpoints change
3. Add new troubleshooting scenarios as they arise
4. Maintain cross-references between documents

## 🎯 Next Steps

### New Users
1. Read the [Main README](../README.md) for system overview
2. Follow the [Testing Guide](../TESTING_GUIDE.md) to run examples
3. Create your first rule using the [Rule Definition Guide](./RULE_DEFINITION_GUIDE.md)

### Experienced Users
1. Explore advanced patterns in [Expression Writing Guide](./EXPRESSION_WRITING_GUIDE.md)
2. Set up monitoring with [Monitoring Documentation](../monitoring/README.md)
3. Optimize performance using [Troubleshooting Guide](./TROUBLESHOOTING_GUIDE.md)

### System Administrators
1. Review [API Reference](./API_REFERENCE.md) for management endpoints
2. Set up health monitoring and alerting
3. Prepare incident response with [Troubleshooting Guide](./TROUBLESHOOTING_GUIDE.md)

---

**Need help?** Check the [Troubleshooting Guide](./TROUBLESHOOTING_GUIDE.md) or review the specific documentation section for your use case.