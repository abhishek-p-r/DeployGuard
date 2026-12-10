import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../context/ToastContext';
import RiskAnalyzerPage from '../pages/RiskAnalyzerPage';
import { configurationService } from '../services/configurationService';
import { projectService } from '../services/projectService';
import { riskService } from '../services/riskService';

vi.mock('../services/projectService', () => ({
  projectService: { list: vi.fn() },
}));
vi.mock('../services/configurationService', () => ({
  configurationService: { list: vi.fn() },
}));
vi.mock('../services/riskService', () => ({
  riskService: { analyze: vi.fn(), getHistory: vi.fn() },
}));

describe('RiskAnalyzerPage (Phase 5)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('runs deterministic risk analysis and displays score, category, and explanations', async () => {
    const user = userEvent.setup();

    projectService.list.mockResolvedValueOnce({
      data: { projects: [{ _id: 'p1', name: 'FinPay API' }] },
    });
    configurationService.list.mockResolvedValueOnce({
      data: {
        configurations: [
          { _id: 'c1', name: 'Prod Unverified', project: 'p1', version: '1.0', environment: 'Production' },
        ],
      },
    });
    riskService.getHistory
      .mockResolvedValueOnce({
        data: { assessments: [] },
        meta: { page: 1, totalPages: 1, total: 0 },
      })
      .mockResolvedValueOnce({
        data: {
          assessments: [
            {
              _id: 'r1',
              project: { name: 'FinPay API' },
              configurationSnapshot: { name: 'Prod Unverified', version: '1.0', environment: 'Production' },
              score: 65,
              category: 'High Risk',
              policyAllowed: true,
              createdAt: '2026-12-10T10:00:00Z',
            },
          ],
        },
        meta: { page: 1, totalPages: 1, total: 1 },
      });

    riskService.analyze.mockResolvedValueOnce({
      _id: 'r1',
      score: 65,
      category: 'High Risk',
      policyAllowed: true,
      policyReason: 'Allowed under threshold with warnings.',
      issues: [
        {
          ruleId: 'PROD_WITHOUT_TESTS',
          title: 'Production target without test validation',
          severity: 'Critical',
          points: 20,
          whyItMatters: 'Deploying directly to Production with no tests risks outages.',
          recommendedAction: 'Add an automated test command.',
        },
      ],
      passedChecks: [{ ruleId: 'MISSING_BUILD_COMMAND', title: 'Build command present' }],
    });

    render(
      <MemoryRouter>
        <ToastProvider>
          <RiskAnalyzerPage />
        </ToastProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/smart deployment risk analyzer/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /run deterministic risk analysis/i }));

    await waitFor(() => {
      expect(screen.getByText('65')).toBeInTheDocument();
      expect(screen.getByText('Production target without test validation')).toBeInTheDocument();
      expect(screen.getByText(/add an automated test command/i)).toBeInTheDocument();
    });
  });
});
