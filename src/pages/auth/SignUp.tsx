import { Anchor, Button, PasswordInput, Stack, Text, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import AuthShell from './AuthShell';

export default function SignUp() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const form = useForm({
    initialValues: { email: '', password: '', confirm: '' },
    validate: {
      email: (v) => (/^\S+@\S+\.\S+$/.test(v) ? null : 'Érvényes email címet adj meg'),
      password: (v) => (v.length >= 6 ? null : 'A jelszó legalább 6 karakter'),
      confirm: (v, values) => (v === values.password ? null : 'A jelszavak nem egyeznek'),
    },
  });

  const submit = form.onSubmit(async ({ email, password }) => {
    setLoading(true);
    const { error } = await supabase.auth.signUp({ email, password });
    setLoading(false);
    if (error) {
      notifications.show({ color: 'red', title: 'Sikertelen regisztráció', message: error.message });
      return;
    }
    notifications.show({
      color: 'forest',
      title: 'Sikeres regisztráció',
      message: 'Ha az email megerősítés be van kapcsolva, erősítsd meg a címed a levélben.',
    });
    navigate('/bejelentkezes');
  });

  return (
    <AuthShell title="Fiók létrehozása" subtitle="Regisztrálj, majd hozd létre a gazdaságod">
      <form onSubmit={submit}>
        <Stack>
          <TextInput label="Email" placeholder="nev@gazdasag.hu" {...form.getInputProps('email')} />
          <PasswordInput label="Jelszó" placeholder="Legalább 6 karakter" {...form.getInputProps('password')} />
          <PasswordInput label="Jelszó megerősítése" placeholder="Jelszó újra" {...form.getInputProps('confirm')} />
          <Button type="submit" loading={loading} fullWidth>
            Regisztráció
          </Button>
          <Text size="sm" c="dimmed" ta="center">
            Van már fiókod?{' '}
            <Anchor component={Link} to="/bejelentkezes">
              Bejelentkezés
            </Anchor>
          </Text>
        </Stack>
      </form>
    </AuthShell>
  );
}
