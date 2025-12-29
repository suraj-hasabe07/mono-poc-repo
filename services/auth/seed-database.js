/**
 * Database seeding script for initial users
 */

const http = require('http');

// Create initial users directly in the database
function seedDatabase() {
  console.log('🌱 Seeding database with initial users...');
  
  // This is a simple approach - in a real application, you'd have a proper seeding mechanism
  // For now, we'll create users by directly calling the repository
  
  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/seed-initial-users', // We need to add this endpoint
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    }
  };

  const req = http.request(options, (res) => {
    let body = '';
    res.on('data', (chunk) => {
      body += chunk;
    });
    res.on('end', () => {
      console.log(`Seeding result: ${res.statusCode} - ${body}`);
    });
  });

  req.on('error', (err) => {
    console.error('Seeding failed:', err.message);
  });

  req.end();
}

seedDatabase();