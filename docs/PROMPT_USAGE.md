# Harvestia Prompt Usage

This document records the prompt design used by Harvestia's AI-assisted crop disease scanner and provides a submission-ready answer to the **Prompt Usage** question. The implementation reviewed for this note is in `supabase/functions/crop-disease-vision/index.ts`.

## Submission-ready answer

Harvestia uses a carefully constrained multimodal prompt in its crop disease scanner. The prompt combines a farmer-uploaded crop image with an optional symptom hint and asks the model to respond in English or simple, farmer-friendly Bengali. It uses **role prompting** by assigning the model the task of an agricultural plant pathologist, then gives it a clear sequence: first decide whether the image actually shows a growing crop; if it does, identify the crop when possible; then provide a cautious health or disease assessment.

The prompt includes explicit guardrails for common failure cases. Unrelated images must be rejected, and an optional symptom hint must never override what is visible in the photo. The model is told to acknowledge uncertainty instead of guessing when the crop cannot be identified. A healthy plant is still a valid input and should receive a cautious assessment. These instructions help keep the result tied to visual evidence and make the scanner useful when farmers do not know the crop or disease name in advance.

The response is constrained to a JSON object with fixed fields for crop validation, crop and disease names, scientific name, confidence, severity, symptoms, organic remedy, and prevention. The function requests JSON output and uses a low temperature (0.2) to favor consistent structured results. The implementation does **not** use few-shot examples or ask the model to reveal chain-of-thought. Instead, it specifies the task, decision rules, uncertainty behavior, language, and output schema directly.

The current prompt encodes practical edge-case guardrails: non-crop image rejection, preventing symptom hints from overriding image evidence, allowing healthy-crop results, supporting Bengali and English, and requiring uncertainty instead of unsupported identification. The repository does not document the historical iteration process or a formal benchmark-driven prompt optimization process, so we do not claim either without separate evaluation records.

The prompt is currently maintained in the Edge Function source rather than in a separate prompt registry. For future versioning, each released prompt should receive a version identifier and change note, with a small regression set covering healthy crops, common disease symptoms, unclear images, non-crop images, misleading symptom hints, and both supported languages. Record structured-output validity, crop rejection, identification confidence, and agronomist-reviewed answer quality before promoting a prompt change. Avoid retaining user images or sensitive details in evaluation fixtures without appropriate consent.

## Prompt design pattern

1. **Role and task:** Set the model's domain role and define crop-image analysis as the task.
2. **Ordered decisions:** Validate that the image depicts a growing crop before attempting identification or diagnosis.
3. **Evidence and uncertainty:** Prioritize visible evidence, treat symptom hints as secondary, and allow an explicit unknown result.
4. **Audience and language:** Request concise, farmer-friendly output in Bengali or English.
5. **Structured contract:** Require the exact JSON keys expected by the Edge Function and interface.
6. **Generation settings:** Use JSON response mode and temperature `0.2`.

## Patterns not used

- **Few-shot prompting:** No example input/output pairs are included in the current prompt.
- **Chain-of-thought prompting:** The model is not asked to provide hidden reasoning or a reasoning trace. It returns a diagnosis payload only.
- **Formal prompt registry/version IDs:** No independent prompt registry or version metadata is currently present; the prompt is inline in the Edge Function.
- **Claimed evaluation results:** This repository does not document a labeled benchmark or agronomist-reviewed score for prompt quality. The instructions encode practical safeguards, but they are not proof of diagnostic accuracy.

## Implementation notes

- The image and prompt are sent to Gemini by the `crop-disease-vision` Supabase Edge Function; the browser does not call Gemini directly.
- The optional symptom hint is sent only when the user chooses one.
- The interface handles a model response that identifies an upload as a non-crop image and displays a retry message when the analysis service is unavailable.
- Model fallback attempts and server-side input validation/rate limiting are implemented in the Edge Function; check the current function source for deployed model identifiers and exact limits.
- AI output is an initial visual assessment, not a confirmed diagnosis. Users should verify consequential treatment decisions with a qualified local agricultural expert.
