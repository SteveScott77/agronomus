import { Button, Group, Stack, Textarea, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { useState } from 'react';
import CrudPage from '../../components/CrudPage';
import { useActiveCompany } from '../../context/CompanyProvider';
import { supabase } from '../../lib/supabase';
import { useTable } from '../../lib/useTable';
import type { AssetCategory } from '../../lib/types';

function CategoryForm({ row, companyId, onDone }: { row: AssetCategory | null; companyId: string; onDone: () => void }) {
  const [saving, setSaving] = useState(false);
  const form = useForm({
    initialValues: { name: row?.name ?? '', description: row?.description ?? '' },
    validate: { name: (v) => (v.trim() ? null : 'A név megadása kötelező') },
  });

  const submit = form.onSubmit(async (values) => {
    setSaving(true);
    const payload = {
      company_id: companyId,
      name: values.name.trim(),
      description: values.description || null,
    };
    const { error } = row
      ? await supabase.from('asset_categories').update(payload).eq('id', row.id)
      : await supabase.from('asset_categories').insert(payload);
    setSaving(false);
    if (error) {
      notifications.show({
        color: 'red',
        title: 'Hiba történt az eszköz kategória mentése során',
        message: error.message,
      });
      return;
    }
    notifications.show({ color: 'forest', title: 'Mentve', message: 'Eszköz kategória sikeresen mentve.' });
    onDone();
  });

  return (
    <form onSubmit={submit}>
      <Stack>
        <TextInput label="Név" placeholder="pl. Traktor" withAsterisk {...form.getInputProps('name')} />
        <Textarea label="Eszköz kategória leírása" autosize minRows={2} {...form.getInputProps('description')} />
        <Group justify="flex-end">
          <Button type="submit" loading={saving}>
            Mentés
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

export default function AssetCategoriesPage() {
  const company = useActiveCompany();
  const { rows, loading, refetch } = useTable<AssetCategory>('asset_categories', company.id);

  return (
    <CrudPage<AssetCategory>
      title="Eszköz kategóriák"
      description="Kezeld az eszköz kategóriákat."
      table="asset_categories"
      addLabel="Eszköz kategória hozzáadása"
      deleteConfirm="Biztosan törölni szeretnéd az eszköz kategóriát? Ez a művelet nem visszavonható."
      emptyDescription="Még nincsenek eszköz kategóriák a rendszerben."
      columns={[
        { key: 'name', label: 'Név' },
        { key: 'description', label: 'Leírás' },
      ]}
      rows={rows}
      loading={loading}
      refetch={refetch}
      renderForm={(row, onDone) => <CategoryForm row={row} companyId={company.id} onDone={onDone} />}
    />
  );
}
