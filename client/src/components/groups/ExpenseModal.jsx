import { useEffect, useMemo, useState } from 'react';
import { EXPENSE_CATEGORIES } from '../../validators/group.schema.js';
import { formatPaiseToINR, rupeesToPaise } from '../../utils/money.js';
import { Avatar, Button, Input, Modal, Select } from '../ui/index.js';
import './ExpenseModal.css';

function toDateInputValue(dateInput) {
  const d = dateInput ? new Date(dateInput) : new Date();
  return d.toISOString().slice(0, 10);
}

export function ExpenseModal({ open, onClose, members, currentUserId, initialExpense, onSubmit }) {
  const isEditing = Boolean(initialExpense);

  const [title, setTitle] = useState('');
  const [amountRupees, setAmountRupees] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [category, setCategory] = useState('Other');
  const [date, setDate] = useState(toDateInputValue());
  const [note, setNote] = useState('');
  const [splitType, setSplitType] = useState('equal');

  const [selectedIds, setSelectedIds] = useState([]);
  const [exactMap, setExactMap] = useState({});
  const [percentMap, setPercentMap] = useState({});

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;

    setError('');
    if (initialExpense) {
      setTitle(initialExpense.title || '');
      setAmountRupees(((initialExpense.amount || 0) / 100).toString());
      setPaidBy(String(initialExpense.paidBy?._id || initialExpense.paidBy));
      setCategory(initialExpense.category || 'Other');
      setDate(toDateInputValue(initialExpense.date));
      setNote(initialExpense.note || '');
      setSplitType(initialExpense.splitType || 'equal');

      const splitUsers = (initialExpense.splits || []).map((s) => String(s.user?._id || s.user));
      setSelectedIds(splitUsers.length > 0 ? splitUsers : members.map((m) => String(m._id)));

      const nextExact = {};
      const nextPercent = {};
      for (const m of members) {
        const match = (initialExpense.splits || []).find(
          (s) => String(s.user?._id || s.user) === String(m._id)
        );
        nextExact[m._id] = match ? (match.amount / 100).toString() : '0';
        nextPercent[m._id] =
          match && match.percentage !== undefined ? String(match.percentage) : '0';
      }
      setExactMap(nextExact);
      setPercentMap(nextPercent);
    } else {
      setTitle('');
      setAmountRupees('');
      setPaidBy(currentUserId || String(members[0]?._id || ''));
      setCategory('Chai & Snacks');
      setDate(toDateInputValue());
      setNote('');
      setSplitType('equal');
      setSelectedIds(members.map((m) => String(m._id)));

      const evenPct = members.length > 0 ? (100 / members.length).toFixed(2) : '0';
      const nextExact = {};
      const nextPercent = {};
      for (const m of members) {
        nextExact[m._id] = '';
        nextPercent[m._id] = evenPct;
      }
      setExactMap(nextExact);
      setPercentMap(nextPercent);
    }
  }, [open, initialExpense, members, currentUserId]);

  const totalPaise = useMemo(() => {
    const p = rupeesToPaise(amountRupees);
    return Number.isNaN(p) ? 0 : p;
  }, [amountRupees]);

  const exactAllocatedPaise = useMemo(() => {
    return members.reduce((sum, m) => {
      const p = rupeesToPaise(exactMap[m._id] || 0);
      return sum + (Number.isNaN(p) ? 0 : p);
    }, 0);
  }, [members, exactMap]);

  const percentAllocated = useMemo(() => {
    return members.reduce((sum, m) => {
      const val = Number(percentMap[m._id] || 0);
      return sum + (Number.isFinite(val) ? val : 0);
    }, 0);
  }, [members, percentMap]);

  const remainingExactPaise = totalPaise - exactAllocatedPaise;
  const remainingPercent = Math.round((100 - percentAllocated) * 100) / 100;

  function toggleParticipant(memberId) {
    setSelectedIds((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId]
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Give this expense a short title.');
      return;
    }

    if (!Number.isInteger(totalPaise) || totalPaise <= 0) {
      setError('Enter a valid amount greater than ₹0.');
      return;
    }

    const payload = {
      title: trimmedTitle,
      amount: totalPaise,
      paidBy,
      category,
      date: new Date(`${date}T12:00:00.000Z`).toISOString(),
      note: note.trim(),
      splitType,
    };

    if (splitType === 'equal') {
      if (selectedIds.length === 0) {
        setError('Pick at least one person to split with.');
        return;
      }
      payload.participants = selectedIds;
    } else if (splitType === 'exact') {
      if (remainingExactPaise !== 0) {
        setError('Exact split amounts must add up to the total expense.');
        return;
      }
      payload.splits = members.map((m) => {
        const amt = rupeesToPaise(exactMap[m._id] || 0);
        return { user: m._id, amount: Number.isNaN(amt) ? 0 : amt };
      });
    } else if (splitType === 'percentage') {
      if (Math.abs(remainingPercent) > 0.01) {
        setError('Percentages must add up to 100%.');
        return;
      }
      payload.splits = members.map((m) => ({
        user: m._id,
        percentage: Number(percentMap[m._id] || 0),
      }));
    }

    setSubmitting(true);
    try {
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save expense.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={isEditing ? 'Edit expense' : 'Add an expense'}>
      <form className="km-expense-form" onSubmit={handleSubmit} noValidate>
        {error && (
          <div className="km-alert-error" role="alert">
            {error}
          </div>
        )}

        <Input
          label="What was it for?"
          placeholder="Evening chai & samosas"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <div className="km-form-row-2">
          <Input
            label="Amount (₹)"
            type="number"
            step="0.01"
            min="0.01"
            placeholder="240.00"
            value={amountRupees}
            onChange={(e) => setAmountRupees(e.target.value)}
          />
          <Select
            label="Paid by"
            value={paidBy}
            onChange={(e) => setPaidBy(e.target.value)}
            options={members.map((m) => ({ value: m._id, label: m.name }))}
          />
        </div>

        <div className="km-form-row-2">
          <Select
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            options={EXPENSE_CATEGORIES.map((c) => ({ value: c, label: c }))}
          />
          <Input label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>

        <Input
          label="Note (optional)"
          placeholder="Any extra context..."
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />

        <div>
          <div className="km-split-header">
            <span className="km-label">How to split</span>
            {splitType === 'exact' && (
              <span
                className={`km-remaining-badge ${
                  remainingExactPaise === 0
                    ? 'km-remaining-badge--ok'
                    : remainingExactPaise > 0
                      ? 'km-remaining-badge--warn'
                      : 'km-remaining-badge--over'
                }`}
              >
                {remainingExactPaise === 0
                  ? 'All allocated'
                  : remainingExactPaise > 0
                    ? `${formatPaiseToINR(remainingExactPaise)} remaining`
                    : `Over by ${formatPaiseToINR(-remainingExactPaise)}`}
              </span>
            )}
            {splitType === 'percentage' && (
              <span
                className={`km-remaining-badge ${
                  Math.abs(remainingPercent) <= 0.01
                    ? 'km-remaining-badge--ok'
                    : remainingPercent > 0
                      ? 'km-remaining-badge--warn'
                      : 'km-remaining-badge--over'
                }`}
              >
                {Math.abs(remainingPercent) <= 0.01
                  ? '100% allocated'
                  : remainingPercent > 0
                    ? `${remainingPercent}% remaining`
                    : `Over by ${Math.abs(remainingPercent)}%`}
              </span>
            )}
          </div>

          <div className="km-split-tabs" role="tablist" aria-label="Split type">
            {[
              { id: 'equal', label: 'Equal' },
              { id: 'exact', label: 'Exact (₹)' },
              { id: 'percentage', label: 'Percent (%)' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={splitType === tab.id}
                className={`km-split-tab ${splitType === tab.id ? 'km-split-tab--active' : ''}`}
                onClick={() => setSplitType(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="km-split-list" style={{ marginTop: '0.6rem' }}>
            {members.map((member) => (
              <div key={member._id} className="km-split-member">
                {splitType === 'equal' ? (
                  <>
                    <label className="km-split-check">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(member._id)}
                        onChange={() => toggleParticipant(member._id)}
                      />
                      <Avatar name={member.name} size={24} />
                      <span>{member.name}</span>
                    </label>
                    <span style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>
                      {selectedIds.includes(member._id) && totalPaise > 0
                        ? formatPaiseToINR(Math.round(totalPaise / selectedIds.length))
                        : '—'}
                    </span>
                  </>
                ) : splitType === 'exact' ? (
                  <>
                    <span className="km-split-check">
                      <Avatar name={member.name} size={24} />
                      <span>{member.name}</span>
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      aria-label={`Exact amount for ${member.name}`}
                      className="km-split-num"
                      placeholder="0.00"
                      value={exactMap[member._id] ?? ''}
                      onChange={(e) =>
                        setExactMap((prev) => ({ ...prev, [member._id]: e.target.value }))
                      }
                    />
                  </>
                ) : (
                  <>
                    <span className="km-split-check">
                      <Avatar name={member.name} size={24} />
                      <span>{member.name}</span>
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      aria-label={`Percentage for ${member.name}`}
                      className="km-split-num"
                      placeholder="0"
                      value={percentMap[member._id] ?? ''}
                      onChange={(e) =>
                        setPercentMap((prev) => ({ ...prev, [member._id]: e.target.value }))
                      }
                    />
                  </>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="km-modal-actions">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            {isEditing ? 'Save changes' : 'Add expense'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
