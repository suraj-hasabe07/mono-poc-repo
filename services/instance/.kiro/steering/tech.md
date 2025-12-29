# Technology Stack

## Core Framework
- **Next.js 16.0.7** - React framework with App Router
- **React 19.2.0** - UI library
- **TypeScript 5** - Type-safe JavaScript

## Styling
- **Tailwind CSS 4** - Utility-first CSS framework
- **PostCSS** - CSS processing with @tailwindcss/postcss
- Custom CSS variables for theming (light/dark mode)

## Development Tools
- **ESLint 9** - Code linting with Next.js config
- **TypeScript** - Strict mode enabled
- **npm** - Package manager

## Build System
Next.js handles bundling, compilation, and optimization automatically.

## Common Commands

### Development
```bash
npm run dev
```
Starts the development server at http://localhost:3000 with hot reload.

### Production Build
```bash
npm run build
```
Creates an optimized production build.

### Production Server
```bash
npm start
```
Runs the production server (requires `npm run build` first).

### Linting
```bash
npm run lint
```
Runs ESLint to check code quality.

## TypeScript Configuration
- Target: ES2017
- Strict mode enabled
- Path alias: `@/*` maps to `./src/*`
- JSX: react-jsx (React 17+ transform)
