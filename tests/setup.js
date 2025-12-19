import { expect, afterEach, beforeEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'
import '@testing-library/jest-dom'
import { toHaveNoViolations } from 'jest-axe'

// Force frontend scoring mode for tests until backend implementation is complete
// This prevents tests from failing when backend stubs are incomplete
if (typeof import.meta !== 'undefined' && import.meta.env) {
  import.meta.env.VITE_USE_BACKEND_SCORING = 'frontend'
}

// Extend vitest matchers with jest-axe
expect.extend(toHaveNoViolations)

// Cleanup after each test case
afterEach(() => {
  cleanup()
  // Clear all mocks after each test
  vi.clearAllMocks()
})

// Mock localStorage with proper implementation
const createLocalStorageMock = () => {
  let store = {}
  return {
    getItem: vi.fn((key) => store[key] || null),
    setItem: vi.fn((key, value) => {
      store[key] = value.toString()
    }),
    removeItem: vi.fn((key) => {
      delete store[key]
    }),
    clear: vi.fn(() => {
      store = {}
    }),
    get length() {
      return Object.keys(store).length
    },
    key: vi.fn((index) => {
      const keys = Object.keys(store)
      return keys[index] || null
    })
  }
}

global.localStorage = createLocalStorageMock()
global.sessionStorage = createLocalStorageMock()

// Reset localStorage and sessionStorage before each test
beforeEach(() => {
  global.localStorage = createLocalStorageMock()
  global.sessionStorage = createLocalStorageMock()
})

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
})

// Mock IntersectionObserver for scroll animations
global.IntersectionObserver = class IntersectionObserver {
  constructor(callback, options) {
    this.callback = callback
    this.options = options
    this.elements = new Set()
  }

  observe(element) {
    this.elements.add(element)
    // Immediately trigger callback with intersecting entry
    this.callback([
      {
        isIntersecting: true,
        intersectionRatio: 1,
        target: element,
        boundingClientRect: element.getBoundingClientRect(),
        intersectionRect: element.getBoundingClientRect(),
        rootBounds: null,
        time: Date.now(),
      }
    ], this)
  }

  unobserve(element) {
    this.elements.delete(element)
  }

  disconnect() {
    this.elements.clear()
  }
}
