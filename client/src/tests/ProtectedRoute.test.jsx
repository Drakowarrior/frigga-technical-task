import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext.jsx';
import { ProtectedRoute } from '../components/layout/ProtectedRoute.jsx';

function renderWithAuth(authValue, initialPath = '/groups') {
  return render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path="/login" element={<div>Login Screen</div>} />
          <Route
            path="/groups"
            element={
              <ProtectedRoute>
                <div>Private Groups Workspace</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('ProtectedRoute', () => {
  it('redirects unauthenticated users to /login', () => {
    renderWithAuth({ isAuthenticated: false, loading: false, user: null });
    expect(screen.getByText('Login Screen')).toBeInTheDocument();
    expect(screen.queryByText('Private Groups Workspace')).not.toBeInTheDocument();
  });

  it('renders protected content when authenticated', () => {
    renderWithAuth({
      isAuthenticated: true,
      loading: false,
      user: { _id: 'u1', name: 'Aarav' },
    });
    expect(screen.getByText('Private Groups Workspace')).toBeInTheDocument();
  });

  it('shows loading skeleton while auth state is hydrating', () => {
    const { container } = renderWithAuth({
      isAuthenticated: false,
      loading: true,
      user: null,
    });
    expect(container.querySelector('.km-skeleton')).toBeInTheDocument();
    expect(screen.queryByText('Login Screen')).not.toBeInTheDocument();
  });
});
