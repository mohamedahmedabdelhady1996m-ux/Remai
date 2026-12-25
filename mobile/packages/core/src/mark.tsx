import Svg, { G, Path } from 'react-native-svg';
import { BOW, LETTERS, NAME } from './logo';
import { c } from './theme';

/** The monogram, drawn: as sharp as the screen at any size. `name` puts Remai under it. */
export function Mark({ width, name, color = c.ink }: { width: number; name?: boolean; color?: string }) {
  return (
    <Svg width={width} height={Math.round(width * (name ? 1.09 : 0.752))} viewBox={name ? '-60 -30 1560 1700' : '-10 -5 1500 1128'} accessibilityLabel="ريماي">
      <Path d={LETTERS} fill={color} />
      {BOW.map(([fill, d]) => <Path key={d.slice(0, 24)} d={d} fill={fill} />)}
      {name ? <G transform="translate(-30 1080)"><Path d={NAME.join('')} fill={color} fillRule="evenodd" /></G> : null}
    </Svg>
  );
}
