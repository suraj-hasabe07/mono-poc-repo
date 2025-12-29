/**
 * Verification script for instance API routes
 * Checks that the routes are properly structured and importable
 */

const fs = require('fs');
const path = require('path');

function verifyRouteStructure() {
  console.log('Verifying Instance API Route Structure...\n');

  const routes = [
    'src/app/api/instances/route.ts',
    'src/app/api/instances/[id]/route.ts', 
    'src/app/api/instances/[id]/state/route.ts'
  ];

  let allValid = true;

  routes.forEach(routePath => {
    console.log(`Checking ${routePath}...`);
    
    if (!fs.existsSync(routePath)) {
      console.log(`❌ File does not exist: ${routePath}`);
      allValid = false;
      return;
    }

    const content = fs.readFileSync(routePath, 'utf8');
    
    // Check for required exports and imports
    const checks = [
      {
        name: 'ValidationEngine import',
        pattern: /import.*ValidationEngine.*from.*@\/validation\/engine\/ValidationEngine/,
      },
      {
        name: 'ValidationMiddleware import', 
        pattern: /import.*ValidationMiddleware.*from.*@\/validation\/middleware\/ValidationMiddleware/,
      },
      {
        name: 'NextRequest/NextResponse imports',
        pattern: /import.*NextRequest.*NextResponse.*from.*next\/server/,
      },
      {
        name: 'Error response interface',
        pattern: /interface ErrorResponse/,
      }
    ];

    // Route-specific checks
    if (routePath.includes('route.ts') && !routePath.includes('[id]')) {
      // Main instances route - should have POST
      checks.push({
        name: 'POST export',
        pattern: /export async function POST/,
      });
    } else if (routePath.includes('[id]/route.ts')) {
      // Individual instance route - should have PATCH
      checks.push({
        name: 'PATCH export',
        pattern: /export async function PATCH/,
      });
    } else if (routePath.includes('state/route.ts')) {
      // State transition route - should have PATCH
      checks.push({
        name: 'PATCH export',
        pattern: /export async function PATCH/,
      });
      checks.push({
        name: 'State transition logic',
        pattern: /createStateTransitionHook/,
      });
    }

    let routeValid = true;
    checks.forEach(check => {
      if (!check.pattern.test(content)) {
        console.log(`  ❌ Missing: ${check.name}`);
        routeValid = false;
        allValid = false;
      } else {
        console.log(`  ✅ Found: ${check.name}`);
      }
    });

    if (routeValid) {
      console.log(`✅ ${routePath} is properly structured\n`);
    } else {
      console.log(`❌ ${routePath} has issues\n`);
    }
  });

  // Check directory structure
  console.log('Checking directory structure...');
  const directories = [
    'src/app/api/instances',
    'src/app/api/instances/[id]',
    'src/app/api/instances/[id]/state'
  ];

  directories.forEach(dir => {
    if (fs.existsSync(dir)) {
      console.log(`✅ Directory exists: ${dir}`);
    } else {
      console.log(`❌ Directory missing: ${dir}`);
      allValid = false;
    }
  });

  console.log('\n' + '='.repeat(50));
  if (allValid) {
    console.log('✅ All instance API routes are properly structured!');
  } else {
    console.log('❌ Some issues found with instance API routes');
  }
  
  return allValid;
}

// Run verification if this script is executed directly
if (require.main === module) {
  verifyRouteStructure();
}

module.exports = { verifyRouteStructure };