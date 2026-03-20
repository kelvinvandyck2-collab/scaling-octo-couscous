const fs = require('fs');
const path = require('path');
const { pool, testConnection } = require('./pool');

const initDatabase = async () => {
  try {
    console.log('🚀 Initializing database...');
    
    // Test connection first
    const connected = await testConnection();
    if (!connected) {
      throw new Error('Could not connect to database');
    }
    
    // Read and execute SQL file
    // Schema.sql contains the DDL for app tables + indexes + triggers + views
    const sqlPath = path.join(__dirname, 'Schema.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    
    // Split SQL statements (simple split - for production use better parser)
    const statements = sql.split(';').filter(stmt => stmt.trim().length > 0);
    
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      for (const statement of statements) {
        if (statement.trim()) {
          await client.query(statement);
        }
      }
      
      await client.query('COMMIT');
      console.log('✅ Database initialized successfully');
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('❌ Error initializing database:', err.message);
      throw err;
    } finally {
      client.release();
    }
  } catch (err) {
    console.error('❌ Initialization failed:', err);
    process.exit(1);
  }
};

// Run if called directly
if (require.main === module) {
  initDatabase().then(() => {
    console.log('✨ Database setup complete');
    process.exit(0);
  });
}

module.exports = initDatabase;