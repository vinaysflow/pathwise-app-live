import { describe, it, expect, vi, afterEach } from 'vitest';
import { useVidFeatureFlag } from '../useVidFeatureFlag';

describe('useVidFeatureFlag', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('returns vidEnabled=false and promptVersion=v1 by default (env vars unset)', () => {
    const { vidEnabled, promptVersion } = useVidFeatureFlag();
    expect(vidEnabled).toBe(false);
    expect(promptVersion).toBe('v1');
  });

  it('returns vidEnabled=true when VITE_VID_V2_ENABLED=true', () => {
    vi.stubEnv('VITE_VID_V2_ENABLED', 'true');
    const { vidEnabled } = useVidFeatureFlag();
    expect(vidEnabled).toBe(true);
  });

  it('returns vidEnabled=false when VITE_VID_V2_ENABLED=false', () => {
    vi.stubEnv('VITE_VID_V2_ENABLED', 'false');
    const { vidEnabled } = useVidFeatureFlag();
    expect(vidEnabled).toBe(false);
  });

  it('returns promptVersion=v2 when VITE_VID_PROMPT_VERSION=v2', () => {
    vi.stubEnv('VITE_VID_PROMPT_VERSION', 'v2');
    const { promptVersion } = useVidFeatureFlag();
    expect(promptVersion).toBe('v2');
  });

  it('returns promptVersion=v1 when VITE_VID_PROMPT_VERSION=v1', () => {
    vi.stubEnv('VITE_VID_PROMPT_VERSION', 'v1');
    const { promptVersion } = useVidFeatureFlag();
    expect(promptVersion).toBe('v1');
  });
});
