import { render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import DeploymentHistoryPage from '../pages/DeploymentHistoryPage';
import { deploymentService } from '../services/deploymentService';
import { projectService } from '../services/projectService';

vi.mock('../services/deploymentService', () => ({
  deploymentService: { list: vi.fn() },
}));
vi.mock('../services/projectService', () => ({
  projectService: { list: vi.fn() },
}));

describe('DeploymentHistoryPage (Phase 6)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('displays deployment statuses from backend pagination API', async () => {
    projectService.list.mockResolvedValueOnce({ data: { projects: [] } });
    deploymentService.list.mockResolvedValueOnce({
      data: {
        deployments: [
          {
            _id: 'd1',
            deploymentCode: 'DEP-20261210-AA11',
            project: { name: 'FinPay API' },
            version: '1.2.0',
            environment: 'Production',
            riskScore: 10,
            status: 'Successful',
            createdAt: '2026-12-10T10:00:00Z',
            completedAt: '2026-12-10T10:01:00Z',
            triggeredBy: { name: 'Alex Rivera' },
          },
          {
            _id: 'd2',
            deploymentCode: 'DEP-20261210-BB22',
            project: { name: 'EdgeAuth' },
            version: '1.3.0',
            environment: 'Staging',
            riskScore: 70,
            status: 'Failed',
            createdAt: '2026-12-10T11:00:00Z',
            completedAt: '2026-12-10T11:01:00Z',
            triggeredBy: { name: 'Priya Nair' },
          },
        ],
      },
      meta: { page: 1, totalPages: 1, total: 2, hasNextPage: false, hasPrevPage: false },
    });

    render(
      <MemoryRouter>
        <DeploymentHistoryPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      const table = screen.getByRole('table');
      expect(within(table).getByText('DEP-20261210-AA11')).toBeInTheDocument();
      expect(within(table).getByText('DEP-20261210-BB22')).toBeInTheDocument();
      expect(within(table).getByText('Successful')).toBeInTheDocument();
      expect(within(table).getByText('Failed')).toBeInTheDocument();
    });
  });

  it('renders error state when deployment history fails to load', async () => {
    projectService.list.mockRejectedValueOnce(new Error('Network error'));
    deploymentService.list.mockRejectedValueOnce(new Error('Network error'));

    render(
      <MemoryRouter>
        <DeploymentHistoryPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/network error/i);
    });
  });
});
