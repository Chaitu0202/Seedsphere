export type ScreenId =
  | 'home'
  | 'explore'
  | 'regional-profile'
  | 'varieties'
  | 'seed-profile'
  | 'comparison'
  | 'climate'
  | 'soil'
  | 'recommendations'
  | 'simulation-3d'
  | 'satellite'
  | 'knowledge-graph'
  | 'directory'
  | 'research'
  | 'more'
  | 'personalized-region'
  | 'marketplace';

export type CropCategory =
  | 'Rice'
  | 'Millets'
  | 'Pulses'
  | 'Oilseeds'
  | 'Wheat'
  | 'Cereals'
  | 'Vegetables'
  | 'Others';

export type SoilType =
  | 'Alluvial Soil'
  | 'Black Soil'
  | 'Red Soil'
  | 'Laterite Soil'
  | 'Sandy Soil'
  | 'Clay Soil'
  | 'Loamy Soil';

export type StressToleranceStatus = 'Verified High' | 'Verified Moderate' | 'Low' | 'Unknown';

export type EvidenceConfidence = 'High' | 'Moderate' | 'Preliminary';

export type SiaLanguage = 'en' | 'te' | 'hi' | 'ta';

export interface MonthlyClimatePoint {
  month: string;
  rainfallMm: number;
  tempC: number;
  humidityPct: number;
  historicalAvgMm: number;
}

export interface DistrictData {
  id: string;
  name: string;
  stateId: string;
  coordinates: [number, number]; // [lng, lat]
  soilType: SoilType;
  avgRainfallMm: number;
  avgTempC: number;
  stressIndicators: string[];
  documentedVarietyIds: string[];
  soilMetrics: {
    ph: number | null;
    organicCarbonPct: number | null;
    nitrogenKgHa: number | null;
    phosphorusKgHa: number | null;
    potassiumKgHa: number | null;
    texture: string;
    salinityDsM: number | null;
    datasetDate: string;
    source: string;
  };
}

export interface RegionData {
  id: string;
  name: string;
  code: string;
  agroClimaticZone: string;
  center: [number, number]; // [lng, lat]
  zoom: number;
  avgRainfallMm: number;
  rainfallPeriod: string;
  avgTempC: number;
  tempPeriod: string;
  majorSoilType: SoilType;
  secondarySoils: SoilType[];
  majorCrops: CropCategory[];
  summary: string;
  imageUrl: string;
  climateRisks: {
    drought: 'High' | 'Moderate' | 'Low';
    flood: 'High' | 'Moderate' | 'Low';
    heatStress: 'High' | 'Moderate' | 'Low';
    salinity: 'High' | 'Moderate' | 'Low' | 'Unknown';
    periodBasis: string;
  };
  monthlyClimate: MonthlyClimatePoint[];
  soilOverview: {
    classification: string;
    texture: string;
    phRange: string;
    organicCarbon: string;
    npkSummary: string;
    source: string;
    collectionDate: string;
  };
  districts: DistrictData[];
  provenanceNote: string;
}

export interface SeedVariety {
  id: string;
  name: string;
  localNames: string[];
  botanicalName: string;
  cropCategory: CropCategory;
  origin: string;
  states: string[]; // region ids
  districts: string[];
  coordinates: [number, number]; // primary documented coordinate [lng, lat]
  growingSeason: 'Kharif' | 'Rabi' | 'Zaid' | 'Perennial';
  durationDays: string;
  soilRequirements: SoilType[];
  phOptimal: [number, number] | null;
  rainfallRangeMm: [number, number];
  tempRangeC: [number, number];
  tolerance: {
    drought: StressToleranceStatus;
    flood: StressToleranceStatus;
    salinity: StressToleranceStatus;
    heat: StressToleranceStatus;
  };
  documentedProperties: string[];
  historyAndOrigin: string;
  registrationStatus: 'PPV&FRA Registered Farmer Variety' | 'ICAR-NBPGR Accessioned Landrace' | 'Research Documented Traditional Variety';
  researchReferences: {
    title: string;
    source: string;
    year: number;
    url?: string;
  }[];
  dataConfidence: EvidenceConfidence;
  missingInformation: string[];
  imageUrl: string;
}

export interface FilterState {
  stateId: string | null;
  districtId: string | null;
  agroZone: string | null;
  cropCategories: CropCategory[];
  tolerances: ('drought' | 'flood' | 'salinity' | 'heat' | 'lowRainfall' | 'multiStress')[];
  soilTypes: SoilType[];
  registrationTypes: string[];
  confidenceLevels: EvidenceConfidence[];
}

export interface UserLocationState {
  status: 'idle' | 'requesting' | 'granted' | 'denied' | 'unavailable' | 'error';
  coordinates: [number, number] | null; // [lng, lat]
  detectedStateId: string | null;
  detectedDistrictName: string | null;
  label: string | null;
  errorMessage: string | null;
}

export interface SimulationSettings {
  rainfallMm: number; // 200 to 2500
  temperatureC: number; // 18 to 45
  soilMoisturePct: number; // 10 to 95
  humidityPct: number; // 20 to 95
  irrigationAvailable: boolean;
  preset: 'normal' | 'drought' | 'heavy_rain' | 'flood' | 'heatwave' | 'water_scarcity';
  compareSeedIds: [string, string];
  splitView: boolean;
}

export interface ResearchRecord {
  id: string;
  category:
    | 'Traditional Seed Research'
    | 'Scientific Publications'
    | 'Agricultural Reports'
    | 'Climate Datasets'
    | 'Satellite Data Docs'
    | 'Research Institutions'
    | 'Model Documentation';
  title: string;
  authorsOrOrg: string;
  year: number;
  summary: string;
  tags: string[];
  sourceUrl: string;
  dataTypeLabel: 'Peer-Reviewed' | 'Government Registry' | 'Earth Observation' | 'Model Architecture';
}

export interface KnowledgeNode {
  id: string;
  label: string;
  type: 'seed' | 'crop' | 'soil' | 'climate' | 'region' | 'stress' | 'research';
  refId?: string;
  summary: string;
}

export interface KnowledgeEdge {
  source: string;
  target: string;
  relation: 'Grows In' | 'Tolerates' | 'Requires Soil' | 'Belongs To' | 'Climate Fit' | 'Cited In';
}

export interface XaiRecommendation {
  seed: SeedVariety;
  suitabilityScore: number; // 0-100 model estimate
  soilCompatibilityPct: number;
  rainfallCompatibilityPct: number;
  tempCompatibilityPct: number;
  stressMatchPct: number;
  positiveFactors: { factor: string; contribution: number; detail: string }[];
  negativeFactors: { factor: string; contribution: number; detail: string }[];
  limitations: string[];
  explanation: string;
}

export interface MarketplaceListing {
  id: string;
  seedId: string;
  title: string;
  category: CropCategory;
  fpoSupplier: string;
  stateOrigin: string;
  pricePerKg: number;
  unitLabel: string;
  rating: number;
  reviewCount: number;
  germinationPct: number;
  stockKg: number;
  certification: string;
  imageUrl: string;
}

export interface CartItem {
  listing: MarketplaceListing;
  quantityKg: number;
}

export interface SiaChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  isError?: boolean;
  errorCode?: string;
  matchedSeedIds?: string[];
}
