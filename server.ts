import 'dotenv/config';
import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, Modality } from '@google/genai';
import { DESTINATIONS, ROAMORA_IMAGES } from './src/data/destinations.ts';
import { TRAVEL_PACKAGES } from './src/data/packagesAndStays.ts';
import {
  answerConciergeQuery,
  buildSmartItinerary,
  DEMO_COUPONS,
  localCatalogueSearch,
} from './src/data/localConcierge.ts';
import type { SmartItineraryRequest } from './src/data/localConcierge.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function getApiKey(): string {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Add your key in the environment secrets panel to use AI features.',
    );
  }
  return key;
}

const defaultHttpOptions = { headers: { 'User-Agent': 'aistudio-build' } };

let cachedAi: GoogleGenAI | null = null;
let cachedLiveAi: GoogleGenAI | null = null;

function getAi(): GoogleGenAI {
  const apiKey = getApiKey();
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: defaultHttpOptions,
    });
  }
  return cachedAi;
}

// Dedicated v1beta client for Gemini Live Translation
function getLiveAi(): GoogleGenAI {
  const apiKey = getApiKey();
  if (!cachedLiveAi) {
    cachedLiveAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: defaultHttpOptions,
    });
  }
  return cachedLiveAi;
}

const ALLOWED_CHAT_MODELS = new Set([
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
  'gemini-4-neon',
  'gemini-4-carbon',
]);

const ALLOWED_PRESET_IMAGES: Record<string, string> = {
  heroMountains: ROAMORA_IMAGES.heroMountains,
  teaPlantations: ROAMORA_IMAGES.teaPlantations,
  coastalBeach: ROAMORA_IMAGES.coastalBeach,
  baliTerraces: ROAMORA_IMAGES.baliTerraces,
  boutiqueStay: ROAMORA_IMAGES.boutiqueStay,
  regionalCuisine: ROAMORA_IMAGES.regionalCuisine,
};

const ROAMORA_CONCIERGE_SYSTEM = `You are the ROAMORA Travel Concierge — an informed, honest, warm editorial travel planner for ROAMORA (an academic MCA travel & tourism showcase).
ROAMORA features 14 curated destinations:
Domestic India: Coorg, Gokarna, Munnar, Manali, Goa, Gandikota, Kolukkumalai, Tirthan Valley, Majuli, Dzükou Valley, Ziro Valley.
International: Bali (Sidemen), Fulidhoo (Maldives), Ha Giang Loop (Vietnam).
Upcoming (not yet bookable): Dubai, Singapore, Thailand.

Important honesty rules:
- Treat all prices, packages, and accommodation tiers (3-star-style, 4-star-style, 5-star-style) as illustrative academic demonstrations, never guaranteed live quotes or confirmed bookings.
- Never invent specific commercial hotel names or fake star ratings.
- For Dzükou Valley, clearly note basic trekker huts/shared shelter conditions and permit guidance.
- For Fulidhoo (Maldives), note it is a local community island with respectful dress norms outside bikini beaches and ferry/speedboat transfer planning.
- Keep answers concise, practical, well-structured, and free of filler.`;

const CATALOGUE_FALLBACK_NOTICE =
  'Live Gemini API billing is not active on this project. Answered using ROAMORA’s verified local destination catalogue.';

function extractReadableError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  const trimmed = raw.trim();
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as { error?: { message?: string }; message?: string };
      if (parsed?.error?.message) return parsed.error.message;
      if (parsed?.message) return parsed.message;
    } catch {
      // fall through
    }
  }
  return raw;
}

function isBillingOrKeyError(err: unknown): boolean {
  const lower = extractReadableError(err).toLowerCase();
  return (
    lower.includes('api_key') ||
    lower.includes('api key') ||
    lower.includes('billing') ||
    lower.includes('free tier') ||
    lower.includes('quota') ||
    lower.includes('resource_exhausted') ||
    lower.includes('429') ||
    lower.includes('paid') ||
    lower.includes('permission_denied') ||
    lower.includes('403') ||
    lower.includes('not configured')
  );
}

function formatApiError(err: unknown): { status: number; message: string } {
  const clean = extractReadableError(err);
  const lower = clean.toLowerCase();
  if (lower.includes('api_key') || lower.includes('api key') || lower.includes('not configured')) {
    return {
      status: 400,
      message: 'Gemini API key is not configured on the server.',
    };
  }
  if (isBillingOrKeyError(err)) {
    return {
      status: 402,
      message:
        'This cloud AI feature requires an active Gemini API billing tier on the current Google Cloud project (the free tier is unavailable for this project).',
    };
  }
  return { status: 500, message: clean || 'Unexpected server error while calling Gemini API.' };
}

function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

interface CatalogEmbeddingEntry {
  kind: 'destination' | 'package';
  id: string;
  title: string;
  subtitle: string;
  summary: string;
  image: string;
  meta: string;
  destinationId: string;
  vector: number[];
}

let catalogEmbeddingsCache: CatalogEmbeddingEntry[] | null = null;
let catalogEmbeddingsPromise: Promise<CatalogEmbeddingEntry[]> | null = null;

async function ensureCatalogEmbeddings(): Promise<CatalogEmbeddingEntry[]> {
  if (catalogEmbeddingsCache) return catalogEmbeddingsCache;
  if (catalogEmbeddingsPromise) return catalogEmbeddingsPromise;

  catalogEmbeddingsPromise = (async () => {
    const rawItems = [
      ...DESTINATIONS.map((d) => ({
        kind: 'destination' as const,
        id: d.id,
        destinationId: d.id,
        title: d.name,
        subtitle: `${d.stateOrCountry} · ${d.region}`,
        summary: d.shortDescription,
        image: d.image,
        meta: `${d.suggestedDuration} · ${d.budgetTier} · ${d.bestTimeToVisit}`,
        text: [
          `Destination: ${d.name}, ${d.stateOrCountry} (${d.region}).`,
          `Theme: ${d.theme}. Categories: ${d.categories.join(', ')}.`,
          `Summary: ${d.shortDescription} ${d.geography}`,
          `Best season: ${d.bestTimeToVisit} (${d.seasonTags.join(', ')}).`,
          `Budget: ${d.budgetTier} (${d.approximateBudget}). Duration: ${d.suggestedDuration}.`,
          `Highlights: ${d.attractions.join(', ')}. Activities: ${d.thingsToDo.join(', ')}.`,
          `Local foods: ${d.localFoods.map((f) => `${f.name} (${f.diet})`).join(', ')}.`,
        ].join(' '),
      })),
      ...TRAVEL_PACKAGES.map((p) => ({
        kind: 'package' as const,
        id: p.id,
        destinationId: p.destinationId,
        title: p.title,
        subtitle: `${p.destinationName}, ${p.stateOrCountry} · Sample Package`,
        summary: p.shortIntro,
        image: p.image,
        meta: `${p.duration} · ${p.comfortTier} · ${p.priceDisplay}`,
        text: [
          `Travel Package: ${p.title} for ${p.destinationName}, ${p.stateOrCountry} (${p.region}).`,
          `Duration: ${p.duration}. Stay: ${p.stayLabel}. Meal plan: ${p.mealPlan}. Price: ${p.priceDisplay}.`,
          `Intro: ${p.shortIntro}`,
          `Highlights: ${p.attractions.join(', ')}.`,
        ].join(' '),
      })),
    ];

    const entries: CatalogEmbeddingEntry[] = [];
    // Batch embed to keep latency low
    const BATCH_SIZE = 10;
    for (let i = 0; i < rawItems.length; i += BATCH_SIZE) {
      const slice = rawItems.slice(i, i + BATCH_SIZE);
      const res = await getAi().models.embedContent({
        model: 'gemini-embedding-2',
        contents: slice.map((item) => item.text),
      });
      const vectors = res.embeddings ?? [];
      slice.forEach((item, idx) => {
        const values = vectors[idx]?.values ?? [];
        if (values.length > 0) {
          entries.push({
            kind: item.kind,
            id: item.id,
            destinationId: item.destinationId,
            title: item.title,
            subtitle: item.subtitle,
            summary: item.summary,
            image: item.image,
            meta: item.meta,
            vector: values,
          });
        }
      });
    }

    catalogEmbeddingsCache = entries;
    return entries;
  })();

  try {
    return await catalogEmbeddingsPromise;
  } catch (err) {
    catalogEmbeddingsPromise = null;
    throw err;
  }
}

function extractTextFromSummary(summary: unknown): string {
  if (typeof summary === 'string') return summary;
  if (Array.isArray(summary)) {
    return summary
      .map((part) => {
        if (typeof part === 'string') return part;
        if (part && typeof part === 'object' && 'text' in part && typeof (part as { text?: unknown }).text === 'string') {
          return (part as { text: string }).text;
        }
        return '';
      })
      .filter(Boolean)
      .join(' ');
  }
  if (summary && typeof summary === 'object' && 'text' in summary && typeof (summary as { text?: unknown }).text === 'string') {
    return (summary as { text: string }).text;
  }
  return '';
}

function parseInteractionResponse(interaction: Record<string, unknown>) {
  const status = typeof interaction.status === 'string' ? interaction.status : 'unknown';
  const rawSteps = Array.isArray(interaction.steps)
    ? (interaction.steps as Record<string, unknown>[])
    : [];
  const rawOutputs = Array.isArray(interaction.outputs)
    ? (interaction.outputs as Record<string, unknown>[])
    : [];

  const timeline: { type: string; text: string }[] = [];
  const modelOutputParts: string[] = [];

  for (const step of rawSteps) {
    const stepType = typeof step.type === 'string' ? step.type : 'step';
    if (stepType === 'thought') {
      const txt = extractTextFromSummary(step.summary ?? step.text);
      if (txt) timeline.push({ type: 'thought', text: txt });
    } else if (stepType === 'google_search_call') {
      const args = step.arguments as Record<string, unknown> | undefined;
      const queries = Array.isArray(args?.queries)
        ? (args.queries as unknown[]).map(String)
        : typeof args?.query === 'string'
          ? [args.query]
          : [];
      if (queries.length > 0) {
        timeline.push({ type: 'search', text: `Searched: ${queries.join(' · ')}` });
      }
    } else if (stepType === 'model_output') {
      const content = step.content ?? step.text;
      const txt = extractTextFromSummary(content);
      if (txt) modelOutputParts.push(txt);
    }
  }

  // Fallback to outputs array or output_text if steps had no model_output
  if (modelOutputParts.length === 0) {
    for (const out of rawOutputs) {
      if (out.type === 'text' && typeof out.text === 'string' && out.text.trim()) {
        modelOutputParts.push(out.text);
      }
    }
  }
  if (modelOutputParts.length === 0 && typeof interaction.output_text === 'string') {
    modelOutputParts.push(interaction.output_text);
  }

  const reportText = modelOutputParts.join('\n\n').trim();
  const errorText =
    interaction.error && typeof interaction.error === 'object' && 'message' in interaction.error
      ? String((interaction.error as { message: unknown }).message)
      : typeof interaction.error === 'string'
        ? interaction.error
        : null;

  return {
    id: typeof interaction.id === 'string' ? interaction.id : '',
    status,
    timeline: timeline.slice(-24),
    reportText,
    error: errorText,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  // 1. Health check
  app.get('/api/health', (_req, res) => {
    const keyConfigured = Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY',
    );
    res.json({ ok: true, keyConfigured });
  });

  // 1b. Direct attachment download for the MCA project documentation PDF
  app.get('/api/download-report-pdf', (_req, res) => {
    const filename = 'ROAMORA_Project_Documentation_With_Screenshots.pdf';
    const publicPath = path.resolve(__dirname, 'public', filename);
    const distPath = path.resolve(__dirname, 'dist', filename);
    const absPath = fs.existsSync(publicPath) ? publicPath : distPath;
    if (!fs.existsSync(absPath)) {
      res.status(404).json({ error: 'Project documentation PDF not found.' });
      return;
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(absPath);
  });

  // 2. Multi-turn Gemini Travel Concierge Chatbot (with automatic local catalogue fallback)
  app.post('/api/ai/chat', async (req, res) => {
    const { messages, model } = req.body as {
      messages?: { role: 'user' | 'model'; text: string }[];
      model?: string;
    };

    if (!Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: 'Provide at least one message.' });
      return;
    }

    const lastUserMessage =
      [...messages].reverse().find((m) => m && m.role === 'user' && typeof m.text === 'string')
        ?.text ?? '';

    try {
      getApiKey();

      const selectedModel =
        model && ALLOWED_CHAT_MODELS.has(model) ? model : 'gemini-4-hydrogen';

      const contents = messages
        .filter(
          (m) =>
            m &&
            (m.role === 'user' || m.role === 'model') &&
            typeof m.text === 'string' &&
            m.text.trim(),
        )
        .slice(-20)
        .map((m) => ({
          role: m.role,
          parts: [{ text: m.text.trim() }],
        }));

      const response = await getAi().models.generateContent({
        model: selectedModel,
        contents,
        config: {
          systemInstruction: ROAMORA_CONCIERGE_SYSTEM,
        },
      });

      res.json({
        model: selectedModel,
        source: 'gemini',
        text: response.text ?? 'I could not generate a response right now. Please try rephrasing.',
      });
    } catch (err) {
      if (isBillingOrKeyError(err)) {
        res.json({
          model: 'roamora-catalogue',
          source: 'catalogue',
          notice: CATALOGUE_FALLBACK_NOTICE,
          text: answerConciergeQuery(lastUserMessage),
        });
        return;
      }
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 2b. Smart AI Itinerary Suggestion (with automatic local catalogue engine fallback)
  app.post('/api/ai/itinerary-suggest', async (req, res) => {
    const body = req.body as Partial<SmartItineraryRequest>;
    const normalizedReq: SmartItineraryRequest = {
      destinations: Array.isArray(body.destinations) && body.destinations.length > 0
        ? body.destinations.map(String).slice(0, 6)
        : ['Coorg'],
      dayCount: Math.min(12, Math.max(2, Number(body.dayCount) || 4)),
      travellerType: typeof body.travellerType === 'string' ? body.travellerType : 'Couple',
      transportModes: Array.isArray(body.transportModes) ? body.transportModes.map(String) : [],
      interests: Array.isArray(body.interests) ? body.interests.map(String) : [],
      accommodation: typeof body.accommodation === 'string' ? body.accommodation : 'Standard comfort',
      mealPlan: typeof body.mealPlan === 'string' ? body.mealPlan : 'Breakfast only',
      foodPreferences: Array.isArray(body.foodPreferences) ? body.foodPreferences.map(String) : [],
      budget: typeof body.budget === 'string' ? body.budget : 'Moderate',
      startingLocation: typeof body.startingLocation === 'string' ? body.startingLocation : '',
    };

    const localFallback = buildSmartItinerary(normalizedReq);

    try {
      getApiKey();
      const prompt = `Create a practical, honest ${normalizedReq.dayCount}-day itinerary JSON for a ROAMORA traveller:
- Destinations: ${normalizedReq.destinations.join(', ')}
- Starting point: ${normalizedReq.startingLocation || 'Nearest gateway'}
- Traveller type: ${normalizedReq.travellerType}
- Transport modes: ${normalizedReq.transportModes.join(', ') || 'Flexible'}
- Interests: ${normalizedReq.interests.join(', ') || 'Nature, local culture'}
- Stay preference: ${normalizedReq.accommodation} (never invent commercial hotel names)
- Meal plan: ${normalizedReq.mealPlan} | Diet: ${normalizedReq.foodPreferences.join(', ') || 'Flexible'}
- Budget tier: ${normalizedReq.budget}

Return strict JSON matching:
{
  "days": [{ "dayNumber": 1, "location": "string", "title": "string", "activities": ["string"], "travelSegment": "string", "staySuggestion": "string", "mealSuggestion": "string", "estimatedNote": "string" }],
  "highlights": ["string"],
  "packingTips": ["string"],
  "readinessNotes": ["string"]
}`;

      const response = await getAi().models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction: ROAMORA_CONCIERGE_SYSTEM,
          responseMimeType: 'application/json',
        },
      });

      const parsed = JSON.parse(response.text || '{}') as Partial<typeof localFallback>;
      if (Array.isArray(parsed.days) && parsed.days.length > 0) {
        const stampedDays = parsed.days.map((d, idx) => ({
          id: `gemini-day-${Date.now()}-${idx}`,
          dayNumber: idx + 1,
          location: d.location || normalizedReq.destinations[0],
          title: d.title || `Day ${idx + 1}`,
          activities: Array.isArray(d.activities) && d.activities.length > 0 ? d.activities.map(String) : ['Flexible local exploration'],
          travelSegment: d.travelSegment || 'Local transfer',
          staySuggestion: d.staySuggestion || `${normalizedReq.accommodation} concept`,
          mealSuggestion: d.mealSuggestion || normalizedReq.mealPlan,
          estimatedNote: d.estimatedNote || 'Illustrative suggestion — confirm on enquiry',
        }));
        res.json({
          source: 'gemini',
          days: stampedDays,
          highlights: Array.isArray(parsed.highlights) ? parsed.highlights : localFallback.highlights,
          packingTips: Array.isArray(parsed.packingTips) ? parsed.packingTips : localFallback.packingTips,
          readinessNotes: Array.isArray(parsed.readinessNotes) ? parsed.readinessNotes : localFallback.readinessNotes,
        });
        return;
      }

      res.json({
        source: 'catalogue',
        notice: CATALOGUE_FALLBACK_NOTICE,
        ...localFallback,
      });
    } catch {
      res.json({
        source: 'catalogue',
        notice: CATALOGUE_FALLBACK_NOTICE,
        ...localFallback,
      });
    }
  });

  // 2c. Backend Demonstration Coupon Validation
  app.post('/api/coupons/validate', (req, res) => {
    const { code, packageId } = req.body as { code?: string; packageId?: string };
    const cleanCode = typeof code === 'string' ? code.trim().toUpperCase() : '';
    if (!cleanCode) {
      res.status(400).json({ valid: false, reason: 'Please enter a demonstration coupon code.' });
      return;
    }

    const pkg = TRAVEL_PACKAGES.find((p) => p.id === packageId);
    if (!pkg) {
      res.status(400).json({ valid: false, reason: 'Please select a valid sample package.' });
      return;
    }

    if (pkg.indicativePriceInr === null) {
      res.json({
        valid: false,
        reason: `${pkg.title} uses enquiry-based pricing. Demonstration coupons apply only to packages with illustrative INR prices.`,
      });
      return;
    }

    const coupon = DEMO_COUPONS.find((c) => c.code === cleanCode);
    if (!coupon || !coupon.active) {
      res.json({
        valid: false,
        reason: `Coupon "${cleanCode}" is not recognised. Try DEMO10, SAMPLE1500, or SOLODEMO (or EXPIREDTEST to test expiry rejection).`,
      });
      return;
    }

    const todayIso = new Date().toISOString().slice(0, 10);
    if (coupon.expiresAt < todayIso) {
      res.json({
        valid: false,
        reason: `Coupon "${coupon.code}" expired on ${coupon.expiresAt} and can no longer be applied.`,
      });
      return;
    }

    if (pkg.indicativePriceInr < coupon.minAmountInr) {
      res.json({
        valid: false,
        reason: `Coupon "${coupon.code}" requires a minimum illustrative package price of ₹${coupon.minAmountInr.toLocaleString('en-IN')}.`,
      });
      return;
    }

    const discountAmount =
      coupon.discountType === 'percent'
        ? Math.round((pkg.indicativePriceInr * coupon.value) / 100)
        : Math.min(pkg.indicativePriceInr, coupon.value);

    const revisedPriceInr = Math.max(0, pkg.indicativePriceInr - discountAmount);

    res.json({
      valid: true,
      code: coupon.code,
      label: coupon.label,
      discountType: coupon.discountType,
      discountValue: coupon.value,
      originalPriceInr: pkg.indicativePriceInr,
      discountAmountInr: discountAmount,
      revisedPriceInr,
      note: 'Academic demonstration calculation only — not a live commercial discount or quote.',
    });
  });

  // 3. Google Search Grounding (web weather, permits, festivals, travel advisories)
  app.post('/api/ai/grounding/search', async (req, res) => {
    try {
      getApiKey();
      const { query } = req.body as { query?: string };
      if (!query || typeof query !== 'string' || !query.trim()) {
        res.status(400).json({ error: 'Enter a travel question to search.' });
        return;
      }

      const response = await getAi().models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: query.trim(),
        config: {
          systemInstruction:
            'You are ROAMORA Live Travel Intelligence. Answer using live web search results with practical, concise guidance on weather, permits, festival dates, transport, or visa notes.',
          tools: [{ googleSearch: {} }],
        },
      });

      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const seen = new Set<string>();
      const sources: { title: string; uri: string }[] = [];

      for (const chunk of chunks) {
        const web = chunk.web;
        if (web?.uri && !seen.has(web.uri)) {
          seen.add(web.uri);
          sources.push({
            title: web.title || web.uri,
            uri: web.uri,
          });
        }
      }

      res.json({
        text: response.text ?? '',
        sources,
      });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 4. Google Maps Grounding (separate from googleSearch — never combined)
  app.post('/api/ai/grounding/maps', async (req, res) => {
    try {
      getApiKey();
      const { query, latLng } = req.body as {
        query?: string;
        latLng?: { latitude: number; longitude: number } | null;
      };
      if (!query || typeof query !== 'string' || !query.trim()) {
        res.status(400).json({ error: 'Enter a place, attraction, or dining query.' });
        return;
      }

      const config: Record<string, unknown> = {
        systemInstruction:
          'You are ROAMORA Place Explorer. Recommend real attractions, viewpoints, cafes, or transit hubs concisely using Google Maps grounding data.',
        tools: [{ googleMaps: {} }],
      };

      if (
        latLng &&
        typeof latLng.latitude === 'number' &&
        typeof latLng.longitude === 'number' &&
        Number.isFinite(latLng.latitude) &&
        Number.isFinite(latLng.longitude)
      ) {
        config.toolConfig = {
          retrievalConfig: {
            latLng: {
              latitude: latLng.latitude,
              longitude: latLng.longitude,
            },
          },
        };
      }

      const response = await getAi().models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: query.trim(),
        config,
      });

      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const seenPlaces = new Set<string>();
      const places: { title: string; uri: string; placeId?: string }[] = [];
      const reviews: { text: string; uri: string; title?: string }[] = [];

      for (const chunk of chunks) {
        const maps = (chunk as { maps?: Record<string, unknown> }).maps;
        if (!maps) continue;
        const uri = typeof maps.uri === 'string' ? maps.uri : '';
        const title = typeof maps.title === 'string' ? maps.title : 'View on Google Maps';
        const placeId = typeof maps.placeId === 'string' ? maps.placeId : undefined;
        if (uri && !seenPlaces.has(uri)) {
          seenPlaces.add(uri);
          places.push({ title, uri, placeId });
        }
        const answerSources = maps.placeAnswerSources as
          | { reviewSnippets?: { content?: string; googleMapsUri?: string; title?: string }[] }
          | undefined;
        if (Array.isArray(answerSources?.reviewSnippets)) {
          for (const snippet of answerSources.reviewSnippets) {
            if (snippet.googleMapsUri && snippet.content) {
              reviews.push({
                text: snippet.content,
                uri: snippet.googleMapsUri,
                title: snippet.title || title,
              });
            }
          }
        }
      }

      res.json({
        text: response.text ?? '',
        places,
        reviews: reviews.slice(0, 6),
      });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 5. Smart Search & Multimodal Match (gemini-embedding-2)
  app.post('/api/ai/smart-search', async (req, res) => {
    try {
      getApiKey();
      const { query, imageBase64, imageMimeType, filterKind } = req.body as {
        query?: string;
        imageBase64?: string;
        imageMimeType?: string;
        filterKind?: 'all' | 'destination' | 'package';
      };

      const trimmedQuery = typeof query === 'string' ? query.trim() : '';
      const hasImage = Boolean(imageBase64 && imageMimeType);

      if (!trimmedQuery && !hasImage) {
        res.status(400).json({ error: 'Provide a search description or upload a reference photo.' });
        return;
      }

      const parts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [];
      if (trimmedQuery) {
        parts.push({ text: trimmedQuery });
      }
      if (hasImage && imageBase64 && imageMimeType) {
        parts.push({
          inlineData: {
            mimeType: imageMimeType,
            data: imageBase64,
          },
        });
      }

      const [catalog, queryRes] = await Promise.all([
        ensureCatalogEmbeddings(),
        getAi().models.embedContent({
          model: 'gemini-embedding-2',
          contents: [{ role: 'user', parts }],
        }),
      ]);

      const queryVector = queryRes.embeddings?.[0]?.values ?? [];
      if (queryVector.length === 0) {
        res.status(500).json({ error: 'Failed to generate query embedding.' });
        return;
      }

      const filtered =
        filterKind === 'destination' || filterKind === 'package'
          ? catalog.filter((item) => item.kind === filterKind)
          : catalog;

      const ranked = filtered
        .map((item) => ({
          kind: item.kind,
          id: item.id,
          destinationId: item.destinationId,
          title: item.title,
          subtitle: item.subtitle,
          summary: item.summary,
          image: item.image,
          meta: item.meta,
          score: Number(cosineSimilarity(queryVector, item.vector).toFixed(4)),
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 8);

      res.json({ results: ranked, source: 'gemini' });
    } catch (err) {
      const { query, filterKind } = req.body as {
        query?: string;
        filterKind?: 'all' | 'destination' | 'package';
      };
      if (isBillingOrKeyError(err) && typeof query === 'string' && query.trim()) {
        res.json({
          results: localCatalogueSearch(query.trim(), filterKind),
          source: 'catalogue',
          notice: CATALOGUE_FALLBACK_NOTICE,
        });
        return;
      }
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 6. Deep Research Agent (Interactions API: deep-research-preview-04-2026)
  app.post('/api/ai/research', async (req, res) => {
    try {
      getApiKey();
      const { prompt } = req.body as { prompt?: string };
      if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        res.status(400).json({ error: 'Enter a travel research topic.' });
        return;
      }

      const interaction = await (
        getAi() as unknown as {
          interactions: {
            create: (params: Record<string, unknown>) => Promise<Record<string, unknown>>;
          };
        }
      ).interactions.create({
        input: `Conduct a thorough, practical travel research brief for a ROAMORA traveller on: ${prompt.trim()}. Include seasonal weather patterns, permit/visa considerations, transit routes, local culinary highlights, responsible tourism notes, and cited sources.`,
        agent: 'deep-research-preview-04-2026',
        background: true,
        agent_config: {
          type: 'deep-research',
          thinking_summaries: 'auto',
        },
      });

      res.json(parseInteractionResponse(interaction));
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.get('/api/ai/research/:id', async (req, res) => {
    try {
      getApiKey();
      const id = req.params.id?.trim();
      if (!id) {
        res.status(400).json({ error: 'Missing interaction ID.' });
        return;
      }

      const interaction = await (
        getAi() as unknown as {
          interactions: {
            get: (interactionId: string) => Promise<Record<string, unknown>>;
          };
        }
      ).interactions.get(id);

      res.json(parseInteractionResponse(interaction));
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 7. Image-to-Video Animation (Interactions API: gemini-omni-1.2-flash)
  app.post('/api/ai/video', async (req, res) => {
    try {
      getApiKey();
      const { prompt, aspectRatio, imageBase64, imageMimeType, presetKey } = req.body as {
        prompt?: string;
        aspectRatio?: '16:9' | '9:16';
        imageBase64?: string;
        imageMimeType?: string;
        presetKey?: string;
      };

      const ratio = aspectRatio === '9:16' ? '9:16' : '16:9';
      const motionPrompt =
        typeof prompt === 'string' && prompt.trim()
          ? prompt.trim()
          : 'Gentle cinematic drone glide forward with drifting morning mist and subtle swaying foliage.';

      let data = imageBase64;
      let mimeType = imageMimeType || 'image/jpeg';

      if (!data && presetKey && ALLOWED_PRESET_IMAGES[presetKey]) {
        const relPath = ALLOWED_PRESET_IMAGES[presetKey].replace(/^\//, '');
        const primaryPath = path.resolve(__dirname, relPath);
        const distPath = path.resolve(__dirname, 'dist', relPath);
        const absPath = fs.existsSync(primaryPath) ? primaryPath : distPath;
        if (!fs.existsSync(absPath)) {
          res.status(404).json({ error: 'Selected preset photograph could not be found.' });
          return;
        }
        data = fs.readFileSync(absPath).toString('base64');
        mimeType = 'image/jpeg';
      }

      if (!data) {
        res.status(400).json({ error: 'Upload a travel photograph or pick a ROAMORA preset.' });
        return;
      }

      const interaction = await (
        getAi() as unknown as {
          interactions: {
            create: (
              params: Record<string, unknown>,
              options?: { timeout?: number },
            ) => Promise<Record<string, unknown>>;
          };
        }
      ).interactions.create(
        {
          model: 'gemini-omni-1.2-flash',
          input: [
            { type: 'image', mime_type: mimeType, data },
            { type: 'text', text: motionPrompt },
          ],
          background: false,
          store: false,
          stream: false,
          response_format: {
            type: 'video',
            aspect_ratio: ratio,
          },
        },
        { timeout: 300000 },
      );

      const outputs = Array.isArray(interaction.outputs)
        ? (interaction.outputs as Record<string, unknown>[])
        : [];
      const videoOutput = outputs.find(
        (o) =>
          o.type === 'video' ||
          (typeof o.mime_type === 'string' && o.mime_type.startsWith('video/')),
      );

      if (!videoOutput || typeof videoOutput.data !== 'string') {
        res.status(502).json({
          error: 'No video payload was returned by the model. Please try a different prompt.',
        });
        return;
      }

      res.json({
        mimeType:
          typeof videoOutput.mime_type === 'string' ? videoOutput.mime_type : 'video/mp4',
        data: videoOutput.data,
      });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Frontend serving (Vite dev middleware or built dist/)
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = http.createServer(app);

  // 8. Live Translation WebSocket Bridge (gemini-4-live-translate)
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
    if (url.pathname === '/api/ws/translate') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  wss.on('connection', async (ws: WebSocket, request) => {
    const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
    const targetLanguage = (url.searchParams.get('targetLang') || 'Hindi').slice(0, 60);
    const voiceName = (url.searchParams.get('voice') || '').slice(0, 40);

    let session: {
      sendRealtimeInput: (input: Record<string, unknown>) => void;
      close: () => void;
    } | null = null;

    const sendJson = (payload: Record<string, unknown>) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(payload));
      }
    };

    try {
      getApiKey();

      const config: Record<string, unknown> = {
        responseModalities: [Modality.AUDIO],
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        translationConfig: {
          targetLanguage,
        },
      };

      if (voiceName && voiceName !== 'mirror') {
        config.speechConfig = {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        };
      }

      session = (await (
        getLiveAi().live as unknown as {
          connect: (params: Record<string, unknown>) => Promise<{
            sendRealtimeInput: (input: Record<string, unknown>) => void;
            close: () => void;
          }>;
        }
      ).connect({
        model: 'gemini-4-live-translate',
        config,
        callbacks: {
          onopen: () => {
            sendJson({ type: 'ready', targetLanguage });
          },
          onmessage: (message: Record<string, unknown>) => {
            const serverContent = message.serverContent as Record<string, unknown> | undefined;
            if (!serverContent) return;

            const inTrans = serverContent.inputTranscription as { text?: string } | undefined;
            if (inTrans?.text) {
              sendJson({ type: 'inputTranscript', text: inTrans.text });
            }

            const outTrans = serverContent.outputTranscription as { text?: string } | undefined;
            if (outTrans?.text) {
              sendJson({ type: 'outputTranscript', text: outTrans.text });
            }

            const modelTurn = serverContent.modelTurn as
              | { parts?: Array<{ inlineData?: { data?: string; mimeType?: string } }> }
              | undefined;
            if (Array.isArray(modelTurn?.parts)) {
              for (const part of modelTurn.parts) {
                if (part.inlineData?.data) {
                  sendJson({
                    type: 'audio',
                    data: part.inlineData.data,
                    mimeType: part.inlineData.mimeType || 'audio/pcm;rate=24000',
                  });
                }
              }
            }

            if (serverContent.turnComplete) {
              sendJson({ type: 'turnComplete' });
            }
          },
          onerror: (err: unknown) => {
            const msg = err instanceof Error ? err.message : 'Live translation session error.';
            sendJson({ type: 'error', message: msg });
          },
          onclose: () => {
            sendJson({ type: 'closed' });
            if (ws.readyState === WebSocket.OPEN) {
              ws.close();
            }
          },
        },
      })) as {
        sendRealtimeInput: (input: Record<string, unknown>) => void;
        close: () => void;
      };
    } catch (err) {
      const formatted = formatApiError(err);
      sendJson({ type: 'error', message: formatted.message });
      ws.close();
      return;
    }

    ws.on('message', (raw) => {
      if (!session) return;
      try {
        const parsed = JSON.parse(raw.toString()) as { type?: string; data?: string };
        if (parsed.type === 'audio' && typeof parsed.data === 'string') {
          session.sendRealtimeInput({
            audio: {
              data: parsed.data,
              mimeType: 'audio/pcm;rate=16000',
            },
          });
        }
      } catch {
        // Ignore malformed client frames
      }
    });

    ws.on('close', () => {
      try {
        session?.close();
      } catch {
        // Ignore close errors
      }
      session = null;
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`ROAMORA server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ROAMORA server:', err);
  process.exit(1);
});
