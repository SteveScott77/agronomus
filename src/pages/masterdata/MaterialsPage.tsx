import { Button, Group, NumberInput, Select, Stack, Textarea, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { useState } from 'react';
import CrudPage from '../../components/CrudPage';
import { useActiveCompany } from '../../context/CompanyProvider';
import { fmtFt } from '../../lib/format';
import { supabase } from '../../lib/supabase';
import { useTable } from '../../lib/useTable';
import type { Material } from '../../lib/types';

function MaterialForm({ row, companyId, onDone }: { row: Material | null; companyId: string; onDone: () => void }) {
  const [saving, setSaving] = useState(false);
  const form = useForm({
    initialValues: {
      name: row?.name ?? '',
      unit: row?.unit ?? 'l',
      price_per_unit: row?.price_per_unit ?? ('' as number | ''),
      description: row?.description ?? '',
    },
    validate: { name: (v) => (v.trim() ? null : 'A név megadása kötelező') },
  });

  const submit = form.onSubmit(async (values) => {
    setSaving(true);
    const payload = {
      company_id: companyId,
      name: values.name.trim(),
      unit: values.unit,
      price_per_unit: values.price_per_unit === '' ? null : values.price_per_unit,
      description: values.description || null,
    };
    const { error } = row
      ? await supabase.from('materials').update(payload).eq('id', row.id)
      : await supabase.from('materials').insert(payload);
    setSaving(false);
    if (error) {
      notifications.show({ color: 'red', title: 'Hiba történt az anyag mentése során', message: error.message });
      return;
    }
    notifications.show({ color: 'forest', title: 'Mentve', message: 'Az anyag sikeresen mentve lett.' });
    onDone();
  });

  return (
    <form onSubmit={submit}>
      <Stack>
        <TextInput label="Név" placeholder="pl. Limus" withAsterisk {...form.getInputProps('name')} />
        <Select
          label="Mértékegység"
          description="A dózis ebben az egységben értendő hektáronként"
          data={[
            { value: 'l', label: 'liter (l, dózis: l/ha)' },
            { value: 'kg', label: 'kilogramm (kg, dózis: kg/ha)' },
          ]}
          allowDeselect={false}
          {...form.getInputProps('unit')}
        />
        <NumberInput
          label="Egységár (Ft)"
          description="Az input anyagok értékének számításához"
          min={0}
          thousandSeparator=" "
          {...form.getInputProps('price_per_unit')}
        />
        <Textarea label="Leírás" autosize minRows={2} {...form.getInputProps('description')} />
        <Group justify="flex-end">
          <Button type="submit" loading={saving}>
            Mentés
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

export default function MaterialsPage() {
  const company = useActiveCompany();
  const { rows, loading, refetch } = useTable<Material>('materials', company.id);

  return (
    <CrudPage<Material>
      title="Anyagok"
      description="Kezeld az anyagokat."
      table="materials"
      addLabel="Anyag hozzáadása"
      deleteConfirm="Biztosan törölni szeretnéd az anyagot? Ez a művelet nem visszavonható."
      emptyDescription="Hozzáadhatsz új anyagokat a rendszerbe az 'Anyag hozzáadása' gomb segítségével."
      columns={[
        { key: 'name', label: 'Név' },
        { key: 'unit', label: 'Egység', render: (r) => `${r.unit} (${r.unit}/ha)` },
        { key: 'price_per_unit', label: 'Egységár', render: (r) => fmtFt(r.price_per_unit) },
        { key: 'description', label: 'Leírás' },
      ]}
      rows={rows}
      loading={loading}
      refetch={refetch}
      renderForm={(row, onDone) => <MaterialForm row={row} companyId={company.id} onDone={onDone} />}
    />
  );
}
