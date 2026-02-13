/**
 * Vid Feature Flag Hook
 *
 * Controls all Vid AI Counselor functionality.
 * Kill switch: set VITE_VID_V2_ENABLED=false to disable all Vid UI.
 * Prompt version: VITE_VID_PROMPT_VERSION selects v1 or v2 prompts on backend.
 */
export function useVidFeatureFlag() {
  return {
    vidEnabled: import.meta.env.VITE_VID_V2_ENABLED === 'true',
    promptVersion: (import.meta.env.VITE_VID_PROMPT_VERSION as 'v1' | 'v2') || 'v1',
  };
}
