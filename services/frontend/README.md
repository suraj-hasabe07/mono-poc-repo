# JSON Schema Form Component

A dynamic React form generator that creates interactive, validated forms from JSON Schema definitions.

## Project Setup

This project is built with:

- **Next.js 16** with App Router and TypeScript
- **Tailwind CSS** for styling
- **Jest** and **React Testing Library** for unit testing
- **fast-check** for property-based testing

## Project Structure

```
src/
├── components/          # React components
├── hooks/              # Custom React hooks
├── types/              # TypeScript type definitions
├── utils/              # Utility functions
├── __tests__/          # Test files
└── app/                # Next.js app router pages
```

## Core Types and Interfaces

The project includes comprehensive TypeScript interfaces for:

- **Field Types**: String, Number, Boolean, Array, Object, Enum, Date, Email, URL
- **Validation Rules**: Required, length constraints, patterns, numeric ranges
- **Form State**: Data management, error tracking, validation status
- **Component Props**: All component interfaces with proper typing

## Available Scripts

```bash
# Development
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server

# Testing
npm test             # Run all tests
npm run test:watch   # Run tests in watch mode
npm run test:coverage # Run tests with coverage report

# Linting
npm run lint         # Run ESLint
```

## Testing Strategy

The project uses a dual testing approach:

### Unit Tests
- Test specific examples and edge cases
- Verify component behavior with known inputs
- Located in `src/__tests__/` and `src/components/__tests__/`

### Property-Based Tests
- Test universal properties across all inputs
- Use fast-check for generating test data
- Verify correctness properties hold for any valid input
- Minimum 100 iterations per property test

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Run tests to verify setup:**
   ```bash
   npm test
   ```

3. **Start development server:**
   ```bash
   npm run dev
   ```

4. **Open [http://localhost:3000](http://localhost:3000)** to see the application

## Next Steps

The project structure and core interfaces are complete. You can now proceed with:

1. Implementing the schema parser hook (`useSchemaParser`)
2. Creating field renderer components
3. Building the validation engine
4. Developing the main form component
5. Adding accessibility features

## Requirements Coverage

This setup addresses the following requirements:

- **1.1**: TypeScript interfaces for JSON Schema form generation
- **1.2**: Component structure for handling different field types  
- **1.3**: Testing framework setup for validation and correctness

The foundation is ready for implementing the complete JSON Schema Form Component system.