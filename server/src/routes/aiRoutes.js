const express = require('express');
const router = express.Router();
const { GoogleGenerativeAI } = require('@google/generative-ai');

router.post('/evaluate', async (req, res) => {
  try {
    const { source_code, language, problem_statement } = req.body;

    // Check for API Key securely
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your_gemini_api_key_here') {
      return res.json({
        report: {
          correctness: 'Pending valid API Key',
          timeComplexity: 'O(N) Expected',
          spaceComplexity: 'O(1) Expected',
          readability: 'Good',
          feedback: 'This is a mocked evaluation report. Please provide a valid GEMINI_API_KEY in server/.env to enable true AI evaluation.',
          score: 0
        }
      });
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    // Use gemini-1.5-flash since it is fast and efficient for code analysis
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const prompt = `
      You are an expert technical interviewer evaluating a candidate's code.
      
      Problem Statement:
      ${problem_statement}
      
      Candidate's Code (${language}):
      \`\`\`${language}
      ${source_code}
      \`\`\`
      
      Provide a rigorous evaluation of the candidate's solution.
      Respond strictly in the following JSON format without formatting blocks or markdown wrapping (just the pure valid JSON string):
      {
        "correctness": "Brief summary of functional correctness",
        "timeComplexity": "Analyzed Big O time complexity",
        "spaceComplexity": "Analyzed Big O space complexity",
        "readability": "Comments on clean code, naming conventions, etc.",
        "feedback": "2-3 sentences of constructive actionable feedback",
        "score": Integer score out of 10
      }
    `;

    const result = await model.generateContent(prompt);
    let outputText = result.response.text().trim();
    
    // Clean up potential markdown blocks if the AI still included them
    if (outputText.startsWith('\`\`\`json')) {
      outputText = outputText.replace(/^\`\`\`json/, '').replace(/\`\`\`$/, '').trim();
    } else if (outputText.startsWith('\`\`\`')) {
      outputText = outputText.replace(/^\`\`\`/, '').replace(/\`\`\`$/, '').trim();
    }

    const reportData = JSON.parse(outputText);
    
    res.json({ report: reportData });
  } catch (err) {
    console.error('Gemini API Error:', err);
    res.status(500).json({ error: 'Failed to generate AI evaluation report' });
  }
});

module.exports = router;
