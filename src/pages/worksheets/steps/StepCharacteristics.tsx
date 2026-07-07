import {
  Group,
  MultiSelect,
  SegmentedControl,
  Select,
  Stack,
  Switch,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { IconSearch } from '@tabler/icons-react';
import { useMemo, useState } from 'react';
import { Badge, Checkbox, Table } from '@mantine/core';
import { fmtHa } from '../../../lib/format';
import { round4 } from '../../../lib/format';
import FieldsMap from '../../fields/FieldsMap';
import type { StepProps } from '../wizardTypes';

export default function StepCharacteristics({ state, patch, data }: StepProps) {
  const [fieldView, setFieldView] = useState<'list' | 'map'>('list');
  const [fieldSearch, setFieldSearch] = useState('');

  const totalArea = useMemo(
    () =>
      round4(
        state.fieldIds.reduce(
          (s, id) => s + Number(data.fields.find((f) => f.id === id)?.size_ha ?? 0),
          0,
        ),
      ),
    [state.fieldIds, data.fields],
  );

  const visibleFields = useMemo(() => {
    const q = fieldSearch.trim().toLowerCase();
    if (!q) return data.fields;
    return data.fields.filter((f) => f.name.toLowerCase().includes(q));
  }, [data.fields, fieldSearch]);

  const toggleField = (id: string) => {
    patch({
      fieldIds: state.fieldIds.includes(id)
        ? state.fieldIds.filter((x) => x !== id)
        : [...state.fieldIds, id],
    });
  };

  return (
    <Stack>
      <div>
        <Title order={4}>Jellemzők kiválasztása</Title>
        <Text c="dimmed" size="sm">
          Válaszd ki a munkát, területeket, input anyagokat.
        </Text>
      </div>

      <Select
        label="Válassz munkát"
        placeholder="Válassz munkatípust"
        withAsterisk
        searchable
        data={data.workTypes.map((w) => ({ value: w.id, label: w.name }))}
        value={state.workTypeId}
        onChange={(v) => patch({ workTypeId: v })}
      />

      <MultiSelect
        label="Válassz input anyagot"
        placeholder={state.materialIds.length ? '' : 'Input anyagok'}
        searchable
        data={data.materials.map((m) => ({ value: m.id, label: m.name }))}
        value={state.materialIds}
        onChange={(v) => patch({ materialIds: v })}
      />

      <Switch
        label="Használ keveréket?"
        description="Ha bekapcsolod, a következő lépésben keverékeket adhatsz meg a kiválasztott anyagokból."
        checked={state.useMixture}
        onChange={(e) => patch({ useMixture: e.currentTarget.checked })}
        color="forest"
      />

      <div>
        <Group justify="space-between" mb="xs" wrap="wrap">
          <Text fw={600} size="sm">
            Válassz területet: <span style={{ color: 'var(--mantine-color-red-6)' }}>*</span>
          </Text>
          <Group gap="md">
            <Text size="sm">
              Választott területek: <b>{state.fieldIds.length} db</b>
            </Text>
            <Text size="sm">
              Össz terület: <b>{fmtHa(totalArea)}</b>
            </Text>
          </Group>
        </Group>

        <Group mb="xs" gap="xs">
          <SegmentedControl
            value={fieldView}
            onChange={(v) => setFieldView(v as 'list' | 'map')}
            data={[
              { value: 'list', label: 'Lista' },
              { value: 'map', label: 'Térkép' },
            ]}
            size="xs"
          />
          {fieldView === 'list' && (
            <TextInput
              placeholder="Szűrj területekre"
              size="xs"
              leftSection={<IconSearch size={14} />}
              value={fieldSearch}
              onChange={(e) => setFieldSearch(e.currentTarget.value)}
            />
          )}
        </Group>

        {fieldView === 'map' ? (
          <FieldsMap
            fields={data.fields}
            height={420}
            selectedIds={state.fieldIds}
            onSelect={(f) => toggleField(f.id)}
          />
        ) : (
          <Table.ScrollContainer minWidth={480}>
            <Table verticalSpacing="xs" highlightOnHover>
              <Table.Tbody>
                {visibleFields.map((f) => {
                  const checked = state.fieldIds.includes(f.id);
                  return (
                    <Table.Tr
                      key={f.id}
                      onClick={() => toggleField(f.id)}
                      style={{ cursor: 'pointer' }}
                      bg={checked ? 'var(--mantine-color-forest-0)' : undefined}
                    >
                      <Table.Td w={36}>
                        <Checkbox checked={checked} onChange={() => toggleField(f.id)} color="forest" />
                      </Table.Td>
                      <Table.Td>
                        <Text size="sm" fw={checked ? 700 : 500}>
                          {f.name}
                        </Text>
                      </Table.Td>
                      <Table.Td>{f.crop ?? '–'}</Table.Td>
                      <Table.Td ta="right">
                        <Badge variant="light" color="gray">
                          {fmtHa(Number(f.size_ha))}
                        </Badge>
                      </Table.Td>
                    </Table.Tr>
                  );
                })}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        )}
      </div>
    </Stack>
  );
}
