import {
  Badge,
  Card,
  Center,
  Group,
  Loader,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import {
  IconClipboardList,
  IconClock,
  IconCurrencyForint,
  IconFlask,
  IconGasStation,
  IconMap2,
  IconPlant,
  IconTractor,
} from '@tabler/icons-react';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip as ChartTooltip, Legend } from 'recharts';
import EmptyState from '../components/EmptyState';
import StatCard from '../components/StatCard';
import { useActiveCompany } from '../context/CompanyProvider';
import { fmt, fmtDate, fmtFt, fmtHa } from '../lib/format';
import { useStats } from '../lib/useStats';
import {
  WORKSHEET_STATUS_COLORS,
  WORKSHEET_STATUS_LABELS,
  type WorksheetStatus,
} from '../lib/types';

const STATUS_CHART_COLORS: Record<string, string> = {
  draft: '#adb5bd',
  issued: '#f4ac14',
  in_progress: '#3b82c4',
  completed: '#12b886',
  approved: '#2f9945',
  closed: '#495057',
};

export default function Dashboard() {
  const company = useActiveCompany();
  const navigate = useNavigate();
  const { stats, loading } = useStats(company.id);

  const statusData = useMemo(
    () =>
      Object.entries(stats?.worksByStatus ?? {}).map(([status, count]) => ({
        name: WORKSHEET_STATUS_LABELS[status as WorksheetStatus] ?? status,
        value: count,
        color: STATUS_CHART_COLORS[status] ?? '#888',
      })),
    [stats],
  );

  if (loading || !stats) {
    return (
      <Center py={80}>
        <Loader />
      </Center>
    );
  }

  const worksCount = stats.worksheets.length;
  const avgFuelPerHa = stats.completedAreaHa > 0 ? stats.totalFuelL / stats.completedAreaHa : null;
  const avgFuelPerHour = stats.totalEngineHours > 0 ? stats.totalFuelL / stats.totalEngineHours : null;
  const recent = stats.worksheets.slice(0, 5);

  return (
    <>
      <Group justify="space-between" mb="lg">
        <div>
          <Title order={2}>Dashboard</Title>
          <Text c="dimmed" size="sm">
            {company.name} — áttekintés
          </Text>
        </div>
      </Group>

      <SimpleGrid cols={{ base: 1, xs: 2, lg: 4 }} mb="lg">
        <StatCard icon={IconMap2} label="Összes terület" value={fmtHa(stats.totalAreaHa)} />
        <StatCard icon={IconClipboardList} label="Összes munka" value={String(worksCount)} color="blue" />
        <StatCard
          icon={IconCurrencyForint}
          label="Összes kiadás (becsült)"
          value={fmtFt(stats.totalExpensesFt)}
          color="harvest"
        />
        <StatCard icon={IconGasStation} label="Összes üzemanyag" value={fmt(stats.totalFuelL, ' L')} color="red" />
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, xs: 2, lg: 4 }} mb="lg">
        <StatCard icon={IconPlant} label="Teljesített terület" value={fmtHa(stats.completedAreaHa)} color="teal" />
        <StatCard icon={IconClock} label="Összes üzemóra" value={fmt(stats.totalEngineHours, ' óra')} color="grape" />
        <StatCard
          icon={IconTractor}
          label="Átlag üzemanyag / ha"
          value={avgFuelPerHa == null ? '–' : fmt(avgFuelPerHa, ' l/ha')}
          color="blue"
        />
        <StatCard
          icon={IconFlask}
          label="Input anyagok érték"
          value={fmtFt(stats.inputMaterialValueFt)}
          color="teal"
        />
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, md: 2 }}>
        <Card padding="lg">
          <Title order={4} mb="md">
            Munkák státusz szerint
          </Title>
          {statusData.length === 0 ? (
            <EmptyState
              icon={IconClipboardList}
              title="Nincs megjeleníthető munka"
              description="Hozz létre munkalapot, és itt látod majd az állapotok megoszlását."
              action={{ label: 'Új munkalap', onClick: () => navigate('/munkalapok/uj') }}
            />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={3}
                >
                  {statusData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <ChartTooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
          {avgFuelPerHour != null && (
            <Text size="xs" c="dimmed" mt="xs">
              Átlagos üzemanyag-fogyasztás/üzemóra: {fmt(avgFuelPerHour, ' l/üó')}
            </Text>
          )}
        </Card>

        <Card padding="lg">
          <Group justify="space-between" mb="md">
            <Title order={4}>Legutóbbi munkalapok</Title>
            <Text
              size="sm"
              c="forest.8"
              fw={600}
              style={{ cursor: 'pointer' }}
              onClick={() => navigate('/munkalapok')}
            >
              Összes megtekintése →
            </Text>
          </Group>
          {recent.length === 0 ? (
            <EmptyState
              icon={IconClipboardList}
              title="Még nincsenek munkalapok"
              description="Új munkalap létrehozásához kattints a gombra."
              action={{ label: 'Munkalap létrehozása', onClick: () => navigate('/munkalapok/uj') }}
            />
          ) : (
            <Stack gap={0}>
              <Table verticalSpacing="sm" highlightOnHover>
                <Table.Tbody>
                  {recent.map((ws) => (
                    <Table.Tr
                      key={ws.id}
                      style={{ cursor: 'pointer' }}
                      onClick={() => navigate(`/munkalapok/${ws.id}`)}
                    >
                      <Table.Td>
                        <Text size="sm" fw={600} c="forest.9">
                          {ws.identifier}
                        </Text>
                        <Text size="xs" c="dimmed">
                          {ws.work_types?.name ?? '–'}
                        </Text>
                      </Table.Td>
                      <Table.Td>{ws.partners?.name ?? '–'}</Table.Td>
                      <Table.Td>{fmtDate(ws.start_date)}</Table.Td>
                      <Table.Td ta="right">
                        <Badge variant="light" color={WORKSHEET_STATUS_COLORS[ws.status]}>
                          {WORKSHEET_STATUS_LABELS[ws.status]}
                        </Badge>
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Stack>
          )}
        </Card>
      </SimpleGrid>
    </>
  );
}
