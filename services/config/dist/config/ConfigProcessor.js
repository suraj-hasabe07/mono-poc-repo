"use strict";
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
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConfigProcessor = void 0;
const yaml = __importStar(require("js-yaml"));
const fs = __importStar(require("fs"));
class ConfigProcessor {
    constructor() {
        this.configSpec = null;
    }
    loadConfig(configPath) {
        try {
            const configContent = fs.readFileSync(configPath, 'utf8');
            this.configSpec = yaml.load(configContent);
        }
        catch (error) {
            throw new Error(`Failed to load config from ${configPath}: ${error}`);
        }
    }
    generateCRUDOperations(entityName) {
        if (!this.configSpec) {
            throw new Error('Config not loaded. Call loadConfig() first.');
        }
        const entityConfig = this.configSpec.entities[entityName];
        if (!entityConfig) {
            return null;
        }
        // Verify that all required CRUD operations are defined
        const requiredOperations = ['create', 'read', 'update', 'delete'];
        const hasAllOperations = requiredOperations.every(op => entityConfig.operations.includes(op));
        if (!hasAllOperations) {
            throw new Error(`Entity ${entityName} does not define all required CRUD operations`);
        }
        // Verify schema_definition is flexible
        const schemaDefProperty = entityConfig.properties.schema_definition;
        if (!schemaDefProperty || !schemaDefProperty.flexible) {
            throw new Error(`Entity ${entityName} schema_definition must be flexible`);
        }
        // Generate CRUD operations interface
        return {
            create: async (entity) => {
                // This is a mock implementation for testing
                const now = new Date();
                return {
                    id: 'generated-uuid',
                    ...entity,
                    created_at: now,
                    updated_at: now
                };
            },
            read: async (id) => {
                // Mock implementation
                return null;
            },
            update: async (id, entity) => {
                // Mock implementation
                return null;
            },
            delete: async (id) => {
                // Mock implementation
                return true;
            }
        };
    }
    validateSchemaDefinitionFlexibility(entityName) {
        if (!this.configSpec) {
            return false;
        }
        const entityConfig = this.configSpec.entities[entityName];
        if (!entityConfig) {
            return false;
        }
        const schemaDefProperty = entityConfig.properties.schema_definition;
        return schemaDefProperty?.type === 'object' && schemaDefProperty?.flexible === true;
    }
    getEntityConfig(entityName) {
        if (!this.configSpec) {
            return null;
        }
        return this.configSpec.entities[entityName];
    }
}
exports.ConfigProcessor = ConfigProcessor;
//# sourceMappingURL=ConfigProcessor.js.map