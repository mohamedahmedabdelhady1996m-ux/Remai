// A cinema with a raspberry velvet curtain and a gold sign. Behind it, every look brings a colour world of its own
// (apps/buyer/src/lib/world.ts); these are the colours that stay the same around them.
export const c = {
  box: '#2B0718',
  tissue: '#FFF3F5',
  paper: '#FFFFFF',
  ink: '#1D1214',
  muted: '#75626A',
  line: '#F3DCE2',
  goldLight: '#F5D88F',
  gold: '#C98F3F',
  goldInk: '#7F5314',
  rose: '#C4104B',
  velvet: '#D1124F',
  roseTint: '#F9E1E4',
  green: '#23664A',
  greenTint: '#DFF0E7',
  goldTint: '#FBF0D8',
} as const;

/** Light across a satin ribbon, edge to edge. */
export const satin = ['#7C4D17', '#D9A552', '#FBE7B2', '#D3994A', '#F0CD84', '#8A591F'] as const;

export const font = {
  title: 'Rakkas_400Regular', // drawn after hand-painted Egyptian film posters, for names and headlines
  body: 'Alexandria_400Regular',
  medium: 'Alexandria_500Medium',
  bold: 'Alexandria_700Bold',
} as const;
