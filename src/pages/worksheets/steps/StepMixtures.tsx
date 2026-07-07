import {
  ActionIcon,
  Alert,
  Button,
  Card,
  Group,
  MultiSelect,
  NumberInput,
  SimpleGrid,
  Stack,
  Text,
  Title,
  Tooltip,
} from '@mantine/core';
import { IconFlask, IconPlus, IconTrash } from '@tabler/icons-react';
import type { StepProps } from '../wizardTypes';

const MAX_MIXTURES = 3;

export default function StepMixtures({ state, patch, data }: StepProps) {
  const materialName = (id: string) => data.materials.find((m) => m.id === id)?.name ?? '?';
  const materialUnit = (id: string) => data.materials.find((m) => m.id === id)?.unit ?? 'l';

  if (!state.useMixture) {
    return (
      <Alert color="gray" icon={<IconFlask size={18} />} title="Ez a munkalap nem használ keveréket">
        Az előző lépésben kikapcsoltad a keverék használatát — folytasd a következő lépéssel,
        vagy kapcsold vissza, ha mégis keverékkel dolgozol.
      </Alert>
    );
  }

  const addMixture = () => {
    patch({
      mixtures: [
        ...state.mixtures,
        { name: `Keverék ${state.mixtures.length + 1}`, items: [] },
      ],
    });
  };

  const removeMixture = (index: number) => {
    patch({ mixtures: state.mixtures.filter((_, i) => i !== index) });
  };

  const setMixtureMaterials = (index: number, materialIds: string[]) => {
    patch({
      mixtures: state.mixtures.map((m, i) =>
        i === index
          ? {
              ...m,
              items: materialIds.map(
                (materialId) =>
                  m.items.find((it) => it.materialId === materialId) ?? {
                    materialId,
                    dosePerHa: 0,
                  },
              ),
            }
          : m,
      ),
    });
  };

  const setDose = (index: number, materialId: string, dose: number) => {
    patch({
      mixtures: state.mixtures.map((m, i) =>
        i === index
          ? {
              ...m,
              items: m.items.map((it) =>
                it.materialId === materialId ? { ...it, dosePerHa: dose } : it,
              ),
            }
          : m,
      ),
    });
  };

  return (
    <Stack>
      <Group justify="space-between">
        <div>
          <Title order={4}>Keverékek</Title>
          <Text c="dimmed" size="sm">
            Keverékek megadása a munkához. ({state.mixtures.length} / {MAX_MIXTURES})
          </Text>
        </div>
        <Button
          variant="default"
          leftSection={<IconPlus size={16} />}
          onClick={addMixture}
          disabled={state.mixtures.length >= MAX_MIXTURES}
        >
          Keverék hozzáadása
        </Button>
      </Group>

      {state.mixtures.length === 0 && (
        <Alert color="yellow" title="Még nincs keverék">
          Adj hozzá legalább egy keveréket a „Keverék hozzáadása" gombbal.
        </Alert>
      )}

      {state.mixtures.map((mixture, i) => (
        <Card key={i} padding="lg">
          <Group justify="space-between" mb="sm">
            <Text fw={700}>{mixture.name || `Keverék ${i + 1}`}</Text>
            <Tooltip label="Keverék törlése">
              <ActionIcon variant="light" color="red" onClick={() => removeMixture(i)}>
                <IconTrash size={16} />
              </ActionIcon>
            </Tooltip>
          </Group>
          <MultiSelect
            label="Válassz vegyszereket a keverékhez"
            placeholder={mixture.items.length ? '' : 'Vegyszerek'}
            searchable
            data={data.materials
              .filter((m) => state.materialIds.includes(m.id))
              .map((m) => ({ value: m.id, label: m.name }))}
            value={mixture.items.map((it) => it.materialId)}
            onChange={(v) => setMixtureMaterials(i, v)}
            mb="sm"
          />
          {mixture.items.length > 0 && (
            <SimpleGrid cols={{ base: 1, xs: 2, md: 3 }}>
              {mixture.items.map((it) => (
                <Card key={it.materialId} padding="sm" bg="var(--mantine-color-default-hover)" withBorder={false}>
                  <Text size="sm" fw={600} mb={4}>
                    {materialName(it.materialId)}
                  </Text>
                  <NumberInput
                    label={`Dózis (${materialUnit(it.materialId)}/ha)`}
                    min={0}
                    decimalScale={3}
                    value={it.dosePerHa}
                    onChange={(v) => setDose(i, it.materialId, v === '' ? 0 : Number(v))}
                  />
                </Card>
              ))}
            </SimpleGrid>
          )}
        </Card>
      ))}
    </Stack>
  );
}
