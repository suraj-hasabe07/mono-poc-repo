"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const SchemaController_1 = require("../controllers/SchemaController");
const SchemaService_1 = require("../../services/SchemaService");
// Mock the SchemaService
jest.mock('../../services/SchemaService');
describe('SchemaController Unit Tests', () => {
    let controller;
    let mockSchemaService;
    let mockRequest;
    let mockResponse;
    let mockNext;
    beforeEach(() => {
        mockSchemaService = new SchemaService_1.SchemaService();
        controller = new SchemaController_1.SchemaController(mockSchemaService);
        mockRequest = {};
        mockResponse = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis(),
            send: jest.fn().mockReturnThis()
        };
        mockNext = jest.fn();
    });
    describe('404 Not Found Responses', () => {
        describe('getSchema', () => {
            it('should return 404 when schema does not exist', async () => {
                // Arrange
                const nonExistentId = 'non-existent-id';
                mockRequest.params = { id: nonExistentId };
                mockSchemaService.getSchemaById.mockResolvedValue(null);
                // Act
                await controller.getSchema(mockRequest, mockResponse, mockNext);
                // Assert
                expect(mockSchemaService.getSchemaById).toHaveBeenCalledWith(nonExistentId);
                expect(mockResponse.status).toHaveBeenCalledWith(404);
                expect(mockResponse.json).toHaveBeenCalledWith({
                    error: 'Not Found',
                    message: `Schema with ID '${nonExistentId}' not found`
                });
            });
            it('should return 404 for invalid UUID format', async () => {
                // Arrange
                const invalidId = 'invalid-uuid-format';
                mockRequest.params = { id: invalidId };
                mockSchemaService.getSchemaById.mockResolvedValue(null);
                // Act
                await controller.getSchema(mockRequest, mockResponse, mockNext);
                // Assert
                expect(mockSchemaService.getSchemaById).toHaveBeenCalledWith(invalidId);
                expect(mockResponse.status).toHaveBeenCalledWith(404);
                expect(mockResponse.json).toHaveBeenCalledWith({
                    error: 'Not Found',
                    message: `Schema with ID '${invalidId}' not found`
                });
            });
            it('should return 404 for empty string ID', async () => {
                // Arrange
                const emptyId = '';
                mockRequest.params = { id: emptyId };
                mockSchemaService.getSchemaById.mockResolvedValue(null);
                // Act
                await controller.getSchema(mockRequest, mockResponse, mockNext);
                // Assert
                expect(mockSchemaService.getSchemaById).toHaveBeenCalledWith(emptyId);
                expect(mockResponse.status).toHaveBeenCalledWith(404);
                expect(mockResponse.json).toHaveBeenCalledWith({
                    error: 'Not Found',
                    message: `Schema with ID '' not found`
                });
            });
        });
        describe('updateSchema', () => {
            it('should return 404 when trying to update non-existent schema', async () => {
                // Arrange
                const nonExistentId = 'non-existent-id';
                const updateData = { name: 'Updated Schema' };
                mockRequest.params = { id: nonExistentId };
                mockRequest.body = updateData;
                mockSchemaService.updateSchema.mockResolvedValue(null);
                // Act
                await controller.updateSchema(mockRequest, mockResponse, mockNext);
                // Assert
                expect(mockSchemaService.updateSchema).toHaveBeenCalledWith(nonExistentId, updateData);
                expect(mockResponse.status).toHaveBeenCalledWith(404);
                expect(mockResponse.json).toHaveBeenCalledWith({
                    error: 'Not Found',
                    message: `Schema with ID '${nonExistentId}' not found`
                });
            });
        });
        describe('deleteSchema', () => {
            it('should return 404 when trying to delete non-existent schema', async () => {
                // Arrange
                const nonExistentId = 'non-existent-id';
                mockRequest.params = { id: nonExistentId };
                mockSchemaService.deleteSchema.mockResolvedValue(false);
                // Act
                await controller.deleteSchema(mockRequest, mockResponse, mockNext);
                // Assert
                expect(mockSchemaService.deleteSchema).toHaveBeenCalledWith(nonExistentId);
                expect(mockResponse.status).toHaveBeenCalledWith(404);
                expect(mockResponse.json).toHaveBeenCalledWith({
                    error: 'Not Found',
                    message: `Schema with ID '${nonExistentId}' not found`
                });
            });
        });
    });
});
//# sourceMappingURL=SchemaController.unit.test.js.map