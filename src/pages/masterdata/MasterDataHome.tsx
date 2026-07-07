import { Card, Group, SimpleGrid, Text, ThemeIcon, Title, UnstyledButton } from '@mantine/core';
import {
  IconCategory,
  IconChevronRight,
  IconFlask,
  IconMap2,
  IconTool,
  IconTractor,
  IconUsers,
  type Icon,
} from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';

const ITEMS: Array<{ to: string; label: string; description: string; icon: Icon; color: string }> = [
  { to: '/teruletek', label: 'Területek', description: 'Táblák, parcellák és azonosítóik', icon: IconMap2, color: 'forest' },
  { to: '/torzsadatok/partnerek', label: 'Partnerek', description: 'Belsős és külsős partnerek', icon: IconUsers, color: 'blue' },
  { to: '/torzsadatok/eszkoz-kategoriak', label: 'Eszköz kategóriák', description: 'Gépcsoportok és kategóriák', icon: IconCategory, color: 'grape' },
  { to: '/torzsadatok/eszkozok', label: 'Eszközök', description: 'Gépek, járművek, munkagépek', icon: IconTractor, color: 'harvest' },
  { to: '/torzsadatok/anyagok', label: 'Anyagok', description: 'Vegyszerek, műtrágyák, input anyagok', icon: IconFlask, color: 'teal' },
  { to: '/torzsadatok/munkatipusok', label: 'Munka típusok', description: 'Elvégezhető munkaműveletek', icon: IconTool, color: 'red' },
];

export default function MasterDataHome() {
  const navigate = useNavigate();
  return (
    <>
      <Title order={2}>Törzsadatok</Title>
      <Text c="dimmed" size="sm" mb="lg">
        Kezeld a rendszer törzsadatait: partnerek, eszközök, anyagok és egyéb alapvető információk.
      </Text>
      <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }}>
        {ITEMS.map((item) => (
          <UnstyledButton key={item.to} onClick={() => navigate(item.to)}>
            <Card padding="lg" style={{ cursor: 'pointer' }} className="hoverable">
              <Group justify="space-between" wrap="nowrap">
                <Group wrap="nowrap">
                  <ThemeIcon size={44} radius="md" variant="light" color={item.color}>
                    <item.icon size={24} stroke={1.7} />
                  </ThemeIcon>
                  <div>
                    <Text fw={700}>{item.label}</Text>
                    <Text size="xs" c="dimmed">
                      {item.description}
                    </Text>
                  </div>
                </Group>
                <IconChevronRight size={18} color="var(--mantine-color-gray-5)" />
              </Group>
            </Card>
          </UnstyledButton>
        ))}
      </SimpleGrid>
    </>
  );
}
