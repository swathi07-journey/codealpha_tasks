import React from 'react';
import { View, StyleSheet, Text, Platform } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, { useAnimatedProps, withTiming } from 'react-native-reanimated';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface CircularProgressProps {
  progress: number; // 0 to 1
  size?: number;
  strokeWidth?: number;
  color?: string;
  backgroundColor?: string;
  label?: string;
  subLabel?: string;
}

export const CircularProgress: React.FC<CircularProgressProps> = ({
  progress,
  size = 150,
  strokeWidth = 15,
  color = '#00FF66',
  backgroundColor = '#1F2833',
  label = '',
  subLabel = ''
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference * (1 - progress);

  const animatedProps = useAnimatedProps(() => {
    return {
      strokeDashoffset: withTiming(offset, { duration: 1500 }),
    };
  }, [offset]);

  return (
    <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
      {Platform.OS === 'web' ? (
        // @ts-ignore
        <svg width={size} height={size} style={{ position: 'absolute' }}>
          <circle cx={size/2} cy={size/2} r={radius} stroke={backgroundColor} strokeWidth={strokeWidth} fill="transparent" />
          <circle 
            cx={size/2} cy={size/2} r={radius} stroke={color} strokeWidth={strokeWidth} fill="transparent"
            strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round"
            transform={`rotate(-90 ${size/2} ${size/2})`}
            style={{ transition: 'stroke-dashoffset 1.5s ease' }}
          />
        </svg>
      ) : (
        <Svg width={size} height={size} style={{ position: 'absolute' }}>
          <Circle
            cx={size / 2} cy={size / 2} r={radius} stroke={backgroundColor} strokeWidth={strokeWidth} fill="transparent"
          />
          <AnimatedCircle
            cx={size / 2} cy={size / 2} r={radius} stroke={color} strokeWidth={strokeWidth} fill="transparent"
            strokeDasharray={circumference} strokeLinecap="round" originX={size / 2} originY={size / 2} rotation="-90"
            animatedProps={animatedProps}
          />
        </Svg>
      )}
      <View style={styles.textContainer}>
        <Text style={[styles.label, { color }]} numberOfLines={1} adjustsFontSizeToFit>{label}</Text>
        <Text style={styles.subLabel}>{subLabel}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  textContainer: { justifyContent: 'center', alignItems: 'center' },
  label: { fontSize: 32, fontWeight: 'bold' },
  subLabel: { fontSize: 14, color: '#A0AAB2' }
});
