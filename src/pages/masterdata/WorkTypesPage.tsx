import { Badge, Button, Group, Select, Stack, Textarea, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { useState } from 'react';
import CrudPage from '../../components/CrudPage';
import { useActiveCompany } from '../../context/CompanyProvider';
import { supabase } from '../../lib/supabase';
import { useTable } from '../../lib/useTable';
import type { WorkType } from '../../lib/types';

function WorkTypeForm({ row, companyId, onDone }: { row: WorkType | null; companyId: string; onDone: () => void }) {
  const [saving, setSaving] = useState(false);
  const form = useForm({
    initialValues: {
      name: row?.name ?? '',
      work_mode: row?.work_mode ?? 'machine',
      description: row?.description ?? '',
    },
    validate: { name: (v) => (v.trim() ? null : 'A név megadása kötelező') },
  });

  const submit = form.onSubmit(async (values) => {
    setSaving(true);
    const payload = {
      company_id: companyId,
      name: values.name.trim(),
      work_mode: values.work_mode,
      description: values.description || null,
    };
    const { error } = row
      ? await supabase.from('work_types').update(payload).eq('id', row.id)
      : await supabase.from('work_types').insert(payload);
    setSaving(false);
    if (error) {
      notifications.show({ color: 'red', title: 'Hiba történt a munkatípus mentése során', message: error.message });
      return;
    }
    notifications.show({ color: 'forest', title: 'Mentve', message: 'Munkatípus sikeresen mentve.' });
    onDone();
  });

  return (
    <form onSubmit={submit}>
      <Stack>
        <TextInput label="Név" placeholder="pl. Permetezés" withAsterisk {...form.getInputProps('name')} />
        <Select
          label="Munkavégzés módja"
          data={[
            { value: 'machine', label: 'Gépi munka' },
            { value: 'manual', label: 'Kézi munka' },
          ]}
          allowDeselect={false}
          {...form.getInputProps('work_mode')}
        />
        <Textarea label="Munkatípus leírása" autosize minRows={2} {...form.getInputProps('description')} />
        <Group justify="flex-end">
          <Button type="submit" loading={saving}>
            Mentés
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

export default function WorkTypesPage() {
  const company = useActiveCompany();
  const { rows, loading, refetch } = useTable<WorkType>('work_types', company.id);

  return (
    <CrudPage<WorkType>
      title="Munka típusok"
      description="Tartsd számon és kezeld a munkatípusaidat."
      table="work_types"
      addLabel="Munkatípus hozzáadása"
      deleteConfirm="Biztosan törölni szeretnéd a munkatípust? Ez a művelet nem visszavonható."
      emptyDescription="Még nincsenek munkatípusok a rendszerben."
      columns={[
        { key: 'name', label: 'Név' },
        {
          key: 'work_mode',
          label: 'Mód',
          render: (r) => (
            <Badge variant="light" color={r.work_mode === 'machine' ? 'harvest' : 'teal'}>
              {r.work_mode === 'machine' ? 'Gépi munka' : 'Kézi munka'}
            </Badge>
          ),
        },
        { key: 'description', label: 'Leírás' },
      ]}
      rows={rows}
      loading={loading}
      refetch={refetch}
      renderForm={(row, onDone) => <WorkTypeForm row={row} companyId={company.id} onDone={onDone} />}
    />
  );
}
