import { supabase } from '../../lib/supabase';
import type { WorksheetStatus, WorkRowStatus, WorksheetWithRelations } from '../../lib/types';

export type WizardRowMaterial = {
  materialId: string;
  dosePerHa: number | null;
  totalAmount: number | null;
};

export type WizardRow = {
  fieldId: string;
  status: WorkRowStatus;
  plannedAreaHa: number;
  workedAreaHa: number | null;
  materials: WizardRowMaterial[];
};

export type WizardMixture = {
  name: string;
  items: Array<{ materialId: string; dosePerHa: number }>;
};

export type WizardState = {
  identifier: string;
  externalId: string;
  status: WorksheetStatus;
  workerPartnerId: string | null;
  assetId: string | null;
  workTypeId: string | null;
  startDate: string | null;
  endDate: string | null;
  issueDate: string | null;
  startingEngineHours: number | null;
  endingEngineHours: number | null;
  refueledL: number | null;
  fuelUsedL: number | null;
  useMixture: boolean;
  notes: string;
  materialIds: string[];
  fieldIds: string[];
  mixtures: WizardMixture[];
  rows: WizardRow[];
};

export function emptyWizardState(identifier: string): WizardState {
  return {
    identifier,
    externalId: '',
    status: 'draft',
    workerPartnerId: null,
    assetId: null,
    workTypeId: null,
    startDate: new Date().toISOString().slice(0, 10),
    endDate: null,
    issueDate: null,
    startingEngineHours: null,
    endingEngineHours: null,
    refueledL: null,
    fuelUsedL: null,
    useMixture: false,
    notes: '',
    materialIds: [],
    fieldIds: [],
    mixtures: [],
    rows: [],
  };
}

export async function loadWorksheet(id: string): Promise<WizardState> {
  const { data, error } = await supabase
    .from('worksheets')
    .select('*, work_rows(*, work_row_materials(*)), mixtures(*, mixture_items(*))')
    .eq('id', id)
    .single();
  if (error) throw error;
  const ws = data as WorksheetWithRelations;

  const rows: WizardRow[] = (ws.work_rows ?? []).map((r) => ({
    fieldId: r.field_id,
    status: r.status,
    plannedAreaHa: Number(r.planned_area_ha),
    workedAreaHa: r.worked_area_ha == null ? null : Number(r.worked_area_ha),
    materials: (r.work_row_materials ?? []).map((m) => ({
      materialId: m.material_id,
      dosePerHa: m.dose_per_ha == null ? null : Number(m.dose_per_ha),
      totalAmount: m.total_amount == null ? null : Number(m.total_amount),
    })),
  }));

  const mixtures: WizardMixture[] = (ws.mixtures ?? [])
    .sort((a, b) => a.position - b.position)
    .map((x, i) => ({
      name: x.name ?? `Keverék ${i + 1}`,
      items: (x.mixture_items ?? []).map((it) => ({
        materialId: it.material_id,
        dosePerHa: Number(it.dose_per_ha),
      })),
    }));

  const materialIds = [
    ...new Set([
      ...mixtures.flatMap((m) => m.items.map((i) => i.materialId)),
      ...rows.flatMap((r) => r.materials.map((m) => m.materialId)),
    ]),
  ];

  return {
    identifier: ws.identifier,
    externalId: ws.external_id ?? '',
    status: ws.status,
    workerPartnerId: ws.worker_partner_id,
    assetId: ws.asset_id,
    workTypeId: ws.work_type_id,
    startDate: ws.start_date,
    endDate: ws.end_date,
    issueDate: ws.issue_date,
    startingEngineHours: ws.starting_engine_hours == null ? null : Number(ws.starting_engine_hours),
    endingEngineHours: ws.ending_engine_hours == null ? null : Number(ws.ending_engine_hours),
    refueledL: ws.refueled_l == null ? null : Number(ws.refueled_l),
    fuelUsedL: ws.fuel_used_l == null ? null : Number(ws.fuel_used_l),
    useMixture: ws.use_mixture,
    notes: ws.notes ?? '',
    materialIds,
    fieldIds: rows.map((r) => r.fieldId),
    mixtures,
    rows,
  };
}

/**
 * Persists the whole wizard state. Child records (mixtures, work rows) are
 * replaced atomically enough for this app: delete + re-insert.
 * Returns the worksheet id.
 */
export async function saveWorksheet(
  companyId: string,
  id: string | null,
  state: WizardState,
): Promise<string> {
  const payload = {
    company_id: companyId,
    identifier: state.identifier,
    external_id: state.externalId || null,
    status: state.status,
    worker_partner_id: state.workerPartnerId,
    asset_id: state.assetId,
    work_type_id: state.workTypeId,
    start_date: state.startDate,
    end_date: state.endDate,
    issue_date: state.issueDate,
    starting_engine_hours: state.startingEngineHours,
    ending_engine_hours: state.endingEngineHours,
    refueled_l: state.refueledL,
    fuel_used_l: state.fuelUsedL,
    use_mixture: state.useMixture,
    notes: state.notes || null,
  };

  let worksheetId = id;
  if (worksheetId) {
    const { error } = await supabase.from('worksheets').update(payload).eq('id', worksheetId);
    if (error) throw error;
    await supabase.from('mixtures').delete().eq('worksheet_id', worksheetId);
    await supabase.from('work_rows').delete().eq('worksheet_id', worksheetId);
  } else {
    const { data, error } = await supabase.from('worksheets').insert(payload).select('id').single();
    if (error) throw error;
    worksheetId = data.id as string;
  }

  if (state.useMixture && state.mixtures.length > 0) {
    const { data: mixRows, error: mixErr } = await supabase
      .from('mixtures')
      .insert(
        state.mixtures.map((m, i) => ({
          worksheet_id: worksheetId,
          name: m.name || `Keverék ${i + 1}`,
          position: i + 1,
        })),
      )
      .select();
    if (mixErr) throw mixErr;
    const items = state.mixtures.flatMap((m, i) =>
      m.items.map((it) => ({
        mixture_id: mixRows[i].id,
        material_id: it.materialId,
        dose_per_ha: it.dosePerHa,
      })),
    );
    if (items.length) {
      const { error } = await supabase.from('mixture_items').insert(items);
      if (error) throw error;
    }
  }

  if (state.rows.length > 0) {
    const { data: rowRows, error: rowErr } = await supabase
      .from('work_rows')
      .insert(
        state.rows.map((r) => ({
          worksheet_id: worksheetId,
          field_id: r.fieldId,
          status: r.status,
          planned_area_ha: r.plannedAreaHa,
          worked_area_ha: r.workedAreaHa,
        })),
      )
      .select();
    if (rowErr) throw rowErr;
    const rowMaterials = state.rows.flatMap((r, i) =>
      r.materials
        .filter((m) => m.dosePerHa != null || m.totalAmount != null)
        .map((m) => ({
          work_row_id: rowRows[i].id,
          material_id: m.materialId,
          dose_per_ha: m.dosePerHa,
          total_amount: m.totalAmount,
        })),
    );
    if (rowMaterials.length) {
      const { error } = await supabase.from('work_row_materials').insert(rowMaterials);
      if (error) throw error;
    }
  }

  return worksheetId!;
}
