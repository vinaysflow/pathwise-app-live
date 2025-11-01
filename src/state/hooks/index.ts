/**
 * Hooks - Public API
 *
 * Exports all custom hooks for state access.
 */

export { useStudent } from './useStudent';
export { useSchools } from './useSchools';
export { useUser } from './useUser';
export { useFlow } from './useFlow';
export { useData } from './useData';
export { useUI } from './useUI';

// Re-export base context hook
export { useStateContext } from '../store';
