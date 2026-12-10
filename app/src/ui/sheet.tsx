// Bottom sheet with a spring entrance and a dimmed backdrop. Tap the backdrop or drag down to close.
import { useEffect, useState, type ReactNode } from 'react'
import { Modal, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native'
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler'
import Animated, { runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { color, radius, spring } from './theme'

export function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const { height } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const reduced = useReducedMotion()
  const y = useSharedValue(height)
  const backdrop = useSharedValue(0)
  const [visible, setVisible] = useState(open)

  useEffect(() => {
    if (open) {
      setVisible(true)
      y.value = height
      y.value = reduced ? withTiming(0, { duration: 150 }) : withSpring(0, spring.sheet)
      backdrop.value = withTiming(1, { duration: 200 })
    } else if (visible) {
      backdrop.value = withTiming(0, { duration: 180 })
      y.value = withTiming(height, { duration: 220 }, (done) => done && runOnJS(setVisible)(false))
    }
  }, [open])

  const pan = Gesture.Pan()
    .onUpdate((e) => {
      y.value = Math.max(0, e.translationY)
    })
    .onEnd((e) => {
      if (e.translationY > 120 || e.velocityY > 900) runOnJS(onClose)()
      else y.value = withSpring(0, spring.sheet)
    })

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }))
  const backdropStyle = useAnimatedStyle(() => ({ opacity: backdrop.value * 0.6 }))

  if (!visible) return null
  return (
    <Modal transparent visible statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={onClose}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#000' }, backdropStyle]}>
          <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Close" />
        </Animated.View>
        <GestureDetector gesture={pan}>
          <Animated.View
            style={[
              {
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: color.surface1,
                borderTopLeftRadius: radius.sheet,
                borderTopRightRadius: radius.sheet,
                borderTopWidth: 1,
                borderColor: '#FFFFFF12',
                paddingBottom: insets.bottom + 16,
                maxHeight: height * 0.9,
              },
              sheetStyle,
            ]}
          >
            <View style={{ alignItems: 'center', paddingVertical: 10 }}>
              <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: color.line }} />
            </View>
            {children}
          </Animated.View>
        </GestureDetector>
      </GestureHandlerRootView>
    </Modal>
  )
}
