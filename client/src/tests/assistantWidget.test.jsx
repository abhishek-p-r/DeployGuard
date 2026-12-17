import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AssistantWidget from '../components/assistant/AssistantWidget';
import { normalizeApiBaseUrl } from '../services/api';
import { assistantService } from '../services/assistantService';

vi.mock('../services/assistantService', () => ({
  assistantService: {
    getStatus: vi.fn(),
    chat: vi.fn(),
  },
}));

describe('AssistantWidget (DeployGuard AI Guide)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    assistantService.getStatus.mockResolvedValue({
      success: true,
      data: { configured: true, mode: 'gemini', model: 'gemini-2.5-flash' },
    });
  });

  it('opens the guide drawer, displays Gemini status, and answers user questions', async () => {
    assistantService.chat.mockResolvedValue({
      success: true,
      data: {
        configured: true,
        mode: 'gemini',
        model: 'gemini-2.5-flash',
        reply: 'DeployGuard uses 8 deterministic rules to score deployment risk from 0 to 100.',
      },
    });

    const user = userEvent.setup();
    render(<AssistantWidget />);

    await user.click(screen.getByRole('button', { name: /toggle deployguard ai guide/i }));

    await waitFor(() => {
      expect(screen.getByText(/Gemini Live/i)).toBeInTheDocument();
    });

    await user.type(
      screen.getByLabelText(/ask deployguard ai guide/i),
      'How is the risk score calculated?'
    );
    await user.click(screen.getByRole('button', { name: /send message/i }));

    await waitFor(() => {
      expect(assistantService.chat).toHaveBeenCalledWith({
        message: 'How is the risk score calculated?',
        history: [],
      });
      expect(
        screen.getByText(/8 deterministic rules to score deployment risk from 0 to 100/i)
      ).toBeInTheDocument();
    });
  });

  it('displays a role="alert" banner when assistantService.chat rejects', async () => {
    assistantService.chat.mockRejectedValueOnce({
      response: { data: { message: 'Unable to reach Gemini API.' } },
    });

    const user = userEvent.setup();
    render(<AssistantWidget />);

    await user.click(screen.getByRole('button', { name: /toggle deployguard ai guide/i }));
    await waitFor(() => {
      expect(screen.getByText(/Gemini Live/i)).toBeInTheDocument();
    });

    await user.type(
      screen.getByLabelText(/ask deployguard ai guide/i),
      'How does DeployGuard work?'
    );
    await user.click(screen.getByRole('button', { name: /send message/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Unable to reach Gemini API/i);
    });
  });

  it('normalizes VITE_API_URL to always end with /api', () => {
    expect(normalizeApiBaseUrl('https://deployguard-fvug.onrender.com')).toBe(
      'https://deployguard-fvug.onrender.com/api'
    );
    expect(normalizeApiBaseUrl('https://deployguard-fvug.onrender.com/api/')).toBe(
      'https://deployguard-fvug.onrender.com/api'
    );
  });

  it('renders structured lists and allows expanding and closing with Escape', async () => {
    assistantService.chat.mockResolvedValueOnce({
      success: true,
      data: {
        configured: false,
        mode: 'guide',
        model: 'gemini-2.5-flash',
        reply: '**Steps:**\n1. Create project\n2. Analyze risk\n- Keep secrets safe',
      },
    });

    const user = userEvent.setup();
    render(<AssistantWidget />);

    await user.click(screen.getByRole('button', { name: /toggle deployguard ai guide/i }));
    await user.click(screen.getByRole('button', { name: /expand assistant window/i }));
    await user.click(screen.getByRole('button', { name: /how deployguard works/i }));

    await waitFor(() => {
      expect(screen.getByText('Create project')).toBeInTheDocument();
      expect(screen.getByText('Keep secrets safe')).toBeInTheDocument();
    });

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('region', { name: /deployguard ai guide/i })).not.toBeInTheDocument();
  });
});