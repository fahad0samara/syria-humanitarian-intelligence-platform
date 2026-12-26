export type Locale = 'en' | 'ar';

export type ModuleId =
  | 'overview'
  | 'map'
  | 'severity'
  | 'fourw'
  | 'pipeline'
  | 'alerts'
  | 'reports';

export type DateRangeId = '30d' | '90d' | 'ytd' | '12m';

export type SeverityLevel = 1 | 2 | 3 | 4 | 5;

export type SectorId =
  | 'wash'
  | 'health'
  | 'food_security'
  | 'shelter'
  | 'education'
  | 'protection'
  | 'nutrition';

export type GovernorateId =
  | 'aleppo'
  | 'damascus'
  | 'rural_damascus'
  | 'homs'
  | 'hama'
  | 'idlib'
  | 'latakia'
  | 'tartus'
  | 'raqqa'
  | 'deir_ez_zor'
  | 'al_hasakah'
  | 'daraa'
  | 'as_suwayda'
  | 'quneitra';

export type MapLayerId = 'severity' | 'pin' | 'displacement' | 'coverage';

export interface GovernorateRecord {
  id: GovernorateId;
  pcode: string;
  name: { en: string; ar: string };
  region: { en: string; ar: string };
  population: number;
  pin: number;
  targeted: number;
  reached: number;
  displacement: number;
  coveragePct: number;
  fundingRequiredUsd: number;
  fundingReceivedUsd: number;
  overallSeverity: SeverityLevel;
  severityScore: number; // 1.0 - 5.0 continuous
  sectorSeverity: Record<SectorId, SeverityLevel>;
  sectorPin: Record<SectorId, number>;
  activePartners: number;
  accessConstraint: 'low' | 'moderate' | 'high' | 'severe';
  lastUpdated: string;
  trendDeltaPct: number;
  monthlySeries: {
    month: string;
    pin: number;
    targeted: number;
    reached: number;
    displacement: number;
  }[];
}

export interface FourWEntry {
  id: string;
  org: string;
  orgAr: string;
  orgType: 'UN' | 'INGO' | 'NNGO' | 'Cluster';
  sector: SectorId;
  governorate: GovernorateId;
  activity: { en: string; ar: string };
  period: string;
  beneficiaries: number;
  status: 'active' | 'planned' | 'completed' | 'delayed';
  severity: SeverityLevel;
  fundingSource: string;
}

export interface PipelineNode {
  id: string;
  stage: 'ingest' | 'validate' | 'geocode' | 'model' | 'publish';
  label: { en: string; ar: string };
  subtitle: { en: string; ar: string };
  status: 'healthy' | 'warning' | 'degraded';
  latencyMs: number;
  recordsProcessed: number;
  recordsRejected: number;
  uptimePct: number;
  lastRun: string;
  throughputPerMin: number;
  owner: { en: string; ar: string };
  inputs: string[];
  outputs: string[];
  checks: {
    name: { en: string; ar: string };
    passed: boolean;
    detail: { en: string; ar: string };
  }[];
  x: number;
  y: number;
}

export interface PipelineEdge {
  from: string;
  to: string;
  status: 'healthy' | 'warning';
  label?: string;
}

export interface AlertItem {
  id: string;
  title: { en: string; ar: string };
  summary: { en: string; ar: string };
  severity: SeverityLevel;
  governorate: GovernorateId;
  sector: SectorId;
  timestamp: string;
  relativeTime: { en: string; ar: string };
  source: string;
  affectedEstimate: number;
}

export interface ReportDefinition {
  id: string;
  code: string;
  title: { en: string; ar: string };
  description: { en: string; ar: string };
  cadence: { en: string; ar: string };
  lastGenerated: string;
  category: 'situation' | 'severity' | 'operations' | 'displacement' | 'alerts' | 'pipeline';
  formats: ('csv' | 'json' | 'txt')[];
}

export interface ToastMessage {
  id: string;
  type: 'info' | 'success' | 'warning';
  title: string;
  description?: string;
}

export interface FilterState {
  governorate: GovernorateId | 'all';
  sector: SectorId | 'all';
  severity: SeverityLevel | 'all';
  dateRange: DateRangeId;
  searchQuery: string;
}
