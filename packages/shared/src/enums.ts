export const ROLES = ['HOMEOWNER', 'STAFF'] as const;
export type Role = (typeof ROLES)[number];

export const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;
export type Priority = (typeof PRIORITIES)[number];

export const STATUSES = ['NEW', 'IN_PROGRESS', 'COMPLETE'] as const;
export type Status = (typeof STATUSES)[number];

export const PRIORITY_LABELS: Record<Priority, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  URGENT: 'Urgent',
};

export const STATUS_LABELS: Record<Status, string> = {
  NEW: 'New',
  IN_PROGRESS: 'In progress',
  COMPLETE: 'Complete',
};
