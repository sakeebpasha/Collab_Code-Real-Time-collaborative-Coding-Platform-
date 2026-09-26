const express = require('express');
const router = express.Router();
const axios = require('axios');

// Helper to execute via Free Open Public Judge0 Server (no API key needed!)
async function executePublicJudge0(source_code, language_id, stdin) {
  const response = await axios.post('https://ce.judge0.com/submissions?base64_encoded=false&wait=true', {
    source_code,
    language_id,
    stdin: stdin || null
  });

  return {
    stdout: response.data.stdout || null,
    stderr: response.data.stderr || null,
    compile_output: response.data.compile_output || null,
    message: response.data.message || null,
    time: response.data.time,
    memory: response.data.memory,
    status: response.data.status || { description: "Accepted" }
  };
}

router.post('/run', async (req, res) => {
  try {
    const { source_code, language_id, stdin } = req.body;
    
    // Check if RapidAPI Key is valid
    const hasKey = process.env.JUDGE0_API_KEY && process.env.JUDGE0_API_KEY !== 'your_rapidapi_judge0_key_here';

    if (hasKey) {
      try {
        const options = {
          method: 'POST',
          url: 'https://judge0-ce.p.rapidapi.com/submissions',
          params: { base64_encoded: 'true', fields: '*' },
          headers: {
            'content-type': 'application/json',
            'Content-Type': 'application/json',
            'X-RapidAPI-Key': process.env.JUDGE0_API_KEY,
            'X-RapidAPI-Host': 'judge0-ce.p.rapidapi.com'
          },
          data: {
            language_id,
            source_code: Buffer.from(source_code).toString('base64'),
            stdin: stdin ? Buffer.from(stdin).toString('base64') : null,
          }
        };

        const submissionResponse = await axios.request(options);
        const token = submissionResponse.data.token;

        let result = null;
        let attempts = 0;
        while (attempts < 10 && !result) {
          await new Promise(resolve => setTimeout(resolve, 1000));
          const pollResponse = await axios.get(`https://judge0-ce.p.rapidapi.com/submissions/${token}`, {
            params: { base64_encoded: 'true', fields: '*' },
            headers: {
              'X-RapidAPI-Key': process.env.JUDGE0_API_KEY,
              'X-RapidAPI-Host': 'judge0-ce.p.rapidapi.com'
            }
          });
          
          const statusId = pollResponse.data.status.id;
          if (statusId === 1 || statusId === 2) {
            attempts++;
          } else {
            result = pollResponse.data;
          }
        }

        if (result) {
          const decode = (b64) => b64 ? Buffer.from(b64, 'base64').toString('utf-8') : null;
          return res.json({
            stdout: decode(result.stdout),
            stderr: decode(result.stderr),
            compile_output: decode(result.compile_output),
            message: decode(result.message),
            time: result.time,
            memory: result.memory,
            status: result.status
          });
        }
      } catch (rapidErr) {
        console.warn('RapidAPI Judge0 failed or unsubscribed. Falling back to free Public Judge0 server...');
      }
    }

    // Fallback: Free Public Open-Source Judge0 Server (zero key needed!)
    const publicResult = await executePublicJudge0(source_code, language_id, stdin);
    return res.json(publicResult);

  } catch (err) {
    console.error('Execution Error:', err.response?.data || err.message);
    
    res.json({
      stdout: null,
      stderr: err.response?.data?.message || err.message || 'Execution error',
      compile_output: null,
      status: { description: "Execution Error" },
      time: "0",
      memory: 0
    });
  }
});

module.exports = router;
