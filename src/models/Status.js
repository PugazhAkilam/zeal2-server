const sql = require('mssql');
const { sql: sqlConnection } = require('../config/database');

class Status {
  static async getAllStatuses() {
    try {
      // Use the sql instance directly instead of getConnection
      const result = await sqlConnection.query(`SELECT Id, BkgTyp_Id, Stat_Desc, Stat_SDesc, active_Flag 
                FROM Status
                WHERE active_Flag = 1`);
      return result.recordset;
    } catch (error) {
      console.error('Error fetching statuses:', error);
      throw error;
    }
  }

  static async getStatusesByBookingType(bookingTypeId) {
    try {
      // Use the sql instance directly instead of getConnection
      const request = new sqlConnection.Request();
      const result = await request
        .input('bookingTypeId', sql.Int, bookingTypeId)
        .query(`SELECT Id, BkgTyp_Id, Stat_Desc, Stat_SDesc, active_Flag 
                FROM Status
                WHERE BkgTyp_Id = @bookingTypeId AND active_Flag = 1`);
      return result.recordset;
    } catch (error) {
      console.error('Error fetching statuses by booking type:', error);
      throw error;
    }
  }
    // New method to get all unique booking statuses (for sub-tabs)
    static async getUniqueBookingStatuses() {
      try {
        const request = new sqlConnection.Request();
        const query = `
          SELECT DISTINCT BookingStatus AS status FROM HotelBookings WHERE BookingStatus != 'pending'
          UNION
          SELECT DISTINCT bookingStatus AS status FROM FlightBookings WHERE bookingStatus != 'pending'
          UNION
          SELECT DISTINCT Status AS status FROM TravelPackageBookings WHERE Status != 'pending'
          UNION
          SELECT DISTINCT visa_status AS status FROM VisaProcess WHERE visa_status != 'pending'
        `;
        
        const result = await request.query(query);
        return result.recordset.map(item => item.status);
      } catch (error) {
        console.error('Error fetching unique booking statuses:', error);
        throw error;
      }
    }
  // Add this new method to get unique booking statuses for a specific booking type
static async getUniqueBookingStatusesByType(bookingType) {
  try {
    const request = new sqlConnection.Request();
    let query = '';
    
    if (bookingType === 'HotelBookings') {
      query = `SELECT DISTINCT BookingStatus AS status FROM HotelBookings WHERE BookingStatus != 'pending'`;
    }else if (bookingType === 'FlightBookings') {
      query = `SELECT DISTINCT bookingStatus AS status FROM FlightBookings WHERE bookingStatus != 'pending'`;
    } 
    else if (bookingType === 'PackageBookings') {
      query = `SELECT DISTINCT bookingStatus AS status FROM Packagebooking WHERE bookingStatus != 'pending'`;
    } else if (bookingType === 'TravelPackageBookings') {
      query = `SELECT DISTINCT Status AS status FROM TravelPackageBookings WHERE Status != 'pending'`;
    } else if (bookingType === 'VisaProcess') {
      query = `SELECT DISTINCT visa_status AS status FROM VisaProcess WHERE visa_status != 'pending'`;
    } else {
      return [];
    }
    
    const result = await request.query(query);
    return result.recordset.map(item => item.status);
  } catch (error) {
    console.error(`Error fetching unique booking statuses for ${bookingType}:`, error);
    throw error;
  }
}
    // New method to get booking data by type and user ID
    static async getBookingsByTypeAndUser(bookingType, userId) {
      try {
        const request = new sqlConnection.Request();
        request.input('userId', sql.NVarChar, userId);
        
        let query = '';
        
        if (bookingType === 'HotelBookings') {
          query = `
            SELECT 
              h.*, 
              (
                SELECT 
                  r.RoomNumber, r.Adults, r.CWB, r.CNB, r.Infants
                FROM HotelBookingRooms r
                WHERE r.HotelBookingId = h.BookingId
                FOR JSON PATH
              ) AS RoomsJson
            FROM HotelBookings h
            WHERE BookingStatus != 'pending' AND queryByUserCode = @userId
            ORDER BY CreatedOn DESC
          `;
        }else  if (bookingType === 'PackageBookings') {
          query = `
            SELECT 
              h.*, 
              (
                SELECT 
                  r.RoomNumber, r.Adults, r.CWB, r.CNB, r.Infants
                FROM PackagebookingRooms r
                WHERE r.HotelBookingId = h.BookingId
                FOR JSON PATH
              ) AS RoomsJson
            FROM Packagebooking h
           WHERE BookingStatus != 'pending' AND queryByUserCode = @userId
            ORDER BY CreatedOn DESC
          `;
        }
         else if (bookingType === 'FlightBookings'){
          query = `
          SELECT 
          f.*,(
             select fc.CityOrder, fc.FromCity, fc.ToCity
             from FlightBookingCities fc
             WHERE fc.FlightBookingId = f.id
             FOR JSON PATH
          ) AS CityNames
           from FlightBookings f
          WHERE bookingStatus != 'pending' AND queryByUserCode = @userId
          ORDER BY createdAt DESC
        `;
        }
        else if (bookingType === 'TravelPackageBookings'){
          query = `
          SELECT 
           * from TravelPackageBookings t
          WHERE Status != 'pending' AND queryByUserCode = @userId
          ORDER BY CreatedOn DESC
        `;
        }
        else if (bookingType === 'VisaProcess'){
            // For Visa bookings
            query = `
            SELECT 
     * from VisaProcess v
            WHERE visa_status != 'pending' AND queryByUserCode = @userId
            ORDER BY created_on DESC
          `;
        }
          
        
         else {
          // If no specific type is provided, return empty array
          return [];
        }
        
        const result = await request.query(query);
        return result.recordset;
      } catch (error) {
        console.error(`Error fetching ${bookingType} bookings:`, error);
        throw error;
      }
    }

    static async getFlightBookingCities(flightBookingId) {
      const request = new sql.Request();
      const query = `
      SELECT 
    Id AS CityId,
    FlightBookingId,
    CityOrder,
    FromCity,
    ToCity,
    FORMAT(DepartureDate, 'yyyy-MM-dd') AS DepartureDate,
    FORMAT(ReturnDate, 'yyyy-MM-dd') AS ReturnDate
FROM FlightBookingCities
 WHERE FlightBookingId = @FlightBookingId and isActive=1
ORDER BY CityOrder;

      `;
    
      request.input('FlightBookingId', sql.Int, flightBookingId);
      const result = await request.query(query);
      return result.recordset;
    }
    //insert new status

  static async insertStatus(statusName, bookingTypeId) {
    try {
      const request = new sqlConnection.Request();
      request.input("statusName", sql.NVarChar, statusName);
      request.input("bookingTypeId", sql.Int, bookingTypeId);
      const result = await request.query(`
          Insert into Status (Stat_Desc, BkgTyp_Id, Stat_SDesc, active_Flag,created_By,created_Date)
          VALUES (@statusName, @bookingTypeId, @statusName, 1,1,GETDATE());`);
      return result.rowsAffected > 0;
    } catch (error) {
      console.error(`Error inserting status :`, error);
      throw error;
    }
  }

  //edit status
  static async editStatus(id, statusName) {
    try {
      const request = new sqlConnection.Request();
      request.input("id", sql.Int, id);
      request.input("statusName", sql.NVarChar, statusName);
      const result = await request.query(`
          update Status
          set Stat_Desc=@statusName, Stat_SDesc=@statusName
          where Id=@id`);
      return result.rowsAffected > 0;
    } catch (error) {
      console.error(`Error editing status :`, error);
      throw error;
    }
  }

  //delete status
  static async deleteStatus(id) {
    try {
      const request = new sqlConnection.Request();
      request.input("id", sql.Int, id);
    
      const result = await request.query(`
        update Status
        set active_Flag=0
        where Id=@id`);
      return result.rowsAffected > 0;
    } catch (error) {
      console.error(`Error deleting status :`, error);
      throw error;
    }
  }


  //insert new location
  static async insertLocation(category, tripType, city, country, bookingTypeId){
    try{
      const request = new sqlConnection.Request();
      request.input("category", sql.NVarChar, category);
      request.input("tripType", sql.NVarChar, tripType);  
      request.input("city", sql.NVarChar, city);
      request.input("country", sql.NVarChar, country);
      request.input("bookingTypeId", sql.Int, bookingTypeId);
      const result= await request.query(`
        INSERT INTO Location (BkgTyp_Id,BkgType,Trip_Type,Country,City,active_Flag,created_By,created_Date)
        VALUES (@bookingTypeId, @category, @tripType, @country, @city, 1, 1, GETDATE());`);
      return result.rowsAffected > 0;
    
    }catch(error){
      console.error(`Error inserting new location:`, error);
      throw error;
    }
  }

  //get all locations by booking type id
  static async getLocationsByBookingType(bookingTypeId,category,tripType){
    try{
      const request = new sqlConnection.Request();
      let query="";
      request.input("bookingTypeId",sql.Int,bookingTypeId);
      request.input("category",sql.NVarChar,category);
      request.input("tripType",sql.NVarChar,tripType);
      
      if((category === 'Hotel' || category==='Travel') && (tripType==='Domestic')){
        query= `select Id,city from Location where BkgTyp_Id=@bookingTypeId and Trip_Type=@tripType and active_Flag=1`;
      }else if(category ==='Visa' ){
        query=`select Id,country from Location where BkgTyp_Id=@bookingTypeId and active_Flag=1 `;
      }else if(category ==='Travel' && tripType==='International'){
        query=`select Id,country from Location where BkgTyp_Id=@bookingTypeId and Trip_Type=@tripType and active_Flag=1`;
      }else if(category ==='Hotel' && tripType==='International'){
        query=`select Id,city,country from Location where BkgTyp_Id=@bookingTypeId and Trip_Type=@tripType and active_Flag=1`
      }else{
        return [];
      }
      const result = await request.query(query);
      console.log(result);
      return result.recordset;

      
    }catch(error){
      console.error(`Error fetching locations:`,error);
      throw error;
    }
  }

  //edit location
  static async updateLocations(id,category,tripType,city,country){
    try{
      const request= new sqlConnection.Request();
      let query="";
      request.input("id",sql.Int,id);
      request.input("category",sql.NVarChar,category);
      request.input("tripType",sql.NVarChar,tripType);
      request.input("city",sql.NVarChar,city);
      request.input("country",sql.NVarChar,country);

      if((category === 'Hotel' || category==='Travel') && (tripType==='Domestic')){
        query= `update Location
        set City=@city
        where id=@id`;
      }else if(category ==='Visa' ){
        query=`update Location
        set Country=@country
        where id=@id`;
      }else if(category ==='Travel' && tripType==='International'){
        query=`update Location
        set Country=@country
        where id=@id`;
      }else if(category ==='Hotel' && tripType==='International'){
        query=`update Location
        set Country=@country,City=@city
        where id=@id`
      }else{
        return [];
      }

      const result = await request.query(query);
      return result.rowsAffected > 0;

    }catch(error){
      console.error(`Error updating locations:`,error);
      throw error;
    }
  }

  //delete a location
  static async deleteLocation(id){
    try{
      const request= new sqlConnection.Request();
      request.input("id",sql.Int,id)
      const result = await request.query(`
        update Location
        set active_Flag=0
        where Id=@id;`)
      return result.rowsAffected > 0;
      
    }catch(error){
      console.error(`Error deleting location:`,error)
      throw error;
    }
  }

  // Generate a unique region id
  static async generateRegionId() {
    try {
      const result = await sql.query`
        SELECT MAX(Region_Id) AS LastId FROM Location WHERE Region_Id IS NOT NULL
      `;
      
      const lastCode = result.recordset[0].LastId;
      if(!lastCode)
        return 'REG001';
      const numPart = parseInt(lastCode.substring(3));
      const newNumPart = numPart + 1;
      return `REG${newNumPart.toString().padStart(3, '0')}`;
    } catch (error) {
      console.error('Error generating regon id:', error);
      throw error;
    }
  }

  //add region
  // add region 
// service
static async addRegion(region, bookingType, code) {
  try {
    const request = new sqlConnection.Request();

    const codeLower = code.toLowerCase();
    const regionLower = region.toLowerCase();
    // Check if Region_Id already exists (unique)
    const checkRegion = await request
      .input("regionId", sql.NVarChar, codeLower)
      .input("region", sql.NVarChar, regionLower)
      .query(`
        SELECT 1 
        FROM Location 
        WHERE  LOWER(Region_Id) = @regionId
      `);

    if (checkRegion.recordset.length > 0) {
      // custom validation error
      const error = new Error(`Region Id '${code}' already exists.`);
      error.statusCode = 400; // bad request
      throw error;
    }

    // Insert new region
    const insertRequest = new sqlConnection.Request();
    insertRequest.input("region", sql.NVarChar, region);
    insertRequest.input("bookingType", sql.NVarChar, bookingType);
    insertRequest.input("regionId", sql.NVarChar, code);

    const result = await insertRequest.query(`
      INSERT INTO Location 
        (BkgTyp_Id, BkgType, Trip_Type, City, Region_Id, Region_Name, active_Flag, created_By, created_Date)
      VALUES 
        (5, 'Flight', @bookingType, @region, @regionId, @region, 1, 1, GETDATE());
    `);

    return result.rowsAffected > 0;
  } catch (error) {
    console.error(`Error inserting location:`, error);
    throw error;
  }
}


  // static async addRegion(region,bookingType,code){
  //   try{
  //     const request = new sqlConnection.Request();
  //     const regionId = await this.generateRegionId();
  //     request.input("region",sql.NVarChar,region)
  //     request.input("bookingType",sql.NVarChar,bookingType)
  //     request.input("regionId",sql.NVarChar,code)
  //     const result= await request.query(`
  //       insert into Location (BkgTyp_Id,BkgType,Trip_Type,City,Region_Id,Region_Name,active_Flag,created_By,created_Date)
  //       values(5,'Flight',@bookingType,@region,@regionId,@region,1,1,GETDATE());`)
  //     return result.rowsAffected > 0;

  //   }catch(error){
  //     console.error(`Error inserting location:`,error)
  //     throw error;
  //   }
  // }

  //get all regions
   //get all regions
   static async getAllRegions(bookingType){
    try{
      const request = new sqlConnection.Request();
      let query = `
       select Id,Region_Name,Trip_Type,BkgTyp_Id,Region_Id from Location where Region_Id is not null and active_Flag=1 order by id desc`;
      
      // If bookingType is provided, filter by it
      // if (bookingType) {
      //   query += ` and Trip_Type = @bookingType`;
      //   request.input('bookingType', sqlConnection.NVarChar, bookingType);
      // }
      
      const result = await request.query(query);
      console.log(result);
      return result.recordset;
    }catch(error){
      console.error('Error fetching regions:',error)
      throw error;
    }
  }

  //edit region by id
  static async updateRegion(id,region,code){
    try{

      const request= new sqlConnection.Request();
      
       const codeLower = code.toLowerCase();
    const regionLower = region.toLowerCase();
      const checkRegion = await request
      .input("regionId", sql.NVarChar, codeLower)
      .input("region", sql.NVarChar, regionLower)
      .query(`
        SELECT 1 
        FROM Location 
        WHERE   LOWER(Region_Id) = @regionId
      `);

    if (checkRegion.recordset.length > 0) {
      // custom validation error
      const error = new Error(`Region Id '${code}' already exists.`);
      error.statusCode = 400; // bad request
      throw error;
    }

     const UpdateRequest = new sqlConnection.Request();
      UpdateRequest.input('id',sql.Int,id)
      UpdateRequest.input('region',sql.NVarChar,region)
      UpdateRequest.input('code',sql.NVarChar,code)
      const result = await UpdateRequest.query(`
        update Location
        set Region_Name = @region
        ,Region_Id=@code
        where Id=@id`)
      return result.rowsAffected > 0;
    }catch(error){
      console.error('Error updating region:',error)
      throw error;
    }
  }

  //delete region by id
  static async deleteRegion(id){
    try{
      const request= new sqlConnection.Request();
      request.input('id',sql.Int,id);
      const result =  await request.query(`
        update Location
        set active_Flag=0
        where Id=@id`)
      return result.rowsAffected > 0;
    }catch(error){
      console.error('Error deleting region:',error);
      throw error;
    }
  }
    
}

module.exports = Status;