// @ts-expect-error Deno global provided in edge runtime
declare const Deno: {
  serve: (handler: (req: Request) => Response | Promise<Response>) => void;
  env: { get: (key: string) => string | undefined };
};

import { enforceRateLimit } from '../_shared/rate-limit.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface VisionRequest {
  imageBase64: string;
  mimeType?: string;
  symptomHint?: string;
  language?: 'bn' | 'en';
}

const MAX_REQUEST_BYTES = 8 * 1024 * 1024;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    if (req.method !== 'POST') {
      return new Response(
        JSON.stringify({ error: 'Method not allowed' }),
        { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const contentLength = Number(req.headers.get('content-length') ?? 0);
    if (contentLength > MAX_REQUEST_BYTES) {
      return new Response(
        JSON.stringify({ error: 'Image request exceeds the 5 MB limit' }),
        { status: 413, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    if (!req.headers.get('content-type')?.includes('application/json')) {
      return new Response(
        JSON.stringify({ error: 'Content-Type must be application/json' }),
        { status: 415, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const requestText = await req.text();
    if (new TextEncoder().encode(requestText).byteLength > MAX_REQUEST_BYTES) {
      return new Response(
        JSON.stringify({ error: 'Image request exceeds the 5 MB limit' }),
        { status: 413, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let requestBody: unknown;
    try {
      requestBody = JSON.parse(requestText);
    } catch {
      return new Response(
        JSON.stringify({ error: 'Invalid JSON body' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    if (!requestBody || typeof requestBody !== 'object' || Array.isArray(requestBody)) {
      return new Response(
        JSON.stringify({ error: 'Invalid image analysis request' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    const body = requestBody as VisionRequest;
    if (typeof body.imageBase64 !== 'string' || body.imageBase64.length === 0) {
      return new Response(
        JSON.stringify({ error: 'imageBase64 is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    if (body.symptomHint !== undefined &&
      (typeof body.symptomHint !== 'string' || body.symptomHint.length > 500)) {
      return new Response(
        JSON.stringify({ error: 'symptomHint must be 500 characters or fewer' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    if (body.language !== undefined && body.language !== 'bn' && body.language !== 'en') {
      return new Response(
        JSON.stringify({ error: 'Unsupported response language' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const dataUrlMatch = /^data:(image\/(?:jpeg|png|webp));base64,/i.exec(body.imageBase64);
    const cleanBase64 = dataUrlMatch
      ? body.imageBase64.slice(dataUrlMatch[0].length)
      : body.imageBase64;
    const mimeType = (body.mimeType || dataUrlMatch?.[1] || 'image/jpeg').toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(mimeType) ||
      (dataUrlMatch && dataUrlMatch[1].toLowerCase() !== mimeType) ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(cleanBase64)) {
      return new Response(
        JSON.stringify({ error: 'Provide a valid JPEG, PNG, or WebP image' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let decodedImage: string;
    try {
      decodedImage = atob(cleanBase64);
    } catch {
      return new Response(
        JSON.stringify({ error: 'Image data is not valid base64' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    if (decodedImage.length === 0 || decodedImage.length > MAX_IMAGE_BYTES) {
      return new Response(
        JSON.stringify({ error: 'Image must be smaller than 5 MB' }),
        { status: 413, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const apiKey = Deno.env.get('GEMINI_API_KEY');
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'Crop analysis service is not configured.' }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let rateLimited: boolean;
    try {
      rateLimited = await enforceRateLimit(req, 'crop-disease-vision', 10, 10);
    } catch (rateError) {
      console.error('Crop analysis rate-limit check failed', rateError);
      return new Response(
        JSON.stringify({ error: 'Crop analysis service is temporarily unavailable.' }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    if (rateLimited) {
      return new Response(
        JSON.stringify({ error: 'Rate limit exceeded. Please retry later.' }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    const langInstruction = body.language === 'en' ? 'Respond in English.' : 'Respond in simple, farmer-friendly Bengali (বাংলা).';

    const prompt = `You are an expert agricultural plant pathologist. Analyze this crop/leaf image${body.symptomHint ? ` (user symptom hint: ${body.symptomHint})` : ''}.
${langInstruction}
Return ONLY a valid JSON object with these exact keys (no markdown fences):
{
  "diseaseName": "string",
  "scientificName": "string",
  "confidence": number (0-100),
  "severity": "Low" | "Moderate" | "High",
  "symptoms": "string",
  "organicRemedy": "string",
  "prevention": "string"
}`;

    const generationBody = JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType,
                  data: cleanBase64,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
    });
    const requestGemini = (model: string) => fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: generationBody,
      },
    );
    let model = 'gemini-3.8-flash';
    let geminiRes = await requestGemini(model);
    if (geminiRes.status === 503) {
      model = 'gemini-3.6-flash';
      geminiRes = await requestGemini(model);
    }

    if (!geminiRes.ok) {
      let geminiErrorMessage = 'No error details returned.';
      try {
        const errorBody = await geminiRes.json();
        const message = errorBody?.error?.message;
        if (typeof message === 'string') {
          geminiErrorMessage = message.replaceAll(apiKey, '[redacted]').slice(0, 300);
        }
      } catch {
        // Keep the generic message if Gemini did not return JSON.
      }
      console.error('Gemini image analysis failed', model, geminiRes.status, geminiErrorMessage);
      return new Response(
        JSON.stringify({ error: 'Crop image analysis failed.' }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const geminiData = await geminiRes.json();
    const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(rawText.replace(/```json|```/g, '').trim());

    return new Response(JSON.stringify({ source: 'gemini-vision', model, diagnosis: parsed }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('Crop image analysis error', err);
    return new Response(
      JSON.stringify({ error: 'Unexpected crop image analysis error.' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
