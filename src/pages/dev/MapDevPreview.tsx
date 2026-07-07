import { Card, Container, SimpleGrid, Text, Title } from '@mantine/core';
import { useState } from 'react';
import { demoPolygon, type LatLng } from '../../lib/geo';
import type { Field } from '../../lib/types';
import BoundaryEditor from '../fields/BoundaryEditor';
import FieldsMap from '../fields/FieldsMap';

/** Dev-only visual harness for the map components (no auth/backend needed). */

const BASE: LatLng = [46.3, 19.32];
const NAMES = ['10-ES TÁBLA', 'JEGES 2', 'PALOTAI', 'FELSŐSZENTIVÁN 2', 'RAFAI', 'CSÍDES', 'DOBOS KOCSMA 1'];
const COLORS = ['#2f9945', '#f4ac14', '#3b82c4', '#c2532e'];

const demoFields: Field[] = NAMES.map((name, i) => {
  const lat = BASE[0] + Math.sin(i * 1.7) * 0.02;
  const lng = BASE[1] + Math.cos(i * 2.3) * 0.03;
  const size = [2.487, 4.5, 11.09, 3.6979, 1.85, 1.1176, 3.1201][i];
  return {
    id: String(i),
    company_id: 'dev',
    name,
    nickname: null,
    description: null,
    location: null,
    size_ha: size,
    crop: i % 2 ? 'Őszi búza' : 'Kukorica',
    color: COLORS[i % 4],
    status: 'active',
    block_id: null,
    topographical_number: null,
    ownership: null,
    owner_partner_id: null,
    lat,
    lng,
    boundary: demoPolygon([lat, lng], size, i + 1),
  };
});

export default function MapDevPreview() {
  const [selected, setSelected] = useState<string[]>(['1', '2']);
  const [boundary, setBoundary] = useState<LatLng[]>([]);

  return (
    <Container size="xl" py="lg">
      <Title order={3} mb="md">
        Térkép dev előnézet
      </Title>
      <SimpleGrid cols={{ base: 1, lg: 2 }}>
        <Card padding="lg">
          <Text fw={700} mb="xs">
            Területek térkép (lista nézet mód)
          </Text>
          <FieldsMap fields={demoFields} height={380} />
        </Card>
        <Card padding="lg">
          <Text fw={700} mb="xs">
            Kiválasztás mód (varázsló) — kattints a területekre
          </Text>
          <FieldsMap
            fields={demoFields}
            height={380}
            selectedIds={selected}
            onSelect={(f) =>
              setSelected((s) => (s.includes(f.id) ? s.filter((x) => x !== f.id) : [...s, f.id]))
            }
          />
        </Card>
        <Card padding="lg">
          <Text fw={700} mb="xs">
            Határ szerkesztő — kattints pontok felvételéhez
          </Text>
          <BoundaryEditor value={boundary} onChange={setBoundary} color="#2f9945" height={380} />
        </Card>
      </SimpleGrid>
    </Container>
  );
}
