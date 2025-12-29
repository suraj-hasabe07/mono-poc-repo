"use strict";
/**
 * POC-6: Compliance, Multi-Currencies, and Notifications
 * Main entry point
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.instanceHandler = exports.notificationService = exports.auditLogService = exports.app = void 0;
const express_1 = __importDefault(require("express"));
const path_1 = __importDefault(require("path"));
const routes_1 = require("./api/routes");
const InstanceUpdateHandler_1 = require("./services/InstanceUpdateHandler");
const AuditLogService_1 = require("./services/AuditLogService");
const NotificationService_1 = require("./services/NotificationService");
__exportStar(require("./models"), exports);
__exportStar(require("./services/AuditLogService"), exports);
__exportStar(require("./services/NotificationService"), exports);
__exportStar(require("./services/InstanceUpdateHandler"), exports);
__exportStar(require("./components/NotificationCenter"), exports);
__exportStar(require("./components/PriceDisplay"), exports);
// Initialize services
const auditLogService = new AuditLogService_1.AuditLogService();
exports.auditLogService = auditLogService;
const notificationService = new NotificationService_1.NotificationService();
exports.notificationService = notificationService;
const instanceHandler = new InstanceUpdateHandler_1.InstanceUpdateHandler(auditLogService, notificationService);
exports.instanceHandler = instanceHandler;
// Create Express app
const app = (0, express_1.default)();
exports.app = app;
const PORT = process.env.PORT || 3000;
// Middleware
app.use(express_1.default.json());
// Serve static files from public directory
app.use(express_1.default.static(path_1.default.join(__dirname, '../public')));
// Routes
app.use('/', (0, routes_1.createRoutes)(instanceHandler, auditLogService, notificationService));
// Health check endpoint
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok' });
});
// Serve index.html for root path
app.get('/', (req, res) => {
    res.sendFile(path_1.default.join(__dirname, '../public/index.html'));
});
// Start server
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`POC-6 API server running on port ${PORT}`);
    });
}
//# sourceMappingURL=index.js.map