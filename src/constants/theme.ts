export const Colors = {
  primary:                '#005bbf',
  primaryContainer:       '#1a73e8',
  primaryFixed:           '#d8e2ff',
  primaryFixedDim:        '#adc7ff',
  onPrimary:              '#ffffff',
  onPrimaryContainer:     '#ffffff',
  onPrimaryFixed:         '#001a41',
  onPrimaryFixedVariant:  '#004493',

  secondary:              '#5b5f64',
  secondaryContainer:     '#dde0e6',
  secondaryFixed:         '#dfe3e8',
  onSecondary:            '#ffffff',
  onSecondaryContainer:   '#5f6368',
  onSecondaryFixed:       '#181c20',

  tertiary:               '#bb1712',
  tertiaryContainer:      '#df3429',
  tertiaryFixed:          '#ffdad5',
  tertiaryFixedDim:       '#ffb4a9',
  onTertiary:             '#ffffff',
  onTertiaryContainer:    '#ffffff',
  onTertiaryFixed:        '#410001',
  onTertiaryFixedVariant: '#930004',

  surface:                '#f8f9fa',
  surfaceBright:          '#f8f9fa',
  surfaceDim:             '#d9dadb',
  surfaceContainer:       '#edeeef',
  surfaceContainerLow:    '#f3f4f5',
  surfaceContainerHigh:   '#e7e8e9',
  surfaceContainerHighest:'#e1e3e4',
  surfaceContainerLowest: '#ffffff',
  surfaceVariant:         '#e1e3e4',
  surfaceTint:            '#005bc0',
  onSurface:              '#191c1d',
  onSurfaceVariant:       '#414754',
  onBackground:           '#191c1d',

  background:             '#f8f9fa',
  inverseSurface:         '#2e3132',
  inverseOnSurface:       '#f0f1f2',
  inversePrimary:         '#adc7ff',

  outline:                '#727785',
  outlineVariant:         '#c1c6d6',

  error:                  '#ba1a1a',
  errorContainer:         '#ffdad6',
  onError:                '#ffffff',
  onErrorContainer:       '#93000a',

  // Semantic shortcuts
  white:                  '#ffffff',
  black:                  '#000000',
  transparent:            'transparent',
};

export const Typography = {
  fontHeadline: 'Manrope_800ExtraBold',
  fontHeadlineBold: 'Manrope_700Bold',
  fontBody:     'Inter_400Regular',
  fontBodyMedium: 'Inter_500Medium',
  fontBodySemiBold: 'Inter_600SemiBold',
};

export const Radius = {
  xs:   4,
  sm:   8,
  md:   12,
  lg:   16,
  xl:   20,
  xxl:  24,
  full: 9999,
};

export const Spacing = {
  xs:   4,
  sm:   8,
  md:   16,
  lg:   24,
  xl:   32,
  xxl:  48,
};

export const Shadow = {
  ambient: {
    shadowColor: '#191c1d',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 4,
  },
  card: {
    shadowColor: '#191c1d',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  fab: {
    shadowColor: '#005bbf',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
};

export const priorityColors: Record<number, { bg: string; text: string }> = {
  1: { bg: '#ffdad5', text: '#930004' },
  2: { bg: '#d8e2ff', text: '#004493' },
  3: { bg: '#dde0e6', text: '#43474c' },
  4: { bg: '#edeeef', text: '#414754' },
  5: { bg: '#e7e8e9', text: '#414754' },
};
