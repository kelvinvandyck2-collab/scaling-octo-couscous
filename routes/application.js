const express = require('express');
const router = express.Router();
const Application = require('../models/Application');
const { validateApplication } = require('../middleware/validation');
const { sendApprovalEmail } = require('../utils/email');

// GET all applications (with pagination and filtering)
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const status = req.query.status;
    
    const result = await Application.findAll(page, limit, status);
    res.json({ success: true, ...result });
  } catch (error) {
    console.error('Error fetching applications:', error);
    res.status(500).json({ error: 'Failed to fetch applications' });
  }
});

// GET application statistics
router.get('/stats/summary', async (req, res) => {
  try {
    const stats = await Application.getStats();
    res.json({ success: true, data: stats });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

// GET single application by ID
router.get('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid application ID' });
    }
    
    const application = await Application.findById(id);
    if (!application) {
      return res.status(404).json({ error: 'Application not found' });
    }
    res.json({ success: true, data: application });
  } catch (error) {
    console.error('Error fetching application:', error);
    res.status(500).json({ error: 'Failed to fetch application' });
  }
});

// POST - Submit new application
router.post('/', validateApplication, async (req, res) => {
  try {
    // Check for duplicate email
    const existing = await Application.findByEmail(req.body.email);
    if (existing) {
      return res.status(400).json({ 
        error: 'An application with this email already exists',
        existingId: existing.id
      });
    }
    
    const applicationData = {
      ...req.body,
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.headers['user-agent']
    };
    
    const application = await Application.create(applicationData);
    
    res.status(201).json({ 
      success: true, 
      message: 'Application submitted successfully',
      data: application,
      applicationId: application.id
    });
  } catch (error) {
    console.error('Error saving application:', error);
    res.status(500).json({ 
      error: 'Failed to submit application',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// PATCH - Update application status
router.patch('/:id/status', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { status } = req.body;
    
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid application ID' });
    }
    
    if (!['pending', 'reviewed', 'accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status value' });
    }
    
    const application = await Application.updateStatus(id, status);
    
    if (!application) {
      return res.status(404).json({ error: 'Application not found' });
    }
    
    res.json({ success: true, message: 'Status updated', data: application });
  } catch (error) {
    console.error('Error updating status:', error);
    res.status(500).json({ error: 'Failed to update status' });
  }
});

// POST - Approve/Reject application and send email
router.post('/:id/approve', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { status } = req.body;
    
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid application ID' });
    }
    
    if (!['accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status value. Must be "accepted" or "rejected"' });
    }
    
    // Get application details first
    const application = await Application.findById(id);
    if (!application) {
      return res.status(404).json({ error: 'Application not found' });
    }
    
    // Update status
    const updatedApplication = await Application.updateStatus(id, status);
    if (!updatedApplication) {
      return res.status(500).json({ error: 'Failed to update application status' });
    }
    
    // Send email notification
    let emailSent = false;
    try {
      emailSent = await sendApprovalEmail(application, status);
      if (!emailSent) {
        console.warn(`Warning: Failed to send email for application ${id}`);
      }
    } catch (emailError) {
      console.error('Error sending email:', emailError);
      // Don't fail the request if email fails, just log it
    }
    
    const emailMsg = emailSent
      ? 'Email notification sent successfully'
      : 'Email notification could not be delivered; check SMTP config';

    res.json({ 
      success: true, 
      message: `Application ${status} successfully`, 
      data: updatedApplication,
      emailSent,
      info: emailMsg
    });
  } catch (error) {
    console.error('Error processing approval:', error);
    res.status(500).json({ error: 'Failed to process approval' });
  }
});

// DELETE - Remove application
router.delete('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid application ID' });
    }
    
    const deleted = await Application.delete(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Application not found' });
    }
    
    res.json({ success: true, message: 'Application deleted successfully' });
  } catch (error) {
    console.error('Error deleting application:', error);
    res.status(500).json({ error: 'Failed to delete application' });
  }
});

// GET - Search applications
router.get('/search/:term', async (req, res) => {
  try {
    const searchTerm = req.params.term;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    
    const results = await Application.search(searchTerm, page, limit);
    res.json({ success: true, ...results });
  } catch (error) {
    console.error('Error searching applications:', error);
    res.status(500).json({ error: 'Failed to search applications' });
  }
});

module.exports = router;