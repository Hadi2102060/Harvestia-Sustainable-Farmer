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

    const prompt = `You are an expert agricultural plant pathologist. First determine whether the uploaded image's main subject is an agricultural crop or crop plant/leaf. If the main subject is a person, bird, animal, object, landscape, food, or anything unrelated to a growing crop, set isCropImage to false. Do not let the user's optional symptom hint override what is actually visible in the image.
If this is a crop plant image, identify the crop from the image when possible. The farmer may not know the crop or disease name, so infer it from visual evidence and use a familiar local/common name in the requested language. If you cannot confidently identify the crop, say so instead of guessing. A healthy crop photo is valid and should receive a cautious health assessment.
${body.symptomHint ? `Optional symptom hint from the farmer: ${body.symptomHint}.` : ''}
${langInstruction}
Return ONLY a valid JSON object with these exact keys (no markdown fences):
{
  "isCropImage": boolean,
  "cropName": "string (farmer-friendly common name, or 'Unknown')",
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
    const requestGemini = async (model: string) => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 20_000);
      try {
        return await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: generationBody,
            signal: controller.signal,
          },
        );
      } finally {
        clearTimeout(timeout);
      }
    };
    const models = ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite'];
    let model = models[0];
    let geminiRes: Response | undefined;
    for (const candidate of models) {
      model = candidate;
      try {
        geminiRes = await requestGemini(model);
      } catch (error) {
        if (!(error instanceof DOMException && error.name === 'AbortError') || model === models.at(-1)) {
          throw error;
        }
        continue;
      }
      if (geminiRes.ok || (geminiRes.status !== 503 && geminiRes.status !== 429) || model === models.at(-1)) {
        break;
      }
    }
    if (!geminiRes) throw new Error('Gemini models returned no response.');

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

    if (parsed?.isCropImage !== true) {
      return new Response(JSON.stringify({ source: 'gemini-vision', model, isCropImage: false }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ source: 'gemini-vision', model, isCropImage: true, diagnosis: parsed }), {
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
