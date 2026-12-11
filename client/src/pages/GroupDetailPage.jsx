import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  createExpense,
  createSettlement,
  deleteExpense,
  fetchGroupActivity,
  fetchGroupBalances,
  fetchGroupById,
  fetchGroupExpenses,
  fetchGroupSummary,
  updateExpense,
} from '../api/groups.api.js';
import { useAuth } from '../hooks/useAuth.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { useToast } from '../hooks/useToast.js';
import { EXPENSE_CATEGORIES } from '../validators/group.schema.js';
import { ExpenseModal } from '../components/groups/ExpenseModal.jsx';
import { MunshiDrawer } from '../components/groups/MunshiDrawer.jsx';
import {
  Avatar,
  Button,
  Card,
  EmptyState,
  GraffitiBackground,
  HandUnderline,
  Modal,
  MoneyText,
  Select,
  Skeleton,
} from '../components/ui/index.js';
import './GroupDetailPage.css';

function formatDateHeading(dateStr) {
  const d = new Date(dateStr);
  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const yesterdayKey = yesterday.toISOString().slice(0, 10);
  const key = d.toISOString().slice(0, 10);

  if (key === todayKey) return 'Today';
  if (key === yesterdayKey) return 'Yesterday';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function getCurrentMonthString() {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function GroupDetailPage() {
  const { groupId } = useParams();
  const { user } = useAuth();
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState('expenses');

  const [group, setGroup] = useState(null);
  usePageTitle(group?.name || 'Group');
  const [groupLoading, setGroupLoading] = useState(true);
  const [groupError, setGroupError] = useState('');

  const [expenses, setExpenses] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [expensesLoading, setExpensesLoading] = useState(true);
  const [expensesError, setExpensesError] = useState('');

  const [balancesData, setBalancesData] = useState({ balances: [], simplifiedDebts: [] });
  const [balancesLoading, setBalancesLoading] = useState(true);
  const [balancesError, setBalancesError] = useState('');
  const [confirmingDebt, setConfirmingDebt] = useState(null);
  const [settlingKey, setSettlingKey] = useState('');

  const [summaryMonth, setSummaryMonth] = useState(getCurrentMonthString);
  const [summaryData, setSummaryData] = useState({ month: '', totalPaise: 0, byCategory: [] });
  const [summaryLoading, setSummaryLoading] = useState(true);

  const [activityItems, setActivityItems] = useState([]);
  const [activityPagination, setActivityPagination] = useState({ page: 1, hasMore: false });
  const [activityLoading, setActivityLoading] = useState(true);
  const [activityError, setActivityError] = useState('');

  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);

  const loadGroup = useCallback(async () => {
    setGroupLoading(true);
    setGroupError('');
    try {
      const data = await fetchGroupById(groupId);
      setGroup(data);
    } catch (err) {
      setGroupError(err.message || 'Could not load group details.');
    } finally {
      setGroupLoading(false);
    }
  }, [groupId]);

  const loadExpenses = useCallback(async () => {
    setExpensesLoading(true);
    setExpensesError('');
    try {
      const params = categoryFilter ? { category: categoryFilter } : {};
      const data = await fetchGroupExpenses(groupId, params);
      setExpenses(data.expenses);
    } catch (err) {
      setExpensesError(err.message || 'Could not load expenses.');
    } finally {
      setExpensesLoading(false);
    }
  }, [groupId, categoryFilter]);

  const loadBalances = useCallback(async () => {
    setBalancesLoading(true);
    setBalancesError('');
    try {
      const data = await fetchGroupBalances(groupId);
      setBalancesData(data);
    } catch (err) {
      setBalancesError(err.message || 'Could not load balances.');
    } finally {
      setBalancesLoading(false);
    }
  }, [groupId]);

  const loadSummary = useCallback(async () => {
    setSummaryLoading(true);
    try {
      const data = await fetchGroupSummary(groupId, summaryMonth);
      setSummaryData(data);
    } catch {
      // Non-blocking; balances card remains visible
    } finally {
      setSummaryLoading(false);
    }
  }, [groupId, summaryMonth]);

  const loadActivity = useCallback(
    async (page = 1, append = false) => {
      if (!append) setActivityLoading(true);
      setActivityError('');
      try {
        const data = await fetchGroupActivity(groupId, { page, limit: 15 });
        setActivityItems((prev) => (append ? [...prev, ...data.items] : data.items));
        setActivityPagination(data.pagination);
      } catch (err) {
        setActivityError(err.message || 'Could not load activity.');
      } finally {
        setActivityLoading(false);
      }
    },
    [groupId]
  );

  useEffect(() => {
    loadGroup();
  }, [loadGroup]);

  useEffect(() => {
    loadExpenses();
  }, [loadExpenses]);

  useEffect(() => {
    loadBalances();
  }, [loadBalances]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    loadActivity(1, false);
  }, [loadActivity]);

  const groupedExpenses = useMemo(() => {
    const groups = [];
    const byDay = new Map();

    for (const exp of expenses) {
      const dayKey = new Date(exp.date).toISOString().slice(0, 10);
      if (!byDay.has(dayKey)) {
        const bucket = { dayKey, label: formatDateHeading(exp.date), items: [] };
        byDay.set(dayKey, bucket);
        groups.push(bucket);
      }
      byDay.get(dayKey).items.push(exp);
    }

    return groups;
  }, [expenses]);

  const maxAbsBalance = useMemo(() => {
    return Math.max(1, ...balancesData.balances.map((b) => Math.abs(b.netPaise)));
  }, [balancesData.balances]);

  const maxCategoryPaise = useMemo(() => {
    return Math.max(1, ...summaryData.byCategory.map((c) => c.totalPaise));
  }, [summaryData.byCategory]);

  async function handleSaveExpense(payload) {
    if (editingExpense) {
      const updated = await updateExpense(groupId, editingExpense._id, payload);
      setExpenses((prev) => prev.map((e) => (e._id === updated._id ? updated : e)));
      addToast('Expense updated.', { tone: 'success' });
      loadBalances();
      loadSummary();
      loadActivity(1, false);
      return;
    }

    // Optimistic insert for new expense with rollback on failure
    const tempId = `temp-${Date.now()}`;
    const payerObj = group.members.find((m) => m._id === payload.paidBy) || user;
    const optimisticExpense = {
      _id: tempId,
      title: payload.title,
      amount: payload.amount,
      paidBy: payerObj,
      createdBy: user,
      category: payload.category,
      date: payload.date,
      note: payload.note,
      splitType: payload.splitType,
      splits: [],
      _optimistic: true,
    };

    const previousExpenses = expenses;
    setExpenses((prev) => [optimisticExpense, ...prev]);

    try {
      const created = await createExpense(groupId, payload);
      setExpenses((prev) => prev.map((e) => (e._id === tempId ? created : e)));
      addToast('Expense added.', { tone: 'success' });
      loadBalances();
      loadSummary();
      loadActivity(1, false);
    } catch (err) {
      setExpenses(previousExpenses);
      addToast(err.message || 'Failed to add expense. Rolled back.', { tone: 'error' });
      throw err;
    }
  }

  async function handleDeleteExpense(expense) {
    const previousExpenses = expenses;
    // Optimistic delete
    setExpenses((prev) => prev.filter((e) => e._id !== expense._id));

    try {
      await deleteExpense(groupId, expense._id);
      addToast(`Deleted "${expense.title}".`, { tone: 'success' });
      loadBalances();
      loadSummary();
      loadActivity(1, false);
    } catch (err) {
      // Rollback on failure
      setExpenses(previousExpenses);
      addToast(err.message || 'Could not delete expense. Restored.', { tone: 'error' });
    }
  }

  async function handleMarkAsPaid(debt) {
    const key = `${debt.from._id}-${debt.to._id}`;
    setSettlingKey(key);
    try {
      await createSettlement(groupId, {
        from: debt.from._id,
        to: debt.to._id,
        amount: debt.amount,
        note: 'Marked as paid in KhataMate',
      });
      addToast(`Recorded payment from ${debt.from.name} to ${debt.to.name}.`, {
        tone: 'success',
      });
      setConfirmingDebt(null);
      await Promise.all([loadBalances(), loadActivity(1, false)]);
    } catch (err) {
      addToast(err.message || 'Could not record settlement.', { tone: 'error' });
    } finally {
      setSettlingKey('');
    }
  }

  async function handleCopyInvite() {
    if (!group?.inviteCode) return;
    try {
      await navigator.clipboard.writeText(group.inviteCode);
      addToast(`Copied invite code ${group.inviteCode}`, { tone: 'success' });
    } catch {
      addToast(`Invite code: ${group.inviteCode}`);
    }
  }

  if (groupLoading) {
    return (
      <main className="container km-group-page">
        <Skeleton width="35%" height="2.2rem" />
        <div
          style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
        >
          <Skeleton height="5rem" />
          <Skeleton height="5rem" />
        </div>
      </main>
    );
  }

  if (groupError || !group) {
    return (
      <main className="container km-group-page">
        <Link to="/groups" className="km-back-link">
          &larr; All groups
        </Link>
        <div className="km-error-box" role="alert">
          <p>{groupError || 'Group not found.'}</p>
          <Button variant="secondary" size="sm" onClick={loadGroup}>
            Try again
          </Button>
        </div>
      </main>
    );
  }

  return (
    <>
      <GraffitiBackground variant="app" />
      <main id="main-content" className="container km-group-page">
        <Link to="/groups" className="km-back-link">
          &larr; All groups
        </Link>

        <header className="km-group-header">
          <div>
            <h1 className="km-group-title">
              {group.name}
              <HandUnderline />
            </h1>
            {group.description && <p className="km-group-desc">{group.description}</p>}
            <div className="km-group-meta">
              <div className="km-avatar-stack">
                {group.members.map((m) => (
                  <Avatar key={m._id} name={m.name} size={28} />
                ))}
              </div>
              <span style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-muted)' }}>
                {group.members.length} members
              </span>
              <button
                type="button"
                className="km-code-btn"
                onClick={handleCopyInvite}
                aria-label={`Copy invite code ${group.inviteCode}`}
              >
                Copy code: {group.inviteCode}
              </button>
            </div>
          </div>

          <Button
            onClick={() => {
              setEditingExpense(null);
              setExpenseModalOpen(true);
            }}
          >
            + Add expense
          </Button>
        </header>

        <div className="km-tabs" role="tablist" aria-label="Group sections">
          {[
            { id: 'expenses', label: 'Expenses' },
            { id: 'balances', label: 'Balances & Settle-up' },
            { id: 'activity', label: 'Activity' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`km-tab-btn ${activeTab === tab.id ? 'km-tab-btn--active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'expenses' && (
          <section role="tabpanel" aria-label="Expenses">
            <div className="km-toolbar">
              <div style={{ width: '100%', maxWidth: '240px' }}>
                <Select
                  aria-label="Filter by category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  options={[
                    { value: '', label: 'All categories' },
                    ...EXPENSE_CATEGORIES.map((c) => ({ value: c, label: c })),
                  ]}
                />
              </div>
            </div>

            {expensesLoading ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <Skeleton height="4.5rem" />
                <Skeleton height="4.5rem" />
                <Skeleton height="4.5rem" />
              </div>
            ) : expensesError ? (
              <div className="km-error-box" role="alert">
                <p>{expensesError}</p>
                <Button variant="secondary" size="sm" onClick={loadExpenses}>
                  Retry
                </Button>
              </div>
            ) : groupedExpenses.length === 0 ? (
              <EmptyState
                title="No expenses yet. Somebody must have paid for chai."
                description="Add the first shared bill to start tracking who owes whom."
                action={
                  <Button
                    onClick={() => {
                      setEditingExpense(null);
                      setExpenseModalOpen(true);
                    }}
                  >
                    + Add expense
                  </Button>
                }
              />
            ) : (
              groupedExpenses.map((dayGroup) => (
                <div key={dayGroup.dayKey} className="km-date-group">
                  <h2 className="km-date-heading">{dayGroup.label}</h2>
                  <div className="km-expense-list">
                    {dayGroup.items.map((expense) => {
                      const isCreator =
                        String(expense.createdBy?._id || expense.createdBy) === String(user._id);

                      return (
                        <div key={expense._id} className="km-expense-row">
                          <div className="km-expense-left">
                            <div className="km-expense-title-row">
                              <span className="km-expense-title">{expense.title}</span>
                              <span className="km-cat-tag">{expense.category}</span>
                            </div>
                            <span className="km-expense-sub">
                              Paid by <strong>{expense.paidBy?.name || 'Member'}</strong> &middot;{' '}
                              {expense.splitType} split
                              {expense.note ? ` · ${expense.note}` : ''}
                            </span>
                          </div>

                          <div className="km-expense-right">
                            <MoneyText paise={expense.amount} tone="neutral" />
                            {isCreator && !expense._optimistic && (
                              <div className="km-expense-actions">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setEditingExpense(expense);
                                    setExpenseModalOpen(true);
                                  }}
                                >
                                  Edit
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDeleteExpense(expense)}
                                >
                                  Delete
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </section>
        )}

        {activeTab === 'balances' && (
          <section role="tabpanel" aria-label="Balances and Settle-up" className="km-balances-grid">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
              <Card>
                <h2 className="km-section-title">Member balances</h2>
                {balancesLoading ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <Skeleton height="2.4rem" />
                    <Skeleton height="2.4rem" />
                  </div>
                ) : balancesError ? (
                  <div className="km-error-box" role="alert">
                    <p>{balancesError}</p>
                    <Button variant="secondary" size="sm" onClick={loadBalances}>
                      Retry
                    </Button>
                  </div>
                ) : (
                  <div className="km-bar-list">
                    {balancesData.balances.map((item) => {
                      const widthPct = Math.round((Math.abs(item.netPaise) / maxAbsBalance) * 100);
                      return (
                        <div key={item.user._id} className="km-bar-row">
                          <div className="km-bar-top">
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                              }}
                            >
                              <Avatar name={item.user.name} size={24} />
                              <span>{item.user.name}</span>
                            </span>
                            <MoneyText paise={item.netPaise} signed animate />
                          </div>
                          <div className="km-bar-track">
                            <div
                              className={`km-bar-fill ${
                                item.netPaise >= 0 ? 'km-bar-fill--owed' : 'km-bar-fill--owe'
                              }`}
                              style={{
                                width: `${item.netPaise === 0 ? 0 : Math.max(6, widthPct)}%`,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>

              <Card>
                <h2 className="km-section-title">Simplified settle-up</h2>
                {balancesLoading ? (
                  <Skeleton height="4rem" />
                ) : balancesData.simplifiedDebts.length === 0 ? (
                  <div>
                    <div className="km-settled-seal">
                      <svg
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M20 6L9 17l-5-5" />
                      </svg>
                      <span>Settled</span>
                    </div>
                    <EmptyState
                      title="All square. Go enjoy the evening."
                      description="No pending payments between group members."
                    />
                  </div>
                ) : (
                  <div className="km-bar-list">
                    {balancesData.simplifiedDebts.map((debt) => {
                      const key = `${debt.from._id}-${debt.to._id}`;
                      return (
                        <div key={key} className="km-settle-row">
                          <div>
                            <strong>{debt.from.name}</strong> pays <strong>{debt.to.name}</strong>
                            <div style={{ marginTop: '0.15rem' }}>
                              <MoneyText paise={debt.amount} tone="neutral" />
                            </div>
                          </div>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => setConfirmingDebt(debt)}
                          >
                            Mark as paid
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            </div>

            <Card>
              <div className="km-toolbar" style={{ marginBottom: 'var(--space-3)' }}>
                <h2 className="km-section-title" style={{ marginBottom: 0 }}>
                  Monthly spending
                </h2>
                <input
                  type="month"
                  aria-label="Select month"
                  className="km-input"
                  style={{ width: 'auto', padding: '0.45rem 0.7rem' }}
                  value={summaryMonth}
                  onChange={(e) => setSummaryMonth(e.target.value)}
                />
              </div>

              {summaryLoading ? (
                <Skeleton height="8rem" />
              ) : summaryData.byCategory.length === 0 ? (
                <EmptyState
                  title="No spending logged this month."
                  description="Pick another month or add an expense."
                />
              ) : (
                <>
                  <p
                    style={{
                      fontSize: 'var(--text-sm)',
                      color: 'var(--ink-muted)',
                      marginBottom: '1rem',
                    }}
                  >
                    Total spent: <MoneyText paise={summaryData.totalPaise} tone="neutral" />
                  </p>
                  <div className="km-bar-list">
                    {summaryData.byCategory.map((row) => {
                      const pct = Math.round((row.totalPaise / maxCategoryPaise) * 100);
                      return (
                        <div key={row.category} className="km-bar-row">
                          <div className="km-bar-top">
                            <span>
                              {row.category}{' '}
                              <span
                                style={{ color: 'var(--ink-subtle)', fontSize: 'var(--text-xs)' }}
                              >
                                ({row.count})
                              </span>
                            </span>
                            <MoneyText paise={row.totalPaise} tone="neutral" />
                          </div>
                          <div className="km-bar-track">
                            <div
                              className="km-bar-fill km-bar-fill--cat"
                              style={{ width: `${Math.max(5, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </Card>
          </section>
        )}

        {activeTab === 'activity' && (
          <section role="tabpanel" aria-label="Activity">
            {activityLoading ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <Skeleton height="3.8rem" />
                <Skeleton height="3.8rem" />
                <Skeleton height="3.8rem" />
              </div>
            ) : activityError ? (
              <div className="km-error-box" role="alert">
                <p>{activityError}</p>
                <Button variant="secondary" size="sm" onClick={() => loadActivity(1, false)}>
                  Retry
                </Button>
              </div>
            ) : activityItems.length === 0 ? (
              <EmptyState
                title="Quiet so far."
                description="Expenses, edits, and settlements will appear here in chronological order."
              />
            ) : (
              <>
                <div className="km-activity-list">
                  {activityItems.map((item) => (
                    <div key={item._id} className="km-activity-item">
                      <Avatar name={item.actor?.name || 'Member'} size={30} />
                      <div>
                        <p style={{ fontSize: 'var(--text-sm)' }}>{item.summary}</p>
                        <div className="km-activity-time">
                          {new Date(item.createdAt).toLocaleString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                {activityPagination.hasMore && (
                  <div style={{ marginTop: 'var(--space-4)' }}>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => loadActivity(activityPagination.page + 1, true)}
                    >
                      Load older activity
                    </Button>
                  </div>
                )}
              </>
            )}
          </section>
        )}

        <ExpenseModal
          open={expenseModalOpen}
          onClose={() => {
            setExpenseModalOpen(false);
            setEditingExpense(null);
          }}
          members={group.members}
          currentUserId={user._id}
          initialExpense={editingExpense}
          onSubmit={handleSaveExpense}
        />

        <Modal
          open={Boolean(confirmingDebt)}
          onClose={() => setConfirmingDebt(null)}
          title="Confirm payment"
        >
          {confirmingDebt && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              <p style={{ fontSize: 'var(--text-base)' }}>
                Record that <strong>{confirmingDebt.from.name}</strong> paid{' '}
                <strong>{confirmingDebt.to.name}</strong>{' '}
                <MoneyText paise={confirmingDebt.amount} tone="owed" showZeroDecimals />?
              </p>
              <p style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>
                This updates everyone&apos;s net balance and logs the settlement in the activity
                feed.
              </p>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
                <Button variant="ghost" onClick={() => setConfirmingDebt(null)}>
                  Cancel
                </Button>
                <Button
                  loading={settlingKey === `${confirmingDebt.from._id}-${confirmingDebt.to._id}`}
                  onClick={() => handleMarkAsPaid(confirmingDebt)}
                >
                  Confirm payment
                </Button>
              </div>
            </div>
          )}
        </Modal>

        <Button
          className="km-mobile-add-fab"
          onClick={() => {
            setEditingExpense(null);
            setExpenseModalOpen(true);
          }}
        >
          + Add expense
        </Button>

        <MunshiDrawer
          groupId={group._id}
          members={group.members}
          onConfirmDraft={async (payload) => {
            const created = await createExpense(groupId, payload);
            setExpenses((prev) => [created, ...prev]);
            addToast('Expense added via Munshi.', { tone: 'success' });
            loadBalances();
            loadSummary();
            loadActivity(1, false);
          }}
        />
      </main>
    </>
  );
}
