import { supabase } from '../lib/supabase';

export const VIDYA_PROXY_CONTRACT_VERSION = '2026-03-02';

type VidyaProxyAction = 'health' | 'start_session' | 'send_message' | 'end_session';

interface VidyaProxySuccess<T> {
  success: true;
  contractVersion: string;
  data: T;
}

interface VidyaProxyError {
  success: false;
  contractVersion: string;
  error: {
    code: string;
    message: string;
    status?: number;
    details?: unknown;
  };
}

type VidyaProxyResponse<T> = VidyaProxySuccess<T> | VidyaProxyError;

async function extractFnError(fnError: { message?: string; context?: Response }): Promise<string> {
  const fallback = fnError.message || 'Vidya proxy request failed';
  try {
    if (fnError.context && typeof fnError.context.json === 'function') {
      const body = await fnError.context.json();
      return body?.error?.message || body?.error || body?.message || fallback;
    }
  } catch {
    // Ignore parse failures and return fallback
  }
  return fallback;
}

async function getAccessToken(): Promise<string> {
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError || !sessionData.session) {
    throw new Error('Please sign in again to continue.');
  }
  return sessionData.session.access_token;
}

async function invokeProxy<T>(
  action: VidyaProxyAction,
  payload?: Record<string, unknown>
): Promise<T> {
  const accessToken = await getAccessToken();
  const { data, error: fnError } = await supabase.functions.invoke('vidya-proxy', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: {
      contractVersion: VIDYA_PROXY_CONTRACT_VERSION,
      action,
      payload: payload || {},
    },
  });

  if (fnError) {
    const message = await extractFnError(fnError);
    const err = new Error(message);
    throw err;
  }

  const response = data as VidyaProxyResponse<T>;
  if (!response || response.contractVersion !== VIDYA_PROXY_CONTRACT_VERSION) {
    throw new Error('Invalid response from Vidya proxy');
  }

  if (!response.success) {
    const err = new Error(response.error?.message || 'Vidya proxy request failed');
    (err as any).status = response.error?.status;
    throw err;
  }

  return response.data;
}

export const VidyaProxyClient = {
  health: () => invokeProxy<{ status?: string }>('health'),
  startSession: <T>(payload: Record<string, unknown>) =>
    invokeProxy<T>('start_session', payload),
  sendMessage: <T>(payload: Record<string, unknown>) =>
    invokeProxy<T>('send_message', payload),
  endSession: <T>(payload: Record<string, unknown>) =>
    invokeProxy<T>('end_session', payload),
};

