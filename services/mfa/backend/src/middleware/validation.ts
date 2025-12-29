import { Request, Response, NextFunction } from 'express';

/**
 * Validation middleware for authentication endpoints
 */

/**
 * Validate email format
 */
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate password strength
 * Requirements: At least 8 characters, contains uppercase, lowercase, number, and special character
 */
function isValidPassword(password: string): boolean {
  if (password.length < 8) {
    return false;
  }
  
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
  
  return hasUpperCase && hasLowerCase && hasNumber && hasSpecialChar;
}

/**
 * Validate username format
 * Requirements: 3-20 characters, alphanumeric only
 */
function isValidUsername(username: string): boolean {
  const usernameRegex = /^[a-zA-Z0-9]{3,20}$/;
  return usernameRegex.test(username);
}

/**
 * Validate MFA code format
 * Requirements: Exactly 6 digits
 */
function isValidMFACode(code: string): boolean {
  const mfaCodeRegex = /^\d{6}$/;
  return mfaCodeRegex.test(code);
}

/**
 * Middleware to validate registration input
 */
export function validateRegistration(req: Request, res: Response, next: NextFunction) {
  const { username, email, password } = req.body;
  const errors: Record<string, string> = {};

  // Check for required fields
  if (!username) {
    errors.username = 'Username is required';
  } else if (!isValidUsername(username)) {
    errors.username = 'Username must be 3-20 alphanumeric characters';
  }

  if (!email) {
    errors.email = 'Email is required';
  } else if (!isValidEmail(email)) {
    errors.email = 'Invalid email format';
  }

  if (!password) {
    errors.password = 'Password is required';
  } else if (!isValidPassword(password)) {
    errors.password = 'Password must be at least 8 characters and contain uppercase, lowercase, number, and special character';
  }

  // If there are validation errors, return them
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid registration data',
        fields: errors,
      },
    });
  }

  next();
}

/**
 * Middleware to validate login input
 */
export function validateLogin(req: Request, res: Response, next: NextFunction) {
  const { usernameOrEmail, password } = req.body;
  const errors: Record<string, string> = {};

  // Check for non-empty fields
  if (!usernameOrEmail || usernameOrEmail.trim() === '') {
    errors.usernameOrEmail = 'Username or email is required';
  }

  if (!password || password.trim() === '') {
    errors.password = 'Password is required';
  }

  // If there are validation errors, return them
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid login data',
        fields: errors,
      },
    });
  }

  next();
}

/**
 * Middleware to validate MFA verification input
 */
export function validateMFAVerification(req: Request, res: Response, next: NextFunction) {
  const { userId, mfaCode, deviceId } = req.body;
  const errors: Record<string, string> = {};

  // Check for required fields
  if (!userId || userId.trim() === '') {
    errors.userId = 'User ID is required';
  }

  if (!mfaCode) {
    errors.mfaCode = 'MFA code is required';
  } else if (!isValidMFACode(mfaCode)) {
    errors.mfaCode = 'MFA code must be exactly 6 digits';
  }

  if (!deviceId || deviceId.trim() === '') {
    errors.deviceId = 'Device ID is required';
  }

  // If there are validation errors, return them
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid MFA verification data',
        fields: errors,
      },
    });
  }

  next();
}
