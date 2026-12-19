import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect, Text as SvgText } from 'react-native-svg';
import { BarChart3, Phone, Users } from 'lucide-react-native';
import { C } from '../utils/theme';

const Bubble = ({ style, size = 52, children }) => (
  <View style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, backgroundColor: '#ecdcf8', alignItems: 'center', justifyContent: 'center' }, style]}>{children}</View>
);

/** Login hero: support agent with headset at a laptop, floating call / team / stats bubbles. Pure SVG — swap for an <Image> if you have final artwork. */
export default function Illustration({ width = 300 }) {
  const h = width * 0.86;
  return (
    <View style={{ width, height: h, alignSelf: 'center' }}>
      <Svg width={width} height={h} viewBox="0 0 300 258">
        {/* soft backdrop blob */}
        <Path d="M18 196C6 140 58 96 128 100s150 14 158 74-76 78-148 74S30 252 18 196Z" fill="#f0e0fa" />
        {/* hair (back) */}
        <Path d="M94 108C90 58 168 56 166 108L174 176C150 188 112 188 88 176Z" fill="#3b1d5e" />
        {/* torso / jacket */}
        <Path d="M64 252C62 196 96 168 130 168s68 28 66 84Z" fill="#8e2fc9" />
        <Path d="M116 170 130 206 144 170Z" fill="#fff" />
        <Path d="M130 206V252" stroke="#7a2bb5" strokeWidth={2} />
        {/* neck + face */}
        <Rect x={121} y={146} width={18} height={26} rx={8} fill="#efb594" />
        <Ellipse cx={130} cy={114} rx={26} ry={30} fill="#f7caa9" />
        {/* fringe */}
        <Path d="M103 110C102 78 158 74 158 110 144 96 120 96 103 110Z" fill="#3b1d5e" />
        {/* face details */}
        <Circle cx={120} cy={118} r={2.4} fill="#2b1740" />
        <Circle cx={140} cy={118} r={2.4} fill="#2b1740" />
        <Path d="M122 130c4 5 12 5 16 0" stroke="#c2566b" strokeWidth={2.4} strokeLinecap="round" fill="none" />
        {/* headset */}
        <Path d="M101 116C96 68 164 68 159 116" stroke="#7a2bb5" strokeWidth={5} strokeLinecap="round" fill="none" />
        <Rect x={95} y={110} width={11} height={20} rx={5.5} fill="#a64ee0" />
        <Rect x={154} y={110} width={11} height={20} rx={5.5} fill="#a64ee0" />
        <Path d="M100 128c0 14 14 18 26 14" stroke="#7a2bb5" strokeWidth={3} strokeLinecap="round" fill="none" />
        <Circle cx={128} cy={142} r={4.5} fill="#7a2bb5" />
        {/* laptop */}
        <Path d="M150 232 178 178h90l-24 54Z" fill="#6d2aa8" />
        <Path d="M138 232h116l-6 12H132Z" fill="#4a1a78" />
        <SvgText x={216} y={216} textAnchor="middle" fontSize={26} fontWeight="800" fill="#9a63d1">
          R
        </SvgText>
      </Svg>
      <Bubble style={{ left: 14, top: 26 }}>
        <Phone color={C.primary} size={24} fill={C.primary} />
      </Bubble>
      <Bubble size={46} style={{ left: width / 2 - 8, top: 0 }}>
        <Users color={C.primary} size={22} fill={C.primary} />
      </Bubble>
      <Bubble size={58} style={{ right: 12, top: 52 }}>
        <BarChart3 color={C.primary} size={26} strokeWidth={2.6} />
      </Bubble>
    </View>
  );
}
