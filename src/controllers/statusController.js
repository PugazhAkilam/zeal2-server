//eact js\live\zeal\server\src\controllers\statusController.js
const Status = require('../models/Status');
const { sql } = require('../config/database');

const formatUTC = (date) => {
  if (!date) return null;
  return new Date(date).toUTCString();
};
const statusController = {
  getAllStatuses: async (req, res) => {
    try {
      const statuses = await Status.getAllStatuses();
      res.status(200).json({ success: true, data: statuses });
    } catch (error) {
      console.error('Error fetching statuses:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch statuses' });
    }
  },

  getStatusesByBookingType: async (req, res) => {
    try {
      const { bookingTypeId } = req.params;
       console.log("id",bookingTypeId);
       
      const statuses = await Status.getStatusesByBookingType(bookingTypeId);
      res.status(200).json({ success: true, data: statuses });
    } catch (error) {
      console.error('Error fetching statuses by booking type:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch statuses by booking type' });
    }
  },
  // New controller method to get unique booking statuses
  getUniqueBookingStatuses: async (req, res) => {
    try {
      const statuses = await Status.getUniqueBookingStatuses();
      res.status(200).json({ success: true, data: statuses });
    } catch (error) {
      console.error('Error fetching unique booking statuses:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch unique booking statuses' });
    }
  },
  // Add this new controller method
getUniqueBookingStatusesByType: async (req, res) => {
  try {
    const { bookingType } = req.params;
    const statuses = await Status.getUniqueBookingStatusesByType(bookingType);
    res.status(200).json({ success: true, data: statuses });
  } catch (error) {
    console.error(`Error fetching unique booking statuses for ${req.params.bookingType}:`, error);
    res.status(500).json({ success: false, message: 'Failed to fetch unique booking statuses' });
  }
},
  // New controller method to get bookings by type and user
  getBookingsByTypeAndUser: async (req, res) => {
    try {
      const { bookingType } = req.params;
      const userId = req.user.id; // Get user ID from authenticated user
        console.log(bookingType,userId,"dsf" );
        
      const bookings = await Status.getBookingsByTypeAndUser(bookingType, userId);
      res.status(200).json({ success: true, data: bookings });
    } catch (error) {
      console.error('Error fetching bookings by type and user:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch bookings' });
    }
  },
  getFlightBookingCities: async (req, res) => {
    try {
      const flightBookingId = req.params.bookingId;
      console.log("flightBookingId",flightBookingId);
      
      const cities = await Status.getFlightBookingCities(flightBookingId);
  
      res.json(cities);
    } catch (error) {
      console.error('Error fetching FlightBookingCities:', error);
      res.status(500).json({ error: 'Failed to fetch FlightBookingCities' });
    }
  },
  getHotelBookingRooms: async (req, res) => {
    try {
      const bookingId = req.params.bookingId;
      console.log("bookingId", bookingId);
     
      // Fetch cities
      const citiesResult = await sql.query`
        SELECT * FROM HotelBooking_Cities WHERE booking_id = ${bookingId} and isActive=1
      `;

      const cities = citiesResult.recordset;

      // Fetch rooms
      const roomsResult = await sql.query`
        SELECT * FROM HotelBookingRooms WHERE HotelBookingId = ${bookingId} and isActive=1
      `;

      const rooms = roomsResult.recordset;
      console.log('Rooms:', rooms);
      console.log('Cities:', cities);
      
      // Group rooms under cities
      const cityWithRooms = cities.map(city => ({
        ...city,
        rooms: rooms.filter(room => room.cityId == city.city_id)
      }));
      console.log('City with Rooms:', cityWithRooms);
      
      res.json(cityWithRooms);
    } catch (error) {
      console.error('Error fetching HotelBookingRooms:', error);
      res.status(500).json({ error: 'Failed to fetch HotelBookingRooms' });
    }
  },//insert new status
  getPackageBookingRooms: async (req, res) => {
    try {
      const hotelBookingId = req.params.bookingId;
     console.log("body",req.body);
     
      const request = new sql.Request();
      const query = `
        SELECT 
          Id AS RoomId,
          HotelBookingId,
          RoomNumber,
          Adults,
          CWB,
          CNB,
          Infants
        FROM PackagebookingRooms
        WHERE HotelBookingId = @HotelBookingId
        ORDER BY RoomNumber;
      `;
  
      request.input('HotelBookingId', sql.Int, hotelBookingId);
  
      const result = await request.query(query);
      res.json(result.recordset);
    } catch (error) {
      console.error('Error fetching HotelBookingRooms:', error);
      res.status(500).json({ error: 'Failed to fetch HotelBookingRooms' });
    }
  },
 
  insertStatus: async(req,res)=>{
    try{
      const {statusName,bookingTypeId}= req.body;
      console.log("New status inserted")
      console.log("statusName : ",statusName);
      console.log("bookingTypeId : ",bookingTypeId);
      if(!statusName || !bookingTypeId) {
        return res.status(400).json({ success: false, message: 'Status name and booking type ID are required' });
      }
      const newStatus = await Status.insertStatus(statusName, bookingTypeId);
      res.status(201).json({ success: true, data: newStatus });
    }catch(error){
      console.error('Error inserting new status:', error);
      res.status(500).json({ success: false, message: 'Failed to insert new status' });
    }
  },


  //edit status
  editStatus : async(req,res)=>{
    try{
      const{statusName}= req.body;
      const { id } = req.params;
      console.log("Status edited")
      console.log("statusName : ",statusName);
    
      if(!statusName) {
        return res.status(400).json({ success: false, message: 'Status name is required' });
      }
      if (!id) {
        return res.status(400).json({ success: false, message: 'Status ID is required' });
      }
      const updatedStatus = await Status.editStatus(id, statusName);
      res.status(200).json({ success: true, data: updatedStatus });
    } catch (error) {
      console.error('Error editing status:', error);
      res.status(500).json({ success: false, message: 'Failed to edit status' });

    }
  },


  //delete status
  deleteStatus : async (req,res)=>{
    try{
     
      const { id } = req.params;
      console.log("Status deleted")
      if (!id) {
        return res.status(400).json({ success: false, message: 'Status ID is required' });
      }
      const deletedStatus = await Status.deleteStatus(id);
      if (deletedStatus) {
        res.status(200).json({ success: true, message: 'Status deleted successfully' });
      } else {
        res.status(404).json({ success: false, message: 'Status not found' });
      }
    }catch(error){
      console.error('Error deleting status:', error);
      res.status(500).json({ success: false, message: 'Failed to delete status' });
    }
  },


  //insert new location
  insertLocation: async (req,res)=>{
    try{
      const {category,tripType,city,country} = req.body;
      
      const TypeId = {
        "Hotel": "2", 
        "Travel": "3", 
        "Visa": "4" 
      };
      const bookingTypeId = TypeId[category];
      console.log("New location inserted")
      console.log("category : ",category);
      console.log("tripType : ",tripType);
      console.log("city : ",city);
      console.log("country : ",country);
      console.log("bookingTypeId : ",bookingTypeId);
      const newLocation = await Status.insertLocation(category, tripType, city, country, bookingTypeId);
      if (newLocation) {
        res.status(201).json({ success: true, data: newLocation });
      } else {
        res.status(400).json({ success: false, message: 'Failed to insert new location' });
      } 
    }catch(error){
      console.error('Error inserting new location:', error);
      res.status(500).json({ success: false, message: 'Failed to insert new location' });
    }
  },


  //get locations by bookingType Id
  getLocationsByBookingType : async (req,res)=>{
    try{
      const {category,tripType} = req.query;
      
      if(!category)
      {
        return res.status(400).json({ success: false, message: 'Booking Type  is required' });
      }
      const TypeId = {
        "Hotel": "2", 
        "Travel": "3", 
        "Visa": "4" 
      };
      const bookingTypeId = TypeId[category];

      const AllLocations = await Status.getLocationsByBookingType(bookingTypeId,category,tripType);

      if(AllLocations){
        res.status(201).json({success: true,data: AllLocations});
      } else{
        res.status(400).json({success: false,message: 'Failed to get locations'});
      }
    }catch(error){
      console.error('Error fetching location:',error);
      res.status(500).json({success: false,message: 'Failed to get locations'});
    }
  },

  //edit locations
  updateLocations : async (req,res) =>{
    try{
      const {id} = req.params;
      const{category,tripType,city,country} = req.body;
      if(!id){
        return res.status(400).json({success: false,message: 'Id required to edit a location'});
      }
      const updatedLocation = await Status.updateLocations(id,category,tripType,city,country);
      console.log('Location updated successfully')
      if(updatedLocation){
        res.status(201).json({success:true, data: updatedLocation});
      }else{
        res.status(400).json({success:false, message: 'Failed to update location'});
      }
    }catch(error){
      console.error('Error updating locations:',error);
      res.status(500).json({success: false,message: 'Failed to update location'});
    }
  },

  //delete location
  deleteLocation: async(req,res)=>{
    try{
      const {id} = req.params;
      if(!id){
        return res.status(400).json({success: false,message: 'Id required to delete a location'});
      }
      const deletedLocation =  await Status.deleteLocation(id);
      if(deletedLocation){
        res.status(201).json({success:true,data:deletedLocation})
      }else{
        res.status(400).json({success:false,message:'Failed to delete location'})
      }
    }catch(error){
      console.error('Error deleting location:',error)
      res.status(500).json({success:false,message:'Failed to delete location'})
    }
  },

  //add region
 // controller
addRegion: async (req, res) => {
  try {
    const { region, bookingType, code } = req.body;
    console.log('New Region :', region, code);

    if (!region) {
      return res.status(400).json({ success: false, message: 'Region is required' });
    }

    const newRegion = await Status.addRegion(region, bookingType, code);

    if (newRegion) {
      return res.status(201).json({ success: true, data: newRegion });
    } else {
      return res.status(400).json({ success: false, message: 'Failed to insert new region' });
    }
  } catch (error) {
    console.error('Error inserting region:', error);

    // if custom error with statusCode → use it
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    // fallback for unexpected errors
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}
,

  //get all regions
  getAllRegions : async (req,res)=>{
    try{
      const { bookingType } = req.query; // Get bookingType from query parameters
      const allRegions = await Status.getAllRegions(bookingType);
      if(allRegions){
        res.status(201).json({success:true,data:allRegions})
      }else{
        res.status(400).json({success:false,message:'Failed to fetch regions'})
      }
    }catch(error){
      console.error('Error fetching regions:',error);
      res.status(500).json({success:false,message:'Failed to fetch regions'})
    }
  },

  //edit region by id
  updateRegion : async (req,res)=>{
    try{
      const {id} = req.params;
      const {region,code} = req.body;
      if(!id){
        return res.status(400).json({success:false,message:'Id is required to edit a region'})
      }
      const updatedRegion = await Status.updateRegion(id,region,code)
      if(updatedRegion){
        res.status(201).json({success:true,data:updatedRegion})
      }else{
        res.status(400).json({success:false,message:'Failed to update region'})
      }
    }catch(error){
       // if custom error with statusCode → use it
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }
      console.error('Error updating region:',error)
      res.status(500).json({success:false,message:'Failed to update region'})
    }
  },

  //delete region by id
  deleteRegion: async (req,res)=>{
    try{
      const {id}= req.params;
      if(!id){
        return res.status(400).json({success:false,message:'Id is required to delete a region'})
      }
      const deletedRegion =  await Status.deleteRegion(id);
      if(deletedRegion){
        res.status(201).json({success:true,data:deletedRegion})
      }else{
        res.status(400).json({success:false,message:'Failed to delete a region'})
      }
    }catch(error){
      console.error('Error deleting region:',error)
      res.status(500).json({success:false,message:'Failed to delete a region'})
    }
  },
  // Track query status
  trackQueryStatus: async (req, res) => {
    try {
      const { bookingId, bookingType } = req.query;
      
      if (!bookingId || !bookingType) {
        return res.status(400).json({ success: false, message: 'Booking ID and type are required' });
      }
      
      // Create a new SQL request
     // const { sql } = require('../config/database');
      const request = new sql.Request();
      
      // Query to get data from Query_Track table
      const query = `
        SELECT * FROM Query_Track 
        WHERE orderid = @bookingId AND bookingType = @bookingType
        --ORDER BY create_Time DESC
      `;
      
      request.input('bookingId', sql.Int, bookingId);
      request.input('bookingType', sql.NVarChar, bookingType);
      
      const result = await request.query(query);
      
      res.status(200).json({
        success: true,
        data: result.recordset
      });
    } catch (error) {
      console.error('Error fetching query tracking data:', error);
      res.status(500).json({
        success: false,
        message: 'Server error while fetching query tracking data'
      });
    }
  },
  // getTrackingData: async (req, res) => {
  //   try {
  //     const request = new sql.Request();
  
  //     const result = await request.query(`
  //       SELECT 
  //           qt.id, 
  //           qt.usercode, 
  //           qt.mobileNumber, 
  //           qt.customer_name, 
  //           qt.orderid, 
  //           qt.bookingType, 
  //           qt.querStatus, 
  //           qt.create_Time, 
  //           qt.update_Time,
  //           um.user_Name AS updateByName
  //       FROM Query_Track qt
  //       LEFT JOIN user_Master um 
  //           ON qt.usercode = um.user_Code
  //       ORDER BY qt.bookingType ASC, qt.orderid DESC, qt.create_Time ASC;
  //     `);
  
  //     const rows = result.recordset;
  
  //     const grouped = { flight: [], hotel: [], package: [], visa: [] };
  
  //     function mapStatus(status) {
  //       switch (status.toUpperCase()) {
  //         case "Pending": return "pending";
  //         case "IN PROGRESS": return "inProgress";
  //         case "ON HOLD": return "onHold";
  //         case "Quote Given": return "quoteGiven";
  //         case "COMPLETED": return "completed";
  //         default: return null;
  //       }
  //     }
  
  //     const tempStore = {};
  
  //     rows.forEach(row => {
  //       const key = `${row.bookingType}_${row.orderid}`;
  //       if (!tempStore[key]) {
  //         tempStore[key] = {
  //           id: row.orderid,
  //           name: row.customer_name,   // from query
  //           mobile: row.mobileNumber,
  //           email: null,
  //           pending: null,
  //           inProgress: null,
  //           onHold: null,
  //           quoteGiven: null,
  //           completed: null
  //         };
  //       }
  
  //       const statusKey = mapStatus(row.querStatus);
  //       if (statusKey) {
  //         tempStore[key][statusKey] = {
  //           updateBy: row.updateByName,   // ✅ from user_Master join
  //           time: new Date(row.update_Time).toUTCString()

  //         };
  //       }
  //     });
  
  //     Object.values(tempStore).forEach(item => {
  //       const type = rows.find(r => r.orderid === item.id).bookingType.toLowerCase();
  //       if (grouped[type]) grouped[type].push(item);
  //     });
  
  //     res.json(grouped);
  
  //   } catch (err) {
  //     console.error("SQL error", err);
  //     res.status(500).send("Server error");
  //   }
  // }
  // Helper to format UTC time


  // getTrackingData :async (req, res) => {
  //   try {
  //     const request = new sql.Request();
  
  //     const query = `
  //       SELECT 
  //           qt.id, 
  //           qt.usercode, 
  //           qt.mobileNumber, 
  //           qt.customer_name, 
  //           qt.orderid, 
  //           qt.bookingType, 
  //           qt.querStatus, 
  //           qt.create_Time, 
  //           qt.update_Time,
  //           um.user_Name AS updateByName
  //       FROM Query_Track qt
  //       LEFT JOIN user_Master um 
  //           ON qt.usercode = um.user_Code
  //       ORDER BY qt.bookingType ASC, qt.orderid DESC, qt.create_Time DESC;
  //     `;
  
  //     const result = await request.query(query);
  //     const rows = result.recordset;
  
  //     // Helper to normalize bookingType
  //     const normalizeBookingType = (type) => {
  //       if (!type) return null;
  //       const t = type.toLowerCase();
  //       if (t.startsWith("flight")) return "Flight";
  //       if (t.startsWith("hotel")) return "Hotel";
  //       if (t.startsWith("package")) return "Package";
  //       if (t.startsWith("visa")) return "Visa";
  //       return null;
  //     };
  
  //     // Helper to format UTC
  //     const formatUTC = (date) => {
  //       return date ? new Date(date).toISOString() : null;
  //     };
  
  //     // Initialize datasets for each type
  //     const dataSets = {
  //       Flight: [],
  //       Hotel: [],
  //       Package: [],
  //       Visa: [],
  //     };
  
  //     // Temporary store to merge multiple statuses per orderid
  //     const tempStore = {};
  
  //     rows.forEach((row) => {
  //       const datasetKey = normalizeBookingType(row.bookingType);
  //       if (!datasetKey) return;
  
  //       const key = `${datasetKey}_${row.orderid}`;
  //       if (!tempStore[key]) {
  //         tempStore[key] = {
  //           orderid: row.orderid,
  //           name: row.customer_name,
  //           mobile: row.mobileNumber,
  //           email: row.email || null,
  //           pending: null,
  //           inProgress: null,
  //           onHold: null,
  //           quoteGiven: null,
  //           completed: null,
  //         };
  //       }
  
  //       switch (row.querStatus?.toLowerCase()) {
  //         case "pending":
  //           tempStore[key].pending = { updateBy: row.updateByName, time: formatUTC(row.update_Time) };
  //           break;
  //         case "confirmed":
  //           tempStore[key].completed = { updateBy: row.updateByName, time: formatUTC(row.update_Time) };
  //           break;
  //         case "in progress":
  //         case "inprogress":
  //           tempStore[key].inProgress = { updateBy: row.updateByName, time: formatUTC(row.update_Time) };
  //           break;
  //         case "on hold":
  //         case "onhold":
  //           tempStore[key].onHold = { updateBy: row.updateByName, time: formatUTC(row.update_Time) };
  //           break;
  //         case "quote given":
  //         case "quotegiven":
  //           tempStore[key].quoteGiven = { updateBy: row.updateByName, time: formatUTC(row.update_Time) };
  //           break;
  //         case "completed":
  //         case "APPROVED":  
  //           tempStore[key].completed = { updateBy: row.updateByName, time: formatUTC(row.update_Time) };
  //           break;
  //       }
  //     });
  
  //     // Push merged results into datasets
  //     Object.entries(tempStore).forEach(([key, item]) => {
  //       const [datasetKey] = key.split("_");
  //       if (dataSets[datasetKey]) {
  //         dataSets[datasetKey].push(item);
  //       }
  //     });
  
  //     res.json(dataSets);
  //   } catch (err) {
  //     console.error("SQL error:", err);
  //     res.status(500).send("Server error");
  //   }
  // },
  // getTrackingData :async (req, res) => {
  //   try {
  //     const request = new sql.Request();
  
  //     const query = `
  //       SELECT 
  //           qt.id, 
  //           qt.usercode, 
  //           qt.mobileNumber, 
  //           qt.customer_name, 
  //           qt.orderid, 
  //           qt.bookingType, 
  //           qt.querStatus, 
  //           qt.create_Time, 
  //           qt.update_Time,
  //           um.user_Name AS updateByName
  //       FROM Query_Track qt
  //       LEFT JOIN user_Master um 
  //           ON qt.usercode = um.user_Code
  //       ORDER BY qt.bookingType ASC, qt.orderid DESC, qt.create_Time DESC;
  //     `;
  
  //     const result = await request.query(query);
  //     const rows = result.recordset;
  
  //     // Helper to normalize bookingType
  //     const normalizeBookingType = (type) => {
  //       if (!type) return null;
  //       const t = type.toLowerCase();
  //       if (t.startsWith("flight")) return "Flight";
  //       if (t.startsWith("hotel")) return "Hotel";
  //       if (t.startsWith("package")) return "Package";
  //       if (t.startsWith("visa")) return "Visa";
  //       return null;
  //     };
  
  //     // Helper to format UTC
  //     const formatUTC = (date) => {
  //       return date ? new Date(date).toISOString() : null;
  //     };
  
  //     // Initialize datasets for each type
  //     const dataSets = {
  //       Flight: [],
  //       Hotel: [],
  //       Package: [],
  //       Visa: [],
  //     };
  
  //     // Temporary store to merge multiple statuses per orderid
  //     const tempStore = {};
  
  //     rows.forEach((row) => {
  //       const datasetKey = normalizeBookingType(row.bookingType);
  //       if (!datasetKey) return;
  
  //       const key = `${datasetKey}_${row.orderid}`;
  //       if (!tempStore[key]) {
  //         tempStore[key] = {
  //           orderid: row.orderid,
  //           name: row.customer_name,
  //           mobile: row.mobileNumber,
  //           email: row.email || null,
  //           pending: null,
  //           inProgress: null,
  //           onHold: null,
  //           quoteGiven: null,
  //           completed: null,
  //         };
  //       }
  
  //       switch (row.querStatus?.toLowerCase()) {
  //         case "pending":
  //           tempStore[key].pending = { updateBy: row.updateByName, time: formatUTC(row.update_Time) };
  //           break;
  //         case "confirmed":
  //           tempStore[key].completed = { updateBy: row.updateByName, time: formatUTC(row.update_Time) };
  //           break;
  //         case "in progress":
  //         case "inprogress":
  //           tempStore[key].inProgress = { updateBy: row.updateByName, time: formatUTC(row.update_Time) };
  //           break;
  //         case "on hold":
  //         case "onhold":
  //           tempStore[key].onHold = { updateBy: row.updateByName, time: formatUTC(row.update_Time) };
  //           break;
  //         case "quote given":
  //         case "quotegiven":
  //           tempStore[key].quoteGiven = { updateBy: row.updateByName, time: formatUTC(row.update_Time) };
  //           break;
  //         case "completed":
  //         case "APPROVED":  
  //           tempStore[key].completed = { updateBy: row.updateByName, time: formatUTC(row.update_Time) };
  //           break;
  //       }
  //     });
  
  //     // Push merged results into datasets
  //     Object.entries(tempStore).forEach(([key, item]) => {
  //       const [datasetKey] = key.split("_");
  //       if (dataSets[datasetKey]) {
  //         dataSets[datasetKey].push(item);
  //       }
  //     });
  
  //     res.json(dataSets);
  //   } catch (err) {
  //     console.error("SQL error:", err);
  //     res.status(500).send("Server error");
  //   }
  // },
  getTrackingData :async (req, res) => {
    try {
      const request = new sql.Request();
  
      const query = `
     SELECT 
    qt.id, 
    qt.usercode, 
    qt.orderid, 
    qt.bookingType, 
    qt.querStatus, 
    qt.create_Time, 
    qt.update_Time,
    um.user_Name AS updateByName,

    CASE 
        WHEN qt.bookingType LIKE 'Flight%' 
            THEN fb.customername
        WHEN qt.bookingType LIKE 'Hotel%' 
            THEN hb.customername
        WHEN qt.bookingType LIKE 'Package%' 
            THEN hb.customername
        WHEN qt.bookingType LIKE 'Visa%' 
            THEN vb.customername
        ELSE NULL
    END AS customer_name,

    CASE 
        WHEN qt.bookingType LIKE 'Flight%' 
            THEN fb.mobileNumber
        WHEN qt.bookingType LIKE 'Hotel%' 
            THEN hb.mobileNumber
        WHEN qt.bookingType LIKE 'Package%' 
            THEN hb.mobileNumber
        WHEN qt.bookingType LIKE 'Visa%' 
            THEN vb.mobile_number
        ELSE NULL
    END AS mobileNumber

FROM Query_Track qt
LEFT JOIN user_Master um 
    ON qt.usercode = um.user_Code
LEFT JOIN FlightBookings fb 
    ON qt.orderid = fb.id
LEFT JOIN HotelBookings hb 
    ON qt.orderid = hb.BookingId
LEFT JOIN VisaProcess vb 
    ON qt.orderid = vb.visa_id
ORDER BY qt.bookingType ASC, qt.orderid DESC, qt.create_Time DESC;

      `;
  
      const result = await request.query(query);
      const rows = result.recordset;
  
      // Helper to normalize bookingType
      const normalizeBookingType = (type) => {
        if (!type) return null;
        const t = type.toLowerCase();
        if (t.startsWith("flight")) return "Flight";
        if (t.startsWith("hotel")) return "Hotel";
        if (t.startsWith("package")) return "Package";
        if (t.startsWith("visa")) return "Visa";
        return null;
      };
  
      // Helper to format UTC
      const formatUTC = (date) => {
        return date ? new Date(date).toISOString() : null;
      };
  
      // Initialize datasets for each type
      const dataSets = {
        Flight: [],
        Hotel: [],
        Package: [],
        Visa: [],
      };
  
      // Temporary store to merge multiple statuses per orderid
      const tempStore = {};
  
      rows.forEach((row) => {
        const datasetKey = normalizeBookingType(row.bookingType);
        if (!datasetKey) return;
  
        const key = `${datasetKey}_${row.orderid}`;
        if (!tempStore[key]) {
          tempStore[key] = {
            orderid: row.orderid,
            name: row.customer_name,
            mobile: row.mobileNumber,
            email: row.email || null,
            pending: null,
            inProgress: null,
            onHold: null,
            quoteGiven: null,
            completed: null,
          };
        }
  
        switch (row.querStatus?.toLowerCase()) {
          case "pending":
            tempStore[key].pending = { updateBy: row.updateByName, time: formatUTC(row.update_Time) };
            break;
          case "confirmed":
            tempStore[key].completed = { updateBy: row.updateByName, time: formatUTC(row.update_Time) };
            break;
          case "in progress":
          case "inprogress":
            tempStore[key].inProgress = { updateBy: row.updateByName, time: formatUTC(row.update_Time) };
            break;
          case "on hold":
          case "onhold":
            tempStore[key].onHold = { updateBy: row.updateByName, time: formatUTC(row.update_Time) };
            break;
          case "quote given":
          case "quotegiven":
            tempStore[key].quoteGiven = { updateBy: row.updateByName, time: formatUTC(row.update_Time) };
            break;
          case "completed":
          case "APPROVED":  
            tempStore[key].completed = { updateBy: row.updateByName, time: formatUTC(row.update_Time) };
            break;
        }
      });
  
      // Push merged results into datasets
      Object.entries(tempStore).forEach(([key, item]) => {
        const [datasetKey] = key.split("_");
        if (dataSets[datasetKey]) {
          dataSets[datasetKey].push(item);
        }
      });
  
      res.json(dataSets);
    } catch (err) {
      console.error("SQL error:", err);
      res.status(500).send("Server error");
    }
  },
};

module.exports = statusController;