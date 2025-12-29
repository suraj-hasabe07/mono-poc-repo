import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock sessionStorage and localStorage
const storageMock = () => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value.toString();
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
};

global.sessionStorage = storageMock() as Storage;
global.localStorage = storageMock() as Storage;
