import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import * as groupsApi from '../api/groups.api.js';
import { MunshiDrawer } from '../components/groups/MunshiDrawer.jsx';

vi.mock('../api/groups.api.js', async () => {
  const actual = await vi.importActual('../api/groups.api.js');
  return {
    ...actual,
    chatWithMunshi: vi.fn(),
    parseExpenseWithMunshi: vi.fn(),
  };
});

const MEMBERS = [
  { _id: 'u1', name: 'Aarav Sharma' },
  { _id: 'u2', name: 'Priya Nair' },
];

describe('MunshiDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sends a message, shows loading state, and renders Munshi reply', async () => {
    let resolveChat;
    groupsApi.chatWithMunshi.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveChat = resolve;
        })
    );

    render(<MunshiDrawer groupId="g1" members={MEMBERS} onConfirmDraft={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: /ask munshi/i }));

    const input = screen.getByLabelText(/ask munshi a question/i);
    fireEvent.change(input, { target: { value: 'Who owes me money?' } });
    fireEvent.click(screen.getByRole('button', { name: /^send$/i }));

    expect(screen.getByText(/munshi is checking the khata/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^send$/i })).toBeDisabled();

    resolveChat('Priya Nair owes you ₹225.00.');

    expect(await screen.findByText('Priya Nair owes you ₹225.00.')).toBeInTheDocument();
    expect(screen.queryByText(/munshi is checking the khata/i)).not.toBeInTheDocument();
  });

  it('shows error and retries the failed message successfully', async () => {
    groupsApi.chatWithMunshi
      .mockRejectedValueOnce(new Error('AI assistant is temporarily unavailable.'))
      .mockResolvedValueOnce('Total spent this month is ₹1,200.00.');

    render(<MunshiDrawer groupId="g1" members={MEMBERS} onConfirmDraft={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /ask munshi/i }));

    fireEvent.click(screen.getByRole('button', { name: 'Summarise this month' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/temporarily unavailable/i);

    fireEvent.click(screen.getByRole('button', { name: /retry/i }));

    expect(await screen.findByText('Total spent this month is ₹1,200.00.')).toBeInTheDocument();
    expect(groupsApi.chatWithMunshi).toHaveBeenCalledTimes(2);
  });

  it('supports Quick add draft discard and confirm without auto-saving', async () => {
    const onConfirmDraft = vi.fn().mockResolvedValue(undefined);
    groupsApi.parseExpenseWithMunshi.mockResolvedValue({
      title: 'Chai & Samosas',
      amount: 45000,
      paidBy: 'u1',
      category: 'Chai & Snacks',
      date: '2026-12-11T12:00:00.000Z',
      note: '',
      splitType: 'equal',
      splits: [
        { user: 'u1', amount: 22500 },
        { user: 'u2', amount: 22500 },
      ],
    });

    render(<MunshiDrawer groupId="g1" members={MEMBERS} onConfirmDraft={onConfirmDraft} />);
    fireEvent.click(screen.getByRole('button', { name: /ask munshi/i }));
    fireEvent.click(screen.getByRole('tab', { name: /quick add/i }));

    const quickInput = screen.getByLabelText(/describe an expense/i);
    fireEvent.change(quickInput, {
      target: { value: 'paid 450 for chai, split between me and Priya' },
    });
    fireEvent.click(screen.getByRole('button', { name: /draft expense/i }));

    expect(await screen.findByDisplayValue('Chai & Samosas')).toBeInTheDocument();
    expect(onConfirmDraft).not.toHaveBeenCalled();

    // Discard clears draft without saving
    fireEvent.click(screen.getByRole('button', { name: /discard/i }));
    expect(screen.queryByDisplayValue('Chai & Samosas')).not.toBeInTheDocument();
    expect(onConfirmDraft).not.toHaveBeenCalled();

    // Draft again, edit title, and confirm
    fireEvent.click(screen.getByRole('button', { name: /draft expense/i }));
    const titleInput = await screen.findByDisplayValue('Chai & Samosas');
    fireEvent.change(titleInput, { target: { value: 'Evening Chai' } });
    fireEvent.click(screen.getByRole('button', { name: /confirm & save/i }));

    await waitFor(() => expect(onConfirmDraft).toHaveBeenCalledTimes(1));
    expect(onConfirmDraft).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Evening Chai',
        amount: 45000,
        paidBy: 'u1',
        splitType: 'equal',
        participants: ['u1', 'u2'],
      })
    );
  });

  it('handles 503 not configured gracefully and hides floating button on close', async () => {
    const err = new Error('AI assistant is not configured');
    err.status = 503;
    groupsApi.chatWithMunshi.mockRejectedValueOnce(err);

    render(<MunshiDrawer groupId="g1" members={MEMBERS} onConfirmDraft={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /ask munshi/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Who owes me money?' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/not configured/i);

    fireEvent.click(screen.getByRole('button', { name: /close/i }));
    expect(screen.queryByRole('button', { name: /ask munshi/i })).not.toBeInTheDocument();
  });
});
