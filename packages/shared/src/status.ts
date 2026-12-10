import { STATUSES, type Status } from './enums';

/**
 * Requests move strictly forward, one step at a time:
 * NEW -> IN_PROGRESS -> COMPLETE. COMPLETE is final.
 */
export function nextStatus(current: Status): Status | null {
  const index = STATUSES.indexOf(current);
  return STATUSES[index + 1] ?? null;
}

export function canTransition(from: Status, to: Status): boolean {
  return nextStatus(from) === to;
}
