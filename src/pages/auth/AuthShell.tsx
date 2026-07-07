import { Box, Center, Group, Paper, Text, ThemeIcon, Title } from '@mantine/core';
import { IconPlant2 } from '@tabler/icons-react';
import type { ReactNode } from 'react';

export default function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <Center
      mih="100vh"
      style={{
        background:
          'linear-gradient(160deg, var(--mantine-color-forest-9) 0%, var(--mantine-color-forest-7) 45%, var(--mantine-color-harvest-5) 130%)',
      }}
    >
      <Box w={420} p="md">
        <Group justify="center" gap="xs" mb="lg">
          <ThemeIcon size={40} radius="xl" color="white" variant="white">
            <IconPlant2 size={26} color="var(--mantine-color-forest-8)" />
          </ThemeIcon>
          <Title order={2} c="white" fw={800}>
            agronomus
          </Title>
        </Group>
        <Paper p="xl" shadow="xl">
          <Title order={3}>{title}</Title>
          {subtitle && (
            <Text c="dimmed" size="sm" mt={4}>
              {subtitle}
            </Text>
          )}
          <Box mt="lg">{children}</Box>
        </Paper>
        <Text c="rgba(255,255,255,0.7)" size="xs" ta="center" mt="lg">
          Agronomus — digitális munkalap a gazdaságodnak
        </Text>
      </Box>
    </Center>
  );
}
