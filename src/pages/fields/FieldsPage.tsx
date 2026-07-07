import {
  ActionIcon,
  Badge,
  Button,
  Card,
  Collapse,
  Drawer,
  Group,
  Loader,
  Menu,
  RangeSlider,
  SegmentedControl,
  Select,
  SimpleGrid,
  Table,
  Text,
  TextInput,
  Title,
  Tooltip,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { modals } from '@mantine/modals';
import { notifications } from '@mantine/notifications';
import {
  IconAdjustmentsHorizontal,
  IconCurrencyForint,
  IconDotsVertical,
  IconFlask,
  IconGasStation,
  IconList,
  IconMap2,
  IconMapPin,
  IconPencil,
  IconPlant,
  IconPlus,
  IconSearch,
  IconTrash,
} from '@tabler/icons-react';
import { useMemo, useState } from 'react';
import EmptyState from '../../components/EmptyState';
import StatCard from '../../components/StatCard';
import { useActiveCompany } from '../../context/CompanyProvider';
import { fmt, fmtFt, fmtHa } from '../../lib/format';
import { supabase } from '../../lib/supabase';
import { useStats } from '../../lib/useStats';
import { useTable } from '../../lib/useTable';
import { FIELD_STATUS_LABELS, type Field, type Partner } from '../../lib/types';
import FieldForm from './FieldForm';
import FieldsMap from './FieldsMap';

export default function FieldsPage() {
  const company = useActiveCompany();
  const { rows: fields, loading, refetch } = useTable<Field>('fields', company.id);
  const { rows: partners } = useTable<Partner>('partners', company.id);
  const { stats, refetch: refetchStats } = useStats(company.id);

  const [view, setView] = useState<'list' | 'map'>('list');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [cropFilter, setCropFilter] = useState<string | null>(null);
  const [sizeRange, setSizeRange] = useState<[number, number]>([0, 100]);
  const [filtersOpen, { toggle: toggleFilters }] = useDisclosure(false);

  const [drawerRow, setDrawerRow] = useState<Field | null>(null);
  const [drawerOpen, { open: openDrawer, close: closeDrawer }] = useDisclosure(false);

  const maxSize = useMemo(
    () => Math.max(10, Math.ceil(Math.max(0, ...fields.map((f) => Number(f.size_ha))))),
    [fields],
  );

  const crops = useMemo(
    () => [...new Set(fields.map((f) => f.crop).filter(Boolean))] as string[],
    [fields],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return fields.filter((f) => {
      if (q && !`${f.name} ${f.nickname ?? ''}`.toLowerCase().includes(q)) return false;
      if (statusFilter && f.status !== statusFilter) return false;
      if (cropFilter && f.crop !== cropFilter) return false;
      const size = Number(f.size_ha);
      if (size < sizeRange[0] || (sizeRange[1] < maxSize && size > sizeRange[1])) return false;
      return true;
    });
  }, [fields, search, statusFilter, cropFilter, sizeRange, maxSize]);

  const ownerName = (id: string | null) => partners.find((p) => p.id === id)?.name ?? '–';

  const openCreate = () => {
    setDrawerRow(null);
    openDrawer();
  };
  const openEdit = (row: Field) => {
    setDrawerRow(row);
    openDrawer();
  };

  const remove = (row: Field) => {
    modals.openConfirmModal({
      title: 'Terület törlése',
      children: (
        <Text size="sm">
          Biztosan törölni szeretnéd a(z) <b>{row.name}</b> területet? Ez a művelet nem
          visszavonható.
        </Text>
      ),
      labels: { confirm: 'Törlés', cancel: 'Mégse' },
      confirmProps: { color: 'red' },
      onConfirm: async () => {
        const { error } = await supabase.from('fields').delete().eq('id', row.id);
        if (error) {
          notifications.show({
            color: 'red',
            title: 'Hiba történt a törlés során',
            message: 'A terület munkalapon szerepelhet — előbb távolítsd el onnan.',
          });
          return;
        }
        refetch();
        refetchStats();
      },
    });
  };

  const onFormDone = () => {
    closeDrawer();
    refetch();
    refetchStats();
  };

  return (
    <>
      <SimpleGrid cols={{ base: 1, xs: 2, lg: 4 }} mb="lg">
        <StatCard icon={IconPlant} label="Összes terület" value={String(fields.length)} />
        <StatCard
          icon={IconCurrencyForint}
          label="Összes kiadás (becsült)"
          value={fmtFt(stats?.totalExpensesFt ?? 0)}
          color="harvest"
        />
        <StatCard
          icon={IconGasStation}
          label="Összes üzemanyag"
          value={fmt(stats?.totalFuelL ?? 0, ' L')}
          color="blue"
        />
        <StatCard
          icon={IconFlask}
          label="Input anyagok érték"
          value={fmtFt(stats?.inputMaterialValueFt ?? 0)}
          color="teal"
        />
      </SimpleGrid>

      <Card padding="lg">
        <Group justify="space-between" mb="md" wrap="wrap">
          <div>
            <Group gap="xs">
              <Title order={3}>Területeid</Title>
              <Badge variant="light" color="gray" radius="sm">
                {fields.length}
              </Badge>
            </Group>
            <Text c="dimmed" size="sm">
              Tartsd számon és kezeld a területeidet.
            </Text>
          </div>
          <Group gap="xs">
            <Button
              variant="default"
              leftSection={<IconAdjustmentsHorizontal size={16} />}
              onClick={toggleFilters}
            >
              Szűrés
            </Button>
            <Button leftSection={<IconPlus size={18} />} onClick={openCreate}>
              Új terület hozzáadása
            </Button>
            <SegmentedControl
              value={view}
              onChange={(v) => setView(v as 'list' | 'map')}
              data={[
                {
                  value: 'list',
                  label: (
                    <Tooltip label="Lista nézet">
                      <IconList size={16} style={{ display: 'block' }} />
                    </Tooltip>
                  ),
                },
                {
                  value: 'map',
                  label: (
                    <Tooltip label="Térkép nézet">
                      <IconMap2 size={16} style={{ display: 'block' }} />
                    </Tooltip>
                  ),
                },
              ]}
            />
          </Group>
        </Group>

        <Collapse expanded={filtersOpen}>
          <Card padding="md" mb="md" bg="var(--mantine-color-default-hover)" withBorder={false}>
            <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }}>
              <TextInput
                label="Keresés"
                placeholder="Név vagy becenév"
                leftSection={<IconSearch size={16} />}
                value={search}
                onChange={(e) => setSearch(e.currentTarget.value)}
              />
              <Select
                label="Állapot"
                placeholder="Mind"
                data={Object.entries(FIELD_STATUS_LABELS).map(([value, label]) => ({ value, label }))}
                value={statusFilter}
                onChange={setStatusFilter}
                clearable
              />
              <Select
                label="Termény"
                placeholder="Mind"
                data={crops}
                value={cropFilter}
                onChange={setCropFilter}
                clearable
                searchable
              />
              <div>
                <Text size="sm" fw={500} mb={8}>
                  Méret (ha): {sizeRange[0]} – {sizeRange[1] >= maxSize ? `${maxSize}+` : sizeRange[1]}
                </Text>
                <RangeSlider
                  min={0}
                  max={maxSize}
                  step={0.5}
                  value={sizeRange}
                  onChange={setSizeRange}
                  color="forest"
                />
              </div>
            </SimpleGrid>
          </Card>
        </Collapse>

        {loading ? (
          <Group justify="center" py="xl">
            <Loader />
          </Group>
        ) : view === 'map' ? (
          <FieldsMap fields={filtered} onSelect={openEdit} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={IconMapPin}
            title={fields.length === 0 ? 'Még nincsenek területek a rendszerben' : 'Nincs megjeleníthető terület'}
            description={
              fields.length === 0
                ? "Új terület hozzáadásához kattints az 'Új terület hozzáadása' gombra."
                : 'Módosíts a szűrési feltételeken.'
            }
            action={
              fields.length === 0
                ? { label: 'Új terület hozzáadása', onClick: openCreate, icon: <IconPlus size={16} /> }
                : undefined
            }
          />
        ) : (
          <Table.ScrollContainer minWidth={760}>
            <Table verticalSpacing="sm" highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Terület neve</Table.Th>
                  <Table.Th>Méret</Table.Th>
                  <Table.Th>Termény</Table.Th>
                  <Table.Th>Tulajdonos</Table.Th>
                  <Table.Th>Állapot</Table.Th>
                  <Table.Th w={48} />
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {filtered.map((f) => (
                  <Table.Tr key={f.id} onClick={() => openEdit(f)} style={{ cursor: 'pointer' }}>
                    <Table.Td>
                      <Group gap={10} wrap="nowrap">
                        <div
                          style={{
                            width: 4,
                            height: 28,
                            borderRadius: 2,
                            background: f.color ?? 'var(--mantine-color-forest-6)',
                          }}
                        />
                        <div>
                          <Text fw={600} size="sm">
                            {f.name}
                          </Text>
                          {f.nickname && (
                            <Text size="xs" c="dimmed">
                              {f.nickname}
                            </Text>
                          )}
                        </div>
                      </Group>
                    </Table.Td>
                    <Table.Td>{fmtHa(Number(f.size_ha))}</Table.Td>
                    <Table.Td>{f.crop ?? '–'}</Table.Td>
                    <Table.Td>{ownerName(f.owner_partner_id)}</Table.Td>
                    <Table.Td>
                      <Badge
                        variant="light"
                        color={f.status === 'active' ? 'forest' : f.status === 'fallow' ? 'harvest' : 'gray'}
                      >
                        {FIELD_STATUS_LABELS[f.status]}
                      </Badge>
                    </Table.Td>
                    <Table.Td onClick={(e) => e.stopPropagation()}>
                      <Menu shadow="md" position="bottom-end">
                        <Menu.Target>
                          <ActionIcon variant="subtle" color="gray" aria-label="Műveletek">
                            <IconDotsVertical size={18} />
                          </ActionIcon>
                        </Menu.Target>
                        <Menu.Dropdown>
                          <Menu.Item leftSection={<IconPencil size={16} />} onClick={() => openEdit(f)}>
                            Szerkesztés
                          </Menu.Item>
                          <Menu.Item color="red" leftSection={<IconTrash size={16} />} onClick={() => remove(f)}>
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

      <Drawer
        opened={drawerOpen}
        onClose={closeDrawer}
        title={drawerRow ? `Terület szerkesztése: ${drawerRow.name}` : 'Új terület hozzáadása'}
        position="right"
        size="lg"
        padding="lg"
      >
        {drawerOpen && (
          <FieldForm row={drawerRow} companyId={company.id} partners={partners} onDone={onFormDone} />
        )}
      </Drawer>
    </>
  );
}
