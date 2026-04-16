import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useCallback,
  useEffect,
  ReactNode,
} from 'react';
import { Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Radius, Typography } from '../constants/theme';

// ── Types ─────────────────────────────────────────────────────────────────────

export type ToastType = 'success' | 'danger' | 'info';

export interface ToastConfig {
  message: string;
  type: ToastType;
  /** Optional CTA shown as a pill button (e.g. "Undo") */
  action?: { label: string; onPress: () => void };
  /** Auto-dismiss duration in ms. Defaults to 2500 (no action) or 4000 (with action) */
  duration?: number;
}

interface ToastContextValue {
  showToast: (config: ToastConfig) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

// ── Palette ───────────────────────────────────────────────────────────────────

const PALETTE: Record<ToastType, { bg: string; icon: string }> = {
  success: { bg: '#16a34a', icon: 'check-circle-outline' },
  danger:  { bg: '#dc2626', icon: 'trash-can-outline' },
  info:    { bg: '#2563eb', icon: 'information-outline' },
};

// ── Banner component ──────────────────────────────────────────────────────────

interface BannerProps extends ToastConfig {
  onDismiss: () => void;
}

function ToastBanner({ message, type, action, onDismiss }: BannerProps) {
  const insets = useSafeAreaInsets();
  const translateY = useRef(new Animated.Value(-88)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        tension: 85,
        friction: 11,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 160,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const { bg, icon } = PALETTE[type];

  function handleAction() {
    action?.onPress();
    onDismiss();
  }

  return (
    <Animated.View
      style={[
        styles.toast,
        { top: insets.top + 10, backgroundColor: bg, transform: [{ translateY }], opacity },
      ]}
    >
      <MaterialCommunityIcons
        name={icon as any}
        size={18}
        color="#fff"
        style={styles.icon}
      />
      <Text style={styles.message} numberOfLines={2}>
        {message}
      </Text>
      {action && (
        <TouchableOpacity onPress={handleAction} style={styles.actionBtn} activeOpacity={0.8}>
          <Text style={styles.actionText}>{action.label}</Text>
        </TouchableOpacity>
      )}
      <TouchableOpacity
        onPress={onDismiss}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <MaterialCommunityIcons name="close" size={15} color="rgba(255,255,255,0.7)" />
      </TouchableOpacity>
    </Animated.View>
  );
}

// ── Provider ──────────────────────────────────────────────────────────────────

export function ToastProvider({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState<(ToastConfig & { id: number }) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismiss = useCallback(() => {
    setCurrent(null);
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const showToast = useCallback(
    (config: ToastConfig) => {
      if (timer.current) clearTimeout(timer.current);
      setCurrent({ ...config, id: Date.now() });
      const dur = config.duration ?? (config.action ? 4000 : 2500);
      timer.current = setTimeout(dismiss, dur);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {current && (
        <ToastBanner key={current.id} {...current} onDismiss={dismiss} />
      )}
    </ToastContext.Provider>
  );
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 9999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: Radius.xl,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 14,
  },
  icon: { flexShrink: 0 },
  message: {
    flex: 1,
    fontSize: 14,
    fontFamily: Typography.fontBodyMedium,
    color: '#fff',
    lineHeight: 19,
  },
  actionBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  actionText: {
    fontSize: 13,
    fontFamily: Typography.fontBodySemiBold,
    color: '#fff',
  },
});
