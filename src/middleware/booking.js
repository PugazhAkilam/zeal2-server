const { body, validationResult } = require('express-validator');

// Validation middleware
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ 
      success: false, 
      errors: errors.array() 
    });
  }
  next();
};

// Flight booking validation rules
const flightBookingValidation = [
    body('tripType')
      .notEmpty().withMessage('Trip type is required')
      .isIn(['Single', 'Roundtrip', 'Multicity']).withMessage('Invalid trip type'),
      
    body('fareType')
      .notEmpty().withMessage('Fare type is required')
      .isIn(['Normal', 'Refundable', 'Non-Refundable']).withMessage('Invalid fare type'),
      
body('mobileNumber')
  .notEmpty().withMessage('Mobile number is required')
  .custom((value) => {
    // If number starts with '+', skip validation
    if (value.startsWith('+')) {
      return true;
    }
    
    // For numbers without '+', check if exactly 10 digits
    const digitsOnly = value.replace(/\D/g, '');
    if (digitsOnly.length !== 10) {
      throw new Error('Mobile number must be exactly 10 digits when not using country code');
    }
    return true;
  }),

   body('customername')
  .notEmpty().withMessage('Customer name is required')
  .trim()
  .isLength({ min: 3, max: 50 }).withMessage('Name must be between 3 and 50 characters')
  .matches(/^[a-zA-Z\s]*$/).withMessage('Name can only contain letters and spaces'),
      
   
      
    body('remarks')
    .notEmpty().withMessage('Remarks is required'),
  
   
  body('cityPairs').isArray({ min: 1 }).withMessage('cityPairs must be an array'),

body('cityPairs')
  .isArray({ min: 1 }).withMessage('cityPairs must be a non-empty array'),

body('cityPairs.*.from')
  .notEmpty().withMessage('From location is required'),

body('cityPairs.*.to')
  .notEmpty().withMessage('To location is required'),

body('cityPairs.*.departureDate')
  .if(body('tripType').equals('Multicity')) // only check in Multicity
  .notEmpty().withMessage('Departure date is required for multicity')
  .isISO8601().withMessage('Invalid departure date format')
  .custom((value) => {
    const inputDate = new Date(value);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (inputDate < today) {
      throw new Error('Departure date cannot be in the past');
    }
    return true;
  })
,
body('departureDate')
 .if(body('tripType').equals('Single'))
  .notEmpty().withMessage('Departure date is required')
  .isISO8601().withMessage('Invalid departure date format')
  .custom((value) => {
    const inputDate = new Date(value);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (inputDate < today) {
      throw new Error('Departure date cannot be in the past');
    }
    return true;
  }),
body('departureDate')
 .if(body('tripType').equals('Roundtrip'))
  .notEmpty().withMessage('Departure date is required')
  .isISO8601().withMessage('Invalid departure date format')
  .custom((value) => {
    const inputDate = new Date(value);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (inputDate < today) {
      throw new Error('Departure date cannot be in the past');
    }
    return true;
  }),

body('returnDate')
  .if(body('tripType').equals('Roundtrip')) // only validate if tripType = Roundtrip
  .notEmpty().withMessage('Return date is required for roundtrip')
  .isISO8601().withMessage('Invalid return date format')
  .custom((value, { req }) => {
    const inputDate = new Date(value);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (inputDate < today) {
      throw new Error('Return date cannot be in the past');
    }

    // Extra check: returnDate should be after departureDate
    if (req.body.departureDate) {
      const departure = new Date(req.body.departureDate);
      if (inputDate < departure) {
        throw new Error('Return date cannot be before departure date');
      }
    }

    return true;
  })
,
    validate
  ];

 
// Hotel booking validation rules
const hotelBookingValidation = [

  
    body('mobileNumber')
  .notEmpty().withMessage('Mobile number is required')
  .custom((value) => {
    // If number starts with '+', skip validation
    if (value.startsWith('+')) {
      return true;
    }
    
    // For numbers without '+', check if exactly 10 digits
    const digitsOnly = value.replace(/\D/g, '');
    if (digitsOnly.length !== 10) {
      throw new Error('Mobile number must be exactly 10 digits when not using country code');
    }
    return true;
  }),

   body('name')
  .notEmpty().withMessage('Customer name is required')
  .trim()
  .isLength({ min: 3, max: 50 }).withMessage('Name must be between 3 and 50 characters')
  .matches(/^[a-zA-Z\s]*$/).withMessage('Name can only contain letters and spaces'),
      
   
 
      body('remarks')
    .notEmpty().withMessage('Remarks is required'),
  

    body('cities')
  .isArray({ min: 1 }).withMessage('cities must be a non-empty array'),

body('cities.*.country')
  .notEmpty().withMessage('Country is required'),

body('cities.*.city')
  .notEmpty().withMessage('City is required'),

body('cities.*.travelFrom')
  .notEmpty().withMessage('Travel From date is required')
  .isISO8601().withMessage('Invalid Travel From date format')
  .custom((value) => {
    const inputDate = new Date(value);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (inputDate < today) {
      throw new Error('Travel From date cannot be in the past');
    }
    return true;
  }),

body('cities.*.travelTo')
  .optional({ checkFalsy: true })
  .isISO8601().withMessage('Invalid Travel To date format')
  .custom((value, { req, path }) => {
    const inputDate = new Date(value);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (inputDate < today) {
      throw new Error('Travel To date cannot be in the past');
    }

    // find the corresponding travelFrom for this same index
    const index = path.match(/\d+/)[0]; // extract array index from path
    const fromDate = new Date(req.body.cities[index].travelFrom);

    if (inputDate < fromDate) {
      throw new Error('Travel To date cannot be before Travel From date');
    }

    return true;
  })
,
  // body('check_in_date')
  //   .notEmpty().withMessage('Check-in date is required'),
    
  // body('check_out_date')
  //   .notEmpty().withMessage('Check-out date is required')
  //   .custom((value, { req }) => {
  //     if (new Date(value) <= new Date(req.body.check_in_date)) {
  //       throw new Error('Check-out date must be after check-in date');
  //     }
  //     return true;
  //   }),
    

 
   
    
  // body('meal_plan')
  //   .notEmpty().withMessage('Meal plan is required')
  //   .isIn(['EP', 'CP', 'MAP', 'AP']).withMessage('Invalid meal plan'),
    
  // body('booking_status')
  //   .notEmpty().withMessage('Booking status is required')
  //   .isIn(['Pending', 'Confirmed', 'Cancelled']).withMessage('Invalid booking status'),

  validate
];



// Travel Package booking validation rules
const travelPackageValidation = [
  body('packageType')
    .notEmpty().withMessage('Package type is required')
    .isIn(['Domestic', 'International']).withMessage('Invalid package type'),
    
  body('selectedCountries')
    .custom((value, { req }) => {
      if (req.body.packageType === 'International') {
        if (!Array.isArray(value) || value.length === 0) {
          throw new Error('At least one country must be selected for international packages');
        }
      }
      return true;
    }),
    
  body('selectedCity')
    .custom((value, { req }) => {
      if (req.body.packageType === 'Domestic' && !value) {
        throw new Error('City is required for domestic packages');
      }
      return true;
    }),
    
  body('checkInDate')
    .notEmpty().withMessage('Check-in date is required')
    .isISO8601().withMessage('Invalid check-in date format'),
    
  body('checkOutDate')
    .notEmpty().withMessage('Check-out date is required')
    .isISO8601().withMessage('Invalid check-out date format')
    .custom((value, { req }) => {
      if (new Date(value) <= new Date(req.body.checkInDate)) {
        throw new Error('Check-out date must be after check-in date');
      }
      return true;
    }),
    
  body('hotelName')
    .notEmpty().withMessage('Hotel name is required'),
    
  body('hotelRating')
    .isInt({ min: 3, max: 5 }).withMessage('Hotel rating must be between 3 and 5 stars'),
    
  body('adults')
    .isInt({ min: 1 }).withMessage('At least one adult is required'),
    
  body('children')
    .isInt({ min: 0 }).withMessage('Children count must be 0 or positive'),
    
  body('infants')
    .isInt({ min: 0 }).withMessage('Infants count must be 0 or positive'),
    
  body('childrenAges')
    .custom((value, { req }) => {
        if (req.body.children === 0) {
            if (value && value.length > 0) {
              throw new Error('Age of children should not be provided when there are no children');
            }
            return true;
          }
      
      if (req.body.children > 0) {
        if (!value) {
          throw new Error('Children ages are required when children are present');
        }
        const agePattern = /^\d+(,\d+)*$/;
        if (!agePattern.test(value)) {
          throw new Error('Children ages must be in format: number,number (e.g., 5,7,8)');
        }
        const ages = value.split(',');
        if (ages.length !== parseInt(req.body.children)) {
          throw new Error('Number of ages must match number of children');
        }
        if (!ages.every(age => parseInt(age) >= 2 && parseInt(age) <= 11)) {
          throw new Error('Children ages must be between 2 and 11 years');
        }
      }
      return true;
    }),
    
    body('budget')
    .notEmpty().withMessage('Budget range is required')
    .matches(/^\d+-\d+$/).withMessage('Budget range must be in format: min-max (e.g., 500-1000)')
    .custom((value) => {
      const [min, max] = value.split('-').map(Number);
      if (max <= min) {
        throw new Error('Maximum budget must be greater than minimum budget');
      }
      return true;
    }),
// ... existing code ...
    
  body('mobile')
    .notEmpty().withMessage('Mobile number is required')
    .matches(/^[6-9][0-9]{9}$/).withMessage('Invalid mobile number format'),
    
  body('mealPlan')
    .notEmpty().withMessage('Meal plan is required')
    .isIn(['EP', 'CP', 'MAP', 'AP']).withMessage('Invalid meal plan'),
    
  // body('bookingStatus')
  //   .notEmpty().withMessage('Booking status is required')
  //   .isIn(['Pending', 'InProgress', 'Completed']).withMessage('Invalid booking status'),

  validate
];

// Visa booking validation rules
const visaBookingValidation = [
  body('countrie')
    .notEmpty().withMessage('At least one country must be selected')
    .isString().withMessage('Countries must be a string'),
    
  body('visaType')
    .notEmpty().withMessage('Visa type is required')
    .isIn(['Business Visa', 'Tourist Visa', 'Student Visa', 'Work Visa', 'Transit Visa', 'Medical Visa'])
    .withMessage('Invalid visa type'),
    
  body('travelDate')
  .notEmpty().withMessage('Travel date is required')
  .isISO8601().withMessage('Invalid travel date format')
  .custom((value) => {
    const inputDate = new Date(value);
    const today = new Date();
    // Clear time part (compare only date, not time)
    today.setHours(0, 0, 0, 0);

    if (inputDate < today) {
      throw new Error('Travel date cannot be in the past');
    }
    return true;
  })
,
    
  body('adults')
    .isInt({ min: 1 }).withMessage('At least one adult is required'),
    
  body('children')
    .isInt({ min: 0 }).withMessage('Children count must be 0 or positive'),
    
  body('infants')
    .isInt({ min: 0 }).withMessage('Infants count must be 0 or positive'),
    
  
    
 body('mobileNumber')
  .notEmpty().withMessage('Mobile number is required')
  .custom((value) => {
    // If number starts with '+', skip validation
    if (value.startsWith('+')) {
      return true;
    }
    
    // For numbers without '+', check if exactly 10 digits
    const digitsOnly = value.replace(/\D/g, '');
    if (digitsOnly.length !== 10) {
      throw new Error('Mobile number must be exactly 10 digits when not using country code');
    }
    return true;
  }),

   body('customer_name')
  .notEmpty().withMessage('Customer name is required')
  .trim()
  .isLength({ min: 3, max: 50 }).withMessage('Name must be between 3 and 50 characters')
  .matches(/^[a-zA-Z\s]*$/).withMessage('Name can only contain letters and spaces'),
      
   body('remarks')
    .notEmpty().withMessage('Remarks is required'),
  
    
  // body('visaStatus')
  //   .notEmpty().withMessage('Visa status is required')
  //   .isIn(['Pending', 'Approved', 'Rejected', 'In Process', 'On Hold'])
  //   .withMessage('Invalid visa status'),

  validate
];

module.exports = {
  flightBookingValidation,
  hotelBookingValidation,
  travelPackageValidation,
  visaBookingValidation
};