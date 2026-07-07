import { Button, PasswordInput, Stack } from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import AuthShell from './AuthShell';

export default function ResetPassword() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const form = useForm({
    initialValues: { password: '', confirm: '' },
    validate: {
      password: (v) => (v.length >= 6 ? null : 'A jelszó legalább 6 karakter'),
      confirm: (v, values) => (v === values.password ? null : 'A jelszavak nem egyeznek'),
    },
  });

  const submit = form.onSubmit(async ({ password }) => {
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      notifications.show({ color: 'red', title: 'Hiba', message: error.message });
      return;
    }
    notifications.show({ color: 'forest', title: 'Siker', message: 'A jelszavad frissítve lett.' });
    navigate('/otthon');
  });

  return (
    <AuthShell title="Új jelszó megadása">
      <form onSubmit={submit}>
        <Stack>
          <PasswordInput label="Új jelszó" {...form.getInputProps('password')} />
          <PasswordInput label="Új jelszó megerősítése" {...form.getInputProps('confirm')} />
          <Button type="submit" loading={loading} fullWidth>
            Jelszó mentése
          </Button>
        </Stack>
      </form>
    </AuthShell>
  );
}
