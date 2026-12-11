import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../context/ToastContext';
import AdminPage from '../pages/AdminPage';
import { authService } from '../services/authService';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: { _id: 'admin-1', name: 'Admin User', email: 'admin@deployguard.dev', role: 'Admin' },
  }),
}));

vi.mock('../services/authService', () => ({
  authService: {
    listUsers: vi.fn(),
    updateUserByAdmin: vi.fn(),
  },
}));

describe('AdminPage (Admin Management)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads users and updates role via confirmation dialog', async () => {
    const user = userEvent.setup();

    authService.listUsers.mockResolvedValue({
      data: {
        users: [
          {
            _id: 'admin-1',
            name: 'Admin User',
            email: 'admin@deployguard.dev',
            jobTitle: 'Platform Lead',
            role: 'Admin',
            isActive: true,
            lastLoginAt: '2026-03-01T10:00:00.000Z',
          },
          {
            _id: 'dev-2',
            name: 'Alex Rivera',
            email: 'alex@deployguard.dev',
            jobTitle: 'Backend Developer',
            role: 'Developer',
            isActive: true,
            lastLoginAt: '2026-03-01T09:00:00.000Z',
          },
        ],
      },
      meta: { total: 2, page: 1, limit: 10, totalPages: 1, hasPrevPage: false, hasNextPage: false },
    });

    authService.updateUserByAdmin.mockResolvedValueOnce({
      _id: 'dev-2',
      role: 'Admin',
    });

    render(
      <MemoryRouter>
        <ToastProvider>
          <AdminPage />
        </ToastProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Alex Rivera')).toBeInTheDocument();
    });

    const promoteButtons = screen.getAllByRole('button', { name: /make admin/i });
    await user.click(promoteButtons[0]);

    expect(screen.getByText(/change role to admin/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /set admin/i }));

    await waitFor(() => {
      expect(authService.updateUserByAdmin).toHaveBeenCalledWith('dev-2', { role: 'Admin' });
    });
  });
});
