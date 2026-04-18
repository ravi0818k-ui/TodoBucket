export const TAGS = ['Study', 'YouTube', 'Personal', 'Job', 'Grocery'] as const;
export type TagName = typeof TAGS[number];

export const TAG_COLORS: Record<TagName, { bg: string; text: string; dot: string }> = {
  Study:    { bg: '#eff6ff', text: '#3b82f6', dot: '#3b82f6' },
  YouTube:  { bg: '#fef2f2', text: '#ef4444', dot: '#ef4444' },
  Personal: { bg: '#f5f3ff', text: '#8b5cf6', dot: '#8b5cf6' },
  Job:      { bg: '#fffbeb', text: '#f59e0b', dot: '#f59e0b' },
  Grocery:  { bg: '#f0fdf4', text: '#22c55e', dot: '#22c55e' },
};
