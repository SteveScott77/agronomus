import { Button, Group, Select, Stack, Textarea, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { useState } from 'react';
import CrudPage from '../../components/CrudPage';
import { useActiveCompany } from '../../context/CompanyProvider';
import { supabase } from '../../lib/supabase';
import { useTable } from '../../lib/useTable';
import type { Asset, AssetCategory, Partner } from '../../lib/types';

function AssetForm({
  row,
  companyId,
  categories,
  partners,
  onDone,
}: {
  row: Asset | null;
  companyId: string;
  categories: AssetCategory[];
  partners: Partner[];
  onDone: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const form = useForm({
    initialValues: {
      name: row?.name ?? '',
      category_id: row?.category_id ?? null,
      license_plate: row?.license_plate ?? '',
      chassis_number: row?.chassis_number ?? '',
      owner_partner_id: row?.owner_partner_id ?? null,
      operator_partner_id: row?.operator_partner_id ?? null,
      description: row?.description ?? '',
    },
    validate: { name: (v) => (v.trim() ? null : 'A név megadása kötelező') },
  });

  const partnerOptions = partners.map((p) => ({ value: p.id, label: p.name }));

  const submit = form.onSubmit(async (values) => {
    setSaving(true);
    const payload = {
      company_id: companyId,
      name: values.name.trim(),
      category_id: values.category_id,
      license_plate: values.license_plate || null,
      chassis_number: values.chassis_number || null,
      owner_partner_id: values.owner_partner_id,
      operator_partner_id: values.operator_partner_id,
      description: values.description || null,
    };
    const { error } = row
      ? await supabase.from('assets').update(payload).eq('id', row.id)
      : await supabase.from('assets').insert(payload);
    setSaving(false);
    if (error) {
      notifications.show({ color: 'red', title: 'Hiba történt az eszköz mentése során', message: error.message });
      return;
    }
    notifications.show({ color: 'forest', title: 'Mentve', message: 'Az eszköz sikeresen mentve lett.' });
    onDone();
  });

  return (
    <form onSubmit={submit}>
      <Stack>
        <TextInput label="Eszköz neve" placeholder="Add meg az eszköz nevét" withAsterisk {...form.getInputProps('name')} />
        <Select
          label="Eszköz kategória"
          placeholder="Válaszd ki az eszköz kategóriáját"
          data={categories.map((c) => ({ value: c.id, label: c.name }))}
          clearable
          searchable
          {...form.getInputProps('category_id')}
        />
        <TextInput label="Rendszám" placeholder="Add meg az eszköz rendszámát (ha van)" {...form.getInputProps('license_plate')} />
        <TextInput label="Alvázszám" placeholder="Add meg az eszköz alvázszámát (ha van)" {...form.getInputProps('chassis_number')} />
        <Select
          label="Tulajdonos"
          placeholder="Válaszd ki a tulajdonost"
          data={partnerOptions}
          clearable
          searchable
          {...form.getInputProps('owner_partner_id')}
        />
        <Select
          label="Üzemeltető"
          placeholder="Válaszd ki az üzemeltetőt"
          data={partnerOptions}
          clearable
          searchable
          {...form.getInputProps('operator_partner_id')}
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

export default function AssetsPage() {
  const company = useActiveCompany();
  const { rows, loading, refetch } = useTable<Asset>('assets', company.id);
  const { rows: categories } = useTable<AssetCategory>('asset_categories', company.id);
  const { rows: partners } = useTable<Partner>('partners', company.id);

  const categoryName = (id: string | null) => categories.find((c) => c.id === id)?.name ?? '–';

  return (
    <CrudPage<Asset>
      title="Eszközök"
      description="Kezeld az eszközöket."
      table="assets"
      addLabel="Eszköz hozzáadása"
      deleteConfirm="Biztosan törölni szeretnéd az eszközt? Ez a művelet nem visszavonható."
      emptyDescription="Még nincsenek eszközök a rendszerben."
      columns={[
        { key: 'name', label: 'Eszköz neve' },
        { key: 'category', label: 'Kategória', render: (r) => categoryName(r.category_id) },
        { key: 'license_plate', label: 'Rendszám' },
        { key: 'chassis_number', label: 'Alvázszám' },
      ]}
      rows={rows}
      loading={loading}
      refetch={refetch}
      renderForm={(row, onDone) => (
        <AssetForm row={row} companyId={company.id} categories={categories} partners={partners} onDone={onDone} />
      )}
    />
  );
}
