import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.78.0';

const CONTRACT_VERSION = '2026-03-02';

const ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5177',
  'https://mypathwiz.com',
  'https://www.mypathwiz.com',
  'https://pathwise-app.netlify.app',
];

type ProxyAction = 'health' | 'start_session' | 'send_message' | 'end_session';

interface ProxyEnvelope {
  contractVersion: string;
  action: ProxyAction;
  payload?: Record<string, unknown>;
}

function getCorsHeaders(req: Request) {
  const origin = req.headers.get('origin') || '';
  const isAllowed = ALLOWED_ORIGINS.includes(origin) || origin.match(/^http:\/\/localhost:\d+$/);
  const allowedOrigin = isAllowed ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };
}

function jsonResponse(body: unknown, status: number, headers: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...headers,
      'Content-Type': 'application/json',
    },
  });
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: 200, headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse(
      {
        success: false,
        contractVersion: CONTRACT_VERSION,
        error: { code: 'METHOD_NOT_ALLOWED', message: 'Only POST is allowed' },
      },
      405,
      corsHeaders
    );
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return jsonResponse(
        {
          success: false,
          contractVersion: CONTRACT_VERSION,
          error: { code: 'UNAUTHORIZED', message: 'Missing authorization header' },
        },
        401,
        corsHeaders
      );
    }

    const token = authHeader.replace('Bearer ', '');
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    });

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return jsonResponse(
        {
          success: false,
          contractVersion: CONTRACT_VERSION,
          error: { code: 'UNAUTHORIZED', message: 'Invalid or expired token' },
        },
        401,
        corsHeaders
      );
    }

    const envelope = (await req.json().catch(() => null)) as ProxyEnvelope | null;
    if (!envelope) {
      return jsonResponse(
        {
          success: false,
          contractVersion: CONTRACT_VERSION,
          error: { code: 'INVALID_REQUEST', message: 'Missing request body' },
        },
        400,
        corsHeaders
      );
    }

    if (envelope.contractVersion !== CONTRACT_VERSION) {
      return jsonResponse(
        {
          success: false,
          contractVersion: CONTRACT_VERSION,
          error: {
            code: 'CONTRACT_VERSION_MISMATCH',
            message: `Expected contractVersion=${CONTRACT_VERSION}`,
          },
        },
        400,
        corsHeaders
      );
    }

    const action = envelope.action;
    const payload =
      envelope.payload && typeof envelope.payload === 'object' ? envelope.payload : {};

    const vidyaApiUrl = Deno.env.get('VIDYA_API_URL');
    const vidyaApiKey = Deno.env.get('VIDYA_API_KEY');

    if (!vidyaApiUrl || !vidyaApiKey) {
      return jsonResponse(
        {
          success: false,
          contractVersion: CONTRACT_VERSION,
          error: {
            code: 'VIDYA_CONFIG_MISSING',
            message: 'VIDYA_API_URL and VIDYA_API_KEY must be configured in function secrets',
          },
        },
        500,
        corsHeaders
      );
    }

    let upstreamUrl = '';
    let upstreamMethod: 'GET' | 'POST' = 'GET';
    let upstreamBody: Record<string, unknown> | undefined;

    switch (action) {
      case 'health': {
        upstreamUrl = `${vidyaApiUrl}/health`;
        upstreamMethod = 'GET';
        break;
      }
      case 'start_session': {
        const requestedUserId = typeof payload.userId === 'string' ? payload.userId : undefined;
        const requestedClientUserId =
          typeof payload.clientUserId === 'string' ? payload.clientUserId : undefined;

        if (requestedUserId && requestedUserId !== user.id) {
          return jsonResponse(
            {
              success: false,
              contractVersion: CONTRACT_VERSION,
              error: {
                code: 'FORBIDDEN',
                message: 'Token does not match requested userId',
              },
            },
            403,
            corsHeaders
          );
        }

        if (requestedClientUserId && requestedClientUserId !== user.id) {
          return jsonResponse(
            {
              success: false,
              contractVersion: CONTRACT_VERSION,
              error: {
                code: 'FORBIDDEN',
                message: 'Token does not match requested clientUserId',
              },
            },
            403,
            corsHeaders
          );
        }

        upstreamUrl = `${vidyaApiUrl}/api/tutor/session/start`;
        upstreamMethod = 'POST';
        upstreamBody = {
          ...payload,
          userId: user.id,
          ...(payload.subject === 'COUNSELING' ? { clientUserId: user.id } : {}),
        };
        break;
      }
      case 'send_message': {
        upstreamUrl = `${vidyaApiUrl}/api/tutor/message`;
        upstreamMethod = 'POST';
        upstreamBody = payload;
        break;
      }
      case 'end_session': {
        const sessionId = typeof payload.sessionId === 'string' ? payload.sessionId : '';
        if (!sessionId) {
          return jsonResponse(
            {
              success: false,
              contractVersion: CONTRACT_VERSION,
              error: {
                code: 'INVALID_REQUEST',
                message: 'payload.sessionId is required for end_session',
              },
            },
            400,
            corsHeaders
          );
        }
        upstreamUrl = `${vidyaApiUrl}/api/tutor/session/${encodeURIComponent(sessionId)}/end`;
        upstreamMethod = 'POST';
        upstreamBody = {};
        break;
      }
      default: {
        return jsonResponse(
          {
            success: false,
            contractVersion: CONTRACT_VERSION,
            error: { code: 'INVALID_ACTION', message: 'Unsupported action' },
          },
          400,
          corsHeaders
        );
      }
    }

    const upstreamResponse = await fetch(upstreamUrl, {
      method: upstreamMethod,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${vidyaApiKey}`,
      },
      ...(upstreamMethod === 'POST' ? { body: JSON.stringify(upstreamBody || {}) } : {}),
    });

    const rawBody = await upstreamResponse.text();
    let parsedBody: unknown = null;
    if (rawBody) {
      try {
        parsedBody = JSON.parse(rawBody);
      } catch {
        parsedBody = { raw: rawBody };
      }
    }

    if (!upstreamResponse.ok) {
      const maybeError = parsedBody as Record<string, unknown> | null;
      return jsonResponse(
        {
          success: false,
          contractVersion: CONTRACT_VERSION,
          error: {
            code: 'VIDYA_UPSTREAM_ERROR',
            message:
              (maybeError?.error as string) ||
              (maybeError?.message as string) ||
              upstreamResponse.statusText,
            status: upstreamResponse.status,
            details: parsedBody,
          },
        },
        upstreamResponse.status,
        corsHeaders
      );
    }

    return jsonResponse(
      {
        success: true,
        contractVersion: CONTRACT_VERSION,
        data: parsedBody,
      },
      200,
      corsHeaders
    );
  } catch (error) {
    return jsonResponse(
      {
        success: false,
        contractVersion: CONTRACT_VERSION,
        error: {
          code: 'INTERNAL_ERROR',
          message: error instanceof Error ? error.message : 'Unexpected error',
        },
      },
      500,
      corsHeaders
    );
  }
});

