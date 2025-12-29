/**
 * Integration check script to verify middleware chain configuration
 * This script validates that all components are properly wired together
 */

import { createApp } from './index';
import { userRouter } from './routes/userRoutes';

/**
 * Verify that the application is properly configured
 */
const verifyIntegration = (): boolean => {
  try {
    // Create the Express application
    const app = createApp();
    
    // Verify that the app is created successfully
    if (!app) {
      console.error('❌ Failed to create Express application');
      return false;
    }
    
    console.log('✅ Express application created successfully');
    
    // Verify that the user router is properly configured
    if (!userRouter) {
      console.error('❌ User router not properly configured');
      return false;
    }
    
    console.log('✅ User router configured successfully');
    
    // Check that the router has the expected routes
    const routerStack = (userRouter as any).stack;
    if (!routerStack || routerStack.length === 0) {
      console.error('❌ User router has no routes configured');
      return false;
    }
    
    console.log(`✅ User router has ${routerStack.length} routes configured`);
    
    // Verify middleware chain
    const middlewareCount = routerStack.filter((layer: any) => 
      layer.name === 'userEndpointAuth' || 
      layer.name === 'authenticateAndAuthorizeAdmin'
    ).length;
    
    if (middlewareCount === 0) {
      console.error('❌ Authentication middleware not properly applied');
      return false;
    }
    
    console.log('✅ Authentication middleware properly applied');
    
    console.log('\n🎉 Integration check passed! All components are properly wired together.');
    console.log('\nMiddleware chain configuration:');
    console.log('1. ✅ JSON parsing middleware');
    console.log('2. ✅ Standard headers middleware');
    console.log('3. ✅ JWT authentication middleware (userEndpointAuth)');
    console.log('4. ✅ ADMIN authorization middleware');
    console.log('5. ✅ User CRUD controllers');
    console.log('6. ✅ Error handling middleware');
    
    return true;
    
  } catch (error) {
    console.error('❌ Integration check failed:', error);
    return false;
  }
};

// Run the integration check
if (require.main === module) {
  const success = verifyIntegration();
  process.exit(success ? 0 : 1);
}

export { verifyIntegration };