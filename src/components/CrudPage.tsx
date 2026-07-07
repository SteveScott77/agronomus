import {
  ActionIcon,
  Anchor,
  Badge,
  Breadcrumbs,
  Button,
  Card,
  Drawer,
  Group,
  Loader,
  Menu,
  Table,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { modals } from '@mantine/modals';
import { notifications } from '@mantine/notifications';
import {
  IconDotsVertical,
  IconInbox,
  IconPencil,
  IconPlus,
  IconSearch,
  IconTrash,
} from '@tabler/icons-react';
import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import EmptyState from './EmptyState';

export type Column<T> = {
  key: string;
  label: string;
  render?: (row: T) => ReactNode;
};

type CrudPageProps<T extends { id: string; name: string }> = {
  title: string;
  description: string;
  table: string;
  addLabel: string;
  deleteConfirm: string;
  columns: Column<T>[];
  rows: T[];
  loading: boolean;
  refetch: () => Promise<void> | void;
  /** Renders the create/edit form inside the drawer. */
  renderForm: (row: T | null, onDone: () => void) => ReactNode;
  emptyDescription?: string;
};

export default function CrudPage<T extends { id: string; name: string }>({
  title,
  description,
  table,
  addLabel,
  deleteConfirm,
  columns,
  rows,
  loading,
  refetch,
  renderForm,
  emptyDescription,
}: CrudPageProps<T>) {
  const [search, setSearch] = useState('');
  const [drawerRow, setDrawerRow] = useState<T | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => r.name.toLowerCase().includes(q));
  }, [rows, search]);

  const openCreate = () => {
    setDrawerRow(null);
    setDrawerOpen(true);
  };
  const openEdit = (row: T) => {
    setDrawerRow(row);
    setDrawerOpen(true);
  };

  const remove = (row: T) => {
    modals.openConfirmModal({
      title: `${title} — törlés`,
      children: <Text size="sm">{deleteConfirm}</Text>,
      labels: { confirm: 'Törlés', cancel: 'Mégse' },
      confirmProps: { color: 'red' },
      onConfirm: async () => {
        const { error } = await supabase.from(table).delete().eq('id', row.id);
        if (error) {
          notifications.show({
            color: 'red',
            title: 'Hiba történt a törlés során',
            message:
              'Előfordulhat, hogy az elem használatban van egy munkalapon vagy más rekordban.',
          });
          return;
        }
        notifications.show({ color: 'forest', title: 'Törölve', message: `${row.name} törölve lett.` });
        refetch();
      },
    });
  };

  const onDone = () => {
    setDrawerOpen(false);
    refetch();
  };

  return (
    <>
      <Breadcrumbs mb="md">
        <Anchor component={Link} to="/torzsadatok" size="sm">
          Törzsadatok
        </Anchor>
        <Text size="sm">{title}</Text>
      </Breadcrumbs>

      <Card padding="lg">
        <Group justify="space-between" mb="md" wrap="wrap">
          <div>
            <Group gap="xs">
              <Title order={3}>{title}</Title>
              <Badge variant="light" color="gray" radius="sm">
                {rows.length}
              </Badge>
            </Group>
            <Text c="dimmed" size="sm">
              {description}
            </Text>
          </div>
          <Button leftSection={<IconPlus size={18} />} onClick={openCreate}>
            {addLabel}
          </Button>
        </Group>

        <TextInput
          placeholder="Keresés név alapján"
          leftSection={<IconSearch size={16} />}
          value={search}
          onChange={(e) => setSearch(e.currentTarget.value)}
          maw={360}
          mb="md"
        />

        {loading ? (
          <Group justify="center" py="xl">
            <Loader />
          </Group>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={IconInbox}
            title={search ? 'Nincs találat' : `Még nincsenek elemek a rendszerben`}
            description={search ? 'Próbálj más keresőkifejezést.' : emptyDescription}
            action={
              search ? undefined : { label: addLabel, onClick: openCreate, icon: <IconPlus size={16} /> }
            }
          />
        ) : (
          <Table.ScrollContainer minWidth={640}>
            <Table verticalSpacing="sm" highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  {columns.map((c) => (
                    <Table.Th key={c.key}>{c.label}</Table.Th>
                  ))}
                  <Table.Th w={48} />
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {filtered.map((row) => (
                  <Table.Tr
                    key={row.id}
                    onClick={() => openEdit(row)}
                    style={{ cursor: 'pointer' }}
                  >
                    {columns.map((c) => (
                      <Table.Td key={c.key}>
                        {c.render ? c.render(row) : String((row as Record<string, unknown>)[c.key] ?? '–')}
                      </Table.Td>
                    ))}
                    <Table.Td onClick={(e) => e.stopPropagation()}>
                      <Menu shadow="md" position="bottom-end">
                        <Menu.Target>
                          <ActionIcon variant="subtle" color="gray" aria-label="Műveletek">
                            <IconDotsVertical size={18} />
                          </ActionIcon>
                        </Menu.Target>
                        <Menu.Dropdown>
                          <Menu.Item leftSection={<IconPencil size={16} />} onClick={() => openEdit(row)}>
                            Szerkesztés
                          </Menu.Item>
                          <Menu.Item
                            color="red"
                            leftSection={<IconTrash size={16} />}
                            onClick={() => remove(row)}
                          >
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
        onClose={() => setDrawerOpen(false)}
        title={drawerRow ? `${title} szerkesztése` : addLabel}
        position="right"
        size="md"
        padding="lg"
      >
        {drawerOpen && renderForm(drawerRow, onDone)}
      </Drawer>
    </>
  );
}
