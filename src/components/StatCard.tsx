import { Card, Group, Text, ThemeIcon } from '@mantine/core';
import type { Icon } from '@tabler/icons-react';

export default function StatCard({
  icon: IconCmp,
  label,
  value,
  color = 'forest',
}: {
  icon: Icon;
  label: string;
  value: string;
  color?: string;
}) {
  return (
    <Card padding="lg">
      <Group wrap="nowrap">
        <ThemeIcon size={46} radius="md" variant="light" color={color}>
          <IconCmp size={26} stroke={1.7} />
        </ThemeIcon>
        <div style={{ minWidth: 0 }}>
          <Text size="xl" fw={800} lh={1.2} truncate>
            {value}
          </Text>
          <Text size="sm" c="dimmed" truncate>
            {label}
          </Text>
        </div>
      </Group>
    </Card>
  );
}
