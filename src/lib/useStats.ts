import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';
import type { Field, Material, WorksheetWithRelations } from './types';

export type CompanyStats = {
  fields: Field[];
  worksheets: WorksheetWithRelations[];
  materials: Material[];
  totalAreaHa: number;
  totalFuelL: number;
  totalEngineHours: number;
  inputMaterialValueFt: number;
  fuelCostFt: number;
  totalExpensesFt: number;
  completedAreaHa: number;
  worksByStatus: Record<string, number>;
};

const FUEL_PRICE_FT_PER_L = 620;

export function useStats(companyId: string | undefined) {
  const [stats, setStats] = useState<CompanyStats | null>(null);
  const [loading, setLoading] = useState(true);

  const refetch = useCallback(async () => {
    if (!companyId) return;
    setLoading(true);
    const [fieldsRes, wsRes, matRes] = await Promise.all([
      supabase.from('fields').select('*').eq('company_id', companyId).order('name'),
      supabase
        .from('worksheets')
        .select(
          '*, partners:worker_partner_id(*), assets:asset_id(*), work_types:work_type_id(*), work_rows(*, fields(*), work_row_materials(*))',
        )
        .eq('company_id', companyId)
        .order('created_at', { ascending: false }),
      supabase.from('materials').select('*').eq('company_id', companyId),
    ]);

    const fields = (fieldsRes.data ?? []) as Field[];
    const worksheets = (wsRes.data ?? []) as WorksheetWithRelations[];
    const materials = (matRes.data ?? []) as Material[];
    const priceOf = (materialId: string) =>
      materials.find((m) => m.id === materialId)?.price_per_unit ?? 0;

    let totalFuelL = 0;
    let totalEngineHours = 0;
    let inputMaterialValueFt = 0;
    let completedAreaHa = 0;
    const worksByStatus: Record<string, number> = {};

    for (const ws of worksheets) {
      totalFuelL += Number(ws.fuel_used_l ?? 0);
      if (ws.starting_engine_hours != null && ws.ending_engine_hours != null) {
        totalEngineHours += Math.max(
          0,
          Number(ws.ending_engine_hours) - Number(ws.starting_engine_hours),
        );
      }
      worksByStatus[ws.status] = (worksByStatus[ws.status] ?? 0) + 1;
      for (const row of ws.work_rows ?? []) {
        if (row.status === 'completed') {
          completedAreaHa += Number(row.worked_area_ha ?? row.planned_area_ha ?? 0);
        }
        for (const rm of row.work_row_materials ?? []) {
          inputMaterialValueFt += Number(rm.total_amount ?? 0) * priceOf(rm.material_id);
        }
      }
    }

    const fuelCostFt = totalFuelL * FUEL_PRICE_FT_PER_L;
    setStats({
      fields,
      worksheets,
      materials,
      totalAreaHa: fields.reduce((s, f) => s + Number(f.size_ha), 0),
      totalFuelL,
      totalEngineHours,
      inputMaterialValueFt,
      fuelCostFt,
      totalExpensesFt: fuelCostFt + inputMaterialValueFt,
      completedAreaHa,
      worksByStatus,
    });
    setLoading(false);
  }, [companyId]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { stats, loading, refetch };
}
