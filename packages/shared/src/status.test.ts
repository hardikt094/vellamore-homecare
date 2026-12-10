import { describe, expect, it } from 'vitest';
import { canTransition, nextStatus } from './status';
import { createRequestSchema } from './schemas';

describe('status rules', () => {
  it('moves forward one step at a time', () => {
    expect(nextStatus('NEW')).toBe('IN_PROGRESS');
    expect(nextStatus('IN_PROGRESS')).toBe('COMPLETE');
    expect(nextStatus('COMPLETE')).toBeNull();
  });

  it('allows only the next step', () => {
    expect(canTransition('NEW', 'IN_PROGRESS')).toBe(true);
    expect(canTransition('IN_PROGRESS', 'COMPLETE')).toBe(true);
  });

  it('rejects skips, backward moves, no-ops, and changes after completion', () => {
    expect(canTransition('NEW', 'COMPLETE')).toBe(false);
    expect(canTransition('IN_PROGRESS', 'NEW')).toBe(false);
    expect(canTransition('NEW', 'NEW')).toBe(false);
    expect(canTransition('COMPLETE', 'NEW')).toBe(false);
    expect(canTransition('COMPLETE', 'IN_PROGRESS')).toBe(false);
  });
});

describe('createRequestSchema', () => {
  it('accepts valid input and trims whitespace', () => {
    const result = createRequestSchema.parse({
      title: '  Leaking tap  ',
      description: 'Kitchen tap drips all night.',
      priority: 'HIGH',
    });
    expect(result.title).toBe('Leaking tap');
  });

  it('rejects short, missing, and unknown values', () => {
    const result = createRequestSchema.safeParse({ title: 'ab', priority: 'CRITICAL' });
    expect(result.success).toBe(false);
    const fields = result.error?.issues.map((issue) => issue.path[0]);
    expect(fields).toEqual(expect.arrayContaining(['title', 'description', 'priority']));
  });
});
