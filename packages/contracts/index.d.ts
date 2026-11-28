export type FormationStatus = 'DRAFT' | 'PLANNED' | 'PLAYED';
export type FieldItemType = 'cone' | 'ball' | 'arrow' | 'player';
export interface FieldItem { id: string; type: FieldItemType; x: number; y: number; rotation: number; label?: string; scale?: number; length?: number }
export const FORMATION_STATUSES: FormationStatus[];
export const FIELD_ITEM_TYPES: FieldItemType[];
export const MAX_QUESTION_LENGTH: number;
export const MAX_HISTORY_ITEMS: number;
export const MAX_HISTORY_CONTENT_LENGTH: number;
export function isFieldItems(value: unknown): value is FieldItem[];
export type AccountPlan = 'FREE' | 'SILVER' | 'GOLD';
export const ACCOUNT_PLANS: Readonly<Record<AccountPlan, Readonly<{ name: string; teamLimit: number }>>>;
export interface AccountPlanUsage {
  plan: AccountPlan;
  teamsUsed: number;
  teamLimit: number;
}
