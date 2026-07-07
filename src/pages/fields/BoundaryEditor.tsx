import { Button, Group, Paper, SegmentedControl, Text } from '@mantine/core';
import { IconArrowBackUp, IconTrash } from '@tabler/icons-react';
import { useState } from 'react';
import { CircleMarker, MapContainer, Polygon, Polyline, TileLayer, useMapEvents } from 'react-leaflet';
import type { LatLng } from '../../lib/geo';

const HUNGARY_CENTER: [number, number] = [47.1625, 19.5033];

function ClickCapture({ onAdd }: { onAdd: (p: LatLng) => void }) {
  useMapEvents({
    click: (e) => onAdd([e.latlng.lat, e.latlng.lng]),
  });
  return null;
}

/**
 * Simple parcel boundary editor: click on the map to add vertices,
 * undo the last one or clear the whole polygon.
 */
export default function BoundaryEditor({
  value,
  onChange,
  color,
  height = 320,
}: {
  value: LatLng[];
  onChange: (points: LatLng[]) => void;
  color: string;
  height?: number;
}) {
  const [layer, setLayer] = useState<'sat' | 'osm'>('sat');
  const hasPolygon = value.length >= 3;

  return (
    <div>
      <Group justify="space-between" mb={6}>
        <Text size="sm" c="dimmed">
          Kattints a térképre a határpontok felvételéhez ({value.length} pont)
        </Text>
        <Group gap="xs">
          <Button
            size="compact-xs"
            variant="default"
            leftSection={<IconArrowBackUp size={14} />}
            disabled={value.length === 0}
            onClick={() => onChange(value.slice(0, -1))}
          >
            Visszavonás
          </Button>
          <Button
            size="compact-xs"
            variant="light"
            color="red"
            leftSection={<IconTrash size={14} />}
            disabled={value.length === 0}
            onClick={() => onChange([])}
          >
            Törlés
          </Button>
        </Group>
      </Group>
      <div style={{ height, position: 'relative' }}>
        <MapContainer
          {...(hasPolygon
            ? { bounds: value as [number, number][], boundsOptions: { padding: [30, 30] } }
            : { center: HUNGARY_CENTER, zoom: 7 })}
          style={{ height: '100%', width: '100%' }}
        >
          {layer === 'osm' ? (
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
          ) : (
            <TileLayer
              attribution="Tiles &copy; Esri — Source: Esri, Maxar, Earthstar Geographics"
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            />
          )}
          <ClickCapture onAdd={(p) => onChange([...value, p])} />
          {hasPolygon ? (
            <Polygon
              positions={value}
              pathOptions={{ color, weight: 2, fillColor: color, fillOpacity: 0.35 }}
            />
          ) : (
            value.length === 2 && (
              <Polyline positions={value} pathOptions={{ color, weight: 2, dashArray: '4' }} />
            )
          )}
          {value.map((p, i) => (
            <CircleMarker
              key={i}
              center={p}
              radius={4}
              pathOptions={{ color: '#fff', weight: 1.5, fillColor: color, fillOpacity: 1 }}
            />
          ))}
        </MapContainer>
        <Paper shadow="sm" p={4} style={{ position: 'absolute', top: 10, right: 10, zIndex: 1000 }}>
          <SegmentedControl
            size="xs"
            value={layer}
            onChange={(v) => setLayer(v as 'sat' | 'osm')}
            data={[
              { value: 'sat', label: 'Műhold' },
              { value: 'osm', label: 'Térkép' },
            ]}
          />
        </Paper>
      </div>
    </div>
  );
}
