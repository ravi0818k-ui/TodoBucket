import React, { useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet, Dimensions } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { Task } from '../types';
import { Radius, Spacing, Typography, Shadow } from '../constants/theme';
import { AppColors } from '../constants/themes';
import TopAppBar from '../components/TopAppBar';

const SCREEN_WIDTH = Dimensions.get('window').width;

function getWeeklyData(tasks: Task[]): { label: string; count: number; isToday: boolean; isWeekend: boolean }[] {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((dayOfWeek + 6) % 7));
  monday.setHours(0, 0, 0, 0);
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return days.map((label, i) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + i);
    const dayEnd = new Date(day);
    dayEnd.setHours(23, 59, 59, 999);
    const count = tasks.filter(t => { if (t.status !== 'completed' || !t.completedAt) return false; const d = new Date(t.completedAt); return d >= day && d <= dayEnd; }).length;
    return { label, count, isToday: day.toDateString() === now.toDateString(), isWeekend: i >= 5 };
  });
}

function getMonthlyStats(tasks: Task[]) {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const completedThisMonth = tasks.filter(t => t.status === 'completed' && t.completedAt && new Date(t.completedAt) >= monthStart);
  const daysElapsed = Math.max(1, now.getDate());
  const avgDaily = (completedThisMonth.length / daysElapsed).toFixed(1);
  const dayCounts = [0, 0, 0, 0, 0, 0, 0];
  completedThisMonth.forEach(t => { if (t.completedAt) dayCounts[new Date(t.completedAt).getDay()]++; });
  const peakDayIndex = dayCounts.indexOf(Math.max(...dayCounts));
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const focusPeak = dayNames[peakDayIndex] ?? 'N/A';
  const unscheduledThisMonth = tasks.filter(t => new Date(t.createdAt) >= monthStart && t.status === 'unscheduled');
  const unscheduledRate = (unscheduledThisMonth.length / daysElapsed).toFixed(1);
  const completionDates = new Set(tasks.filter(t => t.status === 'completed' && t.completedAt).map(t => new Date(t.completedAt!).toDateString()));
  let streak = 0;
  const check = new Date();
  while (completionDates.has(check.toDateString())) { streak++; check.setDate(check.getDate() - 1); }
  return { completedThisMonth: completedThisMonth.length, avgDaily, focusPeak, unscheduledRate, streak };
}

function WeeklyBarChart({ data }: { data: ReturnType<typeof getWeeklyData> }) {
  const { colors } = useTheme();
  const barStyles = useMemo(() => createBarStyles(colors), [colors]);
  const maxCount = Math.max(...data.map(d => d.count), 1);
  const BAR_HEIGHT = 160;
  return (
    <View style={barStyles.container}>
      {data.map((item, i) => {
        const fillRatio = item.count / maxCount;
        const barColor = item.isToday ? colors.primary : item.isWeekend ? `${colors.tertiaryContainer}60` : colors.primaryContainer;
        return (
          <View key={i} style={barStyles.barCol}>
            <View style={[barStyles.barTrack, { height: BAR_HEIGHT }]}>
              {item.count > 0 && <View style={[barStyles.barFill, { height: Math.max(BAR_HEIGHT * fillRatio, 6), backgroundColor: barColor }]} />}
              {item.count > 0 && <Text style={barStyles.countLabel}>{item.count}</Text>}
            </View>
            <Text style={[barStyles.dayLabel, item.isToday && barStyles.dayLabelActive]}>{item.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

function DonutRing({ percentage }: { percentage: number }) {
  const { colors } = useTheme();
  const ringStyles = useMemo(() => createRingStyles(colors), [colors]);
  const size = 140;
  const stroke = 14;
  return (
    <View style={ringStyles.wrap}>
      <View style={[ringStyles.ring, { width: size, height: size }]}>
        <View style={[ringStyles.trackCircle, { width: size, height: size, borderRadius: size / 2, borderWidth: stroke, borderColor: colors.surfaceContainerHigh }]} />
        <View style={ringStyles.center}>
          <Text style={ringStyles.percentText}>{percentage}%</Text>
          <Text style={ringStyles.percentLabel}>Efficiency</Text>
        </View>
      </View>
    </View>
  );
}

interface MetricCardProps {
  icon: string; iconBg: string; iconColor: string; label: string; value: string; badge?: string; badgeColor?: string;
}

function MetricCard({ icon, iconBg, iconColor, label, value, badge, badgeColor }: MetricCardProps) {
  const { colors } = useTheme();
  const metricStyles = useMemo(() => createMetricStyles(colors), [colors]);
  return (
    <View style={metricStyles.card}>
      <View style={metricStyles.top}>
        <View style={[metricStyles.iconWrap, { backgroundColor: iconBg }]}>
          <MaterialCommunityIcons name={icon as any} size={22} color={iconColor} />
        </View>
        {badge && (
          <View style={[metricStyles.badge, { backgroundColor: badgeColor ?? colors.surfaceContainerHigh }]}>
            <Text style={[metricStyles.badgeText, { color: iconColor }]}>{badge}</Text>
          </View>
        )}
      </View>
      <Text style={metricStyles.label}>{label}</Text>
      <Text style={metricStyles.value}>{value}</Text>
    </View>
  );
}

function LegendRow({ color, label, count }: { color: string; label: string; count: number }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={styles.legendRow}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendLabel}>{label}</Text>
      <Text style={styles.legendCount}>{count}</Text>
    </View>
  );
}

export default function ReportScreen() {
  const { state } = useApp();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { tasks } = state;

  const completed = tasks.filter(t => t.status === 'completed');
  const scheduled = tasks.filter(t => t.status === 'scheduled');
  const unscheduled = tasks.filter(t => t.status === 'unscheduled');
  const total = tasks.length;
  const efficiency = total > 0 ? Math.round((completed.length / total) * 100) : 0;
  const weeklyData = useMemo(() => getWeeklyData(tasks), [tasks]);
  const monthlyStats = useMemo(() => getMonthlyStats(tasks), [tasks]);

  const motivational = efficiency >= 80 ? "You're crushing it! Keep this momentum going."
    : efficiency >= 50 ? "Good progress! A little more focus and you'll hit your goals."
    : "Every task completed is a step forward. You've got this!";

  return (
    <View style={styles.screen}>
      <TopAppBar showMenu showSettings />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.headerSub}>ANALYTICS</Text>
          <Text style={styles.headerTitle}>Reports</Text>
          <Text style={styles.headerDesc}>Your productivity at a glance.</Text>
        </View>

        <View style={styles.row}>
          <View style={[styles.card, styles.cardHalf]}>
            <Text style={styles.cardSub}>TASK DISTRIBUTION</Text>
            <Text style={styles.cardTitle}>Overall Status</Text>
            <DonutRing percentage={efficiency} />
            <View style={styles.legendList}>
              <LegendRow color={colors.primary} label="Completed" count={completed.length} />
              <LegendRow color={colors.tertiaryContainer} label="Scheduled" count={scheduled.length} />
              <LegendRow color={colors.secondaryContainer} label="Unscheduled" count={unscheduled.length} />
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View>
              <Text style={styles.cardSub}>ACTIVE JOURNEY</Text>
              <Text style={styles.cardTitle}>Weekly Progress</Text>
            </View>
            <View style={styles.weekTag}><Text style={styles.weekTagText}>This Week</Text></View>
          </View>
          <WeeklyBarChart data={weeklyData} />
        </View>

        <View style={[styles.card, styles.cardAlt]}>
          <View style={styles.cardHeaderRow}>
            <View>
              <Text style={styles.cardSub}>TREND ANALYSIS</Text>
              <Text style={styles.cardTitle}>Monthly Report</Text>
            </View>
            <View style={styles.monthlyStat}>
              <Text style={styles.monthlyStatCount}>{monthlyStats.completedThisMonth}</Text>
              <Text style={styles.monthlyStatLabel}>Completed</Text>
            </View>
          </View>
          <View style={styles.metricsRow}>
            <MetricCard icon="lightning-bolt" iconBg={colors.primaryFixed} iconColor={colors.primary} label="Focus Peak" value={monthlyStats.focusPeak} badge="+trend" badgeColor={colors.primaryFixed} />
          </View>
          <View style={[styles.metricsRow, { marginTop: Spacing.sm }]}>
            <MetricCard icon="alert-circle-outline" iconBg={colors.tertiaryFixed} iconColor={colors.tertiary} label="Unscheduled Rate" value={`${monthlyStats.unscheduledRate}/day`} />
            <View style={{ width: Spacing.sm }} />
            <MetricCard icon="check-decagram-outline" iconBg={colors.secondaryContainer} iconColor={colors.secondary} label="Completion Streak" value={`${monthlyStats.streak} days`} badge="Streak" badgeColor={colors.primaryFixed} />
          </View>
          <View style={styles.avgRow}>
            <Text style={styles.avgLabel}>AVG DAILY</Text>
            <Text style={styles.avgValue}>{monthlyStats.avgDaily}</Text>
          </View>
        </View>

        <View style={styles.motivCard}>
          <View style={styles.motivIconWrap}>
            <MaterialCommunityIcons name="star-four-points" size={28} color={colors.onPrimary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.motivSub}>EXPERT INSIGHT</Text>
            <Text style={styles.motivTitle}>{motivational}</Text>
            <Text style={styles.motivBody}>Maintaining this rhythm will lead to goal completion soon.</Text>
          </View>
        </View>

        <View style={styles.bottomPad} />
      </ScrollView>
    </View>
  );
}

function createBarStyles(c: AppColors) {
  return StyleSheet.create({
    container: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, paddingTop: Spacing.sm },
    barCol: { flex: 1, alignItems: 'center', gap: 6 },
    barTrack: { width: '100%', backgroundColor: c.surfaceContainerLow, borderRadius: 8, justifyContent: 'flex-end', overflow: 'hidden', position: 'relative' },
    barFill: { width: '100%', borderRadius: 8 },
    countLabel: { position: 'absolute', top: -18, width: '100%', textAlign: 'center', fontSize: 10, fontFamily: Typography.fontBodyMedium, color: c.onSurfaceVariant },
    dayLabel: { fontSize: 9, fontFamily: Typography.fontBodyMedium, color: c.outline, textTransform: 'uppercase', letterSpacing: 0.5 },
    dayLabelActive: { color: c.primary, fontFamily: Typography.fontBodySemiBold },
  });
}

function createRingStyles(c: AppColors) {
  return StyleSheet.create({
    wrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: Spacing.md },
    ring: { position: 'relative', alignItems: 'center', justifyContent: 'center' },
    trackCircle: { position: 'absolute' },
    center: { alignItems: 'center' },
    percentText: { fontSize: 32, fontFamily: Typography.fontHeadline, color: c.onSurface },
    percentLabel: { fontSize: 10, fontFamily: Typography.fontBodyMedium, color: c.onSurfaceVariant, textTransform: 'uppercase', letterSpacing: 1 },
  });
}

function createMetricStyles(c: AppColors) {
  return StyleSheet.create({
    card: { flex: 1, backgroundColor: c.surfaceContainerLowest, borderRadius: Radius.xl, padding: Spacing.md, ...Shadow.card },
    top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: Spacing.sm },
    iconWrap: { width: 44, height: 44, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
    badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.sm },
    badgeText: { fontSize: 10, fontFamily: Typography.fontBodySemiBold },
    label: { fontSize: 12, fontFamily: Typography.fontBodyMedium, color: c.onSurfaceVariant, marginBottom: 2 },
    value: { fontSize: 16, fontFamily: Typography.fontHeadline, color: c.onSurface },
  });
}

function createStyles(c: AppColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.surface },
    scroll: { flex: 1 },
    content: { paddingHorizontal: Spacing.md, paddingTop: Spacing.md },
    header: { marginBottom: Spacing.lg },
    headerSub: { fontSize: 10, fontFamily: Typography.fontBodySemiBold, color: c.primary, letterSpacing: 1.5, marginBottom: 4 },
    headerTitle: { fontSize: 36, fontFamily: Typography.fontHeadline, color: c.onSurface, letterSpacing: -0.5 },
    headerDesc: { fontSize: 14, fontFamily: Typography.fontBodyMedium, color: c.onSurfaceVariant, marginTop: 4 },
    row: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.sm },
    card: { backgroundColor: c.surfaceContainerLowest, borderRadius: Radius.xl, padding: Spacing.md, marginBottom: Spacing.sm, ...Shadow.card },
    cardHalf: { flex: 1 },
    cardAlt: { backgroundColor: c.surfaceContainerLow },
    cardSub: { fontSize: 9, fontFamily: Typography.fontBodySemiBold, color: c.onSurfaceVariant, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 2 },
    cardTitle: { fontSize: 18, fontFamily: Typography.fontHeadline, color: c.onSurface },
    cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: Spacing.md },
    weekTag: { backgroundColor: c.surfaceContainerLow, paddingHorizontal: 12, paddingVertical: 6, borderRadius: Radius.full },
    weekTagText: { fontSize: 11, fontFamily: Typography.fontBodySemiBold, color: c.primary },
    legendList: { gap: 8, marginTop: 4 },
    legendRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    legendDot: { width: 10, height: 10, borderRadius: 3 },
    legendLabel: { flex: 1, fontSize: 13, fontFamily: Typography.fontBodyMedium, color: c.onSurface },
    legendCount: { fontSize: 13, fontFamily: Typography.fontBodySemiBold, color: c.onSurface },
    monthlyStat: { alignItems: 'flex-end' },
    monthlyStatCount: { fontSize: 24, fontFamily: Typography.fontHeadline, color: c.primary },
    monthlyStatLabel: { fontSize: 10, fontFamily: Typography.fontBodyMedium, color: c.onSurfaceVariant, textTransform: 'uppercase', letterSpacing: 0.5 },
    metricsRow: { flexDirection: 'row' },
    avgRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: Spacing.md, paddingTop: Spacing.md, borderTopWidth: 1, borderTopColor: c.outlineVariant + '40' },
    avgLabel: { fontSize: 10, fontFamily: Typography.fontBodySemiBold, color: c.onSurfaceVariant, textTransform: 'uppercase', letterSpacing: 1 },
    avgValue: { fontSize: 20, fontFamily: Typography.fontHeadline, color: c.onSurface },
    motivCard: { backgroundColor: c.primary, borderRadius: Radius.xl, padding: Spacing.lg, flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md, marginBottom: Spacing.sm, ...Shadow.fab },
    motivIconWrap: { width: 48, height: 48, borderRadius: Radius.md, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
    motivSub: { fontSize: 9, fontFamily: Typography.fontBodySemiBold, color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 4 },
    motivTitle: { fontSize: 17, fontFamily: Typography.fontHeadline, color: c.onPrimary, lineHeight: 24, marginBottom: 4 },
    motivBody: { fontSize: 13, fontFamily: Typography.fontBody, color: 'rgba(255,255,255,0.8)', lineHeight: 18 },
    bottomPad: { height: 120 },
  });
}
