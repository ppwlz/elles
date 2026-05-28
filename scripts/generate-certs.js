/**
 * Generate self-signed HTTPS certificates for development
 * Requires OpenSSL installed (available on most systems)
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const certDir = path.join(__dirname, '..', 'certs');
const certPath = path.join(certDir, 'cert.pem');
const keyPath = path.join(certDir, 'key.pem');

if (!fs.existsSync(certDir)) {
  fs.mkdirSync(certDir, { recursive: true });
}

// Check if openssl is available
try {
  execSync('openssl version', { stdio: 'ignore' });
} catch {
  console.error('❌ OpenSSL not found. Install OpenSSL or use WSL.');
  console.log('');
  console.log('Alternative: use HTTP for development (no HTTPS certs needed).');
  console.log('The server will start in HTTP mode without certs.');
  process.exit(1);
}

try {
  execSync(
    `openssl req -x509 -newkey rsa:2048 -keyout "${keyPath}" -out "${certPath}" -days 365 -nodes -subj "/CN=localhost" -addext "subjectAltName=DNS:localhost,IP:192.168.31.27"`,
    { stdio: 'inherit', timeout: 15000 }
  );

  console.log('\n✅ HTTPS certificates generated!');
  console.log(`   Cert: ${certPath}`);
  console.log(`   Key:  ${keyPath}`);
  console.log('\n📱 To use on Android device:');
  console.log('   1. Copy cert.pem to your phone');
  console.log('   2. Settings → Security → Install certificate → CA certificate');
  console.log('   3. Select cert.pem');
  console.log('\n⚠️  For production, use Let\'s Encrypt (free) or a trusted CA.');
} catch (err) {
  console.error('❌ Failed to generate certificates:', err.message);
  process.exit(1);
}
