interface ValidationResult {
    testName: string;
    passed: boolean;
    duration: number;
    details?: any;
    error?: string;
}
declare class SystemValidator {
    private results;
    runValidation(): Promise<ValidationResult[]>;
    private validateConfigProcessing;
    private validateBusinessObjectModel;
    private validateRequestValidation;
    private validateResponseFormatting;
    private validateComplexJSONHandling;
    private validateUnicodeHandling;
    private validateErrorHandling;
    private countNestedLevels;
    private countProperties;
    private addResult;
    private printResults;
}
export { SystemValidator, ValidationResult };
//# sourceMappingURL=system-validation.d.ts.map