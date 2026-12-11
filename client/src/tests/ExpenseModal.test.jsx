import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ExpenseModal } from '../components/groups/ExpenseModal.jsx';

const MEMBERS = [
  { _id: 'u1', name: 'Aarav Sharma', email: 'aarav@khatamate.in' },
  { _id: 'u2', name: 'Priya Nair', email: 'priya@khatamate.in' },
];

describe('ExpenseModal', () => {
  it('validates missing title and invalid amount before submitting', async () => {
    const onSubmit = vi.fn();
    render(
      <ExpenseModal
        open
        onClose={() => {}}
        members={MEMBERS}
        currentUserId="u1"
        onSubmit={onSubmit}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /add expense/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/short title/i);
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/what was it for/i), {
      target: { value: 'Chai & Bun Maska' },
    });
    fireEvent.click(screen.getByRole('button', { name: /add expense/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/greater than ₹0/i);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('updates live remaining indicator in Exact split mode and blocks mismatched submit', async () => {
    const onSubmit = vi.fn();
    render(
      <ExpenseModal
        open
        onClose={() => {}}
        members={MEMBERS}
        currentUserId="u1"
        onSubmit={onSubmit}
      />
    );

    fireEvent.change(screen.getByLabelText(/what was it for/i), {
      target: { value: 'Groceries' },
    });
    fireEvent.change(screen.getByLabelText(/amount \(₹\)/i), {
      target: { value: '300' },
    });

    fireEvent.click(screen.getByRole('tab', { name: /exact/i }));
    expect(screen.getByText(/₹300 remaining/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/exact amount for aarav sharma/i), {
      target: { value: '200' },
    });
    expect(screen.getByText(/₹100 remaining/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /add expense/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/must add up/i);
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/exact amount for priya nair/i), {
      target: { value: '100' },
    });
    expect(screen.getByText(/all allocated/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /add expense/i }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Groceries',
        amount: 30000,
        splitType: 'exact',
        splits: [
          { user: 'u1', amount: 20000 },
          { user: 'u2', amount: 10000 },
        ],
      })
    );
  });
});
