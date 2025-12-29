interface ValidationResult {
    testName: string;
    passed: boolean;
    duration: number;
    details?: any;
    error?: string;
}
declare class IntegrationValidator {
    private results;
    private server?;
    private schemaService?;
    private dbConnection?;
    constructor();
    private initializeComponents;
    runValidation(): Promise<ValidationResult[]>;
    private initializeDatabase;
    private validateConfigProcessing;
    private validateComplexSchemaStorage;
    private validateDataIntegrity;
    private validatePerformance;
    private validateErrorHandling;
    private validateConcurrentOperations;
    private validateUnicodeHandling;
    private validateBackendInterfaceCompliance;
    private generateLargeSchema;
    private countNestedLevels;
    private countProperties;
    private addResult;
    private printResults;
}
export { IntegrationValidator, ValidationResult };
//# sourceMappingURL=integration-validation.d.ts.map