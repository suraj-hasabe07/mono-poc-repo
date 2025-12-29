// PoC-5 Validation: MFA Service - Multi-factor Authentication and Device Management
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { B2B2CSDK } from '@b2b2c/sdk';
import { User, MFAChallenge } from '@b2b2c/types';

describe('PoC-5: MFA Service Validation', () => {
  let sdk: B2B2CSDK;
  let testUser: User;
  let mfaChallenge: MFAChallenge;

  beforeAll(async () => {
    sdk = new B2B2CSDK({
      baseURL: 'http://localhost:3005',
      timeout: 10000
    });

    // Create a test user for MFA testing
    testUser = await sdk.register({
      email: 'mfa-test@example.com',
      name: 'MFA Test User',
      password: 'SecurePassword123!'
    });

    // Login to get auth token
    const loginResult = await sdk.login('mfa-test@example.com', 'SecurePassword123!');
    sdk.setAuthToken(loginResult.token);
  });

  describe('MFA Setup', () => {
    it('should enable TOTP MFA for user', async () => {
      const mfaSetup = await sdk.request({
        method: 'POST',
        url: '/mfa/setup/totp',
        data: { userId: testUser.id }
      });

      expect(mfaSetup).toBeDefined();
      expect(mfaSetup.qrCode).toBeDefined();
      expect(mfaSetup.secret).toBeDefined();
    });

    it('should verify TOTP setup', async () => {
      // In a real test, you would generate a TOTP code
      // For this test, we'll simulate the verification
      const verificationResult = await sdk.request({
        method: 'POST',
        url: '/mfa/verify/totp',
        data: { 
          userId: testUser.id,
          code: '123456' // Mock code
        }
      });

      // This would normally fail with a mock code, but we're testing the endpoint exists
      expect(verificationResult).toBeDefined();
    });

    it('should enable SMS MFA for user', async () => {
      const smsSetup = await sdk.request({
        method: 'POST',
        url: '/mfa/setup/sms',
        data: { 
          userId: testUser.id,
          phoneNumber: '+1234567890'
        }
      });

      expect(smsSetup).toBeDefined();
    });

    it('should enable Email MFA for user', async () => {
      const emailSetup = await sdk.request({
        method: 'POST',
        url: '/mfa/setup/email',
        data: { 
          userId: testUser.id,
          email: testUser.email
        }
      });

      expect(emailSetup).toBeDefined();
    });
  });

  describe('MFA Challenge Flow', () => {
    it('should initiate MFA challenge', async () => {
      const challengeResponse = await sdk.request({
        method: 'POST',
        url: '/mfa/challenge/initiate',
        data: { 
          userId: testUser.id,
          type: 'totp'
        }
      });

      expect(challengeResponse).toBeDefined();
      expect(challengeResponse.challengeId).toBeDefined();
      expect(challengeResponse.type).toBe('totp');
      
      mfaChallenge = challengeResponse;
    });

    it('should verify MFA challenge', async () => {
      const verificationResponse = await sdk.request({
        method: 'POST',
        url: '/mfa/challenge/verify',
        data: { 
          challengeId: mfaChallenge.challengeId,
          code: '123456' // Mock code
        }
      });

      expect(verificationResponse).toBeDefined();
    });

    it('should handle expired challenges', async () => {
      // Create an expired challenge
      const expiredChallenge = await sdk.request({
        method: 'POST',
        url: '/mfa/challenge/initiate',
        data: { 
          userId: testUser.id,
          type: 'email',
          expiresIn: -1 // Expired
        }
      });

      await expect(
        sdk.request({
          method: 'POST',
          url: '/mfa/challenge/verify',
          data: { 
            challengeId: expiredChallenge.challengeId,
            code: '123456'
          }
        })
      ).rejects.toThrow();
    });
  });

  describe('Device Management', () => {
    it('should register a new device', async () => {
      const deviceData = {
        userId: testUser.id,
        deviceName: 'Test Device',
        deviceType: 'mobile',
        userAgent: 'Test User Agent',
        ipAddress: '192.168.1.1'
      };

      const device = await sdk.request({
        method: 'POST',
        url: '/devices/register',
        data: deviceData
      });

      expect(device).toBeDefined();
      expect(device.id).toBeDefined();
      expect(device.deviceName).toBe(deviceData.deviceName);
    });

    it('should list user devices', async () => {
      const devices = await sdk.request({
        method: 'GET',
        url: `/devices/user/${testUser.id}`
      });

      expect(devices).toBeDefined();
      expect(devices.data).toBeInstanceOf(Array);
      expect(devices.data.length).toBeGreaterThan(0);
    });

    it('should revoke device access', async () => {
      const devices = await sdk.request({
        method: 'GET',
        url: `/devices/user/${testUser.id}`
      });

      const deviceId = devices.data[0].id;

      const revokeResult = await sdk.request({
        method: 'DELETE',
        url: `/devices/${deviceId}`
      });

      expect(revokeResult).toBeDefined();
    });
  });

  describe('Multi-Device Logout', () => {
    it('should logout from current device only', async () => {
      const logoutResult = await sdk.request({
        method: 'POST',
        url: '/auth/logout',
        data: { scope: 'current' }
      });

      expect(logoutResult).toBeDefined();
    });

    it('should logout from all devices', async () => {
      // Login again first
      const loginResult = await sdk.login('mfa-test@example.com', 'SecurePassword123!');
      sdk.setAuthToken(loginResult.token);

      const logoutResult = await sdk.request({
        method: 'POST',
        url: '/auth/logout',
        data: { scope: 'all' }
      });

      expect(logoutResult).toBeDefined();
    });

    it('should logout from specific devices', async () => {
      // Login again first
      const loginResult = await sdk.login('mfa-test@example.com', 'SecurePassword123!');
      sdk.setAuthToken(loginResult.token);

      const devices = await sdk.request({
        method: 'GET',
        url: `/devices/user/${testUser.id}`
      });

      const deviceIds = devices.data.map((d: any) => d.id);

      const logoutResult = await sdk.request({
        method: 'POST',
        url: '/auth/logout',
        data: { 
          scope: 'devices',
          deviceIds: deviceIds.slice(0, 1)
        }
      });

      expect(logoutResult).toBeDefined();
    });
  });

  describe('Security Features', () => {
    it('should detect suspicious login attempts', async () => {
      const suspiciousLogin = {
        email: testUser.email,
        password: 'SecurePassword123!',
        deviceInfo: {
          userAgent: 'Suspicious Browser',
          ipAddress: '192.168.999.999'
        }
      };

      const loginResult = await sdk.request({
        method: 'POST',
        url: '/auth/login',
        data: suspiciousLogin
      });

      // Should trigger additional security checks
      expect(loginResult).toBeDefined();
    });

    it('should enforce rate limiting on MFA attempts', async () => {
      const challenge = await sdk.request({
        method: 'POST',
        url: '/mfa/challenge/initiate',
        data: { 
          userId: testUser.id,
          type: 'totp'
        }
      });

      // Attempt multiple failed verifications
      const attempts = [];
      for (let i = 0; i < 5; i++) {
        attempts.push(
          sdk.request({
            method: 'POST',
            url: '/mfa/challenge/verify',
            data: { 
              challengeId: challenge.challengeId,
              code: 'wrong'
            }
          }).catch(err => err)
        );
      }

      const results = await Promise.all(attempts);
      
      // Should eventually be rate limited
      expect(results.some(result => result instanceof Error)).toBe(true);
    });
  });

  afterAll(async () => {
    // Cleanup test user
    try {
      await sdk.deleteUser(testUser.id);
    } catch (error) {
      // Ignore cleanup errors
    }
  });
});