import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Simple in-memory caches for Earth observation proxies
const nasaCache = new Map<string, { timestamp: number; payload: unknown }>();
const soilCache = new Map<string, { timestamp: number; payload: unknown }>();
const CACHE_TTL_MS = 1000 * 60 * 30; // 30 minutes

const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'seedsphere-api',
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

// NASA POWER Climatology Proxy (real open-source Earth observation endpoint)
app.get('/api/climate/nasa-power', async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);

  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    res.status(400).json({ error: 'Valid lat and lng query parameters are required.' });
    return;
  }

  const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const cached = nasaCache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    res.json(cached.payload);
    return;
  }

  try {
    const url = `https://power.larc.nasa.gov/api/temporal/climatology/point?parameters=T2M,PRECTOTCORR,RH2M&community=AG&longitude=${lng.toFixed(4)}&latitude=${lat.toFixed(4)}&format=JSON`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

    if (!response.ok) {
      res.status(502).json({
        error: `NASA POWER API returned HTTP ${response.status}`,
        source: 'NASA POWER Climatology v2',
      });
      return;
    }

    const raw = (await response.json()) as {
      properties?: {
        parameter?: {
          T2M?: Record<string, number>;
          PRECTOTCORR?: Record<string, number>;
          RH2M?: Record<string, number>;
        };
      };
    };

    const params = raw?.properties?.parameter;
    if (!params?.T2M || !params?.PRECTOTCORR) {
      res.status(502).json({ error: 'Unexpected NASA POWER response payload.' });
      return;
    }

    const monthKeys = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const daysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    const monthly = monthKeys.map((mk, idx) => {
      const mmPerDay = params.PRECTOTCORR?.[mk] ?? 0;
      const tempC = params.T2M?.[mk] ?? 0;
      const rh = params.RH2M?.[mk] ?? 0;
      return {
        month: mk.charAt(0) + mk.slice(1).toLowerCase(),
        rainfallMm: Math.max(0, Math.round(mmPerDay * daysInMonth[idx])),
        tempC: Number(tempC.toFixed(1)),
        humidityPct: Math.round(rh),
      };
    });

    const payload = {
      source: 'NASA POWER Agroclimatology API (LaRC)',
      resolution: '0.5° × 0.625° grid',
      period: 'Climatology Baseline',
      coordinates: { lat, lng },
      annualRainfallMm: monthly.reduce((acc, m) => acc + m.rainfallMm, 0),
      annualMeanTempC: Number((monthly.reduce((acc, m) => acc + m.tempC, 0) / 12).toFixed(1)),
      monthly,
      retrievedAt: new Date().toISOString(),
    };

    nasaCache.set(key, { timestamp: Date.now(), payload });
    res.json(payload);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Network error reaching NASA POWER';
    res.status(504).json({ error: message, source: 'NASA POWER Agroclimatology API' });
  }
});

// NASA POWER Multi-State India Telemetry Grid (cached 60 minutes)
const INDIA_NASA_GRID_STATIONS: Array<{ id: string; name: string; lat: number; lng: number }> = [
  { id: 'andhra-pradesh', name: 'Andhra Pradesh', lat: 16.51, lng: 80.65 },
  { id: 'telangana', name: 'Telangana', lat: 17.38, lng: 78.49 },
  { id: 'tamil-nadu', name: 'Tamil Nadu', lat: 11.12, lng: 78.66 },
  { id: 'kerala', name: 'Kerala', lat: 10.85, lng: 76.27 },
  { id: 'karnataka', name: 'Karnataka', lat: 15.32, lng: 75.71 },
  { id: 'maharashtra', name: 'Maharashtra', lat: 19.75, lng: 75.71 },
  { id: 'odisha', name: 'Odisha', lat: 20.95, lng: 85.10 },
  { id: 'west-bengal', name: 'West Bengal', lat: 22.99, lng: 87.85 },
  { id: 'rajasthan', name: 'Rajasthan', lat: 27.02, lng: 74.22 },
  { id: 'gujarat', name: 'Gujarat', lat: 22.26, lng: 71.19 },
  { id: 'madhya-pradesh', name: 'Madhya Pradesh', lat: 22.97, lng: 78.66 },
  { id: 'uttar-pradesh', name: 'Uttar Pradesh', lat: 26.85, lng: 80.95 },
  { id: 'punjab', name: 'Punjab', lat: 31.15, lng: 75.34 },
  { id: 'assam', name: 'Assam', lat: 26.20, lng: 92.94 },
];

let indiaGridCache: { timestamp: number; payload: unknown } | null = null;
const INDIA_GRID_CACHE_TTL_MS = 1000 * 60 * 60;

app.get('/api/nasa/india-telemetry', async (_req, res) => {
  if (indiaGridCache && Date.now() - indiaGridCache.timestamp < INDIA_GRID_CACHE_TTL_MS) {
    res.json(indiaGridCache.payload);
    return;
  }

  try {
    const daysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    const monthKeys = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

    const settled = await Promise.allSettled(
      INDIA_NASA_GRID_STATIONS.map(async (st) => {
        const url = `https://power.larc.nasa.gov/api/temporal/climatology/point?parameters=T2M,PRECTOTCORR,RH2M,ALLSKY_SFC_SW_DWN,GWETROOT&community=AG&longitude=${st.lng}&latitude=${st.lat}&format=JSON`;
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 7500);
        const resp = await fetch(url, { signal: controller.signal });
        clearTimeout(timeout);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const json = (await resp.json()) as {
          properties?: {
            parameter?: Record<string, Record<string, number>>;
          };
        };
        const p = json.properties?.parameter;
        if (!p?.T2M || !p?.PRECTOTCORR) throw new Error('Invalid NASA payload');

        const annualRainfallMm = Math.round(
          monthKeys.reduce((acc, mk, idx) => acc + Math.max(0, p.PRECTOTCORR[mk] ?? 0) * daysInMonth[idx], 0)
        );
        const meanTempC = Number((p.T2M.ANN ?? 27).toFixed(1));
        const humidityPct = Math.round(p.RH2M?.ANN ?? 65);
        const solarMjM2Day = Number((p.ALLSKY_SFC_SW_DWN?.ANN ?? 18).toFixed(1));
        const rootZoneWetness = Number((p.GWETROOT?.ANN ?? 0.55).toFixed(2));

        return {
          stateId: st.id,
          name: st.name,
          lat: st.lat,
          lng: st.lng,
          annualRainfallMm,
          meanTempC,
          humidityPct,
          solarMjM2Day,
          rootZoneWetness,
        };
      })
    );

    const stations: Record<
      string,
      {
        stateId: string;
        name: string;
        lat: number;
        lng: number;
        annualRainfallMm: number;
        meanTempC: number;
        humidityPct: number;
        solarMjM2Day: number;
        rootZoneWetness: number;
      }
    > = {};

    for (const item of settled) {
      if (item.status === 'fulfilled') {
        stations[item.value.stateId] = item.value;
      }
    }

    if (Object.keys(stations).length === 0) {
      res.status(502).json({
        error: 'Unable to fetch NASA POWER India station grid at this time.',
        source: 'NASA POWER Climatology v2',
      });
      return;
    }

    const payload = {
      source: 'NASA POWER Agroclimatology API (LaRC)',
      layers: ['PRECTOTCORR', 'T2M', 'RH2M', 'ALLSKY_SFC_SW_DWN', 'GWETROOT'],
      stationCount: Object.keys(stations).length,
      stations,
      retrievedAt: new Date().toISOString(),
    };

    indiaGridCache = { timestamp: Date.now(), payload };
    res.json(payload);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load NASA India grid';
    res.status(504).json({ error: message, source: 'NASA POWER Agroclimatology API' });
  }
});

// ISRIC SoilGrids v2.0 Proxy
app.get('/api/soil/soilgrids', async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    res.status(400).json({ error: 'Valid lat and lng query parameters are required.' });
    return;
  }

  const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const cached = soilCache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    res.json(cached.payload);
    return;
  }

  try {
    const url = `https://rest.isric.org/soilgrids/v2.0/properties/query?lon=${lng.toFixed(4)}&lat=${lat.toFixed(4)}&property=phh2o&property=soc&property=nitrogen&property=clay&property=sand&depth=0-5cm&depth=5-15cm&value=mean`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8500);
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

    if (!response.ok) {
      res.status(502).json({
        error: `ISRIC SoilGrids returned HTTP ${response.status}`,
        source: 'ISRIC SoilGrids v2.0',
      });
      return;
    }

    const data = (await response.json()) as {
      properties?: {
        layers?: Array<{
          name: string;
          unit_measure?: { mapped_units?: string; d_factor?: number };
          depths?: Array<{ label: string; values?: { mean?: number | null } }>;
        }>;
      };
    };

    const layers = data?.properties?.layers ?? [];
    const readMean = (name: string, divisor = 1) => {
      const layer = layers.find((l) => l.name === name);
      const val = layer?.depths?.[0]?.values?.mean;
      return typeof val === 'number' ? Number((val / divisor).toFixed(2)) : null;
    };

    const payload = {
      source: 'ISRIC SoilGrids v2.0 (250m global soil grid)',
      depth: '0–5 cm',
      coordinates: { lat, lng },
      ph: readMean('phh2o', 10),
      organicCarbonGKg: readMean('soc', 10),
      nitrogenCGKg: readMean('nitrogen', 100),
      clayPct: readMean('clay', 10),
      sandPct: readMean('sand', 10),
      retrievedAt: new Date().toISOString(),
    };

    soilCache.set(key, { timestamp: Date.now(), payload });
    res.json(payload);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'SoilGrids request timed out';
    res.status(504).json({ error: message, source: 'ISRIC SoilGrids v2.0' });
  }
});

// Reverse Geocoding Proxy via Nominatim
app.get('/api/geo/reverse', async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    res.status(400).json({ error: 'Valid lat and lng query parameters are required.' });
    return;
  }

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=10&addressdetails=1`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'SeedSphere-Agricultural-Biodiversity-Platform/1.0',
        Accept: 'application/json',
      },
    });
    clearTimeout(timeout);

    if (!response.ok) {
      res.status(502).json({ error: `Geocoder HTTP ${response.status}` });
      return;
    }

    const json = (await response.json()) as {
      address?: {
        state?: string;
        state_district?: string;
        county?: string;
        city?: string;
        town?: string;
        village?: string;
        country?: string;
      };
      display_name?: string;
    };

    res.json({
      state: json.address?.state ?? null,
      district: json.address?.state_district ?? json.address?.county ?? json.address?.city ?? json.address?.town ?? null,
      locality: json.address?.city ?? json.address?.town ?? json.address?.village ?? null,
      country: json.address?.country ?? null,
      displayName: json.display_name ?? null,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Reverse geocoding failed';
    res.status(504).json({ error: message });
  }
});

// Sia AI Agricultural Assistant (Gemini 4 Hydrogen + Structured Multi-Turn RAG)
app.post('/api/sia/chat', async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      errorCode: 'API_KEY_MISSING',
      error: 'GEMINI_API_KEY is not configured in server secrets. Please set GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const {
    message,
    language = 'en',
    history = [],
    ragContext = '',
    activeLocation = '',
  } = (req.body ?? {}) as {
    message?: string;
    language?: string;
    history?: Array<{ role: 'user' | 'assistant'; text: string }>;
    ragContext?: string;
    activeLocation?: string;
  };

  if (!message || typeof message !== 'string' || !message.trim()) {
    res.status(400).json({ error: 'Message text is required.' });
    return;
  }

  const languageMap: Record<string, string> = {
    en: 'English',
    te: 'Telugu (తెలుగు)',
    hi: 'Hindi (हिन्दी)',
    ta: 'Tamil (தமிழ்)',
  };

  const targetLang = languageMap[language] ?? 'English';

  const systemInstruction = [
    'You are Sia, the SeedSphere AI Agricultural Biodiversity Assistant for India.',
    `Respond clearly in ${targetLang}.`,
    'STRICT SCIENTIFIC GROUNDING RULES:',
    '1. Base all specific variety names, tolerances, rainfall figures, soil measurements, marketplace stock, and citations strictly on the VERIFIED RETRIEVED CONTEXT provided below.',
    '2. Explicitly separate verified documented facts from model estimates or general agronomic principles.',
    '3. If specific variety-level experimental data (such as salinity ECe, flood survival days, or local trial yields) is NOT present in the retrieved context, explicitly state that it is unverified or unavailable in the current SeedSphere database rather than inventing figures.',
    '4. Keep answers concise, well-structured (short bullet points), farmer- and researcher-friendly, with clear units (mm, °C, dS/m, pH, ₹/kg).',
    activeLocation ? `Active user exploration region: ${activeLocation}` : '',
    '',
    'VERIFIED RETRIEVED CONTEXT:',
    ragContext || 'No matching seed or regional records were retrieved for this query.',
  ]
    .filter(Boolean)
    .join('\n');

  const sanitizedHistory = history
    .filter((turn) => turn && typeof turn.text === 'string' && turn.text.trim())
    .slice(-8)
    .map((turn) => ({
      role: turn.role === 'user' ? ('user' as const) : ('model' as const),
      parts: [{ text: turn.text.trim() }],
    }));

  const contents = [
    ...sanitizedHistory,
    { role: 'user' as const, parts: [{ text: message.trim() }] },
  ];

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const callGemini = () =>
    ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents,
      config: {
        systemInstruction,
        temperature: 0.35,
      },
    });

  try {
    let response;
    try {
      response = await callGemini();
    } catch (firstErr: unknown) {
      const firstMsg = firstErr instanceof Error ? firstErr.message : '';
      if (firstMsg.includes('429') || firstMsg.includes('503') || firstMsg.includes('UNAVAILABLE')) {
        await new Promise((r) => setTimeout(r, 650));
        response = await callGemini();
      } else {
        throw firstErr;
      }
    }

    const reply = response.text?.trim();
    if (!reply) {
      res.status(502).json({
        errorCode: 'EMPTY_RESPONSE',
        error: 'Empty response received from Gemini API.',
      });
      return;
    }

    res.json({
      reply,
      model: 'gemini-4-hydrogen',
      language: targetLang,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown Gemini API error';
    const isPermissionOrBilling =
      msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('billing') || msg.includes('free tier');
    const isQuota = msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
    const status = isPermissionOrBilling ? 403 : isQuota ? 429 : 502;
    const errorCode = isPermissionOrBilling
      ? 'BILLING_OR_KEY_REQUIRED'
      : isQuota
        ? 'QUOTA_EXCEEDED'
        : 'UPSTREAM_ERROR';

    res.status(status).json({
      errorCode,
      error: isPermissionOrBilling
        ? 'Gemini API access requires a billing-enabled project or updated GEMINI_API_KEY in Settings > Secrets (403 PERMISSION_DENIED).'
        : `Unable to reach Sia AI (${msg}). Please verify GEMINI_API_KEY in Settings > Secrets.`,
    });
  }
});

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SeedSphere server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SeedSphere server:', err);
  process.exit(1);
});
