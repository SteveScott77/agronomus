import {
  Badge,
  Card,
  Group,
  SimpleGrid,
  Stack,
  Table,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import { IconCircleCheck } from '@tabler/icons-react';
import { fmt, fmtDate, fmtHa } from '../../../lib/format';
import {
  WORK_ROW_STATUS_COLORS,
  WORK_ROW_STATUS_LABELS,
} from '../../../lib/types';
import type { StepProps } from '../wizardTypes';

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <Text size="xs" c="dimmed">
        {label}
      </Text>
      <Text size="sm" fw={600}>
        {value}
      </Text>
    </div>
  );
}

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card padding="lg">
      <Group gap="xs" mb="md">
        <ThemeIcon size={24} radius="xl" variant="light" color="forest">
          <IconCircleCheck size={16} />
        </ThemeIcon>
        <Text fw={700}>{title}</Text>
      </Group>
      {children}
    </Card>
  );
}

export default function StepSummary({ state, data }: StepProps) {
  const partnerName = (id: string | null) => data.partners.find((p) => p.id === id)?.name ?? '–';
  const asset = data.assets.find((a) => a.id === state.assetId);
  const fieldName = (id: string) => data.fields.find((f) => f.id === id)?.name ?? '?';
  const material = (id: string) => data.materials.find((m) => m.id === id);
  const workTypeName = data.workTypes.find((w) => w.id === state.workTypeId)?.name ?? '–';

  return (
    <Stack>
      <div>
        <Title order={4}>Összegzés</Title>
        <Text c="dimmed" size="sm">
          Ellenőrizze a megadott adatokat és mentse el a munkalapot.
        </Text>
      </div>

      <SectionCard title="Alap információk">
        <SimpleGrid cols={{ base: 2, sm: 3 }}>
          <Item label="Munkafolyamat azonosító" value={state.identifier} />
          <Item label="Külsős azonosító" value={state.externalId || '–'} />
          <Item label="Dolgozó" value={partnerName(state.workerPartnerId)} />
          <Item label="Kezdés dátuma" value={fmtDate(state.startDate)} />
          <Item label="Befejezés dátuma" value={fmtDate(state.endDate)} />
          <Item label="Kiadás dátuma" value={fmtDate(state.issueDate)} />
          <Item label="Eszköz neve" value={asset?.name ?? '–'} />
          <Item label="Rendszám" value={asset?.license_plate ?? '–'} />
          <Item label="Munkafolyamat típusa" value={workTypeName} />
          <Item label="Induló üzemóra" value={fmt(state.startingEngineHours)} />
          <Item label="Záró üzemóra" value={fmt(state.endingEngineHours)} />
          <Item label="Tankolt mennyiség" value={fmt(state.refueledL, ' l')} />
          <Item label="Felhasznált üzemanyag" value={fmt(state.fuelUsedL, ' l')} />
        </SimpleGrid>
        {state.notes && (
          <>
            <Text size="xs" c="dimmed" mt="md">
              Munkalap leírása
            </Text>
            <Text size="sm">{state.notes}</Text>
          </>
        )}
      </SectionCard>

      {state.useMixture && state.mixtures.length > 0 && (
        <SectionCard title="Keverékek">
          <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }}>
            {state.mixtures.map((m, i) => (
              <Card key={i} padding="sm" bg="var(--mantine-color-default-hover)" withBorder={false}>
                <Text fw={600} size="sm" mb={4}>
                  {m.name || `Keverék ${i + 1}`}
                </Text>
                {m.items.map((it) => (
                  <Text key={it.materialId} size="xs">
                    {material(it.materialId)?.name}: {fmt(it.dosePerHa)}{' '}
                    {material(it.materialId)?.unit}/ha
                  </Text>
                ))}
              </Card>
            ))}
          </SimpleGrid>
        </SectionCard>
      )}

      <SectionCard title="Munkával érintett területek">
        {state.rows.length === 0 ? (
          <Text size="sm" c="dimmed">
            Ehhez a munkalaphoz még nem adtál hozzá munkafolyamatot.
          </Text>
        ) : (
          <Table.ScrollContainer minWidth={560}>
            <Table verticalSpacing="xs">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Terület</Table.Th>
                  <Table.Th>Munkavégzés</Table.Th>
                  <Table.Th>Státusz</Table.Th>
                  <Table.Th>Kijuttatott anyagok</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {state.rows.map((r) => (
                  <Table.Tr key={r.fieldId}>
                    <Table.Td>
                      <Text size="sm" fw={600}>
                        {fieldName(r.fieldId)}
                      </Text>
                    </Table.Td>
                    <Table.Td>{fmtHa(Number(r.workedAreaHa ?? r.plannedAreaHa))}</Table.Td>
                    <Table.Td>
                      <Badge variant="light" color={WORK_ROW_STATUS_COLORS[r.status]}>
                        {WORK_ROW_STATUS_LABELS[r.status]}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      {r.materials
                        .filter((m) => m.totalAmount != null || m.dosePerHa != null)
                        .map((m) => (
                          <Text key={m.materialId} size="xs">
                            {material(m.materialId)?.name}: {fmt(m.dosePerHa)}{' '}
                            {material(m.materialId)?.unit}/ha — összesen{' '}
                            {fmt(m.totalAmount, ` ${material(m.materialId)?.unit}`)}
                          </Text>
                        ))}
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        )}
      </SectionCard>
    </Stack>
  );
}
