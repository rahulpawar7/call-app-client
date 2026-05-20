/**
 * Icon type wrapper to fix TypeScript 4.x + react-icons JSX compatibility.
 * react-icons returns ReactNode but TS 4.x JSX needs ReactElement.
 */
import React from 'react';
import { IconType } from 'react-icons';

interface IconProps {
  icon: IconType;
  size?: number;
  color?: string;
  style?: React.CSSProperties;
}

const Icon: React.FC<IconProps> = ({ icon: IconComponent, size = 20, color, style }) => {
  // Cast to any to bypass TS 4.x JSX incompatibility with react-icons
  const Comp = IconComponent as any;
  return <Comp size={size} color={color} style={style} />;
};

export default Icon;
