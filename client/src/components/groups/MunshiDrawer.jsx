import { useEffect, useRef, useState } from 'react';
import { chatWithMunshi, parseExpenseWithMunshi } from '../../api/groups.api.js';
import { EXPENSE_CATEGORIES } from '../../validators/group.schema.js';
import { formatPaiseToINR, rupeesToPaise } from '../../utils/money.js';
import { Button, Input, Select } from '../ui/index.js';
import './MunshiDrawer.css';

const MAX_CHARS = 500;

const SUGGESTED_PROMPTS = [
  'Who owes me money?',
  'Summarise this month',
  'Biggest expense category?',
  'How do we settle up?',
];

function MunshiLedgerIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 4h11a3 3 0 0 1 3 3v13H7a2 2 0 0 1-2-2V4z" />
      <path d="M9 9h6M9 13h6M9 17h4" />
    </svg>
  );
}

export function MunshiDrawer({ groupId, members, onConfirmDraft }) {
  const [open, setOpen] = useState(false);
  const [aiUnavailable, setAiUnavailable] = useState(false);
  const [mode, setMode] = useState('chat'); // 'chat' | 'quickadd'

  // Chat state
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  const [lastFailedMessage, setLastFailedMessage] = useState('');

  // Quick-add state
  const [quickText, setQuickText] = useState('');
  const [parseLoading, setParseLoading] = useState(false);
  const [parseError, setParseError] = useState('');
  const [draft, setDraft] = useState(null);
  const [savingDraft, setSavingDraft] = useState(false);

  const fabRef = useRef(null);
  const panelRef = useRef(null);
  const chatEndRef = useRef(null);

  useEffect(() => {
    if (open && chatEndRef.current && typeof chatEndRef.current.scrollIntoView === 'function') {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, messages, chatLoading]);

  // Focus trap & Escape handling when panel is open
  useEffect(() => {
    if (!open) return undefined;

    const previousActive = document.activeElement;
    const panelEl = panelRef.current;
    const fabEl = fabRef.current;
    panelEl?.focus();

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        return;
      }

      if (e.key === 'Tab' && panelEl) {
        const focusable = panelEl.querySelectorAll(
          'button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previousActive && typeof previousActive.focus === 'function') {
        previousActive.focus();
      } else {
        fabEl?.focus();
      }
    };
  }, [open]);

  async function sendChatMessage(rawMessage, isRetry = false) {
    const trimmed = rawMessage.trim();
    if (!trimmed || chatLoading) return;

    setChatError('');
    setLastFailedMessage('');

    const historySnapshot = messages.slice(-10).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    if (!isRetry) {
      setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', content: trimmed }]);
      setInputText('');
    }

    setChatLoading(true);
    try {
      const reply = await chatWithMunshi(groupId, {
        message: trimmed,
        history: historySnapshot,
      });
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', content: reply },
      ]);
    } catch (err) {
      if (err.status === 503) {
        setAiUnavailable(true);
        setChatError('Munshi is not configured on this server right now.');
      } else {
        setLastFailedMessage(trimmed);
        setChatError(err.message || 'Munshi could not answer right now.');
      }
    } finally {
      setChatLoading(false);
    }
  }

  function handleChatKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendChatMessage(inputText);
    }
  }

  async function handleParseExpense(e) {
    e.preventDefault();
    const trimmed = quickText.trim();
    if (!trimmed || parseLoading) return;

    setParseError('');
    setParseLoading(true);
    try {
      const parsed = await parseExpenseWithMunshi(groupId, { text: trimmed });
      setDraft({
        ...parsed,
        amountRupees: (parsed.amount / 100).toString(),
      });
    } catch (err) {
      if (err.status === 503) {
        setAiUnavailable(true);
        setParseError('Munshi is not configured on this server right now.');
      } else {
        setParseError(err.message || 'Could not parse that expense.');
      }
    } finally {
      setParseLoading(false);
    }
  }

  async function handleConfirmDraft() {
    if (!draft || savingDraft) return;
    const nextPaise = rupeesToPaise(draft.amountRupees);
    if (!Number.isInteger(nextPaise) || nextPaise <= 0) {
      setParseError('Enter a valid amount greater than ₹0.');
      return;
    }

    setParseError('');
    setSavingDraft(true);
    try {
      const payload = {
        title: draft.title.trim(),
        amount: nextPaise,
        paidBy: draft.paidBy,
        category: draft.category,
        date: draft.date,
        note: draft.note || '',
        splitType: draft.splitType,
      };

      if (draft.splitType === 'equal') {
        payload.participants = (draft.splits || []).map((s) => s.user);
      } else {
        payload.splits = draft.splits;
      }

      await onConfirmDraft(payload);
      setDraft(null);
      setQuickText('');
      setOpen(false);
    } catch (err) {
      setParseError(err.message || 'Could not save draft.');
    } finally {
      setSavingDraft(false);
    }
  }

  if (aiUnavailable && !open) {
    return null;
  }

  return (
    <>
      {!open && !aiUnavailable && (
        <button
          ref={fabRef}
          type="button"
          className="km-munshi-fab"
          onClick={() => setOpen(true)}
          aria-label="Ask Munshi"
        >
          <MunshiLedgerIcon />
          <span>Ask Munshi</span>
        </button>
      )}

      {open && (
        <div
          className="km-munshi-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <aside
            ref={panelRef}
            tabIndex={-1}
            className="km-munshi-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Munshi bookkeeping assistant"
          >
            <div className="km-munshi-header">
              <div className="km-munshi-title-wrap">
                <MunshiLedgerIcon />
                <h2 className="km-munshi-title">Munshi</h2>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
                Close
              </Button>
            </div>

            <div className="km-munshi-modes" role="tablist" aria-label="Munshi modes">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'chat'}
                className={`km-munshi-mode-btn ${mode === 'chat' ? 'km-munshi-mode-btn--active' : ''}`}
                onClick={() => setMode('chat')}
              >
                Ask Munshi
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'quickadd'}
                className={`km-munshi-mode-btn ${mode === 'quickadd' ? 'km-munshi-mode-btn--active' : ''}`}
                onClick={() => setMode('quickadd')}
              >
                Quick add
              </button>
            </div>

            {mode === 'chat' ? (
              <>
                <div className="km-munshi-body" aria-live="polite" aria-atomic="false">
                  {messages.length === 0 && (
                    <div className="km-munshi-msg km-munshi-msg--assistant">
                      Namaste! Ask me about who owes whom, this month&apos;s spending, or how to
                      settle up.
                    </div>
                  )}

                  <div className="km-munshi-chips">
                    {SUGGESTED_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        className="km-munshi-chip"
                        disabled={chatLoading || aiUnavailable}
                        onClick={() => sendChatMessage(prompt)}
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>

                  {messages.map((msg) => (
                    <div key={msg.id} className={`km-munshi-msg km-munshi-msg--${msg.role}`}>
                      {msg.content}
                    </div>
                  ))}

                  {chatLoading && (
                    <div className="km-munshi-typing">Munshi is checking the khata...</div>
                  )}

                  {chatError && (
                    <div className="km-munshi-error" role="alert">
                      <span>{chatError}</span>
                      {lastFailedMessage && !aiUnavailable && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => sendChatMessage(lastFailedMessage, true)}
                        >
                          Retry
                        </Button>
                      )}
                    </div>
                  )}

                  <div ref={chatEndRef} />
                </div>

                <div className="km-munshi-footer">
                  <textarea
                    className="km-munshi-textarea"
                    rows={2}
                    maxLength={MAX_CHARS}
                    aria-label="Ask Munshi a question"
                    placeholder="Ask about balances, chai runs, or settle-up..."
                    value={inputText}
                    disabled={chatLoading || aiUnavailable}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={handleChatKeyDown}
                  />
                  <div className="km-munshi-footer-bar">
                    <span className="km-munshi-counter">
                      {inputText.length}/{MAX_CHARS}
                    </span>
                    <Button
                      size="sm"
                      disabled={chatLoading || aiUnavailable || !inputText.trim()}
                      onClick={() => sendChatMessage(inputText)}
                    >
                      Send
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <div className="km-munshi-body">
                <form
                  onSubmit={handleParseExpense}
                  style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}
                >
                  <label className="km-label" htmlFor="km-quickadd-input">
                    Describe an expense in plain words
                  </label>
                  <textarea
                    id="km-quickadd-input"
                    className="km-munshi-textarea"
                    rows={3}
                    maxLength={MAX_CHARS}
                    placeholder='e.g. "paid 450 for chai, split between me and Priya"'
                    value={quickText}
                    disabled={parseLoading || aiUnavailable}
                    onChange={(e) => setQuickText(e.target.value)}
                  />
                  <div className="km-munshi-footer-bar">
                    <span className="km-munshi-counter">
                      {quickText.length}/{MAX_CHARS}
                    </span>
                    <Button
                      type="submit"
                      size="sm"
                      loading={parseLoading}
                      disabled={aiUnavailable || !quickText.trim()}
                    >
                      Draft expense
                    </Button>
                  </div>
                </form>

                {parseError && (
                  <div className="km-munshi-error" role="alert">
                    <span>{parseError}</span>
                  </div>
                )}

                {draft && (
                  <div className="km-draft-card">
                    <span className="km-draft-badge">Draft — review before saving</span>
                    <Input
                      label="Title"
                      value={draft.title}
                      onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
                    />
                    <Input
                      label="Amount (₹)"
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={draft.amountRupees}
                      onChange={(e) => setDraft((d) => ({ ...d, amountRupees: e.target.value }))}
                    />
                    <Select
                      label="Paid by"
                      value={draft.paidBy}
                      onChange={(e) => setDraft((d) => ({ ...d, paidBy: e.target.value }))}
                      options={members.map((m) => ({ value: m._id, label: m.name }))}
                    />
                    <Select
                      label="Category"
                      value={draft.category}
                      onChange={(e) => setDraft((d) => ({ ...d, category: e.target.value }))}
                      options={EXPENSE_CATEGORIES.map((c) => ({ value: c, label: c }))}
                    />
                    <Input
                      label="Note"
                      value={draft.note || ''}
                      onChange={(e) => setDraft((d) => ({ ...d, note: e.target.value }))}
                    />
                    <p style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>
                      Split ({draft.splitType}):{' '}
                      {(draft.splits || [])
                        .map((s) => {
                          const member = members.find((m) => String(m._id) === String(s.user));
                          return `${member?.name || 'Member'} ${formatPaiseToINR(s.amount)}`;
                        })
                        .join(', ')}
                    </p>
                    <div className="km-draft-actions">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setDraft(null);
                          setParseError('');
                        }}
                      >
                        Discard
                      </Button>
                      <Button size="sm" loading={savingDraft} onClick={handleConfirmDraft}>
                        Confirm &amp; save
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
