import { createTheme, type MantineColorsTuple } from '@mantine/core';

/** Deep agricultural green as the primary brand color. */
const forest: MantineColorsTuple = [
  '#eefaf0',
  '#dcf2e0',
  '#b5e5bf',
  '#8bd89b',
  '#69cd7d',
  '#54c66a',
  '#48c360',
  '#39ac4f',
  '#2f9945',
  '#1f8538',
];

/** Warm harvest gold for accents. */
const harvest: MantineColorsTuple = [
  '#fff8e1',
  '#ffefcc',
  '#fbdd9d',
  '#f8cb6a',
  '#f6bb40',
  '#f5b125',
  '#f4ac14',
  '#d99605',
  '#c18500',
  '#a87200',
];

export const theme = createTheme({
  fontFamily:
    "'Manrope', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  headings: {
    fontFamily:
      "'Manrope', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontWeight: '700',
  },
  primaryColor: 'forest',
  primaryShade: { light: 8, dark: 6 },
  colors: { forest, harvest },
  defaultRadius: 'md',
  cursorType: 'pointer',
  components: {
    Card: {
      defaultProps: { radius: 'lg', withBorder: true },
    },
    Paper: {
      defaultProps: { radius: 'lg' },
    },
    Button: {
      defaultProps: { radius: 'md' },
      styles: { label: { fontWeight: 600 } },
    },
    Badge: {
      styles: { label: { textTransform: 'none', fontWeight: 600 } },
    },
    TextInput: { defaultProps: { radius: 'md' } },
    NumberInput: { defaultProps: { radius: 'md' } },
    Select: { defaultProps: { radius: 'md' } },
    MultiSelect: { defaultProps: { radius: 'md' } },
    Textarea: { defaultProps: { radius: 'md' } },
  },
  other: {
    fuelPricePerLiter: 620, // Ft/l, used for expense estimates
  },
});
