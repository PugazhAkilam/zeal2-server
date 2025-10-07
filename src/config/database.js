const path = require('path');
const dotenv = require('dotenv');

// Load environment variables from the root .env file
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const sql = require('mssql');

// For debugging
console.log('Database server value:', process.env.DB_SERVER);

const dbConfig = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_SERVER,
  database: process.env.DB_DATABASE,
  options: { 
    encrypt: false,
    trustServerCertificate: true
  },
};

// Verify config has required values
if (!dbConfig.server) {
  console.error('Missing DB_SERVER environment variable');
  process.exit(1);
}

const connectDB = async () => {
  try {
    console.log('Attempting to connect to database with config:', {
      user: dbConfig.user,
      server: dbConfig.server,
      database: dbConfig.database
    });
    
    await sql.connect(dbConfig);
    console.log('✅ Connected to MSSQL');
  } catch (error) {
    console.error('❌ Database Connection Error:', error);
    process.exit(1);
  }
};

module.exports = { connectDB, sql };