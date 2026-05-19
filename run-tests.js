const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

// #region agent log
fetch('http://127.0.0.1:7450/ingest/d22054c7-8d13-4a33-a92e-1e9b0de213a4',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'7036fc'},body:JSON.stringify({sessionId:'7036fc',runId:'pre-fix',hypothesisId:'H1',location:'fast-gateway/run-tests.js:entry',message:'gateway test runner started',data:{cwd:process.cwd(),dirname:__dirname},timestamp:Date.now()})}).catch(()=>{});
// #endregion

const evidenceDir = path.join(__dirname, '..', '.sisyphus', 'evidence');
if (!fs.existsSync(evidenceDir)) {
  fs.mkdirSync(evidenceDir, { recursive: true });
}

const mockServer = spawn('node', ['test-server.js'], { cwd: __dirname });
const gateway = spawn('node', ['src/server.js'], { cwd: __dirname });

setTimeout(async () => {
  try {
    // Test 1: Header spoofing blocked
    const req1 = http.request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/auth/test',
      method: 'GET',
      headers: {
        'x-user-id': 'spoofed-id',
        'x-user-email': 'spoofed@email.com'
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        const output = `Status: ${res.statusCode}\nBody: ${data}\n`;
        fs.writeFileSync(path.join(evidenceDir, 'task-3-header-spoofing-blocked.txt'), output);
        console.log('Test 1 done');
      });
    });
    req1.end();

    // Test 2: Authenticated request forwards user headers
    // To test this, we need a valid JWT token.
    // Let's generate one using the secret from .env
    const jwt = require('jsonwebtoken');
    const token = jwt.sign({ id: 123, email: 'test@example.com' }, 'your-super-secret-jwt-key-change-this-in-production');

    const req2 = http.request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/auth/test',
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        const output = `Status: ${res.statusCode}\nBody: ${data}\n`;
        fs.writeFileSync(path.join(evidenceDir, 'task-3-forward-user-headers.txt'), output);
        console.log('Test 2 done');
        
        mockServer.kill();
        gateway.kill();
        process.exit(0);
      });
    });
    req2.end();

  } catch (err) {
    console.error(err);
    mockServer.kill();
    gateway.kill();
    process.exit(1);
  }
}, 2000); // Wait for servers to start
