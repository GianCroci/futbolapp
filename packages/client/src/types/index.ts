import type { FieldItemType as SharedFieldItemType } from '@futbolapp/contracts';
export interface User {
  isAdmin?: boolean;
  id: string;
  email: string;
  name: string | null;
  picture: string | null;
}

export interface Team {
  accessRole?: string;
  id: string;
  name: string;
  season?: string;
  competition?: string | null;
  matchDuration?: number;
  starters?: number;
  maxSubs?: number;
  userId: string;
  playerCount?: number;
  formationCount?: number;
  createdAt: string;
  _count?: {
    players: number;
    formations: number;
  };
}

export interface Player {
  id: string;
  name: string;
  archivedAt?: string | null;
  availability?: string;
  preferredFoot?: string | null;
  alternatePositions?: string[];
  notes?: string | null;
  position: string;
  dorsal: number | null;
  teamId: string;
}

export interface Formation {
  accessRole?: string;
  updatedAt?: string;
  id: string;
  name: string;
  status?: 'DRAFT' | 'PLANNED' | 'PLAYED';
  season?: string;
  duration?: number;
  location?: string;
  fixtureEntryId?: string | null;
  videoUrl?: string | null;
  videoNotes?: string | null;
  date: string;
  formationType: string | null;
  teamId: string;
  players?: FormationPlayer[];
  matchDate?: string | null;
  scoreHome?: number | null;
  scoreAway?: number | null;
  opponent?: string | null;
  comments?: string | null;
}

export interface FormationPlayer {
  id: string;
  playerId: string;
  positionX: number;
  positionY: number;
  slotPosition: string;
  player?: Player;
  isSubstitute?: boolean;
  subInMinute?: number | null;
  subOutMinute?: number | null;
  rating?: number | null;
}

// Match Event Types
export type MatchEventType = 'GOAL' | 'ASSIST' | 'YELLOW_CARD' | 'RED_CARD' | 'SUB_IN' | 'SUB_OUT';

export interface MatchEvent {
  id: string;
  formationId: string;
  playerId: string;
  eventType: MatchEventType;
  minute: number | null;
  createdAt: string;
}

// Player Stats
export interface PlayerStat {
  playerId: string;
  playerName: string;
  position: string;
  dorsal: number | null;
  totalMinutes: number;
  goals: number;
  assists: number;
  yellowCards: number;
  redCards: number;
  appearances: number;
  avgRating: number | null;
}

// Substitution
export interface Substitution {
  id: string;
  formationId: string;
  playerOutId: string;
  playerInId: string;
  minute: number;
  createdAt: string;
  playerOut?: Player;
  playerIn?: Player;
}

// Fixture
export interface FixtureEntry {
  id: string;
  teamId: string;
  matchDay: number | null;
  date: string | null;
  opponent: string;
  location: string | null;
  scoreHome: number | null;
  scoreAway: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface FixtureData {
  entries: FixtureEntry[];
  fixtureImage: string | null;
}

export interface Injury {
  id: string;
  playerId: string;
  playerName?: string;
  teamId: string;
  injuryType: string;
  incidentDate: string;
  recoveryDate: string | null;
  expectedRecoveryDate?: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateInjuryPayload {
  playerId: string;
  injuryType: string;
  incidentDate: string;
  recoveryDate?: string | null;
  expectedRecoveryDate?: string | null;
  notes?: string;
}

export interface UpdateInjuryPayload {
  playerId?: string;
  injuryType?: string;
  incidentDate?: string;
  recoveryDate?: string | null;
  expectedRecoveryDate?: string | null;
  notes?: string | null;
}

// AI Insights
export type InsightsMessageRole = 'user' | 'assistant' | 'error';

export interface InsightsMessage {
  id: string;
  role: InsightsMessageRole;
  content: string;
  timestamp: string;
}

export interface InsightsQueryRequest {
  question: string;
  /** Prior conversation turns (coherence only — the server still forces the model to answer from the current context). Wire shape: `{ role, content }`; error messages must not be sent. */
  history?: Array<{ role: Exclude<InsightsMessageRole, 'error'>; content: string }>;
}

export interface InsightsResponse {
  answer: string;
}

// Training
export interface TrainingWeek {
  id: string;
  name: string;
  startDate: string;
  objective?: string | null;
  teamId?: string | null;
  accessRole?: string;
  _count?: { sessions: number };
}
export interface TrainingSession {
  weekId?: string | null;
  week?: TrainingWeek | null;
  accessRole?: string;
  id: string;
  userId: string;
  name: string;
  teamId?: string | null;
  objective?: string | null;
  location?: string | null;
  attendance?: { playerId: string; status: string }[];
  date: string;
  generalNotes: string | null;
  diagram?: SessionDiagrams | null;
  stages?: TrainingStage[];
  _count?: { stages: number };
  createdAt: string;
  updatedAt: string;
}

export interface TrainingStage {
  id: string;
  sessionId: string;
  name: string;
  order: number;
  notes: string | null;
  duration?: number;
  objective?: string | null;
  exercises?: {
    id: string;
    name: string;
    duration: number;
    objective?: string | null;
    diagram: FieldDiagram;
  }[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateTrainingSessionPayload {
  weekId?: string | null;
  name: string;
  teamId?: string | null;
  objective?: string | null;
  location?: string | null;
  date: string;
  generalNotes?: string | null;
}

export interface UpdateTrainingSessionPayload {
  weekId?: string | null;
  name?: string;
  teamId?: string | null;
  objective?: string | null;
  location?: string | null;
  date?: string;
  generalNotes?: string | null;
  diagram?: SessionDiagrams | null;
}

// Exercise Templates
export type FieldItemType = SharedFieldItemType;

export interface FieldItem {
  id: string;
  type: FieldItemType;
  x: number; // 0-100 percentage
  y: number; // 0-100 percentage
  rotation: number; // 0-360 degrees
  scale?: number; // 0.5-3, for cone/ball/player
  length?: number; // for arrow: line length in viewBox units (default 10)
  label?: string;
}

export interface FieldDiagram {
  items: FieldItem[];
}

/** A single named field diagram inside a training session's diagram column. */
export interface NamedDiagram {
  id: string;
  name: string;
  items: FieldItem[];
}

/** New-shape storage format for the session `diagram` JSON column. */
export type SessionDiagrams = { diagrams: NamedDiagram[] };

export interface ExerciseTemplate {
  id: string;
  userId: string;
  name: string;
  objective?: string | null;
  duration?: number;
  playerCount?: number | null;
  materials?: string | null;
  tags?: string[];
  diagram: FieldDiagram;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTrainingStagePayload {
  name: string;
  order: number;
  notes?: string | null;
}

export interface UpdateTrainingStagePayload {
  name?: string;
  duration?: number;
  objective?: string | null;
  exerciseIds?: string[];
  notes?: string | null;
}
