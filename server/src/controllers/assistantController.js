import { asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { generateAssistantReply, getAssistantStatus } from '../services/assistantService.js';

export const getStatus = asyncHandler(async (_req, res) => {
  const status = getAssistantStatus();
  return sendSuccess(res, {
    message: 'Assistant status retrieved',
    data: status,
  });
});

export const chat = asyncHandler(async (req, res) => {
  const { message, history } = req.body;
  const result = await generateAssistantReply({ message, history });

  return sendSuccess(res, {
    message: 'Assistant response generated',
    data: result,
  });
});
