const { MAX } = require('mssql');
const { sql,connectDB } = require('../config/database');
const User=require('./User')
class Booking {

  static async createQueryTrack(QuerData) {
    try {
      // Extract values from flight booking data
       const request = new sql.Request();
      const query = `
        INSERT INTO Query_Track (
          usercode, username, orderid, bookingType, querStatus,mobileNumber,customer_name
        ) VALUES (
          @usercode, @username, @orderid, @bookingType, @querStatus,@mobileNumber,@customer_name
        )
      `;
      
      request
        .input('usercode', sql.NVarChar(50),QuerData.user_Code)
        .input('username', sql.NVarChar(100),QuerData.user_Name)
        .input('orderid', sql.Int, QuerData.orderId)
        .input('bookingType', sql.NVarChar(50),QuerData.bookingType)
        .input('mobileNumber', sql.NVarChar(15),QuerData.mobileNumber)
        .input('customer_name', sql.NVarChar(100),QuerData.customer_name)
        .input('querStatus', sql.NVarChar(50),QuerData.queryStatus);
      
      await request.query(query);
      return true;
    } catch (error) {
      console.error('Database error creating query track:', error);
      throw error;
    }
  }
  static async createFlight(bookingData, cityPairs = []) {
    try {
      const {
        tripType, fareType, bookingType,organization_Id,user_Code,user_Name,departureDate, returnDate,
        segment1Date, segment2Date, segment3Date, adults, children, infants,
        childrenAges, mobileNumber, bookingStatus, remarks, customername,isreissues, pnrCode,reissuesquery,queryType
      } = bookingData;
    console.log(typeof reissuesquery,isreissues)

     console.log("cityPairs",cityPairs);
     console.log("departureDate",departureDate);
     console.log("bookingtype",bookingType);
     
     
     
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
            '${customername}', '${userid}', '', ${organization_Id},4,
            '${mobileNumber}', 1, GETDATE()
          )
        `);
      }
  // If this is a reissue, update the previous flight booking's status to 'Issued'
if (reissuesquery) {
  const updateReissueRequest = new sql.Request();
  updateReissueRequest.input('flightBookingId', sql.Int, reissuesquery);
  await updateReissueRequest.query(`
    UPDATE FlightBookings
    SET QueryType = 'OldQuery'
    WHERE id = @flightBookingId
  `);
}

      // Insert into FlightBookings
      const request = new sql.Request();
      const query = `
        INSERT INTO FlightBookings (
          tripType, fareType, organization_Id,bookingType, user_Code, queryByUserCode,
          departureDate, returnDate, segment1Date, segment2Date,
          segment3Date, adults, children, infants, childrenAges,
          mobileNumber, bookingStatus, remarks, customername, createdAt, is_reissues,reissues,cnfCode,QueryType
        ) VALUES (
          @tripType, @fareType, @organization_Id, @bookingType,@user_Code, @user_Code,
          @departureDate, @returnDate, @segment1Date, @segment2Date,
          @segment3Date, @adults, @children, @infants, @childrenAges,
          @mobileNumber, @bookingStatus, @remarks, @customername, GETDATE(),@isreissues,@reissuesquery,@pnrCode,@queryType
        )
        SELECT SCOPE_IDENTITY() as id
      `;
  
      request
        .input('tripType', sql.VarChar, tripType)
        .input('fareType', sql.NVarChar, fareType)
        .input('bookingType', sql.NVarChar,bookingType)
        .input('organization_Id', sql.Int, organization_Id)
        .input('user_Code', sql.VarChar, user_Code)
        .input('departureDate', sql.DateTime, departureDate)
        .input('returnDate', sql.DateTime, returnDate)
        .input('segment1Date', sql.DateTime, segment1Date)
        .input('segment2Date', sql.DateTime, segment2Date)
        .input('segment3Date', sql.DateTime, segment3Date)
        .input('adults', sql.Int, adults)
        .input('children', sql.Int, children)
        .input('infants', sql.Int, infants)
        .input('childrenAges', sql.NVarChar, childrenAges)
        .input('mobileNumber', sql.VarChar, mobileNumber)
        .input('bookingStatus', sql.VarChar, bookingStatus)
        .input('remarks', sql.NVarChar, remarks)
        .input('customername', sql.NVarChar,customername)
        .input('isreissues', sql.Bit,isreissues)
        .input('queryType', sql.VarChar, queryType)
        .input('reissuesquery', sql.Int,reissuesquery)
    .input('pnrCode', sql.VarChar, pnrCode);
      const result = await request.query(query);
      const insertId = result.recordset[0].id;
     
       const QuerData = {
        user_Code: user_Code,
        user_Name: user_Name,
        bookingType:"Flight",
        customer_name:customername,
        orderId: insertId,
        queryStatus: bookingStatus,
        mobileNumber:mobileNumber
       }
      await this.createQueryTrack(QuerData); 

      // Insert city pairs
      for (let i = 0; i < cityPairs.length; i++) {
        const city = cityPairs[i];
        const cityRequest = new sql.Request();
        cityRequest.input('flightBookingId', sql.Int, insertId);
        cityRequest.input('cityOrder', sql.Int, i + 1);
        cityRequest.input('fromCity', sql.VarChar, city.from);
        cityRequest.input('toCity', sql.VarChar, city.to);
        cityRequest.input('departureDate', sql.Date, city.departureDate||departureDate);
        cityRequest.input('ReturnDate', sql.Date,returnDate);
        
        await cityRequest.query(`
          INSERT INTO FlightBookingCities (FlightBookingId, CityOrder, FromCity, ToCity, DepartureDate,ReturnDate)
          VALUES (@flightBookingId, @cityOrder, @fromCity, @toCity, @departureDate,@ReturnDate)
        `);
      }
  
      return {
        id: insertId,
        tripType,
        fareType,
        organization_Id,
        user_Code,
        departureDate,
        returnDate,
        segment1Date,
        segment2Date,
        segment3Date,
        adults,
        children,
        infants,
        childrenAges: JSON.stringify(childrenAges),
        mobileNumber,
        bookingStatus,
        remarks,
        customername,
        cityPairs
      };
  
    } catch (error) {
      console.error('Database error:', error);
      throw error;
    }
  }
  
  static async updateFlight(bookingId, bookingData, cityPairs = []) {
    try {
      const {
        tripType,
        fareType,bookingType,
        organization_Id,
        user_Code,
        user_Name,
        departureDate,
        returnDate,
        segment1Date,
        segment2Date,
        segment3Date,
        adults,
        children,
        infants,
        childrenAges,
        mobileNumber,
        bookingStatus,
        remarks,
        customername,
        pnrCode
      } = bookingData;
   
      // Helper to parse date safely
      const parseDate = (date) => {
        if (!date) return null;
        const parsed = new Date(date);
        return isNaN(parsed) ? null : parsed;
      };
  
      console.log("Updating flight booking with data:", {
        bookingType,
        departureDate,
        returnDate,
        segment1Date,
        segment2Date,
        segment3Date,
        cityPairs
      });
  
      const request = new sql.Request();
  
      const query = `
        UPDATE FlightBookings 
        SET 
          tripType = @tripType, 
          fareType = @fareType, 
          bookingType=@bookingType,
          organization_Id = @organization_Id, 
          user_Code = @user_Code,
          queryByUserCode = @user_Code,
          departureDate = @departureDate, 
          returnDate = @returnDate, 
          segment1Date = @segment1Date, 
          segment2Date = @segment2Date,
          segment3Date = @segment3Date, 
          adults = @adults, 
          children = @children, 
          infants = @infants, 
          childrenAges = @childrenAges,
          mobileNumber = @mobileNumber, 
          bookingStatus = @bookingStatus, 
          remarks = @remarks, 
          customername = @customername, 
          cnfCode = @pnrCode,
          updatedAt = GETDATE()
        WHERE id = @bookingId
      `;
  
      request
        .input('bookingId', sql.Int, bookingId)
        .input('tripType', sql.VarChar, tripType)
        .input('bookingType', sql.NVarChar, bookingType)

        .input('fareType', sql.VarChar, fareType)
        .input('organization_Id', sql.Int, organization_Id)
        .input('user_Code', sql.VarChar, user_Code)
        .input('departureDate', sql.Date, parseDate(departureDate))
        .input('returnDate', sql.Date, parseDate(returnDate))
        .input('segment1Date', sql.Date, parseDate(segment1Date))
        .input('segment2Date', sql.Date, parseDate(segment2Date))
        .input('segment3Date', sql.Date, parseDate(segment3Date))
        .input('adults', sql.Int, adults)
        .input('children', sql.Int, children)
        .input('infants', sql.Int, infants)
        .input('childrenAges', sql.NVarChar, JSON.stringify(childrenAges))
        .input('mobileNumber', sql.VarChar, mobileNumber)
        .input('bookingStatus', sql.VarChar, bookingStatus)
        .input('remarks', sql.NVarChar, remarks)
        .input('pnrCode', sql.NVarChar,  pnrCode)
        .input('customername', sql.NVarChar, customername); 
     
     await request.query(query);
     const QuerData = {
      user_Code: user_Code,
      user_Name: user_Name,
      bookingType:"Flight",
      mobileNumber:mobileNumber,
      customer_name:customername,
      orderId: bookingId,
      queryStatus: bookingStatus,
     }
    await this.createQueryTrack(QuerData); 
      // Delete existing city pairs
      const deleteRequest = new sql.Request();
      await deleteRequest
        .input('bookingId', sql.Int, bookingId)
        .query(`UPDATE FlightBookingCities SET isActive = 0 WHERE FlightBookingId = @bookingId`);

  
      // Insert updated city pairs

      for (let i = 0; i < cityPairs.length; i++) {
        const city = cityPairs[i];
        const cityRequest = new sql.Request();
        await cityRequest
          .input('FlightBookingId', sql.Int, bookingId)
          .input('CityOrder', sql.Int, i + 1)
          .input('FromCity', sql.VarChar, city.from)
          .input('ToCity', sql.VarChar, city.to)
           .input('ReturnDate', sql.DateTime,parseDate(returnDate))
          .input('DepartureDate', sql.Date, parseDate(tripType === 'Multicity' ? city.departureDate : departureDate))
          .query(`
            INSERT INTO FlightBookingCities 
            (FlightBookingId, CityOrder, FromCity, ToCity, DepartureDate,ReturnDate)
            VALUES 
            (@FlightBookingId, @CityOrder, @FromCity, @ToCity, @DepartureDate,@ReturnDate)
          `);
      }
  
      return {
        id: bookingId,
        tripType,
        fareType,
        organization_Id,
        user_Code,
        departureDate,
        returnDate,
        segment1Date,
        segment2Date,
        segment3Date,
        adults,
        children,
        infants,
        childrenAges,
        mobileNumber,
        bookingStatus,
        remarks,
        customername,
        cityPairs
      };
  
    } catch (error) {
      console.error('Database error:', error);
      throw error;
    }
  }
  
  static async updateHotelBooking(bookingId, data, rooms = []) {
    const hotel_star_rating= data.hotel_star_rating;
    const hotelstar=Array.isArray(hotel_star_rating) ? hotel_star_rating.join(', ') : hotel_star_rating;
     console.log("data",data.package_type);
      let tableName; 
      let tableName2;
      let trackbooktype;
      if(data.package_type==="TravelPackage"){
      tableName="Packagebooking";
      trackbooktype="Package",
      tableName2="PackagebookingRooms";
      }else if(data.package_type==="Hotel"){
        tableName="HotelBookings";
        trackbooktype="Hotel",
        tableName2="HotelBookingRooms";
      }

    try {
      const request = new sql.Request();
      
      const query = `
        UPDATE ${tableName}
        SET 
          BookingType = @booking_type,
          Country = @country,
          City = @city,
          CheckInDate = @check_in_date,
          CheckOutDate = @check_out_date,
          HotelName = @hotel_name,
          HotelStarRating = @hotel_star_rating,
          Adults = @adults,
          Children = @children,
          Infants = @infants,
          AgeOfChildren = @age_of_children,
          BudgetRange = @budget_range,
          MealPlan = @meal_plan,
          BookingStatus = @booking_status,
          Remarks = @remarks,
          CustomerName = @customername,
          PrintPrice = @printprice,
          SellingPrice = @sellingprice
        WHERE BookingId = @bookingId
      `;
      
      request
        .input('bookingId', sql.Int, bookingId)
        .input('booking_type', sql.NVarChar(50), data.booking_type || '')
        .input('country', sql.NVarChar(100), data.country || '')
        .input('city', sql.NVarChar(100), data.city || '')
        .input('check_in_date', sql.Date, data.check_in_date || null)
        .input('check_out_date', sql.Date, data.check_out_date || null)
        .input('hotel_name', sql.NVarChar(200), data.hotel_name || '')
        .input('hotel_star_rating', sql.NVarChar, hotelstar || 0)
        .input('adults', sql.Int, data.adults || 0)
        .input('children', sql.Int, data.children || 0)
        .input('infants', sql.Int, data.infants || 0)
        .input('age_of_children', sql.NVarChar(100), data.age_of_children || '')
        .input('budget_range', sql.NVarChar(50), data.budget_range || '')
        .input('meal_plan', sql.NVarChar(50), data.meal_plan || '')
        .input('booking_status', sql.NVarChar(50), data.booking_status || '')
        .input('remarks', sql.NVarChar(sql.MAX), data.remarks || '')
        .input('customername', sql.NVarChar(200), data.customername || '')
        .input('printprice', sql.Decimal(18, 2), data.printprice || 0)
        .input('sellingprice', sql.Decimal(18, 2), data.sellingprice || 0);
      
      await request.query(query);
      const QuerData = {
        user_Code: data.user_id,
        user_Name: data.user_Name,
        bookingType:trackbooktype,
        
        orderId: bookingId,
        queryStatus: data.booking_status,
       }
      await this.createQueryTrack(QuerData); 
      // First delete existing rooms
      const deleteRoomsRequest = new sql.Request();
      await deleteRoomsRequest.query(`
        DELETE FROM ${tableName2}
        WHERE HotelBookingId = ${bookingId}
      `);
      
      // Then insert updated rooms
      for (let i = 0; i < rooms.length; i++) {
        const room = rooms[i];
        const roomRequest = new sql.Request();
        await roomRequest.query(`
          INSERT INTO ${tableName2} (HotelBookingId, RoomNumber, Adults, CWB, CNB, Infants)
          VALUES (${bookingId}, ${i + 1}, ${room.adults || 0}, ${room.cwb || 0}, ${room.cnb || 0}, ${room.infants || 0});
        `);
      }
      
      return { success: true, bookingId };
    } catch (error) {
      console.error('Database error:', error);
      throw error;
    }
  }

  static async findByIdFlight(userId,bookingId) {
    try {
      const request = new sql.Request();
      const query = `
       SELECT * FROM FlightBookings
        WHERE id = @bookingId
       
      `;

      request.input('userId', sql.VarChar, userId);
      request.input('bookingId', sql.VarChar,bookingId);
      const result = await request.query(query);
      
      // If we have a booking, fetch its city pairs
      if (result.recordset.length > 0) {
        const cityRequest = new sql.Request();
        const cityQuery = `
          SELECT 
            Id AS CityId,
            FlightBookingId,
            CityOrder,
            FromCity,
            ToCity,
            DepartureDate
          FROM FlightBookingCities
          WHERE FlightBookingId = @FlightBookingId AND isActive = 1
          ORDER BY CityOrder;
        `;
        
        cityRequest.input('FlightBookingId', sql.Int, bookingId);
        const cityResult = await cityRequest.query(cityQuery);
        
        // Add the city pairs to the booking data
        if (cityResult.recordset.length > 0) {
          // Format city pairs as a JSON string
          const cityPairs = cityResult.recordset.map(city => ({
            FromCity: city.FromCity,
            ToCity: city.ToCity,
            departureDate: city.DepartureDate
          }));
          
          result.recordset[0].CityNames = JSON.stringify(cityPairs);
        }
      }
      
      return result.recordset;
    } catch (error) {
      console.error('Database error:', error);
      throw error;
    }
  }
 static async findByIdVisa(userId,bookingId) {
    try {
      const request = new sql.Request();
      const query = `
       SELECT * FROM VisaProcess
        WHERE visa_id = @bookingId
       
      `;

      request.input('userId', sql.VarChar, userId);
      request.input('bookingId', sql.VarChar,bookingId);
      const result = await request.query(query);
      
      // If we have a booking, fetch its city pairs
     
      
      return result.recordset;
    } catch (error) {
      console.error('Database error:', error);
      throw error;
    }
  }
  static async createHotelBooking(data, rooms = []) {
    try {
      const request = new sql.Request();
      const checkUserRequest = new sql.Request();
       const finalBookingStatus = (data.action === "reissues") ? "Pending" :data.booking_status;
       const queryType = (data.action === "reissue") ? "Reissue" : "NewQuery";
       const hotel_star_rating= data.hotel_star_rating;
      const hotelstar=Array.isArray(hotel_star_rating) ? hotel_star_rating.join(', ') : hotel_star_rating;
      const userCheckQuery = `
        SELECT TOP 1 * FROM user_Master WHERE mobileNumber = @mobileNumber
      `;
      checkUserRequest.input('mobileNumber', sql.VarChar, data.mobileNumber);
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
            '${data.customername}', '${userid}', '', ${data.organization_Id},4,
            '${data.mobileNumber}', 1, GETDATE()
          )
        `);
      }
     console.log("re",data.isreissues,data.reissuesquery);
     
       // Determine which table to use based on package_type
       const tableName = data.package_type === "TravelPackage" ? "PackageBooking" : "HotelBookings";
        const tableName2 = data.package_type === "TravelPackage"? "PackagebookingRooms" : "HotelBookingRooms";
    const trackbooktype=data.package_type === "TravelPackage"? "Package" : "Hotel";    
        const query = `
        INSERT INTO ${tableName} (
          BookingType, Country, City, CheckInDate, CheckOutDate,
          HotelName, HotelStarRating, Adults, Children, Infants,
          AgeOfChildren, BudgetRange, MealPlan, BookingStatus, organizationId, userCode, queryByUserCode, Remarks,
          CustomerName, PrintPrice, SellingPrice,mobileNumber,is_reissues,reissues,QueryType
        )
         OUTPUT INSERTED.BookingId
        VALUES (
          @booking_type, @country, @city, @check_in_date, @check_out_date,
          @hotel_name, @hotel_star_rating, @adults, @children, @infants,
          @age_of_children, @budget_range, @meal_plan, @booking_status, @organizationId, @user_id, @user_id, @remarks,
          @customername, @printprice, @sellingprice,@mobileNumber,@isreissues,@reissuesquery,@QueryType
        )
      `;
  
      request
        .input('booking_type', sql.NVarChar(50), data.booking_type)
        .input('country', sql.NVarChar(100), data.country)
        .input('city', sql.NVarChar(100), data.city)
        .input('check_in_date', sql.Date, data.check_in_date)
        .input('check_out_date', sql.Date, data.check_out_date)
        .input('hotel_name', sql.NVarChar(200), data.hotel_name)
        .input('hotel_star_rating', sql.NVarChar, hotelstar)
        .input('adults', sql.Int, data.adults)
        .input('children', sql.Int, data.children)
        .input('infants', sql.Int, data.infants)
        .input('age_of_children', sql.NVarChar(100), data.age_of_children)
        .input('budget_range', sql.NVarChar(50), data.budget_range)
        .input('meal_plan', sql.NVarChar(50), data.meal_plan)
        .input('booking_status', sql.NVarChar(50),finalBookingStatus)
        .input('organizationId', sql.Int, data.organization_Id)
        .input('user_id', sql.NVarChar(10), data.user_id)
        .input('remarks', sql.NVarChar(sql.MAX), data.remarks)
        .input('customername', sql.NVarChar(200), data.customername)
        .input('printprice', sql.Decimal(18, 2), data.printprice || 0)
        .input('sellingprice', sql.Decimal(18, 2), data.sellingprice || 0)
         .input('isreissues', sql.Bit,data.isreissues)
         .input('QueryType', sql.NVarChar(50), queryType)
        .input('reissuesquery', sql.Int,data.reissuesquery)
        .input('mobileNumber', sql.NVarChar, data.mobileNumber);
      const result = await request.query(query);
      const bookingId = result.recordset[0].BookingId;
  

      const QuerData = {
        user_Code: data.user_id,
        user_Name: data.user_Name,
        bookingType:trackbooktype,
      
        orderId: bookingId,
        queryStatus:finalBookingStatus,
       }
      await this.createQueryTrack(QuerData); 
      // Insert rooms into HotelBookingRooms
      for (let i = 0; i < rooms.length; i++) {
        const room = rooms[i];
        const roomRequest = new sql.Request();
        await roomRequest.query(`
          INSERT INTO ${tableName2} (HotelBookingId, RoomNumber, Adults, CWB, CNB, Infants)
          VALUES (${bookingId}, ${i + 1}, ${room.adults}, ${room.cwb}, ${room.cnb}, ${room.infants});
        `);
      }
  
      return { booking_id: bookingId };
    } catch (error) {
      console.error('Database error:', error);
      throw error;
    }
  }
  
  
  // 🚀 Get Hotel Bookings
  static async getHotelBookings(user_id) {
    try {
      const request = new sql.Request();
      const query = `
        SELECT * FROM HotelBookings
       -- WHERE user_id = @user_id
       -- ORDER BY created_on DESC
      `;
  
      request.input('user_id', sql.Int, user_id);
      const result = await request.query(query);
      return result.recordset;
    } catch (error) {
      console.error('Database error:', error);
      throw error;
    }
  }
  
  static async getHotelBookingsById(bookingId) {
    try {
      const request = new sql.Request();
      const query = `
        SELECT * FROM HotelBookings
        WHERE BookingId = @bookingId
      `;
  
      request.input('bookingId', sql.Int, bookingId);
      const result = await request.query(query);
  
      // If we found the hotel booking, fetch the rooms data
      if (result.recordset.length > 0) {
        const roomsRequest = new sql.Request();
        const roomsQuery = `
          SELECT 
            HotelBookingId,
            RoomNumber,
            Adults,
            CWB,
            CNB,
            Infants
          FROM HotelBookingRooms
          WHERE HotelBookingId = @HotelBookingId
          ORDER BY RoomNumber
        `;
  
        roomsRequest.input('HotelBookingId', sql.Int, bookingId);
        const roomsResult = await roomsRequest.query(roomsQuery);
        //console.log("roomsresults", roomsResult);
  
        // Add the rooms to the booking data
        if (roomsResult.recordset.length > 0) {
          // Format rooms as a JSON string
          result.recordset[0].RoomsJson = JSON.stringify(roomsResult.recordset);
        }
  
        // You probably meant to log this
        //console.log("2", roomsResult.recordset);
      }
  
     // console.log("3", result.recordset);
  
      return result.recordset;
    } catch (error) {
      console.error('Database error:', error);
      throw error;
    }
  }
  static async getPackageBookingsById(bookingId) {
    try {
      const request = new sql.Request();
      const query = `
        SELECT * FROM Packagebooking
        WHERE BookingId = @bookingId
      `;
  
      request.input('bookingId', sql.Int, bookingId);
      const result = await request.query(query);
  
      // If we found the hotel booking, fetch the rooms data
      if (result.recordset.length > 0) {
        const roomsRequest = new sql.Request();
        const roomsQuery = `
          SELECT 
            HotelBookingId,
            RoomNumber,
            Adults,
            CWB,
            CNB,
            Infants
          FROM PackagebookingRooms
          WHERE HotelBookingId = @HotelBookingId
          ORDER BY RoomNumber
        `;
  
        roomsRequest.input('HotelBookingId', sql.Int, bookingId);
        const roomsResult = await roomsRequest.query(roomsQuery);
        //console.log("roomsresults", roomsResult);
  
        // Add the rooms to the booking data
        if (roomsResult.recordset.length > 0) {
          // Format rooms as a JSON string
          result.recordset[0].RoomsJson = JSON.stringify(roomsResult.recordset);
        }
  
        // You probably meant to log this
        //console.log("2", roomsResult.recordset);
      }
  
     // console.log("3", result.recordset);
  
      return result.recordset;
    } catch (error) {
      console.error('Database error:', error);
      throw error;
    }
  }

// 🌍 Travel Package Methods
static async createTravelPackage(data) {
    try {
      const request = new sql.Request();
      const checkUserRequest = new sql.Request();
      const userCheckQuery = `
        SELECT TOP 1 * FROM user_Master WHERE mobileNumber = @mobileNumber
      `;
      checkUserRequest.input('mobileNumber', sql.VarChar, data.mobile);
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
            '${data.customer_name}', '${userid}', '', ${data.organization_Id},4,
            '${data.mobile}', 1, GETDATE()
          )
        `);
      }
      const query = `
        INSERT INTO TravelPackageBookings (
          PackageType, Countries, city, CheckInDate, CheckOutDate,
          HotelName, HotelRating, Adults, Children, infants,
          ChildrenAges, budget, mealplan, status, orgid, userid,queryByUserCode, CustomerName,mobilenumber,remarks
        )
        OUTPUT INSERTED.BookingId
        VALUES (
          @package_type, @countries, @city, @check_in, @check_out,
          @hotel_name, @hotel_rating, @adults, @children, @infants,
          @children_ages, @budget, @meal_plan, @status, @org_id, @user_id, @user_id,@custmorename,@mobile, @remarks
        )
      `;

      request
        .input('package_type', sql.NVarChar(20), data.packageType || data.package_type)
        .input('countries', sql.NVarChar(500), data.selectedCountries) // Now expects a string
        .input('city', sql.NVarChar(100), data.selectedCity)
        .input('check_in', sql.Date, data.checkInDate)
        .input('check_out', sql.Date, data.checkOutDate)
        .input('hotel_name', sql.NVarChar(200), data.hotelName)
        .input('hotel_rating', sql.Int, data.hotelRating)
        .input('adults', sql.Int, data.adults)
        .input('children', sql.Int, data.children)
        .input('infants', sql.Int, data.infants)
        .input('children_ages', sql.NVarChar(100), data.childrenAges)
        .input('budget', sql.NVarChar(50), data.budget)
        .input('meal_plan', sql.NVarChar(20), data.mealPlan)
        .input('status', sql.NVarChar(20), data.bookingStatus)
        .input('org_id', sql.Int, data.organization_Id)
        .input('user_id', sql.NVarChar(10), data.user_id)
        .input('mobile', sql.NVarChar(50), data.mobile)
        .input('custmorename', sql.NVarChar(200), data.customer_name)
        .input('remarks', sql.NVarChar(MAX), data.remarks);

      const result = await request.query(query);
      return result.recordset[0];
    } catch (error) {
      console.error('Database error:', error);
      throw error;
    }
  }
// ... existing code ...

static async updateTravelPackage(bookingId, data) {
  try {
    const request = new sql.Request();
    
    const query = `
      UPDATE TravelPackageBookings
      SET 
        PackageType = @package_type,
        Countries = @countries,
        City = @city,
        CheckInDate = @check_in,
        CheckOutDate = @check_out,
        HotelName = @hotel_name,
        HotelRating = @hotel_rating,
        Adults = @adults,
        Children = @children,
        Infants = @infants,
        ChildrenAges = @children_ages,
        Budget = @budget,
        MealPlan = @meal_plan,
        Status = @status,
        Remarks = @remarks,
        CustomerName = @customer_name,
        mobilenumber=@mobile,
        UpdatedOn = GETDATE()
      WHERE BookingId = @bookingId
    `;
    
    request
      .input('bookingId', sql.Int, bookingId)
      .input('package_type', sql.NVarChar(20), data.packageType || data.package_type)
      .input('countries', sql.NVarChar(500), data.selectedCountries) 
      .input('city', sql.NVarChar(100), data.selectedCity)
      .input('check_in', sql.Date, data.checkInDate)
      .input('check_out', sql.Date, data.checkOutDate)
      .input('hotel_name', sql.NVarChar(200), data.hotelName)
      .input('hotel_rating', sql.Int, data.hotelRating)
      .input('adults', sql.Int, data.adults)
      .input('children', sql.Int, data.children)
      .input('infants', sql.Int, data.infants)
      .input('children_ages', sql.NVarChar(100), data.childrenAges)
      .input('budget', sql.NVarChar(50), data.budget)
      .input('meal_plan', sql.NVarChar(20), data.mealPlan)
      .input('status', sql.NVarChar(20), data.bookingStatus)
      .input('remarks', sql.NVarChar(sql.MAX), data.remarks)
      .input('mobile', sql.NVarChar(50), data.mobile)
      .input('customer_name', sql.NVarChar(200), data.customer_name);
    
    await request.query(query);
    
    return { success: true, bookingId };
  } catch (error) {
    console.error('Database error:', error);
    throw error;
  }
}

// ... existing code ...
  static async getTravelPackages(userId) {
    try {
      const request = new sql.Request();
      const query = `
        SELECT * FROM TravelPackageBookings
      --  WHERE user_id = @userId
      --  ORDER BY created_on DESC
      `;

      request.input('userId', sql.NVarChar(10), userId);
      const result = await request.query(query);
      return result.recordset.map(record => ({
        ...record,
        countries: JSON.parse(record.countries)
      }));
    } catch (error) {
      console.error('Database error:', error);
      throw error;
    }
  }
  static async createVisaBooking({
    countrie,
    user_Name,
    organization_Id,
    userCode,
    visaType,
    travelDate,
    adults,
    children,
    infants,
    childrenAges,
    mobileNumber,
    visaStatus,
    remarks,
    customer_name,
    action,
    isreissues,
    reissuesquery,
    pnrCode

  }) {
    const request = new sql.Request();
    const checkUserRequest = new sql.Request();
const finalBookingStatus = (action === "reissue" || action === "cancel")
  ? "Pending"
  : visaStatus;

  const queryType = action === "reissue" 
  ? "Reissue" 
  : action === "cancel" 
    ? "Cancel" 
    : "NewQuery";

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
          '${customer_name}', '${userid}', '', ${organization_Id},4,
          '${mobileNumber}', 1, GETDATE()
        )
      `);
    }

    // If it's a reissue, update the original record's status to "Issued"
if (reissuesquery) {
  const updateReissueRequest = new sql.Request();
  updateReissueRequest.input('visaId', sql.Int, reissuesquery);
  await updateReissueRequest.query(`
    UPDATE VisaProcess
    SET QueryType = 'OldQuery'
    WHERE visa_id = @visaId
  `);
}

    request.input('countries', sql.NVarChar(sql.MAX), countrie);
    request.input('visa_type', sql.NVarChar(100), visaType);
    request.input('OrganizationId', sql.Int, organization_Id);
    request.input('usercode', sql.NVarChar(20),userCode);
    request.input('custmorename', sql.NVarChar(200),customer_name);
   request.input('pnrCode', sql.VarChar, pnrCode);
    request.input('travel_date', sql.Date, travelDate);
    request.input('adults', sql.Int, adults || 1);
    request.input('children', sql.Int, children || 0);
    request.input('infants', sql.Int, infants || 0);
    request.input('children_ages', sql.NVarChar(255), childrenAges || '');
    request.input('mobile_number', sql.NVarChar(20), mobileNumber);
    request.input('visa_status', sql.NVarChar(50),finalBookingStatus);
    request.input('remarks', sql.NVarChar(sql.MAX), remarks);
    request.input('isreissues', sql.Bit,isreissues);
    request.input('reissuesquery', sql.Int,reissuesquery);
    request.input('QueryType', sql.NVarChar(50), queryType);

    const result = await request.query(`
      INSERT INTO VisaProcess (countries, visa_type, travel_date, adults, children, infants, children_ages, mobile_number, visa_status, remarks,OrganizationId,UpdatedAt,queryByUserCode,usercode,CustomerName,reissues,cnfCode,is_reissues,QueryType)
      VALUES (@countries, @visa_type, @travel_date, @adults, @children, @infants, @children_ages, @mobile_number, @visa_status, @remarks,@OrganizationId, GETDATE(),@usercode,@usercode,@custmorename,@reissuesquery,@pnrCode,@isreissues,@QueryType);
      
      SELECT SCOPE_IDENTITY() AS visa_id; -- return the inserted ID
    `);
    const insertedId = result.recordset[0].visa_id;
    const QuerData = {
      user_Code: userCode,
      user_Name: user_Name,
      bookingType:"visa",
      mobileNumber:mobileNumber,
      customer_name:customer_name,
      orderId:insertedId,
      queryStatus:finalBookingStatus,
     }
    await this.createQueryTrack(QuerData);  
    return result.recordset[0];
  }
  static async updateVisaBooking(visaId, {
    countrie,
    organization_Id,
    userCode,
    user_Name,
    visaType,
    travelDate,
    adults,
    children,
    infants,
    childrenAges,
    mobileNumber,
    visaStatus,
    remarks,
    customer_name,
     pnrCode
  }) {
    try {
      const request = new sql.Request();
      request.input('visa_id', sql.Int, visaId);
      request.input('countries', sql.NVarChar(sql.MAX), countrie);
      request.input('visa_type', sql.NVarChar(100), visaType);
      request.input('OrganizationId', sql.Int, organization_Id);
      request.input('usercode', sql.NVarChar(20), userCode);
      request.input('custmorename', sql.NVarChar(200), customer_name);
      request.input('pnrCode', sql.NVarChar(200),pnrCode);
      request.input('travel_date', sql.Date, travelDate);
      request.input('adults', sql.Int, adults || 1);
      request.input('children', sql.Int, children || 0);
      request.input('infants', sql.Int, infants || 0);
      request.input('children_ages', sql.NVarChar(255), childrenAges || '');
      request.input('mobile_number', sql.NVarChar(20), mobileNumber);
      request.input('visa_status', sql.NVarChar(50), visaStatus);
      request.input('remarks', sql.NVarChar(sql.MAX), remarks);
  
      const result = await request.query(`
        UPDATE VisaProcess SET
          countries = @countries,
          visa_type = @visa_type,
          travel_date = @travel_date,
          adults = @adults,
          children = @children,
          infants = @infants,
          children_ages = @children_ages,
          mobile_number = @mobile_number,
          visa_status = @visa_status,
          remarks = @remarks,
          OrganizationId = @OrganizationId,
          queryByUserCode = @usercode,
          cnfCode = @pnrCode,
          CustomerName = @custmorename,
          updatedAt = GETDATE()
        WHERE visa_id = @visa_id
      `);
      const QuerData = {
        user_Code: userCode,
        user_Name: user_Name,
        bookingType:"visa",
        mobileNumber:mobileNumber,
        customer_name:customer_name,
        orderId:visaId,
        queryStatus:visaStatus,
       }
      await this.createQueryTrack(QuerData); 
      return { success: true, visaId };
    } catch (error) {
      console.error('Database error:', error);
      throw error;
    }
  }
  static async getVisaBookings() {
    const request = new sql.Request();
    const result = await request.query(`
      SELECT * FROM VisaProcess
      -- ORDER BY created_on DESC`);
    return result.recordset;
  }

  static async getAllBookings({ sourceType, startDate, endDate, search, id, userType, organizationId ,activetab,cnfCode}) {
    try {
      const request = new sql.Request();
      let conditions = [];
      let BOOKINGSTATUS_FLIGHT = null;
let BOOKINGSTATUS_HOTEL_AND_PACKAGE = null;
let BOOKINGSTATUS_VISA = null;
let BOOKINGSTATUS_TRAVEL = null;
      // Build conditions array
      if (userType === 2 || 3) {
        conditions.push('organizationId = @organizationId');
        request.input('organizationId', sql.Int, organizationId);
      }
      
     
      
      if (sourceType && sourceType !== 'all') {
        conditions.push('SourceType = @sourceType');
        request.input('sourceType', sql.NVarChar, sourceType);
      }
      
      if (startDate && endDate) {
        conditions.push('CreatedOn BETWEEN @startDate AND @endDate');
        request.input('startDate', sql.DateTime, new Date(startDate));
        request.input('endDate', sql.DateTime, new Date(endDate));
      }
      
      if (search) {
        conditions.push('(cb.MobileNumber LIKE @search OR cb.UserCode LIKE @search OR cb.CustomerName LIKE @search)');
        request.input('search', sql.NVarChar, `%${search}%`);
      }
   if (cnfCode) {
  conditions.push('cb.cnfCode LIKE @cnfCode');  // <-- Changed '=' to 'LIKE'
  request.input('cnfCode', sql.NVarChar, `%${cnfCode}%`); // <-- Add % for partial match
}
      console.log(activetab);
      
      
     // conditions.push("(BookingStatus = 'Pending' OR BookingStatus = 'Rejected')");
     if(activetab==0 ) {
      conditions.push("(BookingStatus = 'Pending')");
      
     }
       if(activetab==8 ) {
      conditions.push("(BookingStatus = 'Issued')");
      
     }
     if (activetab == 2) {
      BOOKINGSTATUS_FLIGHT = "NOT IN ('COMPLETED', 'BookingCancelled', 'Cancelled', 'Pending','Quote Given','Issued', 'ON HOLD')";
      BOOKINGSTATUS_HOTEL_AND_PACKAGE = "NOT IN ('CONFIRMED', 'BookingCancelled', 'Cancelled', 'Pending', 'Quote Given', 'Issued', 'ON HOLD')";
      BOOKINGSTATUS_VISA = "NOT IN ('APPROVED', 'BookingCancelled', 'Cancelled', 'Pending', 'Quote Given',  'Issued', 'ON HOLD')";
      BOOKINGSTATUS_TRAVEL = "NOT IN ('COMPLETED', 'BookingCancelled', 'Cancelled', 'Pending', 'Quote Given', 'Issued', 'ON HOLD')";
    }
    
    
     
    if (activetab == 3) {
  BOOKINGSTATUS_FLIGHT = "= 'COMPLETED'";
  BOOKINGSTATUS_HOTEL_AND_PACKAGE = "= 'CONFIRMED'";
  BOOKINGSTATUS_VISA = "= 'APPROVED'";
  BOOKINGSTATUS_TRAVEL = "= 'COMPLETED'";
}
 if (activetab == 5) {
  BOOKINGSTATUS_FLIGHT = "= 'Cancelled' ";
  BOOKINGSTATUS_HOTEL_AND_PACKAGE = "= 'Cancelled'";
  BOOKINGSTATUS_VISA = "= 'REJECTED'";
  BOOKINGSTATUS_TRAVEL = "= 'Cancelled'";
}
 if (activetab == 4) {
  BOOKINGSTATUS_FLIGHT = "= 'BookingCancelled'";
  BOOKINGSTATUS_HOTEL_AND_PACKAGE = "= 'BookingCancelled'";
  BOOKINGSTATUS_VISA = "= 'BookingCancelled'";
  BOOKINGSTATUS_TRAVEL = "= 'BookingCancelled'";
}
 if (activetab == 9) {
  BOOKINGSTATUS_FLIGHT = "= 'ON HOLD'";
  BOOKINGSTATUS_HOTEL_AND_PACKAGE = "= 'ON HOLD'";
  BOOKINGSTATUS_VISA = "= 'ON HOLD'";
  BOOKINGSTATUS_TRAVEL = "= 'ON HOLD'";
}
  if (activetab == 6) {
  BOOKINGSTATUS_FLIGHT = "= 'Quote Given'";
  BOOKINGSTATUS_HOTEL_AND_PACKAGE = "= 'Quote Given'";
  BOOKINGSTATUS_VISA = "= 'Quote Given'";
  BOOKINGSTATUS_TRAVEL = "= 'Quote Given'";
}
if (activetab == 7) {
 conditions.push(' reissues is not NULL')
}
  //console.log("Booking Statuses", BOOKINGSTATUS_FLIGHT, BOOKINGSTATUS_HOTEL_AND_PACKAGE, BOOKINGSTATUS_VISA, BOOKINGSTATUS_TRAVEL);

      // Construct the WHERE clause
      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      console.log("where ",whereClause );

    const query = `
WITH CombinedBookings AS ( 
        SELECT 
          'TravelPackage' AS SourceType,
          CAST('TravelPackage_' + CAST(BookingId AS VARCHAR) AS VARCHAR) AS UniqueId,
          BookingId, PackageType, Countries, City,
          CheckInDate, CheckOutDate, HotelName,  CAST(HotelRating AS NVARCHAR(50)) AS HotelRating,  Adults, Children,
          Infants,  CAST(childrenAges AS NVARCHAR(50)) AS ChildrenAges, Budget, MealPlan, Status AS BookingStatus,
          OrgId AS OrganizationId, UserId AS UserCode, Remarks, CreatedOn, UpdatedOn,
          bookingname, isActive, NULL AS VisaType, NULL AS MobileNumber,
          NULL AS DepartureDate, NULL AS ReturnDate, NULL AS TripType, NULL AS FareType,
          NULL AS Segment1Date, NULL AS Segment2Date, NULL AS Segment3Date,updatedAt,queryStatus,queryByUserCode,customername,cnfCode,reissues,is_reissues,QueryType,cnfCode AS oldPnrCode
        FROM TravelPackageBookings
        
      ${BOOKINGSTATUS_TRAVEL ? `WHERE Status  ${BOOKINGSTATUS_TRAVEL}` : ''}
       
        UNION ALL
      
        SELECT 
          'Visa' AS SourceType,
          CAST('Visa_' + CAST(visa_id AS VARCHAR) AS VARCHAR) AS UniqueId,
          visa_id AS BookingId, NULL, countries, NULL,
          NULL, NULL, NULL, NULL, adults, children,
          infants,  CAST( children_ages AS NVARCHAR(50)) AS ChildrenAges, NULL, NULL, visa_status,
          OrganizationId, usercode, remarks, created_on, NULL,
          bookingname, isActive, visa_type, mobile_number,
          travel_date, NULL, NULL, NULL, NULL, NULL, NULL,updatedAt,queryStatus,queryByUserCode,CustomerName,cnfCode,reissues,is_reissues,QueryType, (
      SELECT TOP 1 v.cnfCode
       FROM VisaProcess v
       WHERE v.visa_id = vp.reissues
    ) AS oldPnrCode
  FROM VisaProcess vp
       -- FROM VisaProcess
      ${BOOKINGSTATUS_VISA ? `WHERE visa_status ${BOOKINGSTATUS_VISA}` : ''}
        UNION ALL
      
        SELECT 
          'Flight' AS SourceType,
          CAST('Flight_' + CAST(id AS VARCHAR) AS VARCHAR) AS UniqueId,
          id AS BookingId, NULL, NULL, NULL,
          NULL, NULL, NULL, NULL, adults, children,
          infants, CAST( childrenAges AS NVARCHAR(50)) AS ChildrenAges, NULL, NULL, bookingStatus,
          organization_Id, user_Code, remarks, createdAt, updatedAt,
          bookingname, isActive, NULL, mobileNumber,
          departureDate, returnDate, tripType, fareType,
          segment1Date, segment2Date, segment3Date,updatedAt,queryStatus,queryByUserCode,CustomerName,cnfCode,reissues,is_reissues,QueryType, (
       SELECT TOP 1 fb.cnfCode
       FROM FlightBookings fb
      WHERE fb.id = f.reissues
     ) AS oldPnrCode
   FROM FlightBookings f
       -- FROM FlightBookings
     ${BOOKINGSTATUS_FLIGHT ? `WHERE bookingStatus  ${BOOKINGSTATUS_FLIGHT}` : ''}
        UNION ALL
      
        SELECT 
          'Hotel' AS SourceType,
          CAST('Hotel_' + CAST(BookingId AS VARCHAR) AS VARCHAR) AS UniqueId,
          BookingId, BookingType AS PackageType, Country, City,
          CheckInDate, CheckOutDate, HotelName,  CAST(HotelStarRating AS NVARCHAR(50)) AS HotelRating,  Adults, Children,
          Infants, CAST( AgeOfChildren AS NVARCHAR(50)) AS ChildrenAges, BudgetRange, MealPlan, BookingStatus,
          organizationId, userCode, Remarks, CreatedOn, NULL,
          bookingname, isActive, NULL,mobileNumber,
          NULL, NULL, NULL, NULL, NULL, NULL, NULL,updatedAt,queryStatus,queryByUserCode,CustomerName,cnfCode,reissues,is_reissues,QueryType, (
       SELECT TOP 1 hb.cnfCode
       FROM HotelBookings hb
       WHERE hb.BookingId = h.reissues
     ) AS oldPnrCode
   FROM HotelBookings h
    --    FROM HotelBookings
       
      WHERE BookingType = 'Hotel'
    ${BOOKINGSTATUS_HOTEL_AND_PACKAGE ? ` AND BookingStatus ${BOOKINGSTATUS_HOTEL_AND_PACKAGE}` : ''}
        
		 UNION ALL
      
        SELECT 
          'Package' AS SourceType,
          CAST('package_' + CAST(BookingId AS VARCHAR) AS VARCHAR) AS UniqueId,
          BookingId, BookingType AS PackageType, Country, City,
          CheckInDate, CheckOutDate, HotelName,  CAST(HotelStarRating AS NVARCHAR(50)) AS HotelRating,  Adults, Children,
          Infants,CAST( AgeOfChildren AS NVARCHAR(50)) AS ChildrenAges, BudgetRange, MealPlan, BookingStatus,
          organizationId, userCode, Remarks, CreatedOn, NULL,
          bookingname, isActive, NULL, mobileNumber,
          NULL, NULL, NULL, NULL, NULL, NULL, NULL,updatedAt,queryStatus,queryByUserCode,CustomerName,cnfCode,reissues,is_reissues,QueryType, (
       SELECT TOP 1 hb.cnfCode
      FROM HotelBookings hb
       WHERE hb.BookingId = h.reissues
     ) AS oldPnrCode
  FROM HotelBookings h
     --  FROM HotelBookings
        WHERE BookingType = 'Package'
     ${BOOKINGSTATUS_HOTEL_AND_PACKAGE ? ` AND BookingStatus ${BOOKINGSTATUS_HOTEL_AND_PACKAGE}` : ''}
      )
      
      -- ✅ Join with user_MASTER
      SELECT 
        cb.*, 
        um.user_Name AS UserName
      FROM CombinedBookings cb
      LEFT JOIN user_MASTER um ON cb.UserCode = um.user_code
     ${whereClause}
      ORDER BY cb.CreatedOn DESC;

    `

      const result = await request.query(query);
      return result.recordset;
    } catch (error) {
      console.error('Database error:', error);
      throw error;
    }
  }
  static async getmyBookings({ sourceType, startDate, endDate, search, id, userType, organizationId }) {
    try {
      const request = new sql.Request();
      let conditions = [];
      
      // Build conditions array
      
      
      if (userType === 3 || 2) {
        conditions.push('UserCode = @UserCode');
        request.input('UserCode', sql.NVarChar, id);
      }
      
      if (sourceType && sourceType !== 'all') {
        conditions.push('SourceType = @sourceType');
        request.input('sourceType', sql.NVarChar, sourceType);
      }
      
      if (startDate && endDate) {
        conditions.push('CreatedOn BETWEEN @startDate AND @endDate');
        request.input('startDate', sql.DateTime, new Date(startDate));
        request.input('endDate', sql.DateTime, new Date(endDate));
      }
      
      if (search) {
        conditions.push('(MobileNumber LIKE @search OR UserCode LIKE @search OR CustomerName LIKE @search)');
        request.input('search', sql.NVarChar, `%${search}%`);
      }
      conditions.push("(BookingStatus = 'Pending')");
      // Construct the WHERE clause
      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      console.log("where ",whereClause,id );
      
      const query=` WITH CombinedBookings AS ( 
        SELECT 
          'TravelPackage' AS SourceType,
          CAST('TravelPackage_' + CAST(BookingId AS VARCHAR) AS VARCHAR) AS UniqueId,
          BookingId, PackageType, Countries, City,
          CheckInDate, CheckOutDate, HotelName,  CAST(HotelRating AS NVARCHAR(50)) AS HotelRating,  Adults, Children,
          Infants,  CAST(childrenAges AS NVARCHAR(50)) AS ChildrenAges, Budget, MealPlan, Status AS BookingStatus,
          OrgId AS OrganizationId, UserId AS UserCode, Remarks, CreatedOn, UpdatedOn,
          bookingname, isActive, NULL AS VisaType, NULL AS MobileNumber,
          NULL AS DepartureDate, NULL AS ReturnDate, NULL AS TripType, NULL AS FareType,
          NULL AS Segment1Date, NULL AS Segment2Date, NULL AS Segment3Date,updatedAt,queryStatus,queryByUserCode,customername,QueryType
        FROM TravelPackageBookings
      
        UNION ALL
      
        SELECT 
          'Visa' AS SourceType,
          CAST('Visa_' + CAST(visa_id AS VARCHAR) AS VARCHAR) AS UniqueId,
          visa_id AS BookingId, NULL, countries, NULL,
          NULL, NULL, NULL, NULL, adults, children,
          infants,  CAST( children_ages AS NVARCHAR(50)) AS ChildrenAges, NULL, NULL, visa_status,
          OrganizationId, usercode, remarks, created_on, NULL,
          bookingname, isActive, visa_type, mobile_number,
          travel_date, NULL, NULL, NULL, NULL, NULL, NULL,updatedAt,queryStatus,queryByUserCode,CustomerName,QueryType
        FROM VisaProcess
      
        UNION ALL
      
        SELECT 
          'Flight' AS SourceType,
          CAST('Flight_' + CAST(id AS VARCHAR) AS VARCHAR) AS UniqueId,
          id AS BookingId, NULL, NULL, NULL,
          NULL, NULL, NULL, NULL, adults, children,
          infants, CAST( childrenAges AS NVARCHAR(50)) AS ChildrenAges, NULL, NULL, bookingStatus,
          organization_Id, user_Code, remarks, createdAt, updatedAt,
          bookingname, isActive, NULL, mobileNumber,
          departureDate, returnDate, tripType, fareType,
          segment1Date, segment2Date, segment3Date,updatedAt,queryStatus,queryByUserCode,CustomerName,QueryType
        FROM FlightBookings
      
        UNION ALL
      
        SELECT 
          'Hotel' AS SourceType,
          CAST('Hotel_' + CAST(BookingId AS VARCHAR) AS VARCHAR) AS UniqueId,
          BookingId, BookingType AS PackageType, Country, City,
          CheckInDate, CheckOutDate, HotelName,  CAST(HotelStarRating AS NVARCHAR(50)) AS HotelRating,  Adults, Children,
          Infants, CAST( AgeOfChildren AS NVARCHAR(50)) AS ChildrenAges, BudgetRange, MealPlan, BookingStatus,
          organizationId, userCode, Remarks, CreatedOn, NULL,
          bookingname, isActive, NULL,mobileNumber,
          NULL, NULL, NULL, NULL, NULL, NULL, NULL,updatedAt,queryStatus,queryByUserCode,CustomerName,QueryType
        FROM HotelBookings
        WHERE BookingType = 'Hotel'
        
		 UNION ALL
      
        SELECT 
          'Package' AS SourceType,
          CAST('package_' + CAST(BookingId AS VARCHAR) AS VARCHAR) AS UniqueId,
          BookingId, BookingType AS PackageType, Country, City,
          CheckInDate, CheckOutDate, HotelName,  CAST(HotelStarRating AS NVARCHAR(50)) AS HotelRating,  Adults, Children,
          Infants,CAST( AgeOfChildren AS NVARCHAR(50)) AS ChildrenAges, BudgetRange, MealPlan, BookingStatus,
          organizationId, userCode, Remarks, CreatedOn, NULL,
          bookingname, isActive, NULL, mobileNumber,
          NULL, NULL, NULL, NULL, NULL, NULL, NULL,updatedAt,queryStatus,queryByUserCode,CustomerName,QueryType
        FROM HotelBookings
        WHERE BookingType = 'Package'
      )
      
      -- ✅ Join with user_MASTER
      SELECT 
        cb.*, 
        um.user_Name AS UserName
      FROM CombinedBookings cb
      LEFT JOIN user_MASTER um ON cb.UserCode = um.user_code
     ${whereClause}
      ORDER BY cb.CreatedOn DESC;
      
      `

      const result = await request.query(query);
      return result.recordset;
    } catch (error) {
      console.error('Database error:', error);
      throw error;
    }
  }
 
  // static async updateQueryStatus({ tableName, bookingId, queryByUserCode, queryStatus }) {
  //   try {
  //     const request = new sql.Request();
      
  //     // Determine the ID column name based on table
  //     let idColumnName = 'BookingId';
  //     if (tableName === 'VisaProcess') {
  //       idColumnName = 'visa_id';
  //     } else if (tableName === 'FlightBookings') {
  //       idColumnName = 'id';
  //     }

  //     const query = `
  //       UPDATE CRMLite_Bkup.dbo.${tableName}
  //       SET 
  //         queryByUserCode = @queryByUserCode,
  //         queryStatus = @queryStatus,
  //         updatedAt = GETDATE()
  //       WHERE ${idColumnName} = @bookingId
  //     `;
  
  //     request
  //       .input('queryByUserCode', sql.VarChar, queryByUserCode)
  //       .input('queryStatus', sql.VarChar, queryStatus)
  //       .input('bookingId', sql.Int, bookingId);
  
  //     await request.query(query);
  //     return true;
  //   } catch (error) {
  //     console.error('Database error:', error);
  //     throw error;
  //   }
  // }
  static async updateQueryStatus({ tableName, bookingId, queryByUserCode, queryStatus }) {
    try {
      const request = new sql.Request();
  
      // First: Check if any table has a 'pick' status by this user
      const tablesToCheck = [
        { name: 'VisaProcess', idColumn: 'visa_id' ,userIdColumn:'usercode',bookingStatusColumn:'visa_status' ,booking:"In Process" },
        { name: 'FlightBookings', idColumn: 'id' ,userIdColumn:'user_Code',bookingStatusColumn:'bookingStatus'  ,booking:"InProcess"  },
        { name: 'TravelPackageBookings', idColumn: 'id' ,userIdColumn:'userId',bookingStatusColumn:'Status' ,booking:"InProcess" },
        { name: 'HotelBookings', idColumn: 'id' ,userIdColumn:'userCode',bookingStatusColumn:'BookingStatus' ,booking:"In Process"  }
      ];
      let totalMatchedRecords = 0;
      for (const table of tablesToCheck) {
        const checkQuery = `
          SELECT COUNT(*) AS count 
          FROM ${table.name}
          WHERE queryByUserCode = @queryByUserCode AND
      
            ([${table.bookingStatusColumn}] = '${table.booking}' OR [${table.bookingStatusColumn}] = 'In-Process');
        `;
        const checkRequest = new sql.Request();
        checkRequest.input('queryByUserCode', sql.VarChar, queryByUserCode);
  
        const result = await checkRequest.query(checkQuery);
        console.log(`Table: ${table.name}`, result.recordset);
        const count = result.recordset[0].count || 0;
        totalMatchedRecords += count; // Add this line to increment the total count
        
        if (totalMatchedRecords > 3) {
          throw new Error('Already pick, please complete the current query first.');
        }
      }
  
      // Determine the ID column name for the update
      let idColumnName = 'BookingId';
      let bookingColumnName = 'BookingStatus';
      if (tableName === 'VisaProcess') {
        idColumnName = 'visa_id';
        bookingColumnName = 'visa_status';

      } else if (tableName === 'FlightBookings') {
        idColumnName = 'id';
        bookingColumnName = 'bookingStatus';
      } else if (tableName === 'TravelPackageBookings') {
         bookingColumnName = 'Status';
      }
  
      // Proceed with update
      const updateQuery = `
        UPDATE ${tableName}
        SET 
          queryByUserCode = @queryByUserCode,
          ${bookingColumnName} = @queryStatus,
          updatedAt = GETDATE()
        WHERE ${idColumnName} = @bookingId
      `;
  
      const updateRequest = new sql.Request();
      updateRequest
        .input('queryByUserCode', sql.VarChar, queryByUserCode)
        .input('queryStatus', sql.VarChar, queryStatus)
        .input('bookingId', sql.Int, bookingId);
  
      await updateRequest.query(updateQuery);
      return true;
    } catch (error) {
      console.error('Database error:', error);
      throw error;
    }
  }
  static async fetchInProcessQueries(userCode) {
    try {
      // Ensure DB is connected
      await connectDB();
      
      const request1 = new sql.Request();
      request1.input('userCode', sql.VarChar, userCode);
      const hotelResult = await request1.query(`
        SELECT * FROM HotelBookings
        WHERE queryStatus = 'In-Process' AND queryByUserCode = @userCode
      `);
      
      const request2 = new sql.Request();
      request2.input('userCode', sql.VarChar, userCode);
      const flightResult = await request2.query(`
        SELECT * FROM FlightBookings
        WHERE queryStatus = 'In-Process' AND queryByUserCode = @userCode
      `);
      
      const request3 = new sql.Request();
      request3.input('userCode', sql.VarChar, userCode);
      const packageResult = await request3.query(`
        SELECT * FROM TravelPackageBookings
        WHERE queryStatus = 'In-Process' AND queryByUserCode = @userCode
      `);
      
      const request4 = new sql.Request();
      request4.input('userCode', sql.VarChar, userCode);
      const visaResult = await request4.query(`
        SELECT * FROM VisaProcess
        WHERE queryStatus = 'In-Process' AND queryByUserCode = @userCode
      `);
      
      // Return all results in a structured object
      return {
        hotelBookings: hotelResult.recordset,
        flightBookings: flightResult.recordset,
        travelPackages: packageResult.recordset,
        visaProcesses: visaResult.recordset
      };
    } catch (error) {
      console.error('❌ Model Error - fetchAllInProcessQueries:', error);
      throw error;
    }
  };

//   static async getAdminBookings(admin, type) {
//     const tables = [
//       {
//         table: 'FlightBookings',
//         type: 'Flight',
//         adminColumn: 'user_Code', // ✅ Confirmed
//         query: `  SELECT 
//     fb.*, 
//     um.user_Name,   -- or username depending on your column name
//     'Flight' AS bookingType
// FROM FlightBookings fb
// INNER JOIN user_Master um 
//     ON fb.user_code = um.user_code`,
//       },
//       {
//         table: 'HotelBookings',
//         type: 'Hotel',
//         adminColumn: 'userCode', // ✅ Use the correct name here
//         query: `	SELECT 
//     hb.*,
//     um.user_Name,
//     'Hotel' AS bookingType
// FROM HotelBookings hb
// INNER JOIN user_Master um 
//     ON hb.userCode = um.user_code
// WHERE hb.BookingType = 'hotel';`,
//       },  {
//         table: 'PackageBookings',
//         type: 'Package',
//         adminColumn: 'userCode', // ✅ Use the correct name here
//         query: `	SELECT 
//     hb.*,
//     um.user_Name,
//     'Hotel' AS bookingType
// FROM HotelBookings hb
// INNER JOIN user_Master um 
//     ON hb.userCode = um.user_code
// WHERE hb.BookingType = 'package';`,
//       },
//       {
//         table: 'VisaProcess',
//         type: 'Visa',
//         adminColumn: 'usercode', // ✅ Confirmed as lowercase variant
//         query: `SELECT 
//     vp.*,
//     um.user_Name,
//     'Visa' AS bookingType
// FROM VisaProcess vp
// INNER JOIN user_Master um 
//     ON vp.usercode = um.user_code;`,
//       },
//       {
//         table: 'TravelPackageBookings',
//         type: 'TravelPackage',
//         adminColumn: 'UserId', // ✅ Confirmed
//         query: `SELECT *, 'TravelPackage' AS bookingType FROM TravelPackageBookings`,
//       },
//     ];
  
//     let bookings = [];
  
//     for (let { query, type: bookingType, adminColumn } of tables) {

      
//       if (type === 'all' || type === bookingType) {
//         let fullQuery = query;
//         if (admin !== 'all') {
//           fullQuery += ` WHERE ${adminColumn} = '${admin}'`;
//         }
  
//         const result = await sql.query(fullQuery);
  
//         bookings.push(
//           ...result.recordset.map(b => ({
//             ...b,
//             type: bookingType,
//             adminName: `Admin ${b[adminColumn]}`,
//           }))
//         );
//       }
//     }
  
//     return bookings;
//   }

// static async getAdminBookings(admin, type) {
//   const tables = [
//     {
//       table: 'FlightBookings',
//       type: 'Flight',
//       adminColumn: 'user_Code',
//       tableAlias: 'fb',
//       query: `SELECT 
//         fb.*, 
//         um.user_Name,
//         'Flight' AS bookingType
//       FROM FlightBookings fb
//       INNER JOIN user_Master um 
//         ON fb.user_code = um.user_code`,
//     },
//     {
//       table: 'HotelBookings',
//       type: 'Hotel',
//       adminColumn: 'userCode',
//       tableAlias: 'hb',
//       query: `SELECT 
//         hb.*,
//         um.user_Name,
//         'Hotel' AS bookingType
//       FROM HotelBookings hb
//       INNER JOIN user_Master um 
//         ON hb.userCode = um.user_code
//       WHERE hb.BookingType = 'hotel'`,
//     },
//     {
//       table: 'PackageBookings',
//       type: 'Package',
//       adminColumn: 'userCode',
//       tableAlias: 'hb',
//       query: `SELECT 
//         hb.*,
//         um.user_Name,
//         'Hotel' AS bookingType
//       FROM HotelBookings hb
//       INNER JOIN user_Master um 
//         ON hb.userCode = um.user_code
//       WHERE hb.BookingType = 'package'`,
//     },
//     {
//       table: 'VisaProcess',
//       type: 'Visa',
//       adminColumn: 'usercode',
//       tableAlias: 'vp',
//       query: `SELECT 
//         vp.*,
//         um.user_Name,
//         'Visa' AS bookingType
//       FROM VisaProcess vp
//       INNER JOIN user_Master um 
//         ON vp.usercode = um.user_code`,
//     },
//     {
//       table: 'TravelPackageBookings',
//       type: 'TravelPackage',
//       adminColumn: 'UserId',
//       tableAlias: 'tp',
//       query: `SELECT 
//         tp.*, 
//         'TravelPackage' AS bookingType 
//       FROM TravelPackageBookings tp`,
//     },
//   ];

//   let bookings = [];

//   for (let { query, type: bookingType, adminColumn, tableAlias } of tables) {
//     if (type === 'all' || type === bookingType) {
//       let fullQuery = query;

//       if (admin !== 'all') {
//         fullQuery = fullQuery.replace(/;$/, '');

//         const adminFilterColumn = `${tableAlias}.${adminColumn}`;

//         if (/where/i.test(fullQuery)) {
//           fullQuery += ` AND ${adminFilterColumn} = '${admin}';`;
//         } else {
//           fullQuery += ` WHERE ${adminFilterColumn} = '${admin}';`;
//         }
//       }

//       const result = await sql.query(fullQuery);

//       bookings.push(
//         ...result.recordset.map(b => ({
//           ...b,
//           type: bookingType,
//           adminName: `Admin ${b[adminColumn]}`,
//         }))
//       );
//     }
//   }

//   return bookings;
// }
// static async getAdminBookings(admin, type) {
//   const tables = [
//     {
//       table: 'FlightBookings',
//       type: 'Flight',
//       adminColumn: 'user_Code',
//       tableAlias: 'fb',
//       query: ` SELECT 
//     fb.*,
//     fb.user_code,
//     um.user_Name,
//     'Flight' AS bookingType,
  
//     -- Add all fb.* columns you need explicitly instead of * for clarity
//     (
//         SELECT 
//             fbc.FromCity, 
//             fbc.ToCity, 
//             fbc.DepartureDate, 
//             fbc.ReturnDate
//         FROM FlightBookingCities fbc
//         WHERE fbc.FlightBookingId = fb.id and isActive=1
//         FOR JSON PATH
//     ) AS cities
// FROM FlightBookings fb
// INNER JOIN user_Master um 
//     ON fb.user_code = um.user_code`,
//     },
//     {
//       table: 'HotelBookings',
//       type: 'Hotel',
//       adminColumn: 'userCode',
//       tableAlias: 'hb',
//       query: `SELECT 
//         hb.*,
//         um.user_Name,
//         'Hotel' AS bookingType
//       FROM HotelBookings hb
//       INNER JOIN user_Master um 
//         ON hb.userCode = um.user_code
//       WHERE hb.BookingType = 'hotel'`,
//     },
//     {
//       table: 'PackageBookings',
//       type: 'Package',
//       adminColumn: 'userCode',
//       tableAlias: 'hb',
//       query: `SELECT 
//         hb.*,
//         um.user_Name,
//         'Hotel' AS bookingType
//       FROM HotelBookings hb
//       INNER JOIN user_Master um 
//         ON hb.userCode = um.user_code
//       WHERE hb.BookingType = 'package'`,
//     },
//     {
//       table: 'VisaProcess',
//       type: 'Visa',
//       adminColumn: 'usercode',
//       tableAlias: 'vp',
//       query: `SELECT 
//         vp.*,
//         um.user_Name,
//         'Visa' AS bookingType
//       FROM VisaProcess vp
//       INNER JOIN user_Master um 
//         ON vp.usercode = um.user_code`,
//     },
//     {
//       table: 'TravelPackageBookings',
//       type: 'TravelPackage',
//       adminColumn: 'UserId',
//       tableAlias: 'tp',
//       query: `SELECT 
//         tp.*, 
//         'TravelPackage' AS bookingType 
//       FROM TravelPackageBookings tp`,
//     },
//   ];

//   let bookings = [];

//   for (let { query, type: bookingType, adminColumn, tableAlias } of tables) {
//     if (type === 'all' || type === bookingType) {
//       let fullQuery = query;

//       if (admin !== 'all') {
//         fullQuery = fullQuery.replace(/;$/, '');

//         const adminFilterColumn = `${tableAlias}.${adminColumn}`;

//         if (/where/i.test(fullQuery)) {
//           fullQuery += ` AND ${adminFilterColumn} = '${admin}';`;
//         } else {
//           fullQuery += ` WHERE ${adminFilterColumn} = '${admin}';`;
//         }
//       }

//       const result = await sql.query(fullQuery);

//       bookings.push(
//         ...result.recordset.map(b => ({
//           ...b,
//           type: bookingType,
//           adminName: `Admin ${b[adminColumn]}`,
//         }))
//       );
//     }
//   }

//   return bookings;
// }

static async getAdminBookings(admin, type, flightFrom, flightTo,hotelCountry,hotelCity,visaCountry,packageCountry,packageCity) {
  const tables = [
    {
      table: 'FlightBookings',
      type: 'Flight',
      adminColumn: 'user_Code',
      tableAlias: 'fb',
      query: `
    SELECT 
	fb.id,fb.customername,fb.mobileNumber,'Flight' AS bookingType,
	fb.queryStatus,fb.bookingStatus,fb.user_Code,fb.createdAt,
	QT.querStatus,
	dbo.GetFlightCity(fb.id) As FlightCity,	um.user_Name,QT.usercode
FROM 
	FlightBookings fb
	INNER JOIN user_Master um     ON fb.user_code = um.user_code
	--INNER JOIN FlightBookingCities fbc    ON fb.Id = fbc.FlightBookingId
	INNER JOIN Query_Track QT ON fb.id = QT.orderid and QT.bookingType='flight'

  WHERE fb.isActive = 1	
      `,
    },
    {
      table: 'HotelBookings',
      type: 'Hotel',
      adminColumn: 'userCode',
      tableAlias: 'hb',
      query: `SELECT 

    hb.*,
    	QT.querStatus,
    um.user_Name,
	dbo.getHotelCity(hb.bookingId) as NoCity,
    'Hotel' AS bookingType
FROM HotelBookings hb
INNER JOIN user_Master um 
    ON hb.userCode = um.user_code

INNER JOIN Query_Track QT ON hb.BookingId = QT.orderid and QT.bookingType='Hotel'
WHERE hb.BookingType = 'hotel'
`,
    },
    {
      table: 'PackageBookings',
      type: 'Package',
      adminColumn: 'userCode',
      tableAlias: 'hb',
      query: `SELECT 

    hb.*,
    um.user_Name,
    	QT.querStatus,
	dbo.getHotelCity(hb.bookingId) as NoCity,
    'Hotel' AS bookingType
FROM HotelBookings hb
INNER JOIN user_Master um 
    ON hb.userCode = um.user_code

INNER JOIN Query_Track QT ON hb.BookingId = QT.orderid and QT.bookingType='Package'
WHERE hb.BookingType = 'Package' `,
    },
    {
      table: 'VisaProcess',
      type: 'Visa',
      adminColumn: 'usercode',
      tableAlias: 'vp',
      query: `SELECT 
        vp.*,
        	QT.querStatus,
        um.user_Name,
        
        'Visa' AS bookingType
      FROM VisaProcess vp
      INNER JOIN user_Master um 
        ON vp.usercode = um.user_code

			INNER JOIN Query_Track QT ON vp.visa_id = QT.orderid and QT.bookingType='visa'
        
        `,
    }
   
  ];

  let bookings = [];

  for (let { query, type: bookingType, adminColumn, tableAlias } of tables) {
    if (type === 'all' || type === bookingType) {
      const request = new sql.Request();
      let fullQuery = query;
                console.log("bookingTypeeee",bookingType,adminColumn,tableAlias);
                
      // Add dynamic filters for Flight bookings
      if (bookingType === 'Flight' && (flightFrom || flightTo)) {
        if (flightFrom) {
          fullQuery += ` AND fbc.FromCity = @flightFrom`;
          request.input('flightFrom', sql.NVarChar, flightFrom);
        }
        if (flightTo) {
          fullQuery += ` AND fbc.ToCity = @flightTo`;
          request.input('flightTo', sql.NVarChar, flightTo);
        }
      }
    if (bookingType === 'Visa' && visaCountry) {
  fullQuery += ` AND vp.countries LIKE '%' + @visaCountry + '%'`;
  request.input('visaCountry', sql.NVarChar, visaCountry);
}

// Add dynamic filters for Hotel bookings
      if (bookingType === 'Hotel' && (hotelCountry || hotelCity)) {
        if (hotelCountry) {
          fullQuery += ` AND hbc.country = @hotelCountry`;
          request.input('hotelCountry', sql.NVarChar, hotelCountry);
        }
        if (hotelCity) {
          fullQuery += ` AND hbc.city = @hotelCity`;
          request.input('hotelCity', sql.NVarChar, hotelCity);
        }
      }
  
      if(bookingType === 'Package' && (packageCountry || packageCity)){
        if (packageCountry) {
          fullQuery += ` AND hbc.country = @hotelCountry`;
          request.input('hotelCountry', sql.NVarChar, packageCountry);
        }
        if (packageCity) {
          fullQuery += ` AND hbc.city = @hotelCity`;
          request.input('hotelCity', sql.NVarChar, packageCity);
        }
      }

      if (admin !== 'all') {
        console.log("!all",tableAlias,adminColumn,admin);
        
        fullQuery += ` AND QT.usercode = @adminCode`;
        request.input('adminCode', sql.NVarChar, admin);
      }

      const result = await request.query(fullQuery);
      
      bookings.push(
        ...result.recordset.map(b => ({
          ...b,
          type: bookingType,
          adminName: b.user_Name,
        }))
      );
    }
  }

  return bookings;
}

   static async getBookingCounts(id, userType) {
  console.log("userType", userType, "id", id);

  try {
    const request = new sql.Request();

    // Add user filter only for userType 3
    const isUserType3 = userType === 3;

    if (isUserType3) {
      request.input('usercode', sql.NVarChar(50), id);
    }

   const query = `
  SELECT 
    (SELECT COUNT(*) FROM FlightBookings ${isUserType3 ? 'WHERE user_Code = @usercode' : ''}) AS Flight,
 (
  SELECT COUNT(*)
  FROM HotelBookings
  WHERE BookingType = 'Hotel'
  ${isUserType3 ? "AND usercode = @usercode" : ""}
) AS Hotel
,(
  SELECT COUNT(*)
  FROM HotelBookings
  WHERE BookingType = 'Package'
  ${isUserType3 ? "AND usercode = @usercode" : ""}
) AS Package
,
   
    (SELECT COUNT(*) FROM VisaProcess   ${isUserType3 ? 'WHERE usercode = @usercode' : ''}) AS Visa;
`;


    const result = await request.query(query);
    return result.recordset[0];
  } catch (error) {
    console.error("Error fetching booking counts:", error);
    throw error;
  }
  
}

 static async getAllBookingDatesAndIds(id, userType) {
  try {
    const request = new sql.Request();
    request.input("userCode", sql.NVarChar(50), id);

    let query = `
      SELECT 'Flight' AS BookingType, id AS BookingId, createdAt AS BookingDate 
      FROM FlightBookings
      ${userType === 3 ? "WHERE user_Code = @userCode" : ""}
      
      UNION ALL

      SELECT 'Hotel' AS BookingType, BookingId, CreatedOn AS BookingDate 
      FROM HotelBookings
      ${userType === 3 ? "WHERE userCode = @userCode" : ""}

      UNION ALL

      SELECT 'Package' AS BookingType, BookingId, CreatedOn AS BookingDate 
      FROM Packagebooking
      ${userType === 3 ? "WHERE userCode = @userCode" : ""}

      UNION ALL

      SELECT 'Visa' AS BookingType, visa_id AS BookingId, created_on AS BookingDate 
      FROM VisaProcess
      ${userType === 3 ? "WHERE userCode = @userCode" : ""}
      
      ORDER BY BookingDate ASC;
    `;

    const result = await request.query(query);
    return result.recordset;
  } catch (error) {
    console.error("Error in BookingModel:", error);
    throw error;
  }
}
static async createHotelBooking2(bookingData, rooms, cities) {
  try {
    const pool = await connectDB();
    const {
      bookingPackageType, bookingStatus, budgetRange, mealPlan,
      mobileNumber, name, pnrCode, remarks, travelFrom, travelTo
    } = bookingData;

    const request = new sql.Request(pool);
    const result = await request
      .input("BookingType", sql.NVarChar, bookingPackageType)
      .input("Country", sql.NVarChar, cities[0].country)
      .input("City", sql.NVarChar, cities[0].city)
      .input("CheckInDate", sql.Date, travelFrom)
      .input("CheckOutDate", sql.Date, travelTo)
      .input("BudgetRange", sql.NVarChar, budgetRange)
      .input("MealPlan", sql.NVarChar, mealPlan)
      .input("BookingStatus", sql.NVarChar, bookingStatus)
      .input("Remarks", sql.NVarChar, remarks)
      .input("CustomerName", sql.NVarChar, name)
      .input("mobileNumber", sql.NVarChar, mobileNumber)
      .query(`
        INSERT INTO HotelBookings (
          BookingType, Country, City, CheckInDate, CheckOutDate,
          BudgetRange, MealPlan, BookingStatus, Remarks,
          CustomerName, mobileNumber
        )
        OUTPUT INSERTED.BookingId
        VALUES (
          @BookingType, @Country, @City, @CheckInDate, @CheckOutDate,
          @BudgetRange, @MealPlan, @BookingStatus, @Remarks,
          @CustomerName, @mobileNumber
        )
      `);

    const bookingId = result.recordset[0].BookingId;

    // Rooms insert
    for (const room of rooms) {
      const roomRequest = new sql.Request(pool);
      await roomRequest
        .input("HotelBookingId", sql.Int, bookingId)
        .input("RoomNumber", sql.Int, 1)
        .input("Adults", sql.Int, room.adults)
        .input("CWB", sql.Int, room.cwb)
        .input("CNB", sql.Int, room.cnb)
        .input("Infants", sql.Int, room.infants)
        .input("bookingType", sql.NVarChar, bookingPackageType)
        .input("cityId", sql.Int, null)
        .query(`
          INSERT INTO HotelBookingRooms (
            HotelBookingId, RoomNumber, Adults, CWB, CNB, Infants,
            bookingType, cityId
          ) VALUES (
            @HotelBookingId, @RoomNumber, @Adults, @CWB, @CNB, @Infants,
            @bookingType, @cityId
          )
        `);
    }

    // Cities insert
    for (const city of cities) {
      const cityRequest = new sql.Request(pool);
      await cityRequest
        .input("booking_id", sql.Int, bookingId)
        .input("booking_type", sql.NVarChar, bookingPackageType)
        .input("city", sql.NVarChar, city.city)
        .input("country", sql.NVarChar, city.country)
        .input("TravelFrom", sql.Date, travelFrom)
        .input("TravelTo", sql.Date, travelTo)
        .query(`
          INSERT INTO HotelBooking_Cities (
            booking_id, booking_type, city, country, TravelFrom, TravelTo
          ) VALUES (
            @booking_id, @booking_type, @city, @country, @TravelFrom, @TravelTo
          )
        `);
    }

    return { success: true, bookingId };
  } catch (error) {
    console.error("createHotelBooking Error:", error);
    return { success: false, error };
  }
}

static async getBookingById2(id) {
  try {
    const pool = await connectDB();

    const booking = await pool.request()
      .input("BookingId", sql.Int, id)
      .query(`SELECT * FROM HotelBookings WHERE BookingId = @BookingId`);

    const rooms = await pool.request()
      .input("HotelBookingId", sql.Int, id)
      .query(`SELECT * FROM HotelBookingRooms WHERE HotelBookingId = @HotelBookingId`);

    const cities = await pool.request()
      .input("booking_id", sql.Int, id)
      .query(`SELECT * FROM HotelBooking_Cities WHERE booking_id = @booking_id`);

    return {
      success: true,
      data: {
        booking: booking.recordset[0],
        rooms: rooms.recordset,
        cities: cities.recordset,
      },
    };
  } catch (error) {
    console.error("getBookingById Error:", error);
    return { success: false, error };
  }
}

static async updateHotelBooking2(id, updatedData) {
  try {
    const pool = await connectDB();
    const {
      bookingPackageType, bookingStatus, budgetRange,
      mealPlan, remarks, travelFrom, travelTo
    } = updatedData;

    await pool.request()
      .input("BookingId", sql.Int, id)
      .input("BookingType", sql.NVarChar, bookingPackageType)
      .input("CheckInDate", sql.Date, travelFrom)
      .input("CheckOutDate", sql.Date, travelTo)
      .input("BudgetRange", sql.NVarChar, budgetRange)
      .input("MealPlan", sql.NVarChar, mealPlan)
      .input("BookingStatus", sql.NVarChar, bookingStatus)
      .input("Remarks", sql.NVarChar, remarks)
      .query(`
        UPDATE HotelBookings
        SET BookingType = @BookingType,
            CheckInDate = @CheckInDate,
            CheckOutDate = @CheckOutDate,
            BudgetRange = @BudgetRange,
            MealPlan = @MealPlan,
            BookingStatus = @BookingStatus,
            Remarks = @Remarks
        WHERE BookingId = @BookingId
      `);

    return { success: true };
  } catch (error) {
    console.error("updateHotelBooking Error:", error);
    return { success: false, error };
  }
}

static async createHotelBooking2(data) {
  try {
    const pool = await connectDB(); // Ensure connection

    const request = new sql.Request(pool);
    const result = await request
      .input('mobileNumber', sql.VarChar, data.mobileNumber)
      .input('CustomerName', sql.VarChar, data.name)
      .input('bookingPackageType', sql.VarChar, data.bookingPackageType)
      .input('BudgetRange', sql.VarChar, data.budgetRange)
      .input('MealPlan', sql.VarChar, data.mealPlan)
      .input('BookingStatus', sql.VarChar, data.bookingStatus)
      .input('Remarks', sql.VarChar, data.remarks)
      .input('CreatedOn', sql.DateTime, new Date())
      .query(`
        INSERT INTO HotelBookings 
          (mobileNumber, CustomerName, bookingPackageType, BudgetRange, MealPlan, BookingStatus, Remarks, CreatedOn)
        OUTPUT INSERTED.BookingId
        VALUES 
          (@mobileNumber, @CustomerName, @bookingPackageType, @BudgetRange, @MealPlan, @BookingStatus, @Remarks, @CreatedOn)
      `);

    return result.recordset[0].BookingId;
  } catch (error) {
    console.error('❌ Error in createHotelBooking:', error);
    throw error;
  }
}

static async createBookingCity(bookingId, city, bookingType) {
  try {
    const pool = await connectDB(); // ensure connection is active

    const request = new sql.Request(pool);
    const result = await request
      .input('booking_id', sql.Int, bookingId)
      .input('booking_type', sql.VarChar, bookingType)
      .input('city', sql.VarChar, city.city)
      .input('country', sql.VarChar, city.country)
      .input('TravelFrom', sql.Date, city.travelFrom ? new Date(city.travelFrom) : null)
      .input('TravelTo', sql.Date, city.travelTo ? new Date(city.travelTo) : null)
      .query(`
        INSERT INTO HotelBooking_Cities 
          (booking_id, booking_type, city, country, TravelFrom, TravelTo)
        OUTPUT INSERTED.city_id
        VALUES 
          (@booking_id, @booking_type, @city, @country, @TravelFrom, @TravelTo)
      `);

    return result.recordset[0].city_id;
  } catch (error) {
    console.error('❌ Error in createBookingCity:', error);
    throw error;
  }
}

static async createBookingRoom(bookingId, cityId, room, bookingType) {
  try {
    const pool = await connectDB(); // ensure connection

    const request = new sql.Request(pool);
    await request
      .input('HotelBookingId', sql.Int, bookingId)
      .input('RoomNumber', sql.Int, 1) // Default room number since it's not provided in room data
      .input('Adults', sql.Int, room.adults || 0)
      .input('CWB', sql.Int, room.cwb || 0)
      .input('CNB', sql.Int, room.cnb || 0)
      .input('Infants', sql.Int, room.infants || 0)
      .input('bookingType', sql.VarChar, bookingType)
      .input('cityId', sql.Int, cityId)
      .query(`
        INSERT INTO HotelBookingRooms 
          (HotelBookingId, RoomNumber, Adults, CWB, CNB, Infants, bookingType, cityId)
        VALUES 
          (@HotelBookingId, @RoomNumber, @Adults, @CWB, @CNB, @Infants, @bookingType, @cityId)
      `);
  } catch (error) {
    console.error('❌ Error in createBookingRoom:', error);
    throw error;
  }
}
  
  
}

module.exports = Booking;


