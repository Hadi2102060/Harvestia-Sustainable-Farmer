# Harvestia AI Usage — Verified Submission Guide

This guide replaces unsupported claims in the earlier AI Detail Usage draft. It is based on the current repository implementation, not on unverified descriptions in draft submission text. Select only statements that match the deployed build and the team's actual development history.

## The important distinction: product AI vs. development tools

Harvestia's **runtime AI feature** is the Gemini-powered crop disease scanner. Courses, quizzes, story journeys, and the farming simulation are application features, but the reviewed implementation does not use an LLM to generate their content or run their core logic.

| Harvestia feature | What the code does | LLM / agent? |
| --- | --- | --- |
| Crop disease scanner | Sends an uploaded image and optional symptom hint from the Supabase Edge Function to Gemini; returns a structured initial assessment | Yes: Gemini Vision |
| Farming simulation | Uses deterministic TypeScript rules and formulas; it is an educational heuristic, not an AI agent or FAO-56 validated model | No |
| Courses and lessons | Loads course content from Supabase, with a local course catalog fallback | No runtime LLM evidenced |
| Quizzes | Loads quiz records and secure questions from the database/RPC; submits answers to a database function for grading | No runtime LLM evidenced |
| Stories and chapters | Loads managed story/chapter content and records progress | No runtime LLM evidenced |
| NASA/environmental data | Calls the `nasa-data` Edge Function, which validates requests, retrieves supported NASA data, normalizes/caches responses, and returns data | No LLM; this is regular backend/API code |

The current repository contains **two Edge Function entry points**: `nasa-data` and `crop-disease-vision`. `supabase/functions/_shared/rate-limit.ts` is a shared helper, not another deployed function. If the hosted Supabase project has additional functions not present in this checkout, verify their source and deployment separately before listing them.

## Prompt Usage

**Suggested submission answer**

Harvestia uses a multimodal prompt in its crop disease scanner. The prompt assigns the model an agricultural plant-pathology role, checks whether the uploaded image shows a crop before attempting identification, and asks for a cautious assessment in English or farmer-friendly Bengali. An optional symptom hint is treated as secondary to visible evidence; the model is instructed to say when it cannot confidently identify the crop rather than guess. The response is requested as JSON with fixed fields for crop validation, crop and disease names, confidence, severity, symptoms, organic remedy, and prevention. The Edge Function requests JSON response mode and uses temperature 0.2. The current implementation does not use few-shot examples or request chain-of-thought. The prompt is maintained in the Edge Function source; there is no separate prompt registry or documented benchmark-based prompt version history.

See [PROMPT_USAGE.md](PROMPT_USAGE.md) for implementation details and future evaluation/versioning recommendations.

## Token Optimization

**Suggested submission answer**

The crop disease scanner requests a structured JSON response and uses a low generation temperature. This constrains response format, but no measured token reduction or latency improvement is documented. The `nasa_data_cache` is used to cache environmental-data responses and avoid some repeated upstream NASA requests; it is a data/API cache, not an LLM prompt cache. The repository does not show LLMLingua, Graphify, Caveman, semantic deduplication, KV-cache reuse, speculative decoding, or a measured 45% token reduction. Do not claim those techniques unless separate implementation and measurement evidence is available.

**Tools and techniques:** If the form permits explanatory text, report JSON response mode and NASA response caching with the distinction above. Leave unimplemented compression/caching tools unselected.

## LLMs / Models Used

**Verified in the application:** Gemini is called by the `crop-disease-vision` Supabase Edge Function for crop-image analysis. The function tries configured Gemini model identifiers in sequence when retryable service errors occur; inspect the current source and deployment configuration before naming a particular model version in a submission.

The repository cannot verify which AI coding assistants or models were used by contributors during development. Only list ChatGPT, Claude, Gemini, DeepSeek, Llama, or other development tools if the team can confirm that usage independently. Do not infer development-tool usage from the presence of Gemini in the product.

**Suggested explanation**

Gemini provides image-based crop validation and an initial visual disease/health assessment in the disease scanner. It is called server-side through a Supabase Edge Function so the Gemini API key is not sent to the client. The application labels the result as Gemini Vision. This output is an initial aid and is not a confirmed agronomic diagnosis.

## Retrieval and RAG

No RAG pipeline is evidenced in this repository. The code search found no implemented document chunking and embedding pipeline, pgvector/vector index, hybrid keyword-vector retrieval, reranker, or retrieval flow grounding answers in agricultural documents. Courses and stories are application content, but serving ordinary database content is not by itself RAG.

**Submission action:** Leave retrieval techniques and RAG architecture fields blank, or state “Not implemented in the current build.” Do not claim pgvector, embeddings, semantic chunking, hybrid search, NASA manuals retrieval, or a document knowledge base.

## MCP (Model Context Protocol)

No MCP server, MCP client, MCP tool registry, or MCP transport implementation (stdio, Streamable HTTP, SSE, or WebSocket) is evidenced in the repository. The NASA Edge Function and shared simulation module are application services/code, not MCP servers.

MCP can also be used as a **development integration** without being part of the product. In that case, name the actual MCP server and the host/client separately. GitHub Copilot is an MCP-capable host/client in supported configurations; the GitHub MCP server is a separate service. Supabase likewise offers its own MCP server for connecting a coding agent to a Supabase project. Neither product's availability proves that it was connected to or used for this Harvestia build.

**What to submit for this build based on repository evidence:** “No MCP server was built or integrated into the Harvestia application. The project uses Supabase Edge Functions and RPCs, which are not MCP servers.” Leave the **MCP server built** section empty/zero.

For the form's **MCP servers used** section, only add GitHub MCP or Supabase MCP if you personally connected that named server to Copilot/Cursor/another host and actually used its MCP tools while building Harvestia. If yes, identify it as a third-party development server, name the host/client and transport only if known, and do not claim it was built, reused across projects, or integrated into the shipped app. If you only used ordinary GitHub/Supabase dashboards, CLI, or APIs, that is not MCP usage. If you are unsure whether MCP was enabled, safest answer is “None confirmed.”

Official references: [GitHub Copilot MCP documentation](https://docs.github.com/en/copilot/concepts/customizations/mcp) describes Copilot's support for configured MCP servers; [Supabase MCP documentation](https://supabase.com/docs/guides/ai-tools/mcp) describes Supabase's development MCP server. These are examples of available tools, not evidence that this repository used them.

## Open-source Tools and Libraries

The repository directly demonstrates use of Supabase, Deno Edge Functions, Recharts, Deck.gl, MapLibre GL, and Zod (runtime validation appears in the Edge Function validation code). Only list a dependency when it is present in the project and its role is accurately described. Do not list pgvector, LangChain, or LlamaIndex as used for RAG; those are not evidenced as part of this application implementation.

## Agent Frameworks and Orchestration

The repository contains no implemented LangGraph, CrewAI, AutoGen, n8n, or other multi-agent orchestration workflow. The NASA Edge Function validates requests, calls upstream services, normalizes data, and applies rate limits; these sequential software steps do not constitute autonomous agents. The crop simulation is deterministic application logic, not an agronomy agent.

**Submission action:** State “No multi-agent framework or workflow orchestrator is implemented in the current build,” or leave the field blank.

## Fine-tuning and Adaptation

No model fine-tuning, LoRA/QLoRA, distillation, embedding fine-tuning, or instruction-tuning dataset is evidenced. The disease scanner uses an instruction prompt, which is prompting—not model fine-tuning.

**Submission action:** Select no fine-tuning method. Do not claim FAO-56-aligned adaptation or few-shot adaptation sets without the corresponding artifacts and evaluation evidence.

## Evaluation and Quality Measurement

The repository has automated Vitest coverage for selected application behavior, NASA validation/normalization, rate limiting, and simulation calculations. The deterministic simulation tests check implementation behavior; they do not establish scientific accuracy against FAO-56 Penman–Monteith values or observed crop-yield curves. The GitHub Actions workflow runs lint and build, then runs tests in a best-effort step that does not fail the workflow if tests fail. The repository does not document a labeled AI diagnosis benchmark, RAGAS evaluation, LLM-as-judge process, agronomist-reviewed scoring set, or continuous tests of Gemini's output quality/schema.

**Suggested submission answer**

We use automated tests for selected application features and deterministic simulation calculations. These tests verify software behavior, not agronomic model validity. The current repository does not document a formal benchmark for AI diagnosis quality or validation against FAO-56 reference values. Gemini results should be treated as an initial visual assessment and independently checked before consequential decisions.

## Guardrails, Safety, and Privacy

Verified safeguards include request validation and rate limiting in Edge Functions, image type/size checks in the crop-disease function, explicit rejection handling for images that do not appear to show crops, uncertainty instructions in the prompt, and deterministic constraints in simulation calculations. These controls reduce some input and output risks; they do not prove that diagnoses are correct or that all prompt injection/content risks are eliminated.

Do **not** claim “zero PII ingestion” or that user data is never sent to external models. The disease scanner sends the uploaded crop image and optional symptom hint to Gemini through the server-side function. NASA requests use location coordinates. Confirm the privacy notice, retention behavior, and any identifying content that could be present in user-uploaded images before making narrower privacy claims.

## Frontend AI / Visual App Builders

The source code alone cannot verify which visual builders or coding assistants were used to create the UI, what portion they generated, or how they were used. Report tools such as v0, Lovable, Bolt, Cursor, Windsurf, Claude Artifacts, or Gemini Canvas only if the team can confirm actual usage. Do not submit percentage claims such as “70% generated” without records or a defensible estimate.

## Workflow Automation

No n8n workflow or other external automation platform is evidenced in the repository. GitHub workflow files or scripts should only be described as CI/CD automation if they actually run the claimed jobs; they are not evidence of n8n, NASA cache refresh workflows, or LangGraph orchestration.

**Submission action:** Leave workflow automation tools unselected or state “No external AI workflow automation is implemented in the current build.”

## Local / On-device LLMs

No local model runtime, model weights, or Ollama/LM Studio/vLLM/llama.cpp integration is evidenced in the repository. The disease scanner uses a hosted Gemini API through a Supabase Edge Function.

**Submission action:** Leave local runtimes and model fields empty. Do not claim offline LLM use, specific GPU hardware, GGUF quantization, or local model testing without separate evidence.

## Other AI Usage

**Suggested submission answer**

Harvestia combines a hosted Gemini-powered crop-image assessment with deterministic, rule-based farming simulation and NASA data services. AI is used for an initial visual assessment in the disease scanner; environmental-data retrieval and simulation calculations are handled by application code and backend services. We distinguish live upstream data from demonstration data and do not present the simulation as a validated crop-yield forecast. Further evaluation with agronomists and a documented test set would be needed before making stronger accuracy claims.

## Evidence checklist before submitting

- Confirm the deployed Edge Function and Gemini model identifiers match the checked-in source.
- Confirm whether the production Supabase project has the required secrets, migrations, and policies configured.
- Keep screenshots/logs or evaluation artifacts for any claimed model testing or human review.
- Only claim measured token, latency, privacy, accuracy, or yield-benchmark results when the measurement method and results can be shown.
- Re-check this guide whenever the AI architecture changes.
