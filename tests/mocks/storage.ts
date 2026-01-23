/**
 * Storage Mock
 * 
 * Mock implementation of localStorage for testing
 */

export class MockStorage {
  private storage: Record<string, string> = {};

  getItem(key: string): string | null {
    return this.storage[key] || null;
  }

  setItem(key: string, value: string): void {
    this.storage[key] = value;
  }

  removeItem(key: string): void {
    delete this.storage[key];
  }

  clear(): void {
    this.storage = {};
  }

  get length(): number {
    return Object.keys(this.storage).length;
  }

  key(index: number): string | null {
    const keys = Object.keys(this.storage);
    return keys[index] || null;
  }

  getStorage(): Record<string, string> {
    return { ...this.storage };
  }
}

export const mockLocalStorage = new MockStorage();
