import {
  canTransition,
  nextStatus,
  STATUS_LABELS,
  type CreateRequestInput,
  type PublicUser,
  type RequestDetailDto,
  type RequestSummaryDto,
  type Status,
} from '@vellamore/shared';
import type { PrismaClient } from '../../db/client';
import type { Prisma } from '../../generated/prisma/client.ts';
import { AppError, notFound } from '../../lib/errors';

const userSummary = { select: { id: true, name: true, role: true } } as const;

const summaryInclude = {
  household: { select: { name: true } },
  createdBy: userSummary,
} as const;

const detailInclude = {
  ...summaryInclude,
  history: { include: { actor: userSummary }, orderBy: { createdAt: 'asc' } },
} as const;

type SummaryRow = Prisma.RequestGetPayload<{ include: typeof summaryInclude }>;
type DetailRow = Prisma.RequestGetPayload<{ include: typeof detailInclude }>;

function toSummary(row: SummaryRow): RequestSummaryDto {
  return {
    id: row.id,
    title: row.title,
    priority: row.priority,
    status: row.status,
    householdName: row.household.name,
    createdBy: row.createdBy,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toDetail(row: DetailRow): RequestDetailDto {
  return {
    ...toSummary(row),
    description: row.description,
    history: row.history.map((event) => ({
      id: event.id,
      fromStatus: event.fromStatus,
      toStatus: event.toStatus,
      actor: event.actor,
      createdAt: event.createdAt.toISOString(),
    })),
  };
}

/**
 * Homeowners are scoped to their own household. Staff see everything.
 * Every read and write goes through this scope, so access rules live in one place.
 */
function visibleTo(user: PublicUser) {
  if (user.role === 'STAFF') return {};
  // A homeowner without a household can see nothing.
  return { householdId: user.householdId ?? '__none__' };
}

export function requestsService(prisma: PrismaClient) {
  return {
    async list(user: PublicUser, status?: Status): Promise<RequestSummaryDto[]> {
      const rows = await prisma.request.findMany({
        where: { ...visibleTo(user), ...(status ? { status } : {}) },
        include: summaryInclude,
        orderBy: { createdAt: 'desc' },
      });
      return rows.map(toSummary);
    },

    async get(user: PublicUser, id: string): Promise<RequestDetailDto> {
      // Not found and "belongs to another household" return the same 404,
      // so request IDs from other households cannot be discovered.
      const row = await prisma.request.findFirst({
        where: { id, ...visibleTo(user) },
        include: detailInclude,
      });
      if (!row) throw notFound();
      return toDetail(row);
    },

    async create(user: PublicUser, input: CreateRequestInput): Promise<RequestDetailDto> {
      if (!user.householdId)
        throw new AppError(403, 'FORBIDDEN', 'Only homeowners can create requests.');
      const row = await prisma.request.create({
        data: {
          ...input,
          householdId: user.householdId,
          createdById: user.id,
          history: { create: { fromStatus: null, toStatus: 'NEW', actorId: user.id } },
        },
        include: detailInclude,
      });
      return toDetail(row);
    },

    async updateStatus(actor: PublicUser, id: string, to: Status): Promise<RequestDetailDto> {
      await prisma.$transaction(async (tx) => {
        const current = await tx.request.findUnique({ where: { id }, select: { status: true } });
        if (!current) throw notFound();

        if (!canTransition(current.status, to)) {
          const next = nextStatus(current.status);
          const message = next
            ? `A request that is ${STATUS_LABELS[current.status]} can only move to ${STATUS_LABELS[next]}.`
            : 'This request is already Complete and cannot change.';
          throw new AppError(409, 'INVALID_TRANSITION', message);
        }

        // Conditional update: if someone else changed the status in the meantime,
        // nothing matches and we report a conflict instead of double-advancing.
        const { count } = await tx.request.updateMany({
          where: { id, status: current.status },
          data: { status: to },
        });
        if (count === 0) {
          throw new AppError(
            409,
            'CONFLICT',
            'This request was just updated by someone else. Please refresh.',
          );
        }

        await tx.statusEvent.create({
          data: { requestId: id, fromStatus: current.status, toStatus: to, actorId: actor.id },
        });
      });

      return this.get(actor, id);
    },
  };
}

export type RequestsService = ReturnType<typeof requestsService>;
