import { Anchor, Button, Group, PasswordInput, Stack, Text, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthProvider';
import AuthShell from './AuthShell';

export default function SignIn() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const form = useForm({
    initialValues: { email: '', password: '' },
    validate: {
      email: (v) => (/^\S+@\S+\.\S+$/.test(v) ? null : 'Érvényes email címet adj meg'),
      password: (v) => (v.length >= 6 ? null : 'A jelszó legalább 6 karakter'),
    },
  });

  if (user) return <Navigate to="/otthon" replace />;

  const submit = form.onSubmit(async (values) => {
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword(values);
    setLoading(false);
    if (error) {
      notifications.show({
        color: 'red',
        title: 'Sikertelen bejelentkezés',
        message: 'Kérlek ellenőrizd a megadott adatokat és próbáld újra.',
      });
      return;
    }
    navigate('/otthon');
  });

  return (
    <AuthShell title="Jelentkezz be a fiókodba" subtitle="Add meg az email címed és a jelszavad">
      <form onSubmit={submit}>
        <Stack>
          <TextInput
            label="Email"
            placeholder="nev@gazdasag.hu"
            autoComplete="email"
            {...form.getInputProps('email')}
          />
          <PasswordInput
            label="Jelszó"
            placeholder="Jelszó"
            autoComplete="current-password"
            {...form.getInputProps('password')}
          />
          <Group justify="space-between">
            <Anchor component={Link} to="/elfelejtett-jelszo" size="sm">
              Elfelejtett jelszó?
            </Anchor>
          </Group>
          <Button type="submit" loading={loading} fullWidth>
            Bejelentkezés
          </Button>
          <Text size="sm" c="dimmed" ta="center">
            Nincs még fiókod?{' '}
            <Anchor component={Link} to="/regisztracio">
              Regisztráció
            </Anchor>
          </Text>
        </Stack>
      </form>
    </AuthShell>
  );
}
