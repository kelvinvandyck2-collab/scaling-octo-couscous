const { pool } = require('../database/pool');

class Application {
  // Create a new application
  static async create(applicationData) {
    const {
      fullName, currentAddress, dob, email, phoneNumber, gender,
      criminalRecord, bankName, hasCreditCard, salaryPreference,
      agreeToRules, flexibleHours, paymentCycle, mobileCarrier,
      previousJobType, workedRemotely, aboutYourself,
      ipAddress, userAgent
    } = applicationData;

    const query = `
      INSERT INTO applications (
        full_name, current_address, dob, email, phone_number, gender,
        criminal_record, bank_name, has_credit_card, salary_preference,
        agree_to_rules, flexible_hours, payment_cycle, mobile_carrier,
        previous_job_type, worked_remotely, about_yourself,
        ip_address, user_agent
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
      RETURNING *
    `;

    const values = [
      fullName, currentAddress, dob, email, phoneNumber, gender,
      criminalRecord, bankName, hasCreditCard, salaryPreference,
      agreeToRules, flexibleHours, paymentCycle, mobileCarrier,
      previousJobType, workedRemotely, aboutYourself,
      ipAddress, userAgent
    ];

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  // Get all applications with pagination
  static async findAll(page = 1, limit = 20, status = null) {
    const offset = (page - 1) * limit;
    let query = `
      SELECT id, full_name, current_address, dob, email, phone_number, gender,
             criminal_record, bank_name, has_credit_card, salary_preference,
             agree_to_rules, flexible_hours, payment_cycle, mobile_carrier,
             previous_job_type, worked_remotely, about_yourself,
             status, application_date, created_at, updated_at,
             EXTRACT(YEAR FROM age(CURRENT_DATE, dob)) as age
      FROM applications
    `;
    
    const values = [];
    let countQuery = 'SELECT COUNT(*) as total FROM applications';
    
    if (status) {
      query += ' WHERE status = $1';
      countQuery += ' WHERE status = $1';
      values.push(status);
      query += ` ORDER BY application_date DESC LIMIT $${values.length + 1} OFFSET $${values.length + 2}`;
      values.push(limit, offset);
    } else {
      query += ` ORDER BY application_date DESC LIMIT $1 OFFSET $2`;
      values.push(limit, offset);
    }
    
    const result = await pool.query(query, values);
    
    // Get total count
    const countResult = await pool.query(countQuery, status ? [status] : []);
    const total = parseInt(countResult.rows[0].total);
    
    return {
      data: result.rows,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  // Find single application by ID
  static async findById(id) {
    const query = `
      SELECT id, full_name, current_address, dob, email, phone_number, gender,
             criminal_record, bank_name, has_credit_card, salary_preference,
             agree_to_rules, flexible_hours, payment_cycle, mobile_carrier,
             previous_job_type, worked_remotely, about_yourself,
             status, application_date, created_at, updated_at,
             EXTRACT(YEAR FROM age(CURRENT_DATE, dob)) as age
      FROM applications
      WHERE id = $1
    `;
    
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  // Find by email
  static async findByEmail(email) {
    const query = `
      SELECT * FROM applications WHERE email = $1
    `;
    const result = await pool.query(query, [email]);
    return result.rows[0];
  }

  // Update application status
  static async updateStatus(id, status) {
    const query = `
      UPDATE applications 
      SET status = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING *
    `;
    const result = await pool.query(query, [status, id]);
    return result.rows[0];
  }

  // Delete application
  static async delete(id) {
    const query = 'DELETE FROM applications WHERE id = $1 RETURNING id';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  // Get statistics
  static async getStats() {
    const query = `
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending,
        COUNT(CASE WHEN status = 'reviewed' THEN 1 END) as reviewed,
        COUNT(CASE WHEN status = 'accepted' THEN 1 END) as accepted,
        COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected,
        COUNT(CASE WHEN application_date >= CURRENT_DATE - INTERVAL '30 days' THEN 1 END) as last_30_days
      FROM applications
    `;
    const result = await pool.query(query);
    return result.rows[0];
  }

  // Search applications
  static async search(searchTerm, page = 1, limit = 20) {
    const offset = (page - 1) * limit;
    const query = `
      SELECT id, full_name, email, phone_number, status, application_date
      FROM applications
      WHERE full_name ILIKE $1 
         OR email ILIKE $1 
         OR phone_number ILIKE $1
      ORDER BY application_date DESC
      LIMIT $2 OFFSET $3
    `;
    
    const countQuery = `
      SELECT COUNT(*) as total
      FROM applications
      WHERE full_name ILIKE $1 
         OR email ILIKE $1 
         OR phone_number ILIKE $1
    `;
    
    const searchPattern = `%${searchTerm}%`;
    const result = await pool.query(query, [searchPattern, limit, offset]);
    const countResult = await pool.query(countQuery, [searchPattern]);
    
    return {
      data: result.rows,
      pagination: {
        page,
        limit,
        total: parseInt(countResult.rows[0].total),
        pages: Math.ceil(parseInt(countResult.rows[0].total) / limit)
      }
    };
  }
}

module.exports = Application;