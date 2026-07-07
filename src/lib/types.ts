export type Company = {
  id: string;
  name: string;
  created_at: string;
};

export type CompanyMember = {
  company_id: string;
  user_id: string;
  role: 'owner' | 'member';
  companies?: Company;
};

export type Partner = {
  id: string;
  company_id: string;
  name: string;
  partner_type: 'internal' | 'external';
  external_id: string | null;
  email: string | null;
  phone: string | null;
  notes: string | null;
};

export type AssetCategory = {
  id: string;
  company_id: string;
  name: string;
  description: string | null;
};

export type Asset = {
  id: string;
  company_id: string;
  name: string;
  category_id: string | null;
  license_plate: string | null;
  chassis_number: string | null;
  owner_partner_id: string | null;
  operator_partner_id: string | null;
  description: string | null;
};

export type Material = {
  id: string;
  company_id: string;
  name: string;
  description: string | null;
  unit: 'l' | 'kg';
  price_per_unit: number | null;
};

export type WorkType = {
  id: string;
  company_id: string;
  name: string;
  description: string | null;
  work_mode: 'machine' | 'manual';
};

export type FieldStatus = 'active' | 'fallow' | 'archived';

export type Field = {
  id: string;
  company_id: string;
  name: string;
  nickname: string | null;
  description: string | null;
  location: string | null;
  size_ha: number;
  crop: string | null;
  color: string | null;
  status: FieldStatus;
  block_id: string | null;
  topographical_number: string | null;
  ownership: string | null;
  owner_partner_id: string | null;
  lat: number | null;
  lng: number | null;
  /** Parcel boundary: array of [lat, lng] vertices. */
  boundary: [number, number][] | null;
};

export type WorksheetStatus =
  | 'draft'
  | 'issued'
  | 'in_progress'
  | 'completed'
  | 'approved'
  | 'closed';

export type WorkRowStatus = 'not_started' | 'in_progress' | 'completed';

export type Worksheet = {
  id: string;
  company_id: string;
  identifier: string;
  external_id: string | null;
  status: WorksheetStatus;
  worker_partner_id: string | null;
  asset_id: string | null;
  work_type_id: string | null;
  start_date: string | null;
  end_date: string | null;
  issue_date: string | null;
  starting_engine_hours: number | null;
  ending_engine_hours: number | null;
  refueled_l: number | null;
  fuel_used_l: number | null;
  use_mixture: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type Mixture = {
  id: string;
  worksheet_id: string;
  name: string | null;
  position: number;
  mixture_items?: MixtureItem[];
};

export type MixtureItem = {
  id: string;
  mixture_id: string;
  material_id: string;
  dose_per_ha: number;
};

export type WorkRow = {
  id: string;
  worksheet_id: string;
  field_id: string;
  status: WorkRowStatus;
  planned_area_ha: number;
  worked_area_ha: number | null;
  fields?: Field;
  work_row_materials?: WorkRowMaterial[];
};

export type WorkRowMaterial = {
  id: string;
  work_row_id: string;
  material_id: string;
  dose_per_ha: number | null;
  total_amount: number | null;
};

export type WorksheetWithRelations = Worksheet & {
  partners?: Partner | null;
  assets?: Asset | null;
  work_types?: WorkType | null;
  work_rows?: WorkRow[];
  mixtures?: Mixture[];
};

export const WORKSHEET_STATUS_LABELS: Record<WorksheetStatus, string> = {
  draft: 'Piszkozat',
  issued: 'Kiadva',
  in_progress: 'Folyamatban',
  completed: 'Befejezett',
  approved: 'Jóváhagyott',
  closed: 'Lezárt',
};

export const WORKSHEET_STATUS_COLORS: Record<WorksheetStatus, string> = {
  draft: 'gray',
  issued: 'yellow',
  in_progress: 'blue',
  completed: 'teal',
  approved: 'green',
  closed: 'dark',
};

export const WORK_ROW_STATUS_LABELS: Record<WorkRowStatus, string> = {
  not_started: 'Még nem kezdődött el',
  in_progress: 'Folyamatban',
  completed: 'Befejezve',
};

export const WORK_ROW_STATUS_COLORS: Record<WorkRowStatus, string> = {
  not_started: 'gray',
  in_progress: 'blue',
  completed: 'teal',
};

export const FIELD_STATUS_LABELS: Record<FieldStatus, string> = {
  active: 'Aktív',
  fallow: 'Parlag',
  archived: 'Archivált',
};
