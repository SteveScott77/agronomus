import { Badge, Button, Group, Select, Stack, Textarea, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { useState } from 'react';
import CrudPage from '../../components/CrudPage';
import { useActiveCompany } from '../../context/CompanyProvider';
import { supabase } from '../../lib/supabase';
import { useTable } from '../../lib/useTable';
import type { Partner } from '../../lib/types';

function PartnerForm({ row, companyId, onDone }: { row: Partner | null; companyId: string; onDone: () => void }) {
  const [saving, setSaving] = useState(false);
  const form = useForm({
    initialValues: {
      name: row?.name ?? '',
      partner_type: row?.partner_type ?? 'internal',
      external_id: row?.external_id ?? '',
      email: row?.email ?? '',
      phone: row?.phone ?? '',
      notes: row?.notes ?? '',
    },
    validate: { name: (v) => (v.trim() ? null : 'A név megadása kötelező') },
  });

  const submit = form.onSubmit(async (values) => {
    setSaving(true);
    const payload = {
      company_id: companyId,
      name: values.name.trim(),
      partner_type: values.partner_type,
      external_id: values.external_id || null,
      email: values.email || null,
      phone: values.phone || null,
      notes: values.notes || null,
    };
    const { error } = row
      ? await supabase.from('partners').update(payload).eq('id', row.id)
      : await supabase.from('partners').insert(payload);
    setSaving(false);
    if (error) {
      notifications.show({ color: 'red', title: 'Hiba történt a partner mentése során', message: error.message });
      return;
    }
    notifications.show({ color: 'forest', title: 'Mentve', message: 'A partner sikeresen mentve lett.' });
    onDone();
  });

  return (
    <form onSubmit={submit}>
      <Stack>
        <TextInput label="Név" placeholder="Partner neve" withAsterisk {...form.getInputProps('name')} />
        <Select
          label="Típus"
          data={[
            { value: 'internal', label: 'Belsős partner' },
            { value: 'external', label: 'Külsős partner' },
          ]}
          allowDeselect={false}
          {...form.getInputProps('partner_type')}
        />
        <TextInput label="Külsős azonosító" placeholder="pl. szerződésszám" {...form.getInputProps('external_id')} />
        <TextInput label="Email" placeholder="nev@ceg.hu" {...form.getInputProps('email')} />
        <TextInput label="Telefon" placeholder="+36 ..." {...form.getInputProps('phone')} />
        <Textarea label="Megjegyzés" autosize minRows={2} {...form.getInputProps('notes')} />
        <Group justify="flex-end">
          <Button type="submit" loading={saving}>
            Mentés
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

export default function PartnersPage() {
  const company = useActiveCompany();
  const { rows, loading, refetch } = useTable<Partner>('partners', company.id);

  return (
    <CrudPage<Partner>
      title="Partnerek"
      description="Tartsd számon és kezeld a partnereidet."
      table="partners"
      addLabel="Partner hozzáadása"
      deleteConfirm="Biztosan törölni szeretnéd a partnert? Ez a művelet nem visszavonható."
      emptyDescription="Hozzáadhatsz új partnereket a 'Partner hozzáadása' gomb segítségével."
      columns={[
        { key: 'name', label: 'Név' },
        {
          key: 'partner_type',
          label: 'Típus',
          render: (r) => (
            <Badge variant="light" color={r.partner_type === 'internal' ? 'forest' : 'blue'}>
              {r.partner_type === 'internal' ? 'Belsős' : 'Külsős'}
            </Badge>
          ),
        },
        { key: 'email', label: 'Email' },
        { key: 'phone', label: 'Telefon' },
      ]}
      rows={rows}
      loading={loading}
      refetch={refetch}
      renderForm={(row, onDone) => <PartnerForm row={row} companyId={company.id} onDone={onDone} />}
    />
  );
}
