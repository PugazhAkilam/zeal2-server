const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const authMiddleware = require('../middleware/auth');
const { flightBookingValidation, hotelBookingValidation ,travelPackageValidation,visaBookingValidation} = require('../middleware/booking');
const {createHotelBooking,updateHotelBooking,getHotelBookingById}=require("../controllers/hotel2")
// Protected routes - require authentication
router.post('/flight/bookings', 
  authMiddleware,flightBookingValidation,
  // Add validation middleware
  bookingController.createFlightBooking
);

router.put('/flight/bookings/:id', 
  authMiddleware, 
  // Add validation middleware
  bookingController.updateFilghtBooking
);
router.get('/flight/bookings', authMiddleware, bookingController.getFlightBookings);
router.get('/flight/bookings/:id', authMiddleware, bookingController.getFlightBookingsById);
// 🚀 Hotel Booking APIs (new)
router.post('/hotel/bookings', authMiddleware, bookingController.createHotelBooking);
router.get('/hotel/bookings', authMiddleware, bookingController.getHotelBookings);
router.get('/hotel/bookings/:id', authMiddleware, bookingController.getHotelBookingsById);
router.put('/hotel/bookings/:bookingId', authMiddleware,  bookingController.updateHotelBooking);
//router.delete('/hotel/bookings/:id', authMiddleware, bookingController.deleteHotelBooking);


router.post("/hotel-booking2",authMiddleware,hotelBookingValidation,createHotelBooking);
router.get("/hotel-booking2/:id",authMiddleware, getHotelBookingById);
router.put("/hotel-booking2/:id",authMiddleware, updateHotelBooking);
//package
router.get('/package/bookings/:id', authMiddleware, bookingController.getPackageBookingsById);
// ✈️ Travel Package Booking APIs
router.post('/travel-package/bookings', 
  authMiddleware, 
  travelPackageValidation,
  bookingController.createTravelPackageBooking
);
router.get('/travel-package/bookings', authMiddleware, bookingController.getTravelPackageBookings);
router.get('/travel/bookings/:id', authMiddleware, bookingController.getFlightBookingsById);
router.put('/travel-package/bookings/:bookingId',
  authMiddleware,
 
  bookingController.updateTravelPackageBooking
);
// Visa APIs
router.post('/visa/bookings', authMiddleware,visaBookingValidation,bookingController.createVisaBooking);
router.get('/visa/bookings', authMiddleware, bookingController.getVisaBookings);
router.get('/visa/bookings/:id', authMiddleware, bookingController.getVisaBookingsById);
router.put('/visa/bookings/:bookingId', authMiddleware,bookingController.updateVisaBooking);
 //booking routes
 router.get('/bookings/all',authMiddleware, bookingController.getAllBookings);
 router.get('/bookings/mybooking',authMiddleware, bookingController.getMyBookings);
 // Update query status
router.put('/bookings/query-status', authMiddleware, bookingController.updateQueryStatus);
router.get('/query-in-process', authMiddleware,bookingController.getInProcessQueries);
 //router.get('/bookings/:id', authMiddleware, bookingController.getBookingById);
//  router.put('/bookings/:id', authMiddleware, bookingController.updateBooking);

// admin routes
 
 router.get('/bookings/admin',authMiddleware, bookingController.getAllBookingsAdmin);

// Add this route to your existing flight booking routes
router.get('/check-customer', authMiddleware,bookingController.checkCustomerByMobile);
router.post('/check-customer', authMiddleware, bookingController.checkCustomerByMobile);
//coutes
router.get('/counts',authMiddleware, bookingController.getBookingCounts);

router.get("/bookings/all-records", authMiddleware,bookingController.getBookingRecords);
module.exports = router;