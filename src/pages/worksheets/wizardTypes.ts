import type { Asset, Field, Material, Partner, WorkType } from '../../lib/types';
import type { WizardState } from './worksheetApi';

export type WizardData = {
  partners: Partner[];
  assets: Asset[];
  workTypes: WorkType[];
  materials: Material[];
  fields: Field[];
};

export type StepProps = {
  state: WizardState;
  patch: (partial: Partial<WizardState>) => void;
  data: WizardData;
};

/** Keeps work rows in sync with the selected fields and materials. */
export function syncRows(state: WizardState, fields: Field[]): WizardState {
  const rows = state.fieldIds.map((fieldId) => {
    const existing = state.rows.find((r) => r.fieldId === fieldId);
    const field = fields.find((f) => f.id === fieldId);
    const plannedAreaHa = existing?.plannedAreaHa ?? Number(field?.size_ha ?? 0);
    const base = existing ?? {
      fieldId,
      status: 'not_started' as const,
      plannedAreaHa,
      workedAreaHa: plannedAreaHa,
      materials: [],
    };
    return {
      ...base,
      materials: state.materialIds.map(
        (materialId) =>
          base.materials.find((m) => m.materialId === materialId) ?? {
            materialId,
            dosePerHa: null,
            totalAmount: null,
          },
      ),
    };
  });
  return { ...state, rows };
}
