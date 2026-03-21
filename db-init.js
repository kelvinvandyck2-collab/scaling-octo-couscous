const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

async function main() {
  const admin = new Client({
    host: 'aws-1-us-east-1.pooler.supabase.com',
    port: 5432,
    user: 'postgres.kfbkoxuvhmijigvewomn',
    password: 'rEFOcT31tQ8boS4k',
    database: 'postgres',
  });

  await admin.connect();
  try {
    await admin.query('CREATE DATABASE farm_applications');
    console.log('Created database farm_applications');
  } catch (err) {
    if (err.code === '42P04') {
      console.log('Database farm_applications already exists');
    } else {
      console.error('Error creating DB', err);
      process.exit(1);
    }
  } finally {
    await admin.end();
  }

  const db = new Client({
    host: 'aws-1-us-east-1.pooler.supabase.com',
    port: 5432,
    user: 'postgres.kfbkoxuvhmijigvewomn',
    password: 'rEFOcT31tQ8boS4k',
    database: 'postgres',
  });

  await db.connect();
  try {
    const sql = fs.readFileSync(path.join(__dirname, 'database', 'Schema.sql'), 'utf8');
    await db.query(sql);
    console.log('Schema applied');
  } catch (err) {
    console.error('Schema error', err);
    process.exit(1);
  } finally {
    await db.end();
  }
}

main();
