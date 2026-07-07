import { Center, Code, Container, List, Paper, Text, ThemeIcon, Title } from '@mantine/core';
import { IconPlant2 } from '@tabler/icons-react';

export default function SetupNotice() {
  return (
    <Center h="100vh" bg="var(--mantine-color-gray-0)">
      <Container size="sm">
        <Paper p="xl" withBorder shadow="sm">
          <ThemeIcon size={48} radius="xl" variant="light" color="forest">
            <IconPlant2 size={28} />
          </ThemeIcon>
          <Title order={2} mt="md">
            Agronomus — beállítás szükséges
          </Title>
          <Text c="dimmed" mt="xs">
            A Supabase kapcsolat nincs konfigurálva. A következő lépések szükségesek:
          </Text>
          <List mt="md" spacing="sm" type="ordered">
            <List.Item>
              Hozz létre egy projektet a <b>supabase.com</b> oldalon.
            </List.Item>
            <List.Item>
              Futtasd le a migrációkat: <Code>npx supabase link</Code>, majd{' '}
              <Code>npx supabase db push</Code> (vagy másold a{' '}
              <Code>supabase/migrations</Code> fájl tartalmát az SQL editorba).
            </List.Item>
            <List.Item>
              Másold a <Code>.env.example</Code> fájlt <Code>.env</Code> néven, és töltsd
              ki a <Code>VITE_SUPABASE_URL</Code> és <Code>VITE_SUPABASE_ANON_KEY</Code>{' '}
              értékeket (Settings → API).
            </List.Item>
            <List.Item>Indítsd újra a dev szervert.</List.Item>
          </List>
        </Paper>
      </Container>
    </Center>
  );
}
