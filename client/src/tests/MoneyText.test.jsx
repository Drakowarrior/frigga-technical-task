import { render, screen } from '@testing-library/react';
import { MoneyText } from '../components/ui/MoneyText.jsx';

describe('MoneyText', () => {
  it('formats integer paise to Indian Rupee notation without float rounding issues', () => {
    render(<MoneyText paise={125000} />);
    expect(screen.getByText('₹1,250')).toBeInTheDocument();
  });

  it('shows two decimal places when paise are non-zero', () => {
    render(<MoneyText paise={10050} />);
    expect(screen.getByText('₹100.50')).toBeInTheDocument();
  });

  it('applies sage owed styling for positive signed amounts and brick owe styling for negative', () => {
    const { rerender } = render(<MoneyText paise={45000} signed />);
    const positive = screen.getByText('+₹450');
    expect(positive).toHaveClass('km-money--owed');

    rerender(<MoneyText paise={-45000} signed />);
    const negative = screen.getByText('-₹450');
    expect(negative).toHaveClass('km-money--owe');

    rerender(<MoneyText paise={0} signed />);
    const zero = screen.getByText('₹0');
    expect(zero).toHaveClass('km-money--neutral');
  });
});
