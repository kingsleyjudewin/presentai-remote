// Test Remote Simulator for PresentAI Remote
// Usage: node test_remote_simulator.js [single_button | double_button | single_clap | double_clap]

const http = require('http');

const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || 'localhost';

const scenarios = {
  single_button: { source: 'button', action: 'next_slide', label: 'Single Button Press (Next Slide)' },
  double_button: { source: 'button', action: 'previous_slide', label: 'Double Button Press (Previous Slide)' },
  single_clap:   { source: 'clap',   action: 'next_slide', label: 'Single Clap (Next Slide)' },
  double_clap:   { source: 'clap',   action: 'previous_slide', label: 'Double Clap (Previous Slide)' },
};

function triggerEvent(scenarioKey) {
  const scenario = scenarios[scenarioKey];
  if (!scenario) {
    console.error(`Unknown scenario: ${scenarioKey}.`);
    console.log('Available scenarios: ' + Object.keys(scenarios).join(', '));
    process.exit(1);
  }

  const payload = JSON.stringify({
    source: scenario.source,
    action: scenario.action
  });

  const req = http.request({
    hostname: HOST,
    port: PORT,
    path: '/event',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(payload)
    }
  }, (res) => {
    let body = '';
    res.on('data', chunk => body += chunk);
    res.on('end', () => {
      console.log(`[SIMULATOR] Triggered: ${scenario.label}`);
      console.log(`[SIMULATOR] Response (${res.statusCode}):`, body);
    });
  });

  req.on('error', (err) => {
    console.error('[SIMULATOR] Request error:', err.message);
  });

  req.write(payload);
  req.end();
}

const arg = process.argv[2] || 'single_button';
triggerEvent(arg);
