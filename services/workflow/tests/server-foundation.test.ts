import request from 'supertest';
import { app } from '../src/index';

describe('Backend Service Foundation', () => {
  describe('Health Check', () => {
    it('should respond with 200 OK for health endpoint', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);
      
      expect(response.body).toHaveProperty('status', 'OK');
      expect(response.body).toHaveProperty('timestamp');
    });
  });

  describe('OpenAPI Documentation', () => {
    it('should serve OpenAPI specification', async () => {
      const response = await request(app)
        .get('/openapi')
        .expect(200);
      
      // Should return the YAML file
      expect(response.text).toContain('openapi: 3.0.3');
      expect(response.text).toContain('SDD Auth Management API');
    });

    it('should serve API documentation UI', async () => {
      const response = await request(app)
        .get('/api-docs/')
        .expect(200);
      
      // Should return HTML for Swagger UI
      expect(response.text).toContain('swagger-ui');
    });
  });

  describe('Authentication Endpoint', () => {
    it('should accept POST requests to /login', async () => {
      const loginData = {
        username: 'testuser',
        password: 'testpass'
      };

      const response = await request(app)
        .post('/login')
        .send(loginData)
        .expect(200);
      
      expect(response.body).toHaveProperty('token');
      expect(response.body).toHaveProperty('expiresIn', 3600);
      expect(response.body).toHaveProperty('tokenType', 'Bearer');
    });

    it('should return 400 for missing credentials', async () => {
      const response = await request(app)
        .post('/login')
        .send({})
        .expect(400);
      
      expect(response.body).toHaveProperty('error', 'BAD_REQUEST');
      expect(response.body).toHaveProperty('statusCode', 400);
    });
  });

  describe('Users Endpoint', () => {
    it('should accept GET requests to /users', async () => {
      const response = await request(app)
        .get('/users')
        .expect(200);
      
      expect(response.body).toHaveProperty('users');
      expect(Array.isArray(response.body.users)).toBe(true);
    });
  });

  describe('Error Handling', () => {
    it('should return 404 for non-existent endpoints', async () => {
      await request(app)
        .get('/nonexistent')
        .expect(404);
    });
  });
});