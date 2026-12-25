import { useId } from 'react';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';
import { BOW, LETTERS, NAME } from './logo';
import { c } from './theme';

/** The monogram, drawn: as sharp as the screen at any size. `name` puts Remai under it. */
export function Mark({ width, name, color = c.ink }: { width: number; name?: boolean; color?: string }) {
  const id = useId().replace(/\W/g, '');
  return (
    <Svg width={width} height={Math.round(width * (name ? 1.09 : 0.752))} viewBox={name ? '-60 -30 1560 1700' : '-10 -5 1500 1128'} accessibilityLabel="ريماي">
      <Defs>{BOW.map((b, i) => <LinearGradient key={i} id={id + i} gradientUnits="userSpaceOnUse" x1={b.from[0]} y1={b.from[1]} x2={b.from[2]} y2={b.from[3]}>{b.stops.map(([at, color]) => <Stop key={at} offset={at} stopColor={color} />)}</LinearGradient>)}</Defs>
      <Path d={LETTERS} fill={color} />
      {BOW.map((b, i) => <Path key={i} d={b.d} fill={`url(#${id + i})`} />)}
      {name ? <G transform="translate(-30 1080)"><Path d={NAME.join('')} fill={color} fillRule="evenodd" /></G> : null}
    </Svg>
  );
}
