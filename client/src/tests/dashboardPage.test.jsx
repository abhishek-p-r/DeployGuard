import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import DashboardPage from '../pages/DashboardPage';
import { dashboardService } from '../services/dashboardService';

vi.mock('../services/dashboardService', () => ({
  dashboardService: {
    getStats: vi.fn(),
    getActivity: vi.fn(),
  },
}));

describe('DashboardPage (Phase 3)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows loading skeletons, then renders live stats from API', async () => {
    dashboardService.getStats.mockResolvedValueOnce({
      summary: {
        totalProjects: 3,
        totalDeployments: 12,
        successfulDeployments: 9,
        failedDeployments: 3,
        highRiskDeployments: 2,
        rollbacksPerformed: 1,
      },
      charts: {
        successVsFailure: [
          { status: 'Successful', count: 9 },
          { status: 'Failed', count: 3 },
        ],
        activityOverTime: [{ date: '2026-12-10', total: 4, successful: 3, failed: 1 }],
        riskDistribution: [{ category: 'Low Risk', count: 5 }],
        projectStats: [{ projectId: 'p1', projectName: 'Billing API', total: 6, successful: 5, failed: 1 }],
      },
      filterOptions: { projects: [{ _id: 'p1', name: 'Billing API' }] },
    });
    dashboardService.getActivity.mockResolvedValueOnce({
      latestDeployments: [],
      latestFailedDeployments: [],
      recentRiskAssessments: [],
      latestRollbacks: [],
    });

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Total Projects')).toBeInTheDocument();
      expect(screen.getByText('12')).toBeInTheDocument();
      expect(screen.getByText('9')).toBeInTheDocument();
    });
  });

  it('renders empty state when user has no projects or deployments', async () => {
    dashboardService.getStats.mockResolvedValueOnce({
      summary: {
        totalProjects: 0,
        totalDeployments: 0,
        successfulDeployments: 0,
        failedDeployments: 0,
        highRiskDeployments: 0,
        rollbacksPerformed: 0,
      },
      charts: {
        successVsFailure: [],
        activityOverTime: [],
        riskDistribution: [{ category: 'Low Risk', count: 0 }],
        projectStats: [],
      },
      filterOptions: { projects: [] },
    });
    dashboardService.getActivity.mockResolvedValueOnce({
      latestDeployments: [],
      latestFailedDeployments: [],
      recentRiskAssessments: [],
      latestRollbacks: [],
    });

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/no deployment activity recorded yet/i)).toBeInTheDocument();
    });
  });

  it('renders error state when dashboard request fails', async () => {
    dashboardService.getStats.mockRejectedValueOnce(new Error('Database unreachable'));
    dashboardService.getActivity.mockRejectedValueOnce(new Error('Database unreachable'));

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/database unreachable/i);
    });
  });
});
