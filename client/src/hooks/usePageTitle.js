import { useEffect } from 'react';

export function usePageTitle(title) {
  useEffect(() => {
    const previous = document.title;
    document.title = title ? `${title} — KhataMate` : 'KhataMate — Shared expenses, sorted';
    return () => {
      document.title = previous;
    };
  }, [title]);
}
