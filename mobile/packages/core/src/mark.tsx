import Svg, { G, Path } from 'react-native-svg';
import { LETTERS, NAME, SMALL } from './logo';
import { tr } from './lang';
import { c } from './theme';

/** The monogram, drawn: as sharp as the screen at any size. `name` puts Remai under it. */
export function Mark({ width, name, color = c.ink }: { width: number; name?: boolean; color?: string }) {
  return (
    <Svg width={width} height={Math.round(width * (name ? 1.09 : 0.752))} viewBox={name ? '-60 -30 1560 1700' : '-10 -5 1500 1128'} accessibilityLabel={tr('ريماي', 'Remai')}>
      <Path d={width < 120 ? SMALL : LETTERS} fill={color} fillRule="evenodd" />
      {name ? <G transform="translate(-30 1080)"><Path d={NAME.join('')} fill={color} fillRule="evenodd" /></G> : null}
    </Svg>
  );
}
