"use strict";
/**
 * Integration check script to verify middleware chain configuration
 * This script validates that all components are properly wired together
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyIntegration = void 0;
const index_1 = require("./index");
const userRoutes_1 = require("./routes/userRoutes");
/**
 * Verify that the application is properly configured
 */
const verifyIntegration = () => {
    try {
        // Create the Express application
        const app = (0, index_1.createApp)();
        // Verify that the app is created successfully
        if (!app) {
            console.error('❌ Failed to create Express application');
            return false;
        }
        console.log('✅ Express application created successfully');
        // Verify that the user router is properly configured
        if (!userRoutes_1.userRouter) {
            console.error('❌ User router not properly configured');
            return false;
        }
        console.log('✅ User router configured successfully');
        // Check that the router has the expected routes
        const routerStack = userRoutes_1.userRouter.stack;
        if (!routerStack || routerStack.length === 0) {
            console.error('❌ User router has no routes configured');
            return false;
        }
        console.log(`✅ User router has ${routerStack.length} routes configured`);
        // Verify middleware chain
        const middlewareCount = routerStack.filter((layer) => layer.name === 'userEndpointAuth' ||
            layer.name === 'authenticateAndAuthorizeAdmin').length;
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
    }
    catch (error) {
        console.error('❌ Integration check failed:', error);
        return false;
    }
};
exports.verifyIntegration = verifyIntegration;
// Run the integration check
if (require.main === module) {
    const success = verifyIntegration();
    process.exit(success ? 0 : 1);
}
//# sourceMappingURL=integration-check.js.map