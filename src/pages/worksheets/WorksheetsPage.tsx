import {
  ActionIcon,
  Badge,
  Button,
  Card,
  Collapse,
  Group,
  Loader,
  Menu,
  SimpleGrid,
  Table,
  Text,
  TextInput,
  Title,
  Tooltip,
} from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { useDisclosure } from '@mantine/hooks';
import { modals } from '@mantine/modals';
import { notifications } from '@mantine/notifications';
import {
  IconAdjustmentsHorizontal,
  IconCircleCheck,
  IconClipboardList,
  IconDotsVertical,
  IconPencil,
  IconPlus,
  IconPrinter,
  IconProgress,
  IconSearch,
  IconTrash,
} from '@tabler/icons-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MultiSelect } from '@mantine/core';
import EmptyState from '../../components/EmptyState';
import { useActiveCompany } from '../../context/CompanyProvider';
import { fmtDate } from '../../lib/format';
import { supabase } from '../../lib/supabase';
import { useStats } from '../../lib/useStats';
import {
  WORKSHEET_STATUS_COLORS,
  WORKSHEET_STATUS_LABELS,
  type WorksheetStatus,
  type WorksheetWithRelations,
} from '../../lib/types';

export default function WorksheetsPage() {
  const company = useActiveCompany();
  const navigate = useNavigate();
  const { stats, loading, refetch } = useStats(company.id);
  const worksheets = useMemo(() => stats?.worksheets ?? [], [stats]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string[]>([]);
  const [dateRange, setDateRange] = useState<[string | null, string | null]>([null, null]);
  const [filtersOpen, { toggle: toggleFilters }] = useDisclosure(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return worksheets.filter((ws) => {
      if (q) {
        const hay = `${ws.identifier} ${ws.external_id ?? ''} ${ws.partners?.name ?? ''} ${ws.assets?.name ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (statusFilter.length && !statusFilter.includes(ws.status)) return false;
      if (dateRange[0] && (!ws.start_date || ws.start_date < dateRange[0])) return false;
      if (dateRange[1] && (!ws.start_date || ws.start_date > dateRange[1])) return false;
      return true;
    });
  }, [worksheets, search, statusFilter, dateRange]);

  const rowStatusSummary = (ws: WorksheetWithRelations) => {
    const rows = ws.work_rows ?? [];
    const counts = {
      not_started: rows.filter((r) => r.status === 'not_started').length,
      in_progress: rows.filter((r) => r.status === 'in_progress').length,
      completed: rows.filter((r) => r.status === 'completed').length,
    };
    return (
      <Group gap={6}>
        {counts.not_started > 0 && (
          <Tooltip label="Még el nem kezdett munkák">
            <Badge variant="filled" color="gray" leftSection={<IconClipboardList size={12} />}>
              {counts.not_started}
            </Badge>
          </Tooltip>
        )}
        {counts.in_progress > 0 && (
          <Tooltip label="Folyamatban lévő munkák">
            <Badge variant="filled" color="blue" leftSection={<IconProgress size={12} />}>
              {counts.in_progress}
            </Badge>
          </Tooltip>
        )}
        {counts.completed > 0 && (
          <Tooltip label="Befejezett munkák">
            <Badge variant="filled" color="teal" leftSection={<IconCircleCheck size={12} />}>
              {counts.completed}
            </Badge>
          </Tooltip>
        )}
        {rows.length === 0 && (
          <Text size="xs" c="dimmed">
            Nincsenek munkasorok
          </Text>
        )}
      </Group>
    );
  };

  const remove = (ws: WorksheetWithRelations) => {
    modals.openConfirmModal({
      title: 'Munkalap törlése',
      children: (
        <Text size="sm">
          Biztosan törölni szeretnéd a(z) <b>{ws.identifier}</b> munkalapot? Ez a művelet nem
          visszavonható.
        </Text>
      ),
      labels: { confirm: 'Törlés', cancel: 'Mégse' },
      confirmProps: { color: 'red' },
      onConfirm: async () => {
        const { error } = await supabase.from('worksheets').delete().eq('id', ws.id);
        if (error) {
          notifications.show({ color: 'red', title: 'Hiba történt a munkalap törlése során', message: error.message });
          return;
        }
        notifications.show({ color: 'forest', title: 'Törölve', message: 'A munkalap törölve lett.' });
        refetch();
      },
    });
  };

  const setStatus = async (ws: WorksheetWithRelations, status: WorksheetStatus) => {
    const { error } = await supabase.from('worksheets').update({ status }).eq('id', ws.id);
    if (error) {
      notifications.show({ color: 'red', title: 'Hiba történt a státusz frissítése során', message: error.message });
      return;
    }
    notifications.show({ color: 'forest', title: 'Státusz sikeresen frissítve', message: `${ws.identifier} → ${WORKSHEET_STATUS_LABELS[status]}` });
    refetch();
  };

  return (
    <Card padding="lg">
      <Group justify="space-between" mb="md" wrap="wrap">
        <div>
          <Group gap="xs">
            <Title order={3}>Munkalapok</Title>
            <Badge variant="light" color="gray" radius="sm">
              {worksheets.length}
            </Badge>
          </Group>
          <Text c="dimmed" size="sm">
            Tartsd számon és kezeld a munkalapjaidat.
          </Text>
        </div>
        <Group gap="xs">
          <Button variant="default" leftSection={<IconAdjustmentsHorizontal size={16} />} onClick={toggleFilters}>
            Szűrés
          </Button>
          <Button leftSection={<IconPlus size={18} />} onClick={() => navigate('/munkalapok/uj')}>
            Új munkalap hozzáadása
          </Button>
        </Group>
      </Group>

      <Collapse expanded={filtersOpen}>
        <Card padding="md" mb="md" bg="var(--mantine-color-default-hover)" withBorder={false}>
          <SimpleGrid cols={{ base: 1, sm: 3 }}>
            <TextInput
              label="Keresés"
              placeholder="Azonosító, munkavégző, eszköz"
              leftSection={<IconSearch size={16} />}
              value={search}
              onChange={(e) => setSearch(e.currentTarget.value)}
            />
            <MultiSelect
              label="Munkalap státusza"
              placeholder="Mind"
              data={Object.entries(WORKSHEET_STATUS_LABELS).map(([value, label]) => ({ value, label }))}
              value={statusFilter}
              onChange={setStatusFilter}
              clearable
            />
            <DatePickerInput
              type="range"
              label="Dátum tartomány"
              placeholder="Kezdés dátuma szerint"
              value={dateRange}
              onChange={setDateRange}
              clearable
              valueFormat="YYYY.MM.DD."
            />
          </SimpleGrid>
        </Card>
      </Collapse>

      {loading ? (
        <Group justify="center" py="xl">
          <Loader />
        </Group>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={IconClipboardList}
          title={worksheets.length === 0 ? 'Még nincsenek munkalapok' : 'Nincs megjeleníthető munkalap'}
          description={
            worksheets.length === 0
              ? "Új munkalap létrehozásához kattints az 'Új munkalap hozzáadása' gombra."
              : 'Módosíts a szűrési feltételeken.'
          }
          action={
            worksheets.length === 0
              ? { label: 'Új munkalap hozzáadása', onClick: () => navigate('/munkalapok/uj'), icon: <IconPlus size={16} /> }
              : undefined
          }
        />
      ) : (
        <Table.ScrollContainer minWidth={860}>
          <Table verticalSpacing="sm" highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Munkafolyamat azonosító</Table.Th>
                <Table.Th>Munkavégző</Table.Th>
                <Table.Th>Eszköz</Table.Th>
                <Table.Th>Dátum</Table.Th>
                <Table.Th>Munkalap státusza</Table.Th>
                <Table.Th>Munkafolyamatok</Table.Th>
                <Table.Th w={48} />
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {filtered.map((ws) => (
                <Table.Tr
                  key={ws.id}
                  onClick={() => navigate(`/munkalapok/${ws.id}`)}
                  style={{ cursor: 'pointer' }}
                >
                  <Table.Td>
                    <Text fw={600} size="sm" c="forest.9">
                      {ws.identifier}
                    </Text>
                    {ws.external_id && (
                      <Text size="xs" c="dimmed">
                        {ws.external_id}
                      </Text>
                    )}
                  </Table.Td>
                  <Table.Td>{ws.partners?.name ?? '–'}</Table.Td>
                  <Table.Td>{ws.assets?.name ?? '–'}</Table.Td>
                  <Table.Td>{fmtDate(ws.start_date)}</Table.Td>
                  <Table.Td>
                    <Badge variant="light" color={WORKSHEET_STATUS_COLORS[ws.status]}>
                      {WORKSHEET_STATUS_LABELS[ws.status]}
                    </Badge>
                  </Table.Td>
                  <Table.Td>{rowStatusSummary(ws)}</Table.Td>
                  <Table.Td onClick={(e) => e.stopPropagation()}>
                    <Menu shadow="md" position="bottom-end">
                      <Menu.Target>
                        <ActionIcon variant="subtle" color="gray" aria-label="Műveletek">
                          <IconDotsVertical size={18} />
                        </ActionIcon>
                      </Menu.Target>
                      <Menu.Dropdown>
                        <Menu.Item
                          leftSection={<IconPencil size={16} />}
                          onClick={() => navigate(`/munkalapok/${ws.id}`)}
                        >
                          Szerkesztés
                        </Menu.Item>
                        <Menu.Item
                          leftSection={<IconPrinter size={16} />}
                          onClick={() => navigate(`/munkalapok/${ws.id}/nyomtatas`)}
                        >
                          Nyomtatás
                        </Menu.Item>
                        <Menu.Divider />
                        <Menu.Label>Státusz módosítása</Menu.Label>
                        {(Object.keys(WORKSHEET_STATUS_LABELS) as WorksheetStatus[])
                          .filter((s) => s !== ws.status)
                          .map((s) => (
                            <Menu.Item key={s} onClick={() => setStatus(ws, s)}>
                              {WORKSHEET_STATUS_LABELS[s]}
                            </Menu.Item>
                          ))}
                        <Menu.Divider />
                        <Menu.Item color="red" leftSection={<IconTrash size={16} />} onClick={() => remove(ws)}>
                          Törlés
                        </Menu.Item>
                      </Menu.Dropdown>
                    </Menu>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      )}
    </Card>
  );
}
