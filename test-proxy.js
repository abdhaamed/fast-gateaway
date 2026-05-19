const http = require('http');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

const evidenceDir = path.join(__dirname, '..', '.sisyphus', 'evidence');
if (!fs.existsSync(evidenceDir)) {
  fs.mkdirSync(evidenceDir, { recursive: true });
}

async function runTests() {
  console.log('Starting Gateway...');
  const gateway = exec('node src/server.js', { 
    env: { 
      ...process.env, 
      PORT: 3000, 
      JWT_SECRET: 'test', 
      INTERNAL_AUTH_SECRET: 'test',
      AUTH_SERVICE_URL: 'http://localhost:3001'
    } 
  });
  
  gateway.stdout.on('data', data => console.log(`[Gateway] ${data.trim()}`));
  gateway.stderr.on('data', data => console.error(`[Gateway Error] ${data.trim()}`));

  await new Promise(resolve => setTimeout(resolve, 2000));

  console.log('Testing 502 (Auth service down)...');
  
  const req1 = http.request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/auth/login',
    method: 'POST'
  }, (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
      const output = `Status: ${res.statusCode}\nBody: ${data}\n`;
      fs.writeFileSync(path.join(evidenceDir, 'task-7-auth-down-502.txt'), output);
      console.log('502 test done. Output:', output);
      
      console.log('Testing 504 (Auth service timeout)...');
      const mockAuth = http.createServer((req, res) => {
        console.log('[Mock Auth] Received request, hanging...');
        // Do not respond
      });
      
      mockAuth.listen(3001, () => {
        console.log('[Mock Auth] Listening on 3001');
        const req2 = http.request({
          hostname: 'localhost',
          port: 3000,
          path: '/api/auth/login',
          method: 'POST'
        }, (res2) => {
          let data2 = '';
          res2.on('data', chunk => data2 += chunk);
          res2.on('end', () => {
            const output2 = `Status: ${res2.statusCode}\nBody: ${data2}\n`;
            fs.writeFileSync(path.join(evidenceDir, 'task-7-timeout-504.txt'), output2);
            console.log('504 test done. Output:', output2);
            
            mockAuth.close();
            gateway.kill();
            process.exit(0);
          });
        });
        req2.on('error', (err) => {
          console.error('Req2 error:', err);
          mockAuth.close();
          gateway.kill();
          process.exit(1);
        });
        req2.end();
      });
    });
  });
  
  req1.on('error', (err) => {
    console.error('Req1 error:', err);
    gateway.kill();
    process.exit(1);
  });
  req1.end();
}

runTests();
