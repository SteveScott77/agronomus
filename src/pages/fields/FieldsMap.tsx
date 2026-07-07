import { Badge, Button, Group, Paper, SegmentedControl, Text } from '@mantine/core';
import { IconFocus2 } from '@tabler/icons-react';
import type { LeafletMouseEvent, Path } from 'leaflet';
import { useMemo, useState } from 'react';
import {
  CircleMarker,
  MapContainer,
  Polygon,
  TileLayer,
  Tooltip as LeafletTooltip,
  useMap,
} from 'react-leaflet';
import { fmtHa } from '../../lib/format';
import { fieldsBounds, fieldCenter } from '../../lib/geo';
import type { Field } from '../../lib/types';

const HUNGARY_CENTER: [number, number] = [47.1625, 19.5033];
const DEFAULT_COLOR = '#e03131';

type Layer = 'sat' | 'osm';

function FitAllButton({ fields }: { fields: Field[] }) {
  const map = useMap();
  const fit = () => {
    const bounds = fieldsBounds(fields);
    if (bounds) map.fitBounds(bounds, { padding: [40, 40] });
  };
  return (
    <Paper
      shadow="sm"
      px="xs"
      py={4}
      style={{ position: 'absolute', top: 10, left: 52, zIndex: 1000 }}
    >
      <Button
        variant="subtle"
        color="dark"
        size="compact-sm"
        leftSection={<IconFocus2 size={16} />}
        onClick={fit}
      >
        Összes terület mutatása
      </Button>
    </Paper>
  );
}

function FieldShape({
  field,
  selected,
  dimUnselected,
  onClick,
}: {
  field: Field;
  selected?: boolean;
  dimUnselected?: boolean;
  onClick?: (field: Field) => void;
}) {
  const color = field.color || DEFAULT_COLOR;
  const baseFill = selected ? 0.55 : dimUnselected ? 0.12 : 0.35;

  const eventHandlers = {
    click: () => onClick?.(field),
    mouseover: (e: LeafletMouseEvent) => {
      (e.target as Path).setStyle({ fillOpacity: Math.min(0.7, baseFill + 0.25), weight: 3 });
    },
    mouseout: (e: LeafletMouseEvent) => {
      (e.target as Path).setStyle({ fillOpacity: baseFill, weight: selected ? 3 : 2 });
    },
  };

  const tooltip = (
    <LeafletTooltip sticky>
      <Text fw={700} size="sm">
        {field.name}
      </Text>
      <Group gap={6}>
        <Badge size="xs" variant="light" color="gray">
          {fmtHa(Number(field.size_ha))}
        </Badge>
        {field.crop && (
          <Badge size="xs" variant="light" color="green">
            {field.crop}
          </Badge>
        )}
        {selected !== undefined && (
          <Badge size="xs" variant="filled" color={selected ? 'green' : 'gray'}>
            {selected ? 'Kiválasztva' : 'Nincs kiválasztva'}
          </Badge>
        )}
      </Group>
    </LeafletTooltip>
  );

  if (field.boundary && field.boundary.length >= 3) {
    return (
      <Polygon
        positions={field.boundary}
        pathOptions={{
          color: selected ? '#ffffff' : color,
          weight: selected ? 3 : 2,
          fillColor: color,
          fillOpacity: baseFill,
        }}
        eventHandlers={eventHandlers}
      >
        {tooltip}
      </Polygon>
    );
  }

  const center = fieldCenter(field);
  if (!center) return null;
  return (
    <CircleMarker
      center={center}
      radius={Math.max(8, Math.min(22, Math.sqrt(Number(field.size_ha)) * 6))}
      pathOptions={{
        color: selected ? '#ffffff' : color,
        weight: selected ? 3 : 2,
        fillColor: color,
        fillOpacity: baseFill,
      }}
      eventHandlers={eventHandlers}
    >
      {tooltip}
    </CircleMarker>
  );
}

export default function FieldsMap({
  fields,
  height = 520,
  onSelect,
  selectedIds,
}: {
  fields: Field[];
  height?: number;
  /** Clicking a field: open details (list page) or toggle selection (wizard). */
  onSelect?: (field: Field) => void;
  /** When provided, the map renders in selection mode. */
  selectedIds?: string[];
}) {
  const [layer, setLayer] = useState<Layer>('sat');
  const bounds = useMemo(() => fieldsBounds(fields), [fields]);
  const selectionMode = selectedIds !== undefined;

  return (
    <div style={{ height, position: 'relative' }}>
      <MapContainer
        {...(bounds
          ? { bounds, boundsOptions: { padding: [40, 40] } }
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
        {fields.map((f) => (
          <FieldShape
            key={f.id}
            field={f}
            selected={selectionMode ? selectedIds.includes(f.id) : undefined}
            dimUnselected={selectionMode && selectedIds.length > 0}
            onClick={onSelect}
          />
        ))}
        <FitAllButton fields={fields} />
      </MapContainer>
      <Paper
        shadow="sm"
        p={4}
        style={{ position: 'absolute', top: 10, right: 10, zIndex: 1000 }}
      >
        <SegmentedControl
          size="xs"
          value={layer}
          onChange={(v) => setLayer(v as Layer)}
          data={[
            { value: 'sat', label: 'Műhold' },
            { value: 'osm', label: 'Térkép' },
          ]}
        />
      </Paper>
    </div>
  );
}
