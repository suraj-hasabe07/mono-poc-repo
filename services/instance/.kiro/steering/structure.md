# Project Structure

## Directory Organization

```
/
├── src/
│   └── app/              # Next.js App Router directory
│       ├── layout.tsx    # Root layout component
│       ├── page.tsx      # Home page component
│       ├── globals.css   # Global styles
│       └── favicon.ico   # Site favicon
├── public/               # Static assets (served at root)
├── node_modules/         # Dependencies
└── [config files]        # Root-level configuration
```

## Key Conventions

### App Router Structure
- Uses Next.js 13+ App Router (not Pages Router)
- `src/app/` contains all routes and layouts
- `layout.tsx` defines shared UI for route segments
- `page.tsx` defines route-specific UI
- File-based routing: folder structure determines URL paths

### Import Paths
- Use `@/*` alias for imports from `src/` directory
- Example: `import Component from "@/components/Button"`

### Component Patterns
- Server Components by default (no "use client" directive needed unless using client-side features)
- Use `next/image` for optimized images
- Use `next/font` for font optimization (Geist fonts configured)

### Styling Approach
- Tailwind utility classes for styling
- CSS variables for theming (`--background`, `--foreground`)
- Dark mode support via `prefers-color-scheme`
- Global styles in `src/app/globals.css`

### Static Assets
- Place in `/public` directory
- Reference with leading slash: `/image.svg`

### Configuration Files
- `next.config.ts` - Next.js configuration
- `tsconfig.json` - TypeScript configuration
- `eslint.config.mjs` - ESLint rules
- `postcss.config.mjs` - PostCSS/Tailwind setup
