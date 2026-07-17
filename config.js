require('dotenv').config();

module.exports = {
  PORT: process.env.PORT || 3000,
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
  IS_MOCK_AI: !process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY.includes('YOUR_') || process.env.GEMINI_API_KEY.trim() === ''
};
