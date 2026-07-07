import {
  ActionIcon,
  Button,
  Card,
  Center,
  Group,
  Loader,
  Select,
  Stepper,
  Text,
  Title,
  Tooltip,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  IconArrowLeft,
  IconArrowRight,
  IconDeviceFloppy,
  IconPrinter,
  IconX,
} from '@tabler/icons-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useActiveCompany } from '../../context/CompanyProvider';
import { supabase } from '../../lib/supabase';
import { nextIdentifier } from '../../lib/format';
import { useTable } from '../../lib/useTable';
import {
  WORKSHEET_STATUS_LABELS,
  type Asset,
  type Field,
  type Material,
  type Partner,
  type WorksheetStatus,
  type WorkType,
} from '../../lib/types';
import StepBasic from './steps/StepBasic';
import StepCharacteristics from './steps/StepCharacteristics';
import StepMixtures from './steps/StepMixtures';
import StepRows from './steps/StepRows';
import StepSummary from './steps/StepSummary';
import { emptyWizardState, loadWorksheet, saveWorksheet, type WizardState } from './worksheetApi';
import { syncRows, type WizardData } from './wizardTypes';

const STEPS = ['Alap információk', 'Jellemzők', 'Keverékek', 'Munkasorok', 'Összegzés'];

export default function WorksheetWizard() {
  const { id } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const company = useActiveCompany();

  const { rows: partners } = useTable<Partner>('partners', company.id);
  const { rows: assets } = useTable<Asset>('assets', company.id);
  const { rows: workTypes } = useTable<WorkType>('work_types', company.id);
  const { rows: materials } = useTable<Material>('materials', company.id);
  const { rows: fields } = useTable<Field>('fields', company.id);
  const data: WizardData = useMemo(
    () => ({ partners, assets, workTypes, materials, fields }),
    [partners, assets, workTypes, materials, fields],
  );

  const [state, setState] = useState<WizardState | null>(null);
  const [worksheetId, setWorksheetId] = useState<string | null>(id ?? null);
  const [saving, setSaving] = useState(false);
  const step = Math.min(4, Math.max(0, Number(searchParams.get('step') ?? 0)));
  const setStep = (s: number) => setSearchParams({ step: String(s) }, { replace: true });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (id) {
          const loaded = await loadWorksheet(id);
          if (!cancelled) setState(loaded);
        } else {
          const { count } = await supabase
            .from('worksheets')
            .select('id', { count: 'exact', head: true })
            .eq('company_id', company.id);
          if (!cancelled) setState(emptyWizardState(nextIdentifier(count ?? 0)));
        }
      } catch {
        notifications.show({ color: 'red', title: 'Hiba', message: 'Munkalap nem található.' });
        navigate('/munkalapok');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, company.id, navigate]);

  const patch = (partial: Partial<WizardState>) => {
    setState((prev) => {
      if (!prev) return prev;
      let next = { ...prev, ...partial };
      if ('fieldIds' in partial || 'materialIds' in partial) {
        next = syncRows(next, fields);
      }
      return next;
    });
  };

  if (!state) {
    return (
      <Center py={80}>
        <Loader />
      </Center>
    );
  }

  const validateStep = (s: number): string | null => {
    if (s === 0) {
      if (!state.workerPartnerId) return 'A dolgozó megadása kötelező';
      if (!state.startDate) return 'A kezdés dátumának megadása kötelező';
    }
    if (s === 1) {
      if (!state.workTypeId) return 'A munka megadása kötelező';
      if (state.fieldIds.length === 0) return 'Válassz legalább egy területet';
    }
    if (s === 2 && state.useMixture) {
      if (state.mixtures.some((m) => m.items.length === 0))
        return 'Minden keverékhez válassz legalább egy anyagot';
    }
    return null;
  };

  const goNext = () => {
    const error = validateStep(step);
    if (error) {
      notifications.show({ color: 'yellow', title: 'Hiányzó adatok', message: error });
      return;
    }
    setStep(step + 1);
  };

  const save = async (statusOverride?: WorksheetStatus) => {
    for (let s = 0; s <= 1; s++) {
      const error = validateStep(s);
      if (error && statusOverride !== 'draft') {
        notifications.show({ color: 'yellow', title: 'Hiányzó adatok', message: error });
        setStep(s);
        return;
      }
    }
    setSaving(true);
    try {
      const toSave = statusOverride ? { ...state, status: statusOverride } : state;
      const savedId = await saveWorksheet(company.id, worksheetId, toSave);
      setWorksheetId(savedId);
      setState(toSave);
      notifications.show({
        color: 'forest',
        title: 'Mentve',
        message: `A(z) ${state.identifier} azonosítójú munkalap sikeresen mentve lett.`,
      });
      navigate('/munkalapok');
    } catch (e) {
      notifications.show({
        color: 'red',
        title: 'Hiba történt a munkalap mentése során',
        message: e instanceof Error ? e.message : 'Ismeretlen hiba',
      });
    } finally {
      setSaving(false);
    }
  };

  const stepProps = { state, patch, data };

  return (
    <Card padding="lg">
      <Group justify="space-between" mb="lg" wrap="wrap">
        <Title order={3}>
          {worksheetId ? `Munkalap szerkesztése: ${state.identifier}` : 'Új munkalap létrehozása'}
        </Title>
        <Group gap="xs">
          <Select
            value={state.status}
            onChange={(v) => v && patch({ status: v as WorksheetStatus })}
            data={Object.entries(WORKSHEET_STATUS_LABELS).map(([value, label]) => ({ value, label }))}
            allowDeselect={false}
            w={160}
            aria-label="Munkalap státusza"
          />
          {worksheetId && (
            <Tooltip label="Munkalap nyomtatása">
              <ActionIcon
                variant="default"
                size="lg"
                onClick={() => navigate(`/munkalapok/${worksheetId}/nyomtatas`)}
              >
                <IconPrinter size={18} />
              </ActionIcon>
            </Tooltip>
          )}
          <Tooltip label="Bezárás mentés nélkül">
            <ActionIcon variant="light" color="red" size="lg" onClick={() => navigate('/munkalapok')}>
              <IconX size={18} />
            </ActionIcon>
          </Tooltip>
        </Group>
      </Group>

      <Stepper
        active={step}
        onStepClick={(s) => {
          if (s < step) setStep(s);
          else if (s === step + 1) goNext();
        }}
        size="sm"
        mb="xl"
        color="forest"
      >
        {STEPS.map((label) => (
          <Stepper.Step key={label} label={label} />
        ))}
      </Stepper>

      {step === 0 && <StepBasic {...stepProps} />}
      {step === 1 && <StepCharacteristics {...stepProps} />}
      {step === 2 && <StepMixtures {...stepProps} />}
      {step === 3 && <StepRows {...stepProps} />}
      {step === 4 && <StepSummary {...stepProps} />}

      <Group justify="space-between" mt="xl">
        <Button
          variant="default"
          leftSection={<IconArrowLeft size={16} />}
          onClick={() => setStep(step - 1)}
          disabled={step === 0}
        >
          Előző
        </Button>
        <Group gap="xs">
          {step < 4 && (
            <Button
              variant="light"
              color="gray"
              leftSection={<IconDeviceFloppy size={16} />}
              loading={saving}
              onClick={() => save('draft')}
            >
              Mentés piszkozatként
            </Button>
          )}
          {step < 4 ? (
            <Button rightSection={<IconArrowRight size={16} />} onClick={goNext}>
              Tovább
            </Button>
          ) : (
            <Button
              leftSection={<IconDeviceFloppy size={16} />}
              loading={saving}
              onClick={() => save()}
            >
              Munkalap mentése
            </Button>
          )}
        </Group>
      </Group>

      <Text size="xs" c="dimmed" mt="md" ta="right">
        {STEPS[step]} ({step + 1}/5)
      </Text>
    </Card>
  );
}
