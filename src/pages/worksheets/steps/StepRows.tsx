import {
  Alert,
  Badge,
  Button,
  Card,
  Divider,
  Grid,
  Group,
  NumberInput,
  Select,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { IconCalculator, IconCircleCheck } from '@tabler/icons-react';
import { useState } from 'react';
import { fmt, fmtHa, round2, round4 } from '../../../lib/format';
import {
  WORK_ROW_STATUS_COLORS,
  WORK_ROW_STATUS_LABELS,
  type WorkRowStatus,
} from '../../../lib/types';
import type { StepProps } from '../wizardTypes';
import type { WizardRow } from '../worksheetApi';

function rowArea(row: WizardRow): number {
  return Number(row.workedAreaHa ?? row.plannedAreaHa ?? 0);
}

export default function StepRows({ state, patch, data }: StepProps) {
  const [totals, setTotals] = useState<Record<string, number | ''>>({});

  const fieldName = (id: string) => data.fields.find((f) => f.id === id)?.name ?? '?';
  const material = (id: string) => data.materials.find((m) => m.id === id);
  const workTypeName = data.workTypes.find((w) => w.id === state.workTypeId)?.name ?? '–';

  const totalArea = round4(state.rows.reduce((s, r) => s + Number(r.plannedAreaHa), 0));
  const workedArea = round4(state.rows.reduce((s, r) => s + rowArea(r), 0));

  const updateRow = (fieldId: string, partial: Partial<WizardRow>) => {
    patch({
      rows: state.rows.map((r) => (r.fieldId === fieldId ? { ...r, ...partial } : r)),
    });
  };

  const updateRowMaterial = (
    fieldId: string,
    materialId: string,
    partial: { dosePerHa?: number | null; totalAmount?: number | null },
  ) => {
    patch({
      rows: state.rows.map((r) =>
        r.fieldId === fieldId
          ? {
              ...r,
              materials: r.materials.map((m) =>
                m.materialId === materialId ? { ...m, ...partial } : m,
              ),
            }
          : r,
      ),
    });
  };

  /** Distributes the entered total amount of a material across rows, proportionally to area. */
  const distribute = (materialId: string) => {
    const total = totals[materialId];
    if (total === '' || total == null || Number(total) <= 0) return null;
    const area = state.rows.reduce((s, r) => s + rowArea(r), 0);
    if (area <= 0) return null;
    let allocated = 0;
    const allocation = state.rows.map((r) => {
      const a = rowArea(r);
      const amount = round2((Number(total) * a) / area);
      allocated += amount;
      return {
        fieldId: r.fieldId,
        totalAmount: amount,
        dosePerHa: a > 0 ? round2(amount / a) : 0,
      };
    });
    return { allocation, allocated: round2(allocated), difference: round2(Number(total) - allocated) };
  };

  const acceptDistribution = (materialId: string) => {
    const result = distribute(materialId);
    if (!result) return;
    patch({
      rows: state.rows.map((r) => {
        const alloc = result.allocation.find((a) => a.fieldId === r.fieldId)!;
        return {
          ...r,
          materials: r.materials.map((m) =>
            m.materialId === materialId
              ? { ...m, dosePerHa: alloc.dosePerHa, totalAmount: alloc.totalAmount }
              : m,
          ),
        };
      }),
    });
  };

  if (state.rows.length === 0) {
    return (
      <Alert color="yellow" title="Nincsenek kiválasztott területek">
        Kérjük, válassz területet a korábbi lépésben.
      </Alert>
    );
  }

  return (
    <Stack>
      <div>
        <Title order={4}>Munkasorok kezelése</Title>
        <Text c="dimmed" size="sm">
          Add meg a munkasorokhoz szükséges információkat.
        </Text>
      </div>

      <Grid gap="lg">
        <Grid.Col span={{ base: 12, md: state.materialIds.length ? 8 : 12 }}>
          <Stack>
            {state.rows.map((row) => (
              <Card key={row.fieldId} padding="lg">
                <Group justify="space-between" mb="xs" wrap="wrap">
                  <div>
                    <Text fw={700}>{fieldName(row.fieldId)}</Text>
                    <Text size="sm" c="dimmed">
                      {workTypeName} | {fmtHa(row.plannedAreaHa)}
                    </Text>
                  </div>
                  <Select
                    value={row.status}
                    onChange={(v) => v && updateRow(row.fieldId, { status: v as WorkRowStatus })}
                    data={Object.entries(WORK_ROW_STATUS_LABELS).map(([value, label]) => ({ value, label }))}
                    allowDeselect={false}
                    w={220}
                    leftSection={
                      <Badge color={WORK_ROW_STATUS_COLORS[row.status]} size="xs" circle />
                    }
                  />
                </Group>
                <Divider mb="sm" />
                <SimpleGrid cols={{ base: 1, xs: 2 }}>
                  <NumberInput
                    label="Munkavégzés mérete (ha)"
                    min={0}
                    decimalScale={4}
                    value={row.workedAreaHa ?? ''}
                    onChange={(v) =>
                      updateRow(row.fieldId, { workedAreaHa: v === '' ? null : Number(v) })
                    }
                  />
                </SimpleGrid>
                {row.materials.length > 0 && (
                  <SimpleGrid cols={{ base: 1, xs: 2 }} mt="sm">
                    {row.materials.map((m) => {
                      const mat = material(m.materialId);
                      return (
                        <Card
                          key={m.materialId}
                          padding="sm"
                          bg="var(--mantine-color-default-hover)"
                          withBorder={false}
                        >
                          <Text size="sm" fw={600} mb={4}>
                            {mat?.name}
                          </Text>
                          <Group grow>
                            <NumberInput
                              label={`Dózis (${mat?.unit}/ha)`}
                              size="xs"
                              min={0}
                              decimalScale={3}
                              value={m.dosePerHa ?? ''}
                              onChange={(v) =>
                                updateRowMaterial(row.fieldId, m.materialId, {
                                  dosePerHa: v === '' ? null : Number(v),
                                })
                              }
                            />
                            <NumberInput
                              label={`Kijuttatva (${mat?.unit})`}
                              size="xs"
                              min={0}
                              decimalScale={3}
                              value={m.totalAmount ?? ''}
                              onChange={(v) =>
                                updateRowMaterial(row.fieldId, m.materialId, {
                                  totalAmount: v === '' ? null : Number(v),
                                })
                              }
                            />
                          </Group>
                        </Card>
                      );
                    })}
                  </SimpleGrid>
                )}
              </Card>
            ))}
          </Stack>
        </Grid.Col>

        {state.materialIds.length > 0 && (
          <Grid.Col span={{ base: 12, md: 4 }}>
            <Card padding="lg" style={{ position: 'sticky', top: 76 }}>
              <Title order={5} mb={4}>
                Input anyagok
              </Title>
              <Text size="xs" c="dimmed" mb="md">
                Össz terület: {fmtHa(totalArea)} | Végzett munka: {fmtHa(workedArea)}
              </Text>
              <Stack gap="lg">
                {state.materialIds.map((materialId) => {
                  const mat = material(materialId);
                  const preview = distribute(materialId);
                  return (
                    <div key={materialId}>
                      <Group justify="space-between" mb={4}>
                        <Text fw={600} size="sm">
                          {mat?.name}
                        </Text>
                        <IconCalculator size={16} color="var(--mantine-color-gray-5)" />
                      </Group>
                      <NumberInput
                        placeholder={`Összes kijuttatott mennyiség (${mat?.unit})`}
                        min={0}
                        decimalScale={3}
                        value={totals[materialId] ?? ''}
                        onChange={(v) =>
                          setTotals((t) => ({ ...t, [materialId]: v === '' ? '' : Number(v) }))
                        }
                        rightSection={<Text size="xs">{mat?.unit}</Text>}
                      />
                      {preview && (
                        <Text size="xs" mt={4}>
                          Sor ért.: <b>{fmt(preview.allocated, ` ${mat?.unit}`)}</b> | Kül.:{' '}
                          <Text
                            component="span"
                            size="xs"
                            fw={700}
                            c={Math.abs(preview.difference) < 0.05 ? 'teal' : 'red'}
                          >
                            {fmt(preview.difference, ` ${mat?.unit}`)}
                          </Text>
                        </Text>
                      )}
                      <Button
                        mt="xs"
                        size="xs"
                        fullWidth
                        variant="light"
                        leftSection={<IconCircleCheck size={14} />}
                        disabled={!preview}
                        onClick={() => acceptDistribution(materialId)}
                      >
                        Szétosztás elfogadása
                      </Button>
                    </div>
                  );
                })}
              </Stack>
            </Card>
          </Grid.Col>
        )}
      </Grid>
    </Stack>
  );
}
