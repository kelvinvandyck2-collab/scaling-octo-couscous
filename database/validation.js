const { body, validationResult } = require('express-validator');

// Validation rules for application submission
const validateApplication = [
  body('fullName')
    .trim()
    .notEmpty().withMessage('Full name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Full name must be between 2 and 100 characters'),
  
  body('currentAddress')
    .trim()
    .notEmpty().withMessage('Current address is required'),
  
  body('dob')
    .notEmpty().withMessage('Date of birth is required')
    .isISO8601().withMessage('Invalid date format')
    .custom((value) => {
      const birthDate = new Date(value);
      const today = new Date();
      if (birthDate > today) {
        throw new Error('Date of birth cannot be in the future');
      }
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      if (age < 16) {
        throw new Error('Applicant must be at least 16 years old');
      }
      return true;
    }),
  
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please enter a valid email address')
    .normalizeEmail(),
  
  body('phoneNumber')
    .trim()
    .notEmpty().withMessage('Phone number is required')
    .isLength({ min: 7 }).withMessage('Please enter a valid phone number'),
  
  body('gender')
    .notEmpty().withMessage('Gender is required')
    .isIn(['Male', 'Female', 'Non-binary', 'Prefer not to say', 'Other']).withMessage('Invalid gender selection'),
  
  body('criminalRecord')
    .notEmpty().withMessage('Criminal record information is required')
    .isIn(['Yes', 'No', 'Prefer not to disclose']).withMessage('Invalid criminal record selection'),
  
  body('bankName')
    .trim()
    .notEmpty().withMessage('Bank name is required'),
  
  body('hasCreditCard')
    .notEmpty().withMessage('Credit card information is required')
    .isIn(['Yes', 'No']).withMessage('Invalid credit card selection'),
  
  body('salaryPreference')
    .notEmpty().withMessage('Salary preference is required')
    .isIn(['Direct Deposit', 'Physical Check']).withMessage('Invalid salary preference'),
  
  body('agreeToRules')
    .notEmpty().withMessage('You must agree to company rules')
    .isIn(['Yes', 'No']).withMessage('Invalid agreement selection')
    .custom((value) => {
      if (value === 'No') {
        throw new Error('You must agree to company rules and regulations to proceed');
      }
      return true;
    }),
  
  body('flexibleHours')
    .notEmpty().withMessage('Flexible hours information is required')
    .isIn(['Yes', 'No', 'With restrictions']).withMessage('Invalid flexible hours selection'),
  
  body('paymentCycle')
    .notEmpty().withMessage('Payment cycle preference is required')
    .isIn(['Weekly', 'Bi-Weekly']).withMessage('Invalid payment cycle selection'),
  
  body('mobileCarrier')
    .trim()
    .notEmpty().withMessage('Mobile carrier is required'),
  
  body('previousJobType')
    .trim()
    .notEmpty().withMessage('Previous job type is required'),
  
  body('workedRemotely')
    .notEmpty().withMessage('Remote work history is required')
    .isIn(['Yes', 'No', 'Occasionally']).withMessage('Invalid remote work selection'),
  
  body('aboutYourself')
    .trim()
    .notEmpty().withMessage('About yourself section is required')
    .isLength({ min: 20, max: 2000 }).withMessage('About yourself must be between 20 and 2000 characters'),
  
  // Middleware to handle validation results
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const formattedErrors = errors.array().reduce((acc, err) => {
        acc[err.path] = err.msg;
        return acc;
      }, {});
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: formattedErrors 
      });
    }
    next();
  }
];

module.exports = { validateApplication };