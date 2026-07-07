import {
  Button,
  ColorInput,
  Divider,
  Group,
  NumberInput,
  Select,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { useState } from 'react';
import { polygonCenter, type LatLng } from '../../lib/geo';
import { supabase } from '../../lib/supabase';
import type { Field, Partner } from '../../lib/types';
import BoundaryEditor from './BoundaryEditor';

export default function FieldForm({
  row,
  companyId,
  partners,
  onDone,
}: {
  row: Field | null;
  companyId: string;
  partners: Partner[];
  onDone: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [boundary, setBoundary] = useState<LatLng[]>(row?.boundary ?? []);
  const form = useForm({
    initialValues: {
      name: row?.name ?? '',
      nickname: row?.nickname ?? '',
      size_ha: row?.size_ha ?? ('' as number | ''),
      crop: row?.crop ?? '',
      status: row?.status ?? 'active',
      location: row?.location ?? '',
      block_id: row?.block_id ?? '',
      topographical_number: row?.topographical_number ?? '',
      ownership: row?.ownership ?? '',
      owner_partner_id: row?.owner_partner_id ?? null,
      color: row?.color ?? '#2f9945',
      lat: row?.lat ?? ('' as number | ''),
      lng: row?.lng ?? ('' as number | ''),
      description: row?.description ?? '',
    },
    validate: {
      name: (v) => (v.trim() ? null : 'A név megadása kötelező'),
      size_ha: (v) => (v !== '' && Number(v) > 0 ? null : 'Adja meg a terület méretét'),
    },
  });

  const submit = form.onSubmit(async (values) => {
    setSaving(true);
    const center = boundary.length >= 3 ? polygonCenter(boundary) : null;
    const payload = {
      company_id: companyId,
      name: values.name.trim(),
      nickname: values.nickname || null,
      size_ha: Number(values.size_ha),
      crop: values.crop || null,
      status: values.status,
      location: values.location || null,
      block_id: values.block_id || null,
      topographical_number: values.topographical_number || null,
      ownership: values.ownership || null,
      owner_partner_id: values.owner_partner_id,
      color: values.color || null,
      boundary: boundary.length >= 3 ? boundary : null,
      lat: center ? center[0] : values.lat === '' ? null : Number(values.lat),
      lng: center ? center[1] : values.lng === '' ? null : Number(values.lng),
      description: values.description || null,
    };
    const { error } = row
      ? await supabase.from('fields').update(payload).eq('id', row.id)
      : await supabase.from('fields').insert(payload);
    setSaving(false);
    if (error) {
      notifications.show({ color: 'red', title: 'Hiba történt a terület mentése során', message: error.message });
      return;
    }
    notifications.show({ color: 'forest', title: 'Mentve', message: 'A terület sikeresen mentve lett.' });
    onDone();
  });

  return (
    <form onSubmit={submit}>
      <Stack>
        <Text size="sm" c="dimmed">
          A legszükségesebb információk megadása a területtel kapcsolatban.
        </Text>
        <TextInput label="Terület neve" placeholder="Adja meg a terület nevét" withAsterisk {...form.getInputProps('name')} />
        <SimpleGrid cols={2}>
          <TextInput label="Terület beceneve" placeholder="Adja meg a terület becenevét" {...form.getInputProps('nickname')} />
          <NumberInput
            label="Terület mérete (ha)"
            placeholder="Adja meg a terület méretét"
            withAsterisk
            min={0}
            decimalScale={4}
            {...form.getInputProps('size_ha')}
          />
        </SimpleGrid>
        <SimpleGrid cols={2}>
          <TextInput label="Termény" placeholder="pl. Őszi búza" {...form.getInputProps('crop')} />
          <Select
            label="Terület állapota"
            data={[
              { value: 'active', label: 'Aktív' },
              { value: 'fallow', label: 'Parlag' },
              { value: 'archived', label: 'Archivált' },
            ]}
            allowDeselect={false}
            {...form.getInputProps('status')}
          />
        </SimpleGrid>
        <TextInput label="Lokáció" placeholder="Adja meg a terület lokációját" {...form.getInputProps('location')} />

        <Divider label="Hivatalos azonosítók" labelPosition="left" />
        <SimpleGrid cols={2}>
          <TextInput label="Blokk azonosító" placeholder="Adja meg a blokk azonosítóját" {...form.getInputProps('block_id')} />
          <TextInput label="Topográfiai szám" placeholder="Adja meg a topográfiai számot" {...form.getInputProps('topographical_number')} />
        </SimpleGrid>
        <SimpleGrid cols={2}>
          <TextInput label="Tulajdoni jog" placeholder="pl. saját, bérelt" {...form.getInputProps('ownership')} />
          <Select
            label="Tulajdonos"
            placeholder="Válaszd ki a tulajdonost"
            data={partners.map((p) => ({ value: p.id, label: p.name }))}
            clearable
            searchable
            {...form.getInputProps('owner_partner_id')}
          />
        </SimpleGrid>

        <Divider label="Terület határa a térképen" labelPosition="left" />
        <ColorInput label="Terület színe" maw={220} {...form.getInputProps('color')} />
        <BoundaryEditor
          value={boundary}
          onChange={setBoundary}
          color={form.values.color || '#2f9945'}
        />

        <Textarea label="Terület leírása" placeholder="Adja meg a terület leírását" autosize minRows={2} {...form.getInputProps('description')} />
        <Group justify="flex-end">
          <Button type="submit" loading={saving}>
            Mentés
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
