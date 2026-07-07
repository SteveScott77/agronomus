import {
  ActionIcon,
  AppShell,
  Avatar,
  Box,
  Burger,
  Divider,
  Group,
  Menu,
  NavLink,
  ScrollArea,
  Text,
  ThemeIcon,
  Tooltip,
  UnstyledButton,
  useMantineColorScheme,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import {
  IconChevronRight,
  IconClipboardList,
  IconDatabase,
  IconHome,
  IconLogout,
  IconMap2,
  IconMoon,
  IconPlant2,
  IconSun,
  IconSwitchHorizontal,
} from '@tabler/icons-react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthProvider';
import { useCompany } from '../context/CompanyProvider';

const NAV = [
  {
    group: 'Általános',
    items: [
      { to: '/otthon', label: 'Otthon', icon: IconHome },
      { to: '/torzsadatok', label: 'Törzsadatok', icon: IconDatabase },
    ],
  },
  {
    group: 'Szolgáltatások',
    items: [
      { to: '/teruletek', label: 'Területek', icon: IconMap2 },
      { to: '/munkalapok', label: 'Munkalapok', icon: IconClipboardList },
    ],
  },
];

export default function AppLayout() {
  const [opened, { toggle, close }] = useDisclosure();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { activeCompany, companies, selectCompany } = useCompany();
  const { colorScheme, toggleColorScheme } = useMantineColorScheme();

  const initials = (activeCompany?.name ?? '?')
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <AppShell
      header={{ height: 60 }}
      navbar={{ width: 264, breakpoint: 'sm', collapsed: { mobile: !opened } }}
      padding="lg"
      styles={{ main: { background: 'var(--mantine-color-body)' } }}
    >
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between">
          <Group>
            <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" />
            <Group gap={8}>
              <ThemeIcon size={34} radius="md" color="forest">
                <IconPlant2 size={22} />
              </ThemeIcon>
              <Text fw={800} size="lg" c="forest.9">
                agronomus
              </Text>
            </Group>
          </Group>
          <Group gap="xs">
            <Tooltip label={colorScheme === 'dark' ? 'Világos mód' : 'Sötét mód'}>
              <ActionIcon
                variant="subtle"
                color="gray"
                size="lg"
                onClick={() => toggleColorScheme()}
                aria-label="Színséma váltása"
              >
                {colorScheme === 'dark' ? <IconSun size={20} /> : <IconMoon size={20} />}
              </ActionIcon>
            </Tooltip>
            <Menu shadow="md" width={230} position="bottom-end">
              <Menu.Target>
                <UnstyledButton>
                  <Group gap={8}>
                    <Avatar color="forest" radius="xl" size={32}>
                      {(user?.email ?? '?')[0]?.toUpperCase()}
                    </Avatar>
                    <Text size="sm" fw={600} visibleFrom="xs">
                      {user?.email?.split('@')[0]}
                    </Text>
                  </Group>
                </UnstyledButton>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Label>{user?.email}</Menu.Label>
                <Menu.Item
                  leftSection={<IconSwitchHorizontal size={16} />}
                  onClick={() => navigate('/cegvalasztas')}
                >
                  Cégváltás
                </Menu.Item>
                <Menu.Divider />
                <Menu.Item
                  color="red"
                  leftSection={<IconLogout size={16} />}
                  onClick={() => signOut()}
                >
                  Kijelentkezés
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p="md">
        <ScrollArea style={{ flex: 1 }}>
          {NAV.map((section) => (
            <Box key={section.group} mb="md">
              <Text size="xs" fw={700} c="dimmed" tt="uppercase" mb={6} px="xs">
                {section.group}
              </Text>
              {section.items.map((item) => (
                <NavLink
                  key={item.to}
                  component={Link}
                  to={item.to}
                  label={item.label}
                  leftSection={<item.icon size={19} stroke={1.7} />}
                  active={location.pathname.startsWith(item.to)}
                  onClick={close}
                  style={{ borderRadius: 'var(--mantine-radius-md)' }}
                  fw={600}
                />
              ))}
            </Box>
          ))}
        </ScrollArea>

        <Divider my="sm" />
        <Menu shadow="md" width={230} position="top-start">
          <Menu.Target>
            <UnstyledButton
              p="xs"
              style={{ borderRadius: 'var(--mantine-radius-md)' }}
              bg="var(--mantine-color-default-hover)"
            >
              <Group justify="space-between" wrap="nowrap">
                <Group gap={10} wrap="nowrap">
                  <Avatar color="dark" radius="md" variant="filled">
                    {initials}
                  </Avatar>
                  <div>
                    <Text size="xs" c="dimmed">
                      Cég:
                    </Text>
                    <Text size="sm" fw={700} lineClamp={1}>
                      {activeCompany?.name}
                    </Text>
                  </div>
                </Group>
                <IconChevronRight size={16} color="var(--mantine-color-gray-5)" />
              </Group>
            </UnstyledButton>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Label>Cégváltás</Menu.Label>
            {companies.map((c) => (
              <Menu.Item
                key={c.id}
                onClick={() => {
                  selectCompany(c.id);
                  navigate('/otthon');
                }}
                fw={c.id === activeCompany?.id ? 700 : 400}
              >
                {c.name}
              </Menu.Item>
            ))}
            <Menu.Divider />
            <Menu.Item onClick={() => navigate('/cegvalasztas')}>
              Összes cég megtekintése…
            </Menu.Item>
          </Menu.Dropdown>
        </Menu>
      </AppShell.Navbar>

      <AppShell.Main>
        <Outlet />
      </AppShell.Main>
    </AppShell>
  );
}
