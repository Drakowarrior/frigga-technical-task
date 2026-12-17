import { computeBalances, computeSplits, simplifyDebts } from '../src/services/ledger.service.js';

describe('Ledger Algorithms Unit Tests', () => {
  describe('computeSplits', () => {
    it('splits 100 paise equally 3 ways with deterministic remainder allocation', () => {
      const splitsA = computeSplits({
        amount: 100,
        splitType: 'equal',
        participants: ['u3', 'u1', 'u2'],
      });

      expect(splitsA).toEqual([
        { user: 'u1', amount: 34 },
        { user: 'u2', amount: 33 },
        { user: 'u3', amount: 33 },
      ]);

      const total = splitsA.reduce((sum, s) => sum + s.amount, 0);
      expect(total).toBe(100);
    });

    it('splits 10 paise equally 3 ways (4, 3, 3)', () => {
      const splits = computeSplits({
        amount: 10,
        splitType: 'equal',
        participants: ['a', 'b', 'c'],
      });
      expect(splits.map((s) => s.amount)).toEqual([4, 3, 3]);
    });

    it('splits 1 paise equally 3 ways without losing the total', () => {
      const splits = computeSplits({
        amount: 1,
        splitType: 'equal',
        participants: ['a', 'b', 'c'],
      });

      expect(splits.map((s) => s.amount)).toEqual([1, 0, 0]);
      expect(splits.reduce((sum, s) => sum + s.amount, 0)).toBe(1);
    });

    it('splits a very large paise amount equally without losing the total', () => {
      const splits = computeSplits({
        amount: 1_000_000_000_001,
        splitType: 'equal',
        participants: ['a', 'b', 'c'],
      });

      expect(splits.map((s) => s.amount)).toEqual([
        333_333_333_334,
        333_333_333_334,
        333_333_333_333,
      ]);
      expect(splits.reduce((sum, s) => sum + s.amount, 0)).toBe(1_000_000_000_001);
    });

    it('handles single-member equal split', () => {
      const splits = computeSplits({
        amount: 4550,
        splitType: 'equal',
        participants: ['only-user'],
      });
      expect(splits).toEqual([{ user: 'only-user', amount: 4550 }]);
    });

    it('rejects equal splits without participants', () => {
      expect(() =>
        computeSplits({
          amount: 100,
          splitType: 'equal',
        })
      ).toThrow(/at least one participant/i);
    });

    it('validates exact splits and rejects mismatched sums', () => {
      const valid = computeSplits({
        amount: 500,
        splitType: 'exact',
        splits: [
          { user: 'u1', amount: 300 },
          { user: 'u2', amount: 200 },
        ],
      });
      expect(valid).toEqual([
        { user: 'u1', amount: 300 },
        { user: 'u2', amount: 200 },
      ]);

      expect(() =>
        computeSplits({
          amount: 500,
          splitType: 'exact',
          splits: [
            { user: 'u1', amount: 300 },
            { user: 'u2', amount: 199 },
          ],
        })
      ).toThrow(/must add up/i);
    });

    it('rejects exact splits without entries', () => {
      expect(() =>
        computeSplits({
          amount: 500,
          splitType: 'exact',
        })
      ).toThrow(/split entries are required/i);
    });

    it('rejects duplicate users in exact splits', () => {
      expect(() =>
        computeSplits({
          amount: 500,
          splitType: 'exact',
          splits: [
            { user: 'u1', amount: 250 },
            { user: 'u1', amount: 250 },
          ],
        })
      ).toThrow(/duplicate/i);
    });

    it.each([-1, 1.5])('rejects invalid exact split amounts (%s)', (amount) => {
      expect(() =>
        computeSplits({
          amount: 500,
          splitType: 'exact',
          splits: [{ user: 'u1', amount }],
        })
      ).toThrow(/non-negative integer/i);
    });

    it('handles a single-member exact split', () => {
      const splits = computeSplits({
        amount: 4550,
        splitType: 'exact',
        splits: [{ user: 'only-user', amount: 4550 }],
      });

      expect(splits).toEqual([{ user: 'only-user', amount: 4550 }]);
    });

    it('computes percentage splits with largest-remainder rounding so total always matches', () => {
      const splits = computeSplits({
        amount: 100,
        splitType: 'percentage',
        splits: [
          { user: 'u1', percentage: 33.33 },
          { user: 'u2', percentage: 33.33 },
          { user: 'u3', percentage: 33.34 },
        ],
      });

      const total = splits.reduce((sum, s) => sum + s.amount, 0);
      expect(total).toBe(100);
      expect(splits.find((s) => s.user === 'u3').amount).toBe(34);
    });

    it('handles a single-member percentage split', () => {
      const splits = computeSplits({
        amount: 4550,
        splitType: 'percentage',
        splits: [{ user: 'only-user', percentage: 100 }],
      });

      expect(splits).toEqual([{ user: 'only-user', amount: 4550, percentage: 100 }]);
    });

    it('accepts percentage totals within the floating-point tolerance', () => {
      const splits = computeSplits({
        amount: 1000,
        splitType: 'percentage',
        splits: [
          { user: 'u1', percentage: 50.0000005 },
          { user: 'u2', percentage: 50 },
        ],
      });

      expect(splits.reduce((sum, s) => sum + s.amount, 0)).toBe(1000);
    });

    it('rejects percentage splits without entries', () => {
      expect(() =>
        computeSplits({
          amount: 1000,
          splitType: 'percentage',
        })
      ).toThrow(/split entries are required/i);
    });

    it('rejects percentage splits not adding up to 100%', () => {
      expect(() =>
        computeSplits({
          amount: 1000,
          splitType: 'percentage',
          splits: [
            { user: 'u1', percentage: 50 },
            { user: 'u2', percentage: 40 },
          ],
        })
      ).toThrow(/100%/);
    });

    it('rejects duplicate users in percentage splits', () => {
      expect(() =>
        computeSplits({
          amount: 1000,
          splitType: 'percentage',
          splits: [
            { user: 'u1', percentage: 50 },
            { user: 'u1', percentage: 50 },
          ],
        })
      ).toThrow(/duplicate/i);
    });

    it.each([-1, '50'])('rejects invalid split percentages (%s)', (percentage) => {
      expect(() =>
        computeSplits({
          amount: 1000,
          splitType: 'percentage',
          splits: [{ user: 'u1', percentage }],
        })
      ).toThrow(/non-negative number/i);
    });

    it('rejects duplicate participants in any split mode', () => {
      expect(() =>
        computeSplits({
          amount: 100,
          splitType: 'equal',
          participants: ['u1', 'u1'],
        })
      ).toThrow(/duplicate/i);
    });
  });

  describe('computeBalances', () => {
    it('computes net balances from expenses and settlements with zero-sum invariant', () => {
      const memberIds = ['a', 'b', 'c'];
      const expenses = [
        {
          paidBy: 'a',
          amount: 30000,
          splits: [
            { user: 'a', amount: 10000 },
            { user: 'b', amount: 10000 },
            { user: 'c', amount: 10000 },
          ],
        },
        {
          paidBy: 'b',
          amount: 15000,
          splits: [
            { user: 'b', amount: 5000 },
            { user: 'c', amount: 10000 },
          ],
        },
      ];
      const settlements = [{ from: 'c', to: 'a', amount: 12000 }];

      const balances = computeBalances({ memberIds, expenses, settlements });
      // Initial: a=+20000, b=0, c=-20000
      // After c pays a 12000: a=+8000, b=0, c=-8000
      expect(balances).toEqual({ a: 8000, b: 0, c: -8000 });

      const sum = Object.values(balances).reduce((acc, v) => acc + v, 0);
      expect(sum).toBe(0);
    });

    it('returns zero for a single member', () => {
      const balances = computeBalances({
        memberIds: ['solo'],
        expenses: [{ paidBy: 'solo', amount: 5000, splits: [{ user: 'solo', amount: 5000 }] }],
        settlements: [],
      });
      expect(balances).toEqual({ solo: 0 });
    });
  });

  describe('simplifyDebts', () => {
    it('returns empty list when everyone is settled', () => {
      expect(simplifyDebts({ a: 0, b: 0, c: 0 })).toEqual([]);
    });

    it('returns empty list for a single member', () => {
      expect(simplifyDebts({ solo: 0 })).toEqual([]);
    });

    it('eliminates circular debts completely', () => {
      // A paid 100 for B, B paid 100 for C, C paid 100 for A
      const balances = computeBalances({
        memberIds: ['A', 'B', 'C'],
        expenses: [
          { paidBy: 'A', amount: 10000, splits: [{ user: 'B', amount: 10000 }] },
          { paidBy: 'B', amount: 10000, splits: [{ user: 'C', amount: 10000 }] },
          { paidBy: 'C', amount: 10000, splits: [{ user: 'A', amount: 10000 }] },
        ],
        settlements: [],
      });
      expect(balances).toEqual({ A: 0, B: 0, C: 0 });
      expect(simplifyDebts(balances)).toEqual([]);
    });

    it('reduces asymmetric circular debts to a single transaction', () => {
      const balances = computeBalances({
        memberIds: ['A', 'B', 'C'],
        expenses: [
          { paidBy: 'B', amount: 15000, splits: [{ user: 'A', amount: 15000 }] },
          { paidBy: 'C', amount: 10000, splits: [{ user: 'B', amount: 10000 }] },
          { paidBy: 'A', amount: 10000, splits: [{ user: 'C', amount: 10000 }] },
        ],
        settlements: [],
      });
      expect(simplifyDebts(balances)).toEqual([{ from: 'A', to: 'B', amount: 5000 }]);
    });

    it('settles a 4-member group in at most N - 1 transactions and zeros all balances', () => {
      const initialBalances = {
        aarav: 25000,
        priya: 10000,
        rohan: -20000,
        meera: -15000,
      };

      const txns = simplifyDebts(initialBalances);
      expect(txns.length).toBeLessThanOrEqual(3);

      // Apply transactions to verify everyone ends at 0
      const after = { ...initialBalances };
      for (const txn of txns) {
        after[txn.from] += txn.amount;
        after[txn.to] -= txn.amount;
      }
      expect(after).toEqual({ aarav: 0, priya: 0, rohan: 0, meera: 0 });
    });
  });
});
