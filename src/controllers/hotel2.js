const { sql } = require('../config/database');
const  Booking =require("../models/Booking")
const User= require("../models/User");


const createHotelBooking = async (req, res) => {
  try {
    const {
      mobileNumber,
      name,
      bookingPackageType,
      cities,
      budgetRange,
      mealPlan,
      bookingStatus,
      remarks,
      isreissues,
      reissuesquery,
      pnrCode,
      action
    } = req.body;
   console.log("user",req.user);
    console.log("bookingPackageType",bookingPackageType);
     const finalBookingStatus = (action === "reissue" || action === "cancel")
  ? "Pending"
  : bookingStatus;

    const queryType = action === "reissue" 
  ? "Reissue" 
  : action === "cancel" 
    ? "Cancel" 
    : "NewQuery";

    // const user_Code= "USR001" ;
     const user_Code=req.user.id;
      const user_Name=req.user.name;
    console.log('Creating hotel booking with data:', req.body);
     const checkUserRequest = new sql.Request();
      const userCheckQuery = `
        SELECT TOP 1 * FROM user_Master WHERE mobileNumber = @mobileNumber
      `;
      checkUserRequest.input('mobileNumber', sql.VarChar, mobileNumber);
      const userCheckResult = await checkUserRequest.query(userCheckQuery);
  
      // If mobileNumber doesn't exist in user_Master, insert new user
      if (userCheckResult.recordset.length === 0) {
        const insertUserRequest = new sql.Request();
         const userid=await User.generateUserCode()
        await insertUserRequest.query(`
          INSERT INTO user_Master (
            user_Name, user_Code, user_Email, organization_Id,userType_Id,
            mobileNumber, active_Flag, Created_On
          ) VALUES (
            '${name}', '${userid}', '', '101',4,
            '${mobileNumber}', 1, GETDATE()
          )
        `);
      }

if (reissuesquery) {
  const updateRequest = new sql.Request();
  updateRequest.input('bookingId', sql.Int, reissuesquery);
  await updateRequest.query(`
    UPDATE HotelBookings
   SET QueryType = 'OldQuery'
    WHERE BookingId = @bookingId
  `);
}

    const request = new sql.Request();
   
    // Insert into HotelBookings
    request.input('BookingType', sql.VarChar, bookingPackageType);
    request.input('BudgetRange', sql.VarChar, budgetRange);
    request.input('MealPlan', sql.VarChar, mealPlan);
    request.input('BookingStatus', sql.VarChar, finalBookingStatus);
    request.input('Remarks', sql.VarChar, remarks);
    request.input('CreatedOn', sql.DateTime, new Date());
    request.input('UpdatedAt', sql.DateTime, new Date());
    request.input('CustomerName', sql.VarChar, name);
    request.input('mobileNumber', sql.VarChar, mobileNumber);
    request.input('bookingname', sql.VarChar, name);
    request.input('organizationId', sql.Int,101);
    request.input('user_Code', sql.VarChar, user_Code);
    request.input('isreissues', sql.Bit,isreissues);
    request.input('reissuesquery', sql.Int,reissuesquery);
    request.input('isActive', sql.Bit, 1);
    request.input('queryType', sql.VarChar, queryType);
    request.input('pnrCode', sql.VarChar, pnrCode);

    const bookingInsertQuery = `
      INSERT INTO HotelBookings (
        BookingType, BudgetRange, MealPlan, BookingStatus,
        Remarks, CreatedOn,UpdatedAt, CustomerName,
        mobileNumber, bookingname,organizationId,userCode,queryByUserCode, isActive,is_reissues,reissues,cnfCode,QueryType
      )
      OUTPUT INSERTED.BookingId
      VALUES (
        @BookingType, @BudgetRange, @MealPlan, @BookingStatus,
        @Remarks, GETDATE(), GETDATE(), @CustomerName,
        @mobileNumber, @bookingname, @organizationId,@user_Code,@user_Code,@isActive,@isreissues,@reissuesquery,@pnrCode,@queryType
      )
    `;

    const result = await request.query(bookingInsertQuery);
    const bookingId = result.recordset[0].BookingId;

       const QuerData = {
        user_Code: user_Code,
        user_Name: user_Name,
        bookingType:bookingPackageType,
    mobileNumber:mobileNumber,
       customer_name:name,
      
        orderId:bookingId,
        queryStatus:finalBookingStatus,
       }
      await Booking.createQueryTrack(QuerData); 

    // Loop through each city
    for (const city of cities) {
      const {
        bookingType,
        country,
        city: cityName,
        travelFrom,
        travelTo,
        rooms,
      } = city;

      const cityRequest = new sql.Request();
      cityRequest.input('booking_id', sql.Int, bookingId);
      cityRequest.input('booking_type', sql.VarChar, bookingType);
      cityRequest.input('country', sql.VarChar, country);
      cityRequest.input('city', sql.VarChar, cityName);
      cityRequest.input('TravelFrom', sql.Date, travelFrom);
      cityRequest.input('TravelTo', sql.Date, travelTo);

      const cityInsertQuery = `
        INSERT INTO HotelBooking_Cities (
          booking_id, booking_type, country, city, TravelFrom, TravelTo
        )
        OUTPUT INSERTED.city_id
        VALUES (
          @booking_id, @booking_type, @country, @city, @TravelFrom, @TravelTo
        )
      `;

      const cityResult = await cityRequest.query(cityInsertQuery);
      const cityId = cityResult.recordset[0].city_id;

      // Loop through rooms and insert into HotelBookingRooms
  let roomCounter = 1; // initialize for each city
          console.log('City ID:', cityId, 'Rooms:', rooms);
          
for (const room of rooms) {
  const {
    adults,
    cwb,
    cnb,
    infants
  } = room;

  const roomRequest = new sql.Request();
  roomRequest.input('HotelBookingId', sql.Int, bookingId);
  roomRequest.input('RoomNumber', sql.VarChar, roomCounter.toString()); // Set dynamically
  roomRequest.input('Adults', sql.Int, adults || 0);
  roomRequest.input('CWB', sql.Int, cwb || 0);
  roomRequest.input('CNB', sql.Int, cnb || 0);
  roomRequest.input('Infants', sql.Int, infants || 0);
  roomRequest.input('bookingType', sql.VarChar, bookingType);
  roomRequest.input('cityId', sql.Int, cityId);

  const roomInsertQuery = `
    INSERT INTO HotelBookingRooms (
      HotelBookingId, RoomNumber, Adults, CWB, CNB, Infants, bookingType, cityId
    ) VALUES (
      @HotelBookingId, @RoomNumber, @Adults, @CWB, @CNB, @Infants, @bookingType, @cityId
    )
  `;

  await roomRequest.query(roomInsertQuery);
  roomCounter++; // Increment for next room
}


    }

    res.status(200).json({ message: 'Booking saved successfully', bookingId });
  } catch (error) {
    console.error('❌ Error in createHotelBooking:', error);
    res.status(500).json({ message: 'Error saving booking', error: error.message });
  }
};
const updateHotelBooking = async (req, res) => {
  try {
    const {
      bookingId,
      mobileNumber,
      name,
      bookingPackageType,
      cities = [],
      budgetRange,
      mealPlan,
      bookingStatus,
      remarks,
      pnrCode

    } = req.body;
  //console.log("user",req.body.pnrCode);
      //const user_Code=req.user.id;
      const user_Name=req.user.name;
    if (!bookingId) {
      return res.status(400).json({ message: "BookingId is required for update." });
    }
   const user_Code=req.user.id;
    //const user_Code = "USR001"; // Or get from req.user

    const request = new sql.Request();
    request.input('BookingId', sql.Int, bookingId);
    request.input('BookingType', sql.VarChar, bookingPackageType);
    request.input('BudgetRange', sql.VarChar, budgetRange);
    request.input('MealPlan', sql.VarChar, mealPlan);
    request.input('BookingStatus', sql.VarChar, bookingStatus);
    request.input('Remarks', sql.VarChar, remarks);
    request.input('UpdatedAt', sql.DateTime, new Date());
    request.input('CustomerName', sql.VarChar, name);
    request.input('mobileNumber', sql.VarChar, mobileNumber);
    request.input('bookingname', sql.VarChar, name);
    request.input('organizationId', sql.Int, 101);
    request.input('user_Code', sql.VarChar, user_Code);
    request.input('pnrCode', sql.VarChar, pnrCode);

    const updateQuery = `
      UPDATE HotelBookings
      SET
        BookingType = @BookingType,
        BudgetRange = @BudgetRange,
        MealPlan = @MealPlan,
        BookingStatus = @BookingStatus,
        Remarks = @Remarks,
        UpdatedAt =  GETDATE(),
        CustomerName = @CustomerName,
        mobileNumber = @mobileNumber,
        bookingname = @bookingname,
        organizationId = @organizationId,
        queryByUserCode = @user_Code,
        cnfCode = @pnrCode
      WHERE BookingId = @BookingId
    `;

    await request.query(updateQuery);
   const QuerData = {
        user_Code: user_Code,
        user_Name: user_Name,
        bookingType:bookingPackageType,
      mobileNumber:mobileNumber,
        customer_name:name,
        orderId:bookingId,
        queryStatus: bookingStatus,
       }

        await Booking.createQueryTrack(QuerData); 
    // Delete existing cities and rooms
    const deleteRooms = new sql.Request();
    deleteRooms.input('BookingId', sql.Int, bookingId);
   await deleteRooms.query(`
  UPDATE HotelBookingRooms 
  SET isActive = 0 
  WHERE HotelBookingId = @BookingId
`);


    const deleteCities = new sql.Request();
    deleteCities.input('BookingId', sql.Int, bookingId);
await deleteCities.query(`
  UPDATE HotelBooking_Cities
  SET isActive = 0
  WHERE booking_id = @BookingId
`);


    // Re-insert updated cities and rooms
    for (const city of cities) {
      const {
        bookingType,
        country,
        city: cityName,
        travelFrom,
        travelTo,
        rooms = [],
      } = city;

      const cityRequest = new sql.Request();
      cityRequest.input('booking_id', sql.Int, bookingId);
      cityRequest.input('booking_type', sql.VarChar, bookingType);
      cityRequest.input('country', sql.VarChar, country);
      cityRequest.input('city', sql.VarChar, cityName);
      cityRequest.input('TravelFrom', sql.Date, travelFrom);
      cityRequest.input('TravelTo', sql.Date, travelTo);

      const cityInsertQuery = `
        INSERT INTO HotelBooking_Cities (
          booking_id, booking_type, country, city, TravelFrom, TravelTo
        )
        OUTPUT INSERTED.city_id
        VALUES (
          @booking_id, @booking_type, @country, @city, @TravelFrom, @TravelTo
        )
      `;

      const cityResult = await cityRequest.query(cityInsertQuery);
      const cityId = cityResult.recordset[0].city_id;

      let roomCounter = 1;
      for (const room of rooms) {
        const {
          adults = 0,
          cwb = 0,
          cnb = 0,
          infants = 0
        } = room;

        const roomRequest = new sql.Request();
        roomRequest.input('HotelBookingId', sql.Int, bookingId);
        roomRequest.input('RoomNumber', sql.VarChar, roomCounter.toString());
        roomRequest.input('Adults', sql.Int, adults);
        roomRequest.input('CWB', sql.Int, cwb);
        roomRequest.input('CNB', sql.Int, cnb);
        roomRequest.input('Infants', sql.Int, infants);
        roomRequest.input('bookingType', sql.VarChar, bookingType);
        roomRequest.input('cityId', sql.Int, cityId);

        const roomInsertQuery = `
          INSERT INTO HotelBookingRooms (
            HotelBookingId, RoomNumber, Adults, CWB, CNB, Infants, bookingType, cityId
          )
          VALUES (
            @HotelBookingId, @RoomNumber, @Adults, @CWB, @CNB, @Infants, @bookingType, @cityId
          )
        `;

        await roomRequest.query(roomInsertQuery);
        roomCounter++;
      }
    }

    res.status(200).json({ message: "Booking updated successfully", bookingId });
  } catch (error) {
    console.error("❌ Error in updateHotelBooking:", error);
    res.status(500).json({ message: "Error updating booking", error: error.message });
  }
};

const getHotelBookingById = async (req, res) => {
  try {
    const { id } = req.params;
  console.log('Fetching booking for ID:', id);
    const bookingId = parseInt(id, 10);
    // Fetch main booking
    const bookingResult = await sql.query`
      SELECT * FROM HotelBookings WHERE BookingId = ${bookingId}
    `;

    if (bookingResult.recordset.length === 0) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const booking = bookingResult.recordset[0];

    // Fetch cities
   const citiesResult = await sql.query`
      SELECT * FROM HotelBooking_Cities WHERE booking_id = ${bookingId} AND isActive = 1
    `;


    const cities = citiesResult.recordset;

    // Fetch rooms
    const roomsResult = await sql.query`
      SELECT * FROM HotelBookingRooms WHERE HotelBookingId = ${bookingId} AND isActive = 1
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
    res.status(200).json({
      ...booking,
      cities: cityWithRooms
    });
  } catch (error) {
    console.error('❌ Error in getHotelBookingById:', error);
    res.status(500).json({ message: 'Error fetching booking', error: error.message });
  }
};
const bookingCancel = async (req, res) => {
  try {
    const bookingId = req.params.id;
    const { table, bookingStatus, remarks } = req.body;
   console.log("Booking Cancel Request:", req.body);
   
    if (!table || !bookingId) {
      return res.status(400).json({ message: 'Table name and booking ID are required.' });
    }

    // ✅ Whitelist allowed tables
    const allowedTables = ['FlightBookings', 'HotelBookings', 'VisaProcess', 'PackageBookings'];
    if (!allowedTables.includes(table)) {
      return res.status(400).json({ message: 'Invalid table name.' });
    }

    // ✅ Determine the correct status column
    let statusColumn = 'BookingStatus';
    let bookingIdColumn = 'BookingId';
    if (table === 'VisaProcess') {
      statusColumn = 'visa_status';
      bookingIdColumn = 'visa_id';
    }
    if (table==='FlightBookings'){
      statusColumn = 'bookingStatus';
      bookingIdColumn = 'id';
    }

    const request = new sql.Request();
    request.input('BookingId', sql.Int, bookingId);
    request.input('StatusValue', sql.VarChar, bookingStatus || 'BookingCancelled');
    request.input('Remarks', sql.VarChar, remarks || '');
    request.input('UpdatedAt', sql.DateTime, new Date());

    const query = `
      UPDATE ${table}
      SET ${statusColumn} = @StatusValue,
          Remarks = @Remarks,
          UpdatedAt =GETDATE()
      WHERE ${bookingIdColumn} = @BookingId
    `;

    await request.query(query);

    res.status(200).json({ message: `Booking status updated in ${table}.`,success:true });

  } catch (error) {
    console.error('❌ Error in bookingCancel:', error);
    res.status(500).json({ message: 'Error cancelling booking', error: error.message });
  }
};


module.exports = { createHotelBooking , updateHotelBooking, getHotelBookingById ,bookingCancel};
