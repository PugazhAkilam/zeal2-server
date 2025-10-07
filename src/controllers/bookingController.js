const Booking = require('../models/Booking');
const { sql,connectDB } = require('../config/database');
const bookingController = {
  // Create a new booking
  createFlightBooking: async (req, res) => {
    try {
      const { tripType, fareType, bookingType,departureDate, returnDate, segment1Date, segment2Date, 
        segment3Date, passengers, mobileNumber, bookingStatus, remarks,organization_Id,userCode, pnrCode,
        customername, cityPairs ,action,isreissues,reissuesquery} = req.body;
  

      //  console.log("action",action);
       console.log("citydate",cityPairs);
        console.log("depaturedarte",departureDate);
        
      //console.log("faretype",fareType);
     //console.log("passengers",passengers);
       // ✅ Conditionally override bookingStatus
const finalBookingStatus = (action === "reissue" || action === "cancel")
  ? "Pending"
  : bookingStatus;

  const queryType = action === "reissue" 
  ? "Reissue" 
  : action === "cancel" 
    ? "Cancel" 
    : "NewQuery";

      const bookingData = {
            bookingStatus:finalBookingStatus,
        tripType,bookingType,
        fareType: Array.isArray(fareType) ? fareType.join(', ') : fareType,
        organization_Id: organization_Id || req.user.organizationId ,
        user_Code: userCode || req.user.id ,
        user_Name:req.user.name,
        departureDate,
        returnDate,
        segment1Date,
        segment2Date,
        segment3Date,
        adults: passengers.adults,
        children: passengers.children,
        infants: passengers.infants,
        childrenAges: passengers.childrenAge,
        mobileNumber,
        queryType,
        remarks,
        customername,
        isreissues,
        reissuesquery,
        pnrCode
      };

      const booking = await Booking.createFlight(bookingData, cityPairs);
      
      res.status(201).json({
        success: true,
        message: 'Booking created successfully',
        booking
      });
    } catch (error) {
      console.error('Create booking error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error while creating booking'
      });
    }
  },
  updateFilghtBooking: async (req, res) => {
    try {
      const { id } = req.params;
      const { tripType, fareType,bookingType, departureDate, returnDate, segment1Date, segment2Date, 
        segment3Date, passengers, mobileNumber, bookingStatus, remarks, organization_Id, userCode, 
        customername, cityPairs,pnrCode } = req.body;
    console.log(req.body.pnrCode);
    
  
      // In createFlightBooking method
      const bookingData = {
        tripType,bookingType,
        fareType: Array.isArray(fareType) ? fareType.join(', ') : fareType,
        organization_Id: organization_Id || req.user.organizationId,
        user_Code: userCode || req.user.id,
        user_Name:req.user.name,
        departureDate,
        returnDate,
        segment1Date,
        segment2Date,
        segment3Date,
        adults: passengers.adults,
        children: passengers.children,
        infants: passengers.infants,
        childrenAges: passengers.childrenAge,
        mobileNumber,
        bookingStatus,
        remarks,
        customername,
        pnrCode
      };
      console.log("booking",id,bookingData.fareType);
      const booking = await Booking.updateFlight(id, bookingData, cityPairs);
      
      res.status(200).json({
        success: true,
        message: 'Booking updated successfully',
        booking
      });
    } catch(error) {
      console.error('Update booking error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error while updating booking'
      });
    }
  },

  
  // Update Hotel Booking
    // Update Hotel Booking
    updateHotelBooking: async (req, res) => {
      try {
        const { bookingId } = req.params;
        const bookingData = req.body;
        
        // Add user and organization info if not provided
        bookingData.user_id = bookingData.userCode || req.user.id;
        bookingData.organization_Id = bookingData.organization_Id || req.user.organizationId;
        bookingData.user_Name = req.user.name;

        console.log("bk",bookingId,bookingData,bookingData.rooms);
        console.log("bk",bookingId,bookingData,bookingData.rooms);
        
        // Call updateHotelBooking with rooms[]
        const result = await Booking.updateHotelBooking(bookingId, bookingData, bookingData.rooms || []);
        
        res.status(200).json({
          success: true,
          message: 'Hotel booking updated successfully',
          bookingId: result.bookingId
        });
      } catch (error) {
        console.error('Error updating hotel booking:', error);
        res.status(500).json({ 
          success: false,
          error: 'Failed to update hotel booking' 
        });
      }
    },
  // Get all bookings for a user
  getFlightBookings: async (req, res) => {
    try {
      const userId = req.user.id;
      const bookings = await Booking.findByFlight(userId);
      
      res.status(200).json({
        success: true,
        bookings
      });
    } catch (error) {
      console.error('Get bookings error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error while fetching bookings'
      });
    }
  },
    // Get all bookings for a user
    getFlightBookingsById: async (req, res) => {
      try {
        const userId = req.user.id;
        const bookingId=req.params.id;
        console.log("bookingggggggggg",bookingId);
        const bookings = await Booking.findByIdFlight(userId,bookingId);
        
        res.status(200).json({
          success: true,
          bookings
        });
      } catch (error) {
        console.error('Get bookings error:', error);
        res.status(500).json({
          success: false,
          message: 'Server error while fetching bookings'
        });
      }
    },
getVisaBookingsById: async (req, res) => {
  try {
     const userId = req.user.id;
        const bookingId=req.params.id;
        console.log("booking",bookingId);
            const bookings = await Booking.findByIdVisa(userId,bookingId);
        
        res.status(200).json({
          success: true,
          bookings
        });
  } catch (error) {
    console.error('Get visa bookings error:', error); 
    res.status(500).json({
      success: false,   
      message: 'Server error while fetching visa bookings'
    });
  }
},
  
// 🚀 Create Hotel Booking
createHotelBooking: async (req, res) => {
  try {
    const bookingData = req.body;
   // bookingData.finalBookingStatus = (bookingData.action === "reissues") ? "Pending" : bookingStatus;
    bookingData.user_id = req.body.userCode || req.user.id;
    bookingData.organization_Id = req.body.organization_Id || req.user.organizationId;
    bookingData.user_Name = req.user.name; 
    console.log(bookingData);
    
    // Call createHotelBooking with rooms[]
    const result = await Booking.createHotelBooking(bookingData, bookingData.rooms || []);
    
    res.status(201).json({
      success: true,
      message: 'Hotel booking created successfully',
      bookingId: result.booking_id
    });
  } catch (error) {
    console.error('Error creating hotel booking:', error);
    res.status(500).json({ error: 'Failed to create hotel booking' });
  }
},
createPackageBooking: async (req, res) => {
  try {
    const bookingData = req.body;
    
    bookingData.user_id = req.body.userCode || req.user.id;
    bookingData.organization_Id = req.body.organization_Id || req.user.organizationId;
     
    console.log(bookingData);
    
    // Call createHotelBooking with rooms[]
    const result = await Booking.createHotelBooking(bookingData, bookingData.rooms || []);
    
    res.status(201).json({
      success: true,
      message: 'Hotel booking created successfully',
      bookingId: result.booking_id
    });
  } catch (error) {
    console.error('Error creating hotel booking:', error);
    res.status(500).json({ error: 'Failed to create hotel booking' });
  }
},
updatePackageBooking: async (req, res) => {
  try {
    const { bookingId } = req.params;
    const bookingData = req.body;
    
    // Add user and organization info if not provided
    bookingData.user_id = bookingData.userCode || req.user.id;
    bookingData.organization_Id = bookingData.organization_Id || req.user.organizationId;
    
    console.log("bk",bookingId,bookingData,bookingData.rooms);
    
    // Call updateHotelBooking with rooms[]
    const result = await Booking.updateHotelBooking(bookingId, bookingData, bookingData.rooms || []);
    
    res.status(200).json({
      success: true,
      message: 'Hotel booking updated successfully',
      bookingId: result.bookingId
    });
  } catch (error) {
    console.error('Error updating hotel booking:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to update hotel booking' 
    });
  }
},
  // 🚀 Get Hotel Bookings
  getHotelBookings :async (req, res) => {
    try {
      const bookings = await Booking.getHotelBookings(req.user.user_id);
      res.json(bookings);
    } catch (error) {
      console.error('Error fetching hotel bookings:', error);
      res.status(500).json({ error: 'Failed to fetch hotel bookings' });
    }
  },
  getHotelBookingsById: async (req, res) => {
     console.log("bookingId",req.params);
     
    try {
      const bookingId = req.params.id;
      const bookings = await Booking.getHotelBookingsById(bookingId);
      res.json(bookings);
    }catch (error) {
      console.error('Error fetching hotel bookings:', error);
      res.status(500).json({ error: 'Failed to fetch hotel bookings' });
    }
  },
  getPackageBookingsById: async (req, res) => {
    console.log("bookingId",req.params);
    
   try {
     const bookingId = req.params.id;
     const bookings = await Booking.getPackageBookingsById(bookingId);
     res.json(bookings);
   }catch (error) {
     console.error('Error fetching hotel bookings:', error);
     res.status(500).json({ error: 'Failed to fetch hotel bookings' });
   }
 },
  // 🌍 Travel Package Booking
  createTravelPackageBooking: async (req, res) => {
    try {
      const bookingData = {
        ...req.body,
        user_id: req.body.userCode || req.user.id,
        organization_Id: req.body.organization_Id || req.user.organizationId,
        // Convert array to comma-separated string
        selectedCountries: Array.isArray(req.body.selectedCountries) 
          ? req.body.selectedCountries.join(', ')
          : req.body.selectedCountries
      };
      console.log(bookingData);
      
      const result = await Booking.createTravelPackage(bookingData);
      res.status(201).json({
        success: true,
        message: 'Travel package booking created successfully',
       
      });
    } catch (error) {
      console.error('Error creating travel package booking:', error);
      res.status(500).json({ 
        success: false,
        error: 'Failed to create travel package booking' 
      });
    }
  },
  updateTravelPackageBooking: async (req, res) => {
    try {
      const { bookingId } = req.params;
      console.log("bookingid",bookingId);
      console.log("data ",req.body);
      
      const bookingData = {
        ...req.body,
        organization_Id: req.body.organization_Id || req.user.organizationId,
        user_id: req.body.user_id || req.user.id,
        // Convert array to string if needed
        selectedCountries: Array.isArray(req.body.selectedCountries) 
          ? req.body.selectedCountries.join(',') 
          : req.body.selectedCountries
      };
      
      const result = await Booking.updateTravelPackage(bookingId, bookingData);
      res.status(200).json({
        success: true,
        message: 'Travel package booking updated successfulllllllllly',
        data: result
      });
    } catch (error) {
      console.error('Error updating travel package booking:', error);
      res.status(500).json({ 
        success: false,
        error: 'Failed to update travel package booking' 
      });
    }
  },
  // 🌍 Get Travel Package Bookings
  getTravelPackageBookings: async (req, res) => {
    try {
      const bookings = await Booking.getTravelPackages(req.user.id);
      res.status(200).json({
        success: true,
        bookings
      });
    } catch (error) {
      console.error('Error fetching travel packages:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch travel packages'
      });
    }
  }
,
  createVisaBooking: async (req, res) => {
    try {
      const visaData = req.body;
      console.log(visaData);
      
      // Add organization_Id and userCode from user object if not provided in request
      visaData.organization_Id = visaData.organization_Id || req.user.organizationId;
      visaData.userCode = visaData.userCode || req.user.id;
      visaData.user_Name = req.user.name;
   
     //  console.log("visa",visaData.userCode);
       
      const result = await Booking.createVisaBooking(visaData);
      res.status(201).json({      success: true,message: 'Visa booking created successfully' });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Server Error', error: error.message });
    }
  },
  updateVisaBooking: async (req, res) => {
    try {
      const { bookingId } = req.params;
      const visaData = {
        ...req.body,
        organization_Id: req.body.organization_Id || req.user.organizationId,
        userCode: req.body.userCode || req.user.id,
        user_Name: req.user.name
      };
      console.log("visaData",visaData.visaStatus);

   
      
      //console.log("visa",visaData,id);
      const result = await Booking.updateVisaBooking(bookingId, visaData);
      res.status(200).json({
        success: true,
        message: 'Visa booking updated successfully',
        data: result
      });
    } catch (error) {
      console.error('Error updating visa booking:', error);
      res.status(500).json({ 
        success: false,
        error: 'Failed to update visa booking' 
      });
    }
  },
  getVisaBookings: async (req, res) => {
    try {
      const bookings = await Booking.getVisaBookings();
      res.status(200).json({ data: bookings });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Server Error', error: error.message });
    }
  },
  getAllBookings: async (req, res) => {
    try {
      const { sourceType, startDate, endDate, search,activetab ,cnfCode} = req.query;
      const { id, userType, organizationId } = req.user;
       
   console.log("activetab",activetab);
   
      // Create a params object with all the filters
      const params = {
        sourceType: sourceType || null,
        startDate: startDate || null,
        endDate: endDate || null,
        search: search || null,
        id,
        userType,
        organizationId,
        activetab,
        cnfCode
      };

      const bookings = await Booking.getAllBookings(params);
      res.status(200).json({ data: bookings,queryByUserCode:id });
    } catch (error) {
      console.error('Error fetching all bookingssssss:', error);
      res.status(500).json({ 
        message: 'Server Error', 
        error: error.message 
      });
    }
  },
  getMyBookings: async (req, res) => {
    try {
      const { sourceType, startDate, endDate, search } = req.query;
      const { id, userType, organizationId } = req.user;
      
      // Create a params object with all the filters
      const params = {
        sourceType: sourceType || null,
        startDate: startDate || null,
        endDate: endDate || null,
        search: search || null,
        id,
        userType,
        organizationId
      };

      const bookings = await Booking.getmyBookings(params);
      res.status(200).json({ data: bookings,queryByUserCode:id });
    } catch (error) {
      console.error('Error fetching all bookings:', error);
      res.status(500).json({ 
        message: 'Server Error', 
        error: error.message 
      });
    }
  },
  // Update query status
  updateQueryStatus: async (req, res) => {
    try {
      const { tableName, bookingId, queryByUserCode, queryStatus } = req.body;
      const { id } = req.user;
  
      const result = await Booking.updateQueryStatus({
        tableName,
        bookingId,
        queryByUserCode: id,
        queryStatus
      });
  
      res.status(200).json({
        success: true,
        message: 'Query status updated successfully'
      });
    } catch (error) {
      console.error('Error updating query status:', error);
  
      // Send custom message if error is due to active 'pick'
      const isCustom = error.message.includes('Already pick');
      res.status(isCustom ? 400 : 500).json({
        success: false,
        message: isCustom
          ? error.message
          : 'Server error while updating query status'
      });
    }
  },

  getInProcessQueries : async (req, res) => {
  const userCode = req.user?.id; // Assuming you're using cookie-based auth and middleware sets req.user

  console.log(userCode);
  
  try {
    const data = await Booking.fetchInProcessQueries(userCode);
    res.status(200).json({ success: true, data });
  } catch (error) {
    console.error('Controller Error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
  },

getAllBookingsAdmin: async (req, res) => {
  const { admin = 'all', type = 'all', flightFrom, flightTo ,hotelCountry,hotelCity,visaCountry, packageCountry, packageCity} = req.query;
  console.log("admin", req.query);

  try {
    const data = await Booking.getAdminBookings(admin, type, flightFrom, flightTo,hotelCountry,hotelCity,visaCountry,packageCountry,packageCity);
    res.json(data);
  } catch (err) {
    res.status(500).send(err.message);
  }
},
  // Add this method to your flight booking controller
checkCustomerByMobile: async (req, res) => {
  try {
  const { mobileNumber } = req.body;
    // if (!mobileNumber || mobileNumber.length !== 10) {
    //   return res.status(400).json({
    //     success: false,
    //     message: 'Valid mobile number is required'
    //   });
    // }
    
    // Use the same query pattern that's used in the booking creation functions
    const request = new sql.Request();
    const query = `
      SELECT TOP 1 * FROM user_Master WHERE mobileNumber = @mobileNumber
    `;
    request.input('mobileNumber', sql.VarChar, mobileNumber);
    const result = await request.query(query);
    
    if (result.recordset.length > 0) {
      return res.json({
        success: true,
        customer: result.recordset[0]
      });
    } else {
      return res.json({
        success: false,
        message: 'Customer not found'
      });
    }
  } catch (error) {
    console.error('Error checking customer:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while checking customer'
    });
  }
},

  getBookingCounts: async (req, res) => {
    try {
      const {id,userType,organizationId} = req.user;
      console.log("user",id,userType,organizationId);
      const counts = await Booking.getBookingCounts(id,userType);
      res.status(200).json({
        success: true,
        data: counts
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error retrieving booking counts',
        error: error.message
      });
    }
  }, 
  getBookingRecords:async(req, res) =>{
    try {
      const {id,userType,organizationId} = req.user;
      //console.log("user",id,userType,organizationId);
      const data = await Booking.getAllBookingDatesAndIds(id,userType);
      res.status(200).json({
        success: true,
        message: "Booking records fetched successfully",
        data,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Failed to fetch booking records",
        error: error.message,
      });
    }
  },
   createBooking2: async (req, res) => {
    try {
      const bookingData = req.body;
      console.log('Received booking data:', bookingData);
      
      // Validate required fields
      if (!bookingData.mobileNumber || !bookingData.name || !bookingData.cities) {
        return res.status(400).json({ 
          error: 'Missing required fields: mobileNumber, name, or cities' 
        });
      }

      const bookingId = await Booking.createHotelBooking2(bookingData);
      console.log('Created booking with ID:', bookingId);
  
      for (const city of bookingData.cities) {
        const cityId = await Booking.createBookingCity(bookingId, city, city.bookingType || 'Domestic');
        console.log('Created city with ID:', cityId);
  
        if (city.rooms && city.rooms.length > 0) {
          for (let i = 0; i < city.rooms.length; i++) {
            const room = city.rooms[i];
            await Booking.createBookingRoom(bookingId, cityId, room, city.bookingType || 'Domestic', i + 1);
          }
        }
      }
  
      res.status(201).json({ 
        success: true,
        message: 'Booking created successfully', 
        bookingId 
      });
    } catch (error) {
      console.error('Create Booking Error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Internal Server Error',
        message: error.message 
      });
    }
  },
  
  getBookingById2 :async (req, res) => {
    const bookingId = req.params.id;
    const result = await Booking.getBookingById2(bookingId);
  
    if (result.success) {
      res.status(200).json(result.data);
    } else {
      res.status(500).json({ error: "Failed to fetch", details: result.error });
    }
  },
  
   updateBooking2: async (req, res) => {
    const bookingId = req.params.id;
    const updatedData = req.body;
  
    const result = await Booking.updateHotelBooking2(bookingId, updatedData);
    if (result.success) {
      res.status(200).json({ message: "Booking updated successfully" });
    } else {
      res.status(500).json({ error: "Update failed", details: result.error });
    }
  },
};

module.exports = bookingController;