import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../context/ToastContext';
import ProjectsPage from '../pages/ProjectsPage';
import { projectService } from '../services/projectService';

vi.mock('../services/projectService', () => ({
  projectService: {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}));

describe('ProjectsPage (Phase 4)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('displays projects and creates a new project via modal form', async () => {
    const user = userEvent.setup();
    projectService.list
      .mockResolvedValueOnce({
        data: { projects: [] },
        meta: { page: 1, totalPages: 1, total: 0 },
      })
      .mockResolvedValueOnce({
        data: {
          projects: [
            {
              _id: 'p1',
              name: 'Payments API',
              description: 'Processes simulated card authorizations.',
              technology: 'Node.js / Express',
              environment: 'Production',
              status: 'Active',
              createdAt: '2026-12-10T10:00:00Z',
            },
          ],
        },
        meta: { page: 1, totalPages: 1, total: 1 },
      });

    projectService.create.mockResolvedValueOnce({ _id: 'p1', name: 'Payments API' });

    render(
      <MemoryRouter>
        <ToastProvider>
          <ProjectsPage />
        </ToastProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/no projects yet/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /new project/i }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText(/project name/i), 'Payments API');
    await user.type(
      within(dialog).getByLabelText(/description/i),
      'Processes simulated card authorizations.'
    );
    await user.type(within(dialog).getByLabelText(/technology stack/i), 'Node.js / Express');
    await user.click(within(dialog).getByRole('button', { name: /^create project$/i }));

    await waitFor(() => {
      expect(projectService.create).toHaveBeenCalledTimes(1);
      expect(screen.getByText('Payments API')).toBeInTheDocument();
    });
  });
});
