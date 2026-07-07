import { Button, Center, Stack, Text, ThemeIcon } from '@mantine/core';
import type { Icon } from '@tabler/icons-react';
import type { ReactNode } from 'react';

export default function EmptyState({
  icon: IconCmp,
  title,
  description,
  action,
}: {
  icon: Icon;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void; icon?: ReactNode };
}) {
  return (
    <Center py={60}>
      <Stack align="center" gap="xs" maw={420}>
        <ThemeIcon size={64} radius="xl" variant="light" color="gray">
          <IconCmp size={34} stroke={1.4} />
        </ThemeIcon>
        <Text fw={700} size="lg" ta="center">
          {title}
        </Text>
        {description && (
          <Text c="dimmed" size="sm" ta="center">
            {description}
          </Text>
        )}
        {action && (
          <Button mt="sm" onClick={action.onClick} leftSection={action.icon}>
            {action.label}
          </Button>
        )}
      </Stack>
    </Center>
  );
}
