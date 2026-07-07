import {
  Button,
  Card,
  Center,
  Checkbox,
  Container,
  Group,
  Modal,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
  Title,
  UnstyledButton,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import { IconBuildingWarehouse, IconChevronRight, IconLogout, IconPlus } from '@tabler/icons-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthProvider';
import { useCompany } from '../context/CompanyProvider';
import { seedDemoData } from '../lib/demoSeed';
import { supabase } from '../lib/supabase';

export default function CompanySelect() {
  const navigate = useNavigate();
  const { signOut, user } = useAuth();
  const { companies, selectCompany, refreshCompanies, loading } = useCompany();
  const [opened, { open, close }] = useDisclosure(false);
  const [name, setName] = useState('');
  const [withDemo, setWithDemo] = useState(true);
  const [creating, setCreating] = useState(false);

  const pick = (id: string) => {
    selectCompany(id);
    navigate('/otthon');
  };

  const createCompany = async () => {
    if (!name.trim()) return;
    setCreating(true);
    try {
      const { data, error } = await supabase
        .from('companies')
        .insert({ name: name.trim() })
        .select()
        .single();
      if (error) throw error;
      if (withDemo) await seedDemoData(data.id);
      await refreshCompanies();
      notifications.show({
        color: 'forest',
        title: 'Cég létrehozva',
        message: withDemo ? 'A demó adatok betöltése megtörtént.' : 'Sikeres létrehozás.',
      });
      close();
      pick(data.id);
    } catch (e) {
      notifications.show({
        color: 'red',
        title: 'Hiba történt a cég létrehozása során',
        message: e instanceof Error ? e.message : 'Ismeretlen hiba',
      });
    } finally {
      setCreating(false);
    }
  };

  return (
    <Center mih="100vh" bg="var(--mantine-color-gray-0)">
      <Container size="sm" w="100%">
        <Stack gap="lg">
          <div>
            <Title order={2}>Válassz céget a folytatáshoz</Title>
            <Text c="dimmed" size="sm">
              {user?.email} — később bármikor válthatsz céget a bal alsó menüben.
            </Text>
          </div>

          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            {companies.map((c) => (
              <UnstyledButton key={c.id} onClick={() => pick(c.id)}>
                <Card padding="lg" style={{ cursor: 'pointer' }}>
                  <Group justify="space-between" wrap="nowrap">
                    <Group wrap="nowrap">
                      <ThemeIcon size={42} radius="md" variant="light" color="forest">
                        <IconBuildingWarehouse size={24} />
                      </ThemeIcon>
                      <div>
                        <Text fw={700}>{c.name}</Text>
                        <Text size="xs" c="dimmed">
                          Belépés a cégbe
                        </Text>
                      </div>
                    </Group>
                    <IconChevronRight size={18} color="var(--mantine-color-gray-5)" />
                  </Group>
                </Card>
              </UnstyledButton>
            ))}
            <UnstyledButton onClick={open}>
              <Card
                padding="lg"
                style={{ borderStyle: 'dashed', cursor: 'pointer' }}
                bg="transparent"
              >
                <Group>
                  <ThemeIcon size={42} radius="md" variant="light" color="harvest">
                    <IconPlus size={24} />
                  </ThemeIcon>
                  <div>
                    <Text fw={700}>Új cég létrehozása</Text>
                    <Text size="xs" c="dimmed">
                      Gazdaság hozzáadása a rendszerhez
                    </Text>
                  </div>
                </Group>
              </Card>
            </UnstyledButton>
          </SimpleGrid>

          {!loading && companies.length === 0 && (
            <Text c="dimmed" size="sm">
              Még nem tartozol egyetlen céghez sem — hozz létre egyet a fenti gombbal.
            </Text>
          )}

          <Group>
            <Button
              variant="subtle"
              color="gray"
              leftSection={<IconLogout size={16} />}
              onClick={() => signOut()}
            >
              Kijelentkezés
            </Button>
          </Group>
        </Stack>
      </Container>

      <Modal opened={opened} onClose={close} title="Új cég létrehozása" centered>
        <Stack>
          <TextInput
            label="Cég neve"
            placeholder="pl. Kasziba farm"
            value={name}
            onChange={(e) => setName(e.currentTarget.value)}
            data-autofocus
          />
          <Checkbox
            label="Demó adatok betöltése (területek, gépek, minta munkalap)"
            checked={withDemo}
            onChange={(e) => setWithDemo(e.currentTarget.checked)}
          />
          <Button onClick={createCompany} loading={creating} disabled={!name.trim()}>
            Létrehozás
          </Button>
        </Stack>
      </Modal>
    </Center>
  );
}
