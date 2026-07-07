import { demoPolygon } from './geo';
import { supabase } from './supabase';

/**
 * Seeds a freshly created company with demo master data modeled on the
 * original Agronomus dataset (Kasziba farm), including one example worksheet.
 */
export async function seedDemoData(companyId: string): Promise<void> {
  const { data: partners, error: pErr } = await supabase
    .from('partners')
    .insert([
      { company_id: companyId, name: 'Dr. Kasziba István', partner_type: 'internal' },
      { company_id: companyId, name: 'Varga Krisztián', partner_type: 'internal' },
      { company_id: companyId, name: 'Agro-Szolg Kft.', partner_type: 'external', external_id: 'KULSO-01' },
    ])
    .select();
  if (pErr) throw pErr;
  const owner = partners.find((p) => p.name === 'Dr. Kasziba István')!;
  const worker = partners.find((p) => p.name === 'Varga Krisztián')!;

  const { data: categories, error: cErr } = await supabase
    .from('asset_categories')
    .insert([
      { company_id: companyId, name: 'Kombájn', description: 'Betakarítógépek' },
      { company_id: companyId, name: 'Traktor', description: 'Erőgépek' },
      { company_id: companyId, name: 'Munkagép', description: 'Vontatott és függesztett munkagépek' },
    ])
    .select();
  if (cErr) throw cErr;
  const catId = (name: string) => categories.find((c) => c.name === name)?.id ?? null;

  const { data: assets, error: aErr } = await supabase
    .from('assets')
    .insert([
      {
        company_id: companyId,
        name: 'Claas Lexion 650',
        category_id: catId('Kombájn'),
        license_plate: 'M-123456',
        owner_partner_id: owner.id,
        operator_partner_id: worker.id,
      },
      {
        company_id: companyId,
        name: 'John Deere 6150R',
        category_id: catId('Traktor'),
        license_plate: 'YHT-830',
        owner_partner_id: owner.id,
        operator_partner_id: worker.id,
      },
      {
        company_id: companyId,
        name: 'John Deere 740i',
        category_id: catId('Munkagép'),
        owner_partner_id: owner.id,
      },
      {
        company_id: companyId,
        name: 'Horsch Tiger',
        category_id: catId('Munkagép'),
        owner_partner_id: owner.id,
      },
    ])
    .select();
  if (aErr) throw aErr;

  const { data: materials, error: mErr } = await supabase
    .from('materials')
    .insert([
      {
        company_id: companyId,
        name: 'Limus',
        description: 'Ureáz-inhibitor adalék',
        unit: 'l',
        price_per_unit: 7400,
      },
    ])
    .select();
  if (mErr) throw mErr;
  const limus = materials[0];

  const { data: workTypes, error: wtErr } = await supabase
    .from('work_types')
    .insert([
      { company_id: companyId, name: 'Magágykészítés', work_mode: 'machine' },
      { company_id: companyId, name: 'Műtrágyaszórás', work_mode: 'machine' },
      { company_id: companyId, name: 'Szántáselmunkálás', work_mode: 'machine' },
      { company_id: companyId, name: 'Vetés', work_mode: 'machine' },
    ])
    .select();
  if (wtErr) throw wtErr;
  const fertilizing = workTypes.find((w) => w.name === 'Műtrágyaszórás')!;

  // Fields around Jánoshalma (Bács-Kiskun), sizes from the original dataset.
  const base = { lat: 46.3, lng: 19.32 };
  const fieldDefs: Array<[string, number, string | null]> = [
    ['10-ES TÁBLA', 2.487, 'Őszi búza'],
    ['CSERE K FERI', 2.69, null],
    ['CSÍDES', 1.1176, 'Napraforgó'],
    ['CSÜCSÖK JÁNOSHALMA', 4.7649, 'Kukorica'],
    ['DOBOS KOCSMA 1', 3.1201, 'Őszi búza'],
    ['DOBOS KOCSMA 2', 1.6081, 'Őszi búza'],
    ['FELSŐSZENTIVÁN 1', 0.4438, null],
    ['FELSŐSZENTIVÁN 2', 3.6979, 'Napraforgó'],
    ['FELSŐSZENTIVÁN 3', 7.7203, 'Kukorica'],
    ['FOCIPÁLYA LAKATOS', 0.812, null],
    ['JEGES 2', 4.5, 'Őszi árpa'],
    ['PALOTAI', 11.09, 'Őszi búza'],
    ['RAFAI', 1.85, null],
  ];
  const { data: fields, error: fErr } = await supabase
    .from('fields')
    .insert(
      fieldDefs.map(([name, size, crop], i) => {
        const lat = base.lat + Math.sin(i * 1.7) * 0.045;
        const lng = base.lng + Math.cos(i * 2.3) * 0.06;
        return {
          company_id: companyId,
          name,
          size_ha: size,
          crop,
          status: 'active',
          owner_partner_id: owner.id,
          block_id: `BL-${String(i + 1).padStart(4, '0')}`,
          topographical_number: `0${140 + i}/${(i % 7) + 2}`,
          lat,
          lng,
          boundary: demoPolygon([lat, lng], size, i + 1),
          color: ['#2f9945', '#f4ac14', '#3b82c4', '#c2532e'][i % 4],
        };
      }),
    )
    .select();
  if (fErr) throw fErr;

  // Example worksheet: fertilizer spreading on 5 fields with Limus mixture.
  const wsFields = fields.filter((f) =>
    ['DOBOS KOCSMA 1', 'JEGES 2', 'PALOTAI', 'FELSŐSZENTIVÁN 2', 'RAFAI'].includes(f.name),
  );
  const { data: ws, error: wsErr } = await supabase
    .from('worksheets')
    .insert({
      company_id: companyId,
      identifier: `ML-${String(new Date().getFullYear()).slice(-2)}-000001`,
      status: 'in_progress',
      worker_partner_id: worker.id,
      asset_id: assets.find((a) => a.name === 'Claas Lexion 650')?.id,
      work_type_id: fertilizing.id,
      start_date: new Date().toISOString().slice(0, 10),
      starting_engine_hours: 1,
      use_mixture: true,
    })
    .select()
    .single();
  if (wsErr) throw wsErr;

  const { data: mixture, error: mxErr } = await supabase
    .from('mixtures')
    .insert({ worksheet_id: ws.id, name: 'Keverék 1', position: 1 })
    .select()
    .single();
  if (mxErr) throw mxErr;
  await supabase
    .from('mixture_items')
    .insert({ mixture_id: mixture.id, material_id: limus.id, dose_per_ha: 2 });

  const totalArea = wsFields.reduce((s, f) => s + Number(f.size_ha), 0);
  const totalAmount = 42; // liters of Limus applied in total
  const { data: rows, error: rErr } = await supabase
    .from('work_rows')
    .insert(
      wsFields.map((f, i) => ({
        worksheet_id: ws.id,
        field_id: f.id,
        status: i < 2 ? 'in_progress' : 'completed',
        planned_area_ha: Number(f.size_ha),
        worked_area_ha: Number(f.size_ha),
      })),
    )
    .select();
  if (rErr) throw rErr;

  await supabase.from('work_row_materials').insert(
    rows.map((r) => {
      const total = Math.round((totalAmount * Number(r.planned_area_ha)) / totalArea * 100) / 100;
      return {
        work_row_id: r.id,
        material_id: limus.id,
        dose_per_ha: Math.round((total / Number(r.planned_area_ha)) * 100) / 100,
        total_amount: total,
      };
    }),
  );
}
