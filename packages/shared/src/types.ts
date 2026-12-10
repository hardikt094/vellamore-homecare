import type { Priority, Role, Status } from './enums';

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  householdId: string | null;
}

export interface LoginResponse {
  token: string;
  user: PublicUser;
}

/** Registration does not sign the user in: they sign in afterwards. */
export interface RegisterResponse {
  user: PublicUser;
}

export interface UserSummary {
  id: string;
  name: string;
  role: Role;
}

export interface StatusEventDto {
  id: string;
  fromStatus: Status | null;
  toStatus: Status;
  actor: UserSummary;
  createdAt: string;
}

export interface RequestSummaryDto {
  id: string;
  title: string;
  priority: Priority;
  status: Status;
  householdName: string;
  createdBy: UserSummary;
  createdAt: string;
  updatedAt: string;
}

/** One page of requests. `totalPages` is at least 1, even when there are no requests. */
export interface RequestListResponse {
  requests: RequestSummaryDto[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface RequestDetailDto extends RequestSummaryDto {
  description: string;
  history: StatusEventDto[];
}

export const ERROR_CODES = [
  'VALIDATION_ERROR',
  'UNAUTHENTICATED',
  'INVALID_CREDENTIALS',
  'EMAIL_TAKEN',
  'FORBIDDEN',
  'NOT_FOUND',
  'INVALID_TRANSITION',
  'CONFLICT',
  'RATE_LIMITED',
  'PAYLOAD_TOO_LARGE',
  'INTERNAL_ERROR',
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

export interface ApiErrorBody {
  error: {
    code: ErrorCode;
    message: string;
    details?: Record<string, string[]>;
  };
}
