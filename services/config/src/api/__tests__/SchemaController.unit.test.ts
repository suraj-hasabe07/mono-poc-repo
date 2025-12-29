import { Request, Response, NextFunction } from 'express';
import { SchemaController } from '../controllers/SchemaController';
import { SchemaService } from '../../services/SchemaService';

// Mock the SchemaService
jest.mock('../../services/SchemaService');

describe('SchemaController Unit Tests', () => {
  let controller: SchemaController;
  let mockSchemaService: jest.Mocked<SchemaService>;
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;

  beforeEach(() => {
    mockSchemaService = new SchemaService() as jest.Mocked<SchemaService>;
    controller = new SchemaController(mockSchemaService);
    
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
        await controller.getSchema(mockRequest as Request, mockResponse as Response, mockNext);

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
        await controller.getSchema(mockRequest as Request, mockResponse as Response, mockNext);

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
        await controller.getSchema(mockRequest as Request, mockResponse as Response, mockNext);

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
        await controller.updateSchema(mockRequest as Request, mockResponse as Response, mockNext);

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
        await controller.deleteSchema(mockRequest as Request, mockResponse as Response, mockNext);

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