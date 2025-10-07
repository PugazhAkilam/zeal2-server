const { sql } = require('../config/database');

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
    } = req.body;

    const request = new sql.Request();

    // Insert into HotelBookings
    request.input('BookingType', sql.VarChar, bookingPackageType);
    request.input('BudgetRange', sql.VarChar, budgetRange);
    request.input('MealPlan', sql.VarChar, mealPlan);
    request.input('BookingStatus', sql.VarChar, bookingStatus);
    request.input('Remarks', sql.VarChar, remarks);

    request.input('CustomerName', sql.VarChar, name);
    request.input('mobileNumber', sql.VarChar, mobileNumber);
    request.input('bookingname', sql.VarChar, name);
    request.input('isActive', sql.Bit, 1);

    const bookingInsertQuery = `
      INSERT INTO HotelBookings (
        BookingType, BudgetRange, MealPlan, BookingStatus,
        Remarks, CreatedOn, UpdatedAt, CustomerName,
        mobileNumber, bookingname, isActive
      )
      OUTPUT INSERTED.BookingId
      VALUES (
        @BookingType, @BudgetRange, @MealPlan, @BookingStatus,
        @Remarks, GETDATE(), GETDATE(), @CustomerName,
        @mobileNumber, @bookingname, @isActive
      )
    `;

    const result = await request.query(bookingInsertQuery);
    const bookingId = result.recordset[0].BookingId;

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
      cityRequest.input('TravelFrom', sql.Date, new Date(travelFrom));
      cityRequest.input('TravelTo', sql.Date, new Date(travelTo));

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
      for (const room of rooms) {
        const {
          RoomNumber,
          Adults,
          CWB,
          CNB,
          Infants
        } = room;

        const roomRequest = new sql.Request();
        roomRequest.input('HotelBookingId', sql.Int, bookingId);
        roomRequest.input('RoomNumber', sql.VarChar, RoomNumber);
        roomRequest.input('Adults', sql.Int, Adults || 0);
        roomRequest.input('CWB', sql.Int, CWB || 0);
        roomRequest.input('CNB', sql.Int, CNB || 0);
        roomRequest.input('Infants', sql.Int, Infants || 0);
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
      }
    }

    res.status(200).json({ message: 'Booking saved successfully', bookingId });
  } catch (error) {
    console.error('❌ Error in createHotelBooking:', error);
    res.status(500).json({ message: 'Error saving booking', error: error.message });
  }
};

module.exports = { createHotelBooking };
