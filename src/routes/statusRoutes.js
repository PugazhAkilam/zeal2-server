//eact js\live\zeal\server\src
//Routes\statusRoutes.js
const express = require('express');
const router = express.Router();
const statusController = require('../controllers/statusController');
const { bookingCancel } = require('../controllers/hotel2');
const authMiddleware = require('../middleware/auth');

// Get all statuses
router.get('/statuses', authMiddleware, statusController.getAllStatuses);

// Get statuses by booking type ID
router.get('/statuses/:bookingTypeId', authMiddleware, statusController.getStatusesByBookingType);

// Get unique booking statuses (for sub-tabs)
router.get('/booking-statuses/unique', authMiddleware, statusController.getUniqueBookingStatuses);
// Add this new route
router.get('/booking-statuses/unique/:bookingType', authMiddleware, statusController.getUniqueBookingStatusesByType);
// Get bookings by type and user
router.get('/booking-statuses/:bookingType', authMiddleware, statusController.getBookingsByTypeAndUser);
// flight get cities
router.get('/flight-booking-cities/:bookingId', authMiddleware, statusController.getFlightBookingCities);
//hotel get room
router.get('/hotel-booking-rooms/:bookingId', authMiddleware, statusController.getHotelBookingRooms);

router.get('/package-booking-rooms/:bookingId', authMiddleware, statusController.getPackageBookingRooms);

// api int

// insert statuses
router.post('/statuses', authMiddleware, statusController.insertStatus); 

//edit statuses
router.put('/statuses/:id', authMiddleware, statusController.editStatus);

//delete statuses
router.delete('/statuses/:id', statusController.deleteStatus);

//Insert new location
router.post('/locations',authMiddleware,statusController.insertLocation);

//get location by bookingType Id
router.get('/locations',authMiddleware,statusController.getLocationsByBookingType);

//edit location
router.put('/locations/:id',authMiddleware,statusController.updateLocations)

//delete location
router.delete('/locations/:id',authMiddleware,statusController.deleteLocation)

//add region
router.post('/regions',authMiddleware,statusController.addRegion)

//get all regions
router.get('/regions',authMiddleware,statusController.getAllRegions)

//edit region by id
router.put('/regions/:id',authMiddleware,statusController.updateRegion)

//delete region by id
router.delete('/regions/:id',authMiddleware,statusController.deleteRegion)

//here write api
router.get('/track-query', authMiddleware, statusController.trackQueryStatus);

router.get('/track-query/d', authMiddleware, statusController.getTrackingData);
//cancel booking
router.put('/bookingcancel/:id', authMiddleware,bookingCancel);

module.exports = router;