import {
  Badge,
  Button,
  Center,
  Container,
  Divider,
  Group,
  Loader,
  Paper,
  SimpleGrid,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { IconArrowLeft, IconPrinter } from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useActiveCompany } from '../../context/CompanyProvider';
import { fmt, fmtDate, fmtHa } from '../../lib/format';
import { supabase } from '../../lib/supabase';
import {
  WORK_ROW_STATUS_LABELS,
  WORKSHEET_STATUS_LABELS,
  type Material,
  type WorksheetWithRelations,
} from '../../lib/types';

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <Text size="xs" c="gray.6">
        {label}
      </Text>
      <Text size="sm" fw={600}>
        {value}
      </Text>
    </div>
  );
}

export default function WorksheetPrint() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const company = useActiveCompany();
  const [ws, setWs] = useState<WorksheetWithRelations | null>(null);
  const [materials, setMaterials] = useState<Material[]>([]);

  useEffect(() => {
    (async () => {
      const [wsRes, matRes] = await Promise.all([
        supabase
          .from('worksheets')
          .select(
            '*, partners:worker_partner_id(*), assets:asset_id(*), work_types:work_type_id(*), work_rows(*, fields(*), work_row_materials(*)), mixtures(*, mixture_items(*))',
          )
          .eq('id', id)
          .single(),
        supabase.from('materials').select('*').eq('company_id', company.id),
      ]);
      if (wsRes.data) setWs(wsRes.data as WorksheetWithRelations);
      setMaterials((matRes.data ?? []) as Material[]);
    })();
  }, [id, company.id]);

  if (!ws) {
    return (
      <Center h="100vh">
        <Loader />
      </Center>
    );
  }

  const materialName = (mid: string) => materials.find((m) => m.id === mid)?.name ?? '?';
  const materialUnit = (mid: string) => materials.find((m) => m.id === mid)?.unit ?? '';
  const rows = ws.work_rows ?? [];
  const totalArea = rows.reduce((s, r) => s + Number(r.worked_area_ha ?? r.planned_area_ha ?? 0), 0);

  return (
    <Container size="md" py="lg">
      <Group justify="space-between" mb="md" className="no-print" style={{ printColorAdjust: 'exact' }}>
        <Button variant="default" leftSection={<IconArrowLeft size={16} />} onClick={() => navigate('/munkalapok')}>
          Vissza
        </Button>
        <Button leftSection={<IconPrinter size={16} />} onClick={() => window.print()}>
          Nyomtatás
        </Button>
      </Group>

      <Paper p="xl" withBorder className="print-area">
        <Group justify="space-between" align="flex-start">
          <div>
            <Title order={3}>MUNKALAP</Title>
            <Text size="sm" c="gray.7">
              {company.name}
            </Text>
          </div>
          <div style={{ textAlign: 'right' }}>
            <Text fw={800} size="lg">
              {ws.identifier}
            </Text>
            <Badge variant="outline" color="dark">
              {WORKSHEET_STATUS_LABELS[ws.status]}
            </Badge>
          </div>
        </Group>

        <Divider my="md" />

        <SimpleGrid cols={3} spacing="md">
          <Item label="Munkavégző" value={ws.partners?.name ?? '–'} />
          <Item label="Munkafolyamat típusa" value={ws.work_types?.name ?? '–'} />
          <Item label="Külsős azonosító" value={ws.external_id ?? '–'} />
          <Item label="Eszköz" value={ws.assets?.name ?? '–'} />
          <Item label="Rendszám" value={ws.assets?.license_plate ?? '–'} />
          <Item label="Alvázszám" value={ws.assets?.chassis_number ?? '–'} />
          <Item label="Kezdés dátuma" value={fmtDate(ws.start_date)} />
          <Item label="Befejezés dátuma" value={fmtDate(ws.end_date)} />
          <Item label="Kiadás dátuma" value={fmtDate(ws.issue_date)} />
          <Item label="Induló üzemóra" value={fmt(ws.starting_engine_hours)} />
          <Item label="Záró üzemóra" value={fmt(ws.ending_engine_hours)} />
          <Item
            label="Üzemóra használat"
            value={
              ws.starting_engine_hours != null && ws.ending_engine_hours != null
                ? fmt(Number(ws.ending_engine_hours) - Number(ws.starting_engine_hours), ' óra')
                : '–'
            }
          />
          <Item label="Tankolt mennyiség" value={fmt(ws.refueled_l, ' l')} />
          <Item label="Felhasznált üzemanyag" value={fmt(ws.fuel_used_l, ' l')} />
          <Item label="Munkavégzés mérete" value={fmtHa(totalArea)} />
        </SimpleGrid>

        {ws.notes && (
          <>
            <Divider my="md" />
            <Item label="Megjegyzés" value={ws.notes} />
          </>
        )}

        {(ws.mixtures ?? []).length > 0 && (
          <>
            <Divider my="md" label="Munkához használt keverékek" labelPosition="left" />
            {(ws.mixtures ?? []).map((m, i) => (
              <Text key={m.id} size="sm">
                <b>{m.name ?? `Keverék ${i + 1}`}:</b>{' '}
                {(m.mixture_items ?? [])
                  .map(
                    (it) =>
                      `${materialName(it.material_id)} ${fmt(Number(it.dose_per_ha))} ${materialUnit(it.material_id)}/ha`,
                  )
                  .join(', ')}
              </Text>
            ))}
          </>
        )}

        <Divider my="md" label="Munkával érintett területek" labelPosition="left" />
        <Table verticalSpacing={6} withTableBorder withColumnBorders>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Terület</Table.Th>
              <Table.Th>Blokk az.</Table.Th>
              <Table.Th>Munkavégzés (ha)</Table.Th>
              <Table.Th>Státusz</Table.Th>
              <Table.Th>Kijuttatott anyag</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {rows.map((r) => (
              <Table.Tr key={r.id}>
                <Table.Td>{r.fields?.name ?? '–'}</Table.Td>
                <Table.Td>{r.fields?.block_id ?? '–'}</Table.Td>
                <Table.Td>{fmt(Number(r.worked_area_ha ?? r.planned_area_ha))}</Table.Td>
                <Table.Td>{WORK_ROW_STATUS_LABELS[r.status]}</Table.Td>
                <Table.Td>
                  {(r.work_row_materials ?? [])
                    .map(
                      (m) =>
                        `${materialName(m.material_id)}: ${fmt(m.dose_per_ha)} ${materialUnit(m.material_id)}/ha (össz. ${fmt(m.total_amount)} ${materialUnit(m.material_id)})`,
                    )
                    .join('; ') || '–'}
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>

        <SimpleGrid cols={2} mt={48}>
          <div>
            <Divider />
            <Text size="xs" ta="center" mt={4}>
              Munkavégző aláírása
            </Text>
          </div>
          <div>
            <Divider />
            <Text size="xs" ta="center" mt={4}>
              Jóváhagyó aláírása
            </Text>
          </div>
        </SimpleGrid>

        <Text size="xs" c="gray.6" mt="lg" ta="right">
          Nyomtatva: {new Date().toLocaleString('hu-HU')} — Agronomus
        </Text>
      </Paper>
    </Container>
  );
}
