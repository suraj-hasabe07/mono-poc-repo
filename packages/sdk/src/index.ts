// B2B2C Platform SDK

import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import { 
  User, 
  AuthToken, 
  Schema, 
  BusinessObject, 
  AuditRecord, 
  Notification,
  ApiResponse,
  PaginatedResponse 
} from '@b2b2c/types';
import { formatErrorResponse } from '@b2b2c/utils';

export interface SDKConfig {
  baseURL: string;
  authToken?: string;
  timeout?: number;
}

export class B2B2CSDK {
  private client: AxiosInstance;
  private authToken?: string;

  constructor(config: SDKConfig) {
    this.authToken = config.authToken;
    
    this.client = axios.create({
      baseURL: config.baseURL,
      timeout: config.timeout || 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add auth token
    this.client.interceptors.request.use((config) => {
      if (this.authToken) {
        config.headers.Authorization = `Bearer ${this.authToken}`;
      }
      return config;
    });

    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          this.authToken = undefined;
        }
        return Promise.reject(error);
      }
    );
  }

  // Authentication Methods
  async login(email: string, password: string): Promise<AuthToken> {
    const response = await this.client.post('/auth/login', { email, password });
    const authToken = response.data.data;
    this.authToken = authToken.token;
    return authToken;
  }

  async register(userData: Partial<User>): Promise<User> {
    const response = await this.client.post('/auth/register', userData);
    return response.data.data;
  }

  async logout(): Promise<void> {
    await this.client.post('/auth/logout');
    this.authToken = undefined;
  }

  async refreshToken(refreshToken: string): Promise<AuthToken> {
    const response = await this.client.post('/auth/refresh', { refreshToken });
    const authToken = response.data.data;
    this.authToken = authToken.token;
    return authToken;
  }

  // User Management Methods
  async getUsers(page: number = 1, limit: number = 10): Promise<PaginatedResponse<User>> {
    const response = await this.client.get(`/users?page=${page}&limit=${limit}`);
    return response.data;
  }

  async getUser(id: string): Promise<User> {
    const response = await this.client.get(`/users/${id}`);
    return response.data.data;
  }

  async createUser(userData: Partial<User>): Promise<User> {
    const response = await this.client.post('/users', userData);
    return response.data.data;
  }

  async updateUser(id: string, userData: Partial<User>): Promise<User> {
    const response = await this.client.put(`/users/${id}`, userData);
    return response.data.data;
  }

  async deleteUser(id: string): Promise<void> {
    await this.client.delete(`/users/${id}`);
  }

  // Schema Management Methods
  async getSchemas(page: number = 1, limit: number = 10): Promise<PaginatedResponse<Schema>> {
    const response = await this.client.get(`/schemas?page=${page}&limit=${limit}`);
    return response.data;
  }

  async getSchema(id: string): Promise<Schema> {
    const response = await this.client.get(`/schemas/${id}`);
    return response.data.data;
  }

  async createSchema(schemaData: Partial<Schema>): Promise<Schema> {
    const response = await this.client.post('/schemas', schemaData);
    return response.data.data;
  }

  async updateSchema(id: string, schemaData: Partial<Schema>): Promise<Schema> {
    const response = await this.client.put(`/schemas/${id}`, schemaData);
    return response.data.data;
  }

  async deleteSchema(id: string): Promise<void> {
    await this.client.delete(`/schemas/${id}`);
  }

  // Business Object Methods
  async getBusinessObjects(page: number = 1, limit: number = 10): Promise<PaginatedResponse<BusinessObject>> {
    const response = await this.client.get(`/business-objects?page=${page}&limit=${limit}`);
    return response.data;
  }

  async getBusinessObject(id: string): Promise<BusinessObject> {
    const response = await this.client.get(`/business-objects/${id}`);
    return response.data.data;
  }

  async createBusinessObject(objectData: Partial<BusinessObject>): Promise<BusinessObject> {
    const response = await this.client.post('/business-objects', objectData);
    return response.data.data;
  }

  async updateBusinessObject(id: string, objectData: Partial<BusinessObject>): Promise<BusinessObject> {
    const response = await this.client.put(`/business-objects/${id}`, objectData);
    return response.data.data;
  }

  async deleteBusinessObject(id: string): Promise<void> {
    await this.client.delete(`/business-objects/${id}`);
  }

  // Validation Methods
  async validateData(schemaId: string, data: any): Promise<ApiResponse<boolean>> {
    const response = await this.client.post('/validation/validate', { schemaId, data });
    return response.data;
  }

  async validateBusinessObject(objectId: string): Promise<ApiResponse<boolean>> {
    const response = await this.client.post(`/validation/business-objects/${objectId}`);
    return response.data;
  }

  // Audit Methods
  async getAuditRecords(page: number = 1, limit: number = 10): Promise<PaginatedResponse<AuditRecord>> {
    const response = await this.client.get(`/audit?page=${page}&limit=${limit}`);
    return response.data;
  }

  async getAuditRecord(id: string): Promise<AuditRecord> {
    const response = await this.client.get(`/audit/${id}`);
    return response.data.data;
  }

  // Notification Methods
  async getNotifications(page: number = 1, limit: number = 10): Promise<PaginatedResponse<Notification>> {
    const response = await this.client.get(`/notifications?page=${page}&limit=${limit}`);
    return response.data;
  }

  async markNotificationAsRead(id: string): Promise<void> {
    await this.client.put(`/notifications/${id}/read`);
  }

  async markAllNotificationsAsRead(): Promise<void> {
    await this.client.put('/notifications/read-all');
  }

  // Utility Methods
  setAuthToken(token: string): void {
    this.authToken = token;
  }

  clearAuthToken(): void {
    this.authToken = undefined;
  }

  getAuthToken(): string | undefined {
    return this.authToken;
  }

  // Custom request method for advanced usage
  async request<T = any>(config: AxiosRequestConfig): Promise<T> {
    const response = await this.client.request(config);
    return response.data;
  }
}

// Service-specific SDK classes
export class AuthServiceSDK extends B2B2CSDK {
  constructor(baseURL: string, authToken?: string) {
    super({ baseURL: `${baseURL}/auth`, authToken });
  }
}

export class ConfigServiceSDK extends B2B2CSDK {
  constructor(baseURL: string, authToken?: string) {
    super({ baseURL: `${baseURL}/config`, authToken });
  }
}

export class InstanceServiceSDK extends B2B2CSDK {
  constructor(baseURL: string, authToken?: string) {
    super({ baseURL: `${baseURL}/instance`, authToken });
  }
}

export class ComplianceServiceSDK extends B2B2CSDK {
  constructor(baseURL: string, authToken?: string) {
    super({ baseURL: `${baseURL}/compliance`, authToken });
  }
}

export class WorkflowServiceSDK extends B2B2CSDK {
  constructor(baseURL: string, authToken?: string) {
    super({ baseURL: `${baseURL}/workflow`, authToken });
  }
}

// Factory function to create SDK instances
export const createSDK = (config: SDKConfig): B2B2CSDK => {
  return new B2B2CSDK(config);
};

// Export types
export * from '@b2b2c/types';
export * from '@b2b2c/utils';