import { Anchor, Button, Stack, Text, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import AuthShell from './AuthShell';

export default function ForgotPassword() {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const form = useForm({
    initialValues: { email: '' },
    validate: {
      email: (v) => (/^\S+@\S+\.\S+$/.test(v) ? null : 'Érvényes email címet adj meg'),
    },
  });

  const submit = form.onSubmit(async ({ email }) => {
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/uj-jelszo`,
    });
    setLoading(false);
    if (error) {
      notifications.show({ color: 'red', title: 'Hiba', message: error.message });
      return;
    }
    setSent(true);
  });

  return (
    <AuthShell
      title="Elfelejtett jelszó"
      subtitle="Add meg az email címed, és küldünk egy visszaállító linket"
    >
      {sent ? (
        <Text>
          Elküldtük a jelszó-visszaállító emailt. Ellenőrizd a postaládád, majd kövesd a
          levélben található linket.
        </Text>
      ) : (
        <form onSubmit={submit}>
          <Stack>
            <TextInput label="Email" placeholder="nev@gazdasag.hu" {...form.getInputProps('email')} />
            <Button type="submit" loading={loading} fullWidth>
              Visszaállító link küldése
            </Button>
            <Anchor component={Link} to="/bejelentkezes" size="sm" ta="center">
              Vissza a bejelentkezéshez
            </Anchor>
          </Stack>
        </form>
      )}
    </AuthShell>
  );
}
