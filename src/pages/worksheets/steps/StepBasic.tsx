import { NumberInput, Select, SimpleGrid, Stack, Text, Textarea, TextInput, Title } from '@mantine/core';
import { DateInput } from '@mantine/dates';
import type { StepProps } from '../wizardTypes';

export default function StepBasic({ state, patch, data }: StepProps) {
  return (
    <Stack>
      <div>
        <Title order={4}>Alap információk</Title>
        <Text c="dimmed" size="sm">
          A legszükségesebb információk megadása a munkalappal kapcsolatban.
        </Text>
      </div>

      <SimpleGrid cols={{ base: 1, sm: 2 }}>
        <TextInput
          label="Munkafolyamat azonosító"
          value={state.identifier}
          onChange={(e) => patch({ identifier: e.currentTarget.value })}
        />
        <TextInput
          label="Külsős azonosító"
          placeholder="Külsős azonosító"
          value={state.externalId}
          onChange={(e) => patch({ externalId: e.currentTarget.value })}
        />
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, sm: 2 }}>
        <Select
          label="Munkavégző"
          placeholder="Válassz egy munkást"
          withAsterisk
          searchable
          data={data.partners.map((p) => ({ value: p.id, label: p.name }))}
          value={state.workerPartnerId}
          onChange={(v) => patch({ workerPartnerId: v })}
        />
        <Select
          label="Eszköz"
          placeholder="Válassz eszközt"
          searchable
          clearable
          data={data.assets.map((a) => ({
            value: a.id,
            label: a.license_plate ? `${a.name} (${a.license_plate})` : a.name,
          }))}
          value={state.assetId}
          onChange={(v) => patch({ assetId: v })}
        />
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, sm: 3 }}>
        <DateInput
          label="Kezdés dátuma"
          withAsterisk
          valueFormat="YYYY.MM.DD."
          value={state.startDate}
          onChange={(v) => patch({ startDate: v })}
        />
        <DateInput
          label="Befejezés dátuma"
          valueFormat="YYYY.MM.DD."
          clearable
          value={state.endDate}
          onChange={(v) => patch({ endDate: v })}
        />
        <DateInput
          label="Kiadás dátuma"
          valueFormat="YYYY.MM.DD."
          clearable
          value={state.issueDate}
          onChange={(v) => patch({ issueDate: v })}
        />
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, sm: 2 }}>
        <NumberInput
          label="Induló üzemóra"
          min={0}
          value={state.startingEngineHours ?? ''}
          onChange={(v) => patch({ startingEngineHours: v === '' ? null : Number(v) })}
        />
        <NumberInput
          label="Záró üzemóra"
          min={0}
          value={state.endingEngineHours ?? ''}
          onChange={(v) => patch({ endingEngineHours: v === '' ? null : Number(v) })}
        />
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, sm: 2 }}>
        <NumberInput
          label="Tankolt mennyiség (l)"
          min={0}
          value={state.refueledL ?? ''}
          onChange={(v) => patch({ refueledL: v === '' ? null : Number(v) })}
        />
        <NumberInput
          label="Felhasznált üzemanyag (l)"
          description="Felhasznált üzemanyag mennyisége literben"
          min={0}
          value={state.fuelUsedL ?? ''}
          onChange={(v) => patch({ fuelUsedL: v === '' ? null : Number(v) })}
        />
      </SimpleGrid>

      <Textarea
        label="Megjegyzés"
        placeholder="Írja be a megjegyzést"
        autosize
        minRows={3}
        value={state.notes}
        onChange={(e) => patch({ notes: e.currentTarget.value })}
      />
    </Stack>
  );
}
