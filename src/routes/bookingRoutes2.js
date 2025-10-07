const express = require('express');
const router = express.Router();
const {connectDB,sql} = require('../config/database');
const  Booking =require("../models/Booking");
const authMiddleware = require('../middleware/auth');
// Protected routes - require authentication
// server.js - Node.js Express API with MSSQL



// Helper function to get table and conditions based on tab
const getTableConfig = (tab) => {
  switch (tab.toLowerCase()) {
    case 'flight':
      return {
        table: 'FlightBookings',
        condition: '' // No additional condition for flights
      };
    case 'hotel':
      return {
        table: 'HotelBookings',
        condition: "AND BookingType = 'Hotel'"
      };
    case 'package':
      return {
        table: 'HotelBookings',
        condition: "AND BookingType = 'Package'"
      };
    case 'visa':
      return {
        table: 'VisaProcess',
        condition: '' // No additional condition for visa
      };
    default:
      throw new Error('Invalid tab specified');
  }
};

// API Routes
//0.all
// 1. Get Flight Bookings
router.get('/All', async (req, res) => {
  try {
    const { status } = req.query;

//     let query = `
// WITH CombinedBookings AS (
//     -- ✅ TravelPackage
//     SELECT 
//         'TravelPackage' AS SourceType,
//         CAST('TravelPackage_' + CAST(BookingId AS VARCHAR) AS VARCHAR) AS UniqueId,
//         BookingId, PackageType, Countries, City,
//         CheckInDate, CheckOutDate, HotelName, CAST(HotelRating AS NVARCHAR(50)) AS HotelRating, 
//         Adults, Children, Infants, CAST(childrenAges AS NVARCHAR(50)) AS ChildrenAges, 
//         Budget, MealPlan, Status AS bookingStatus,
//         OrgId AS OrganizationId, UserId AS UserCode, Remarks, CreatedOn, UpdatedOn,
//         bookingname, isActive, NULL AS VisaType, NULL AS MobileNumber,
//         NULL AS DepartureDate, NULL AS ReturnDate, NULL AS TripType, NULL AS FareType,
//         NULL AS Segment1Date, NULL AS Segment2Date, NULL AS Segment3Date,
//         updatedAt, queryStatus, queryByUserCode, customername, cnfCode, 
//         reissues, is_reissues, QueryType, cnfCode AS oldPnrCode
//     FROM TravelPackageBookings

//     UNION ALL

//     -- ✅ Visa
//     SELECT 
//         'Visa' AS SourceType,
//         CAST('Visa_' + CAST(visa_id AS VARCHAR) AS VARCHAR) AS UniqueId,
//         visa_id AS BookingId, NULL, countries, NULL,
//         NULL, NULL, NULL, NULL, adults, children, infants,  
//         CAST(children_ages AS NVARCHAR(50)) AS ChildrenAges, 
//         NULL, NULL, visa_status,
//         OrganizationId, usercode, remarks, created_on, NULL,
//         bookingname, isActive, visa_type, mobile_number,
//         travel_date, NULL, NULL, NULL, NULL, NULL, NULL,
//         updatedAt, queryStatus, queryByUserCode, CustomerName, cnfCode, 
//         reissues, is_reissues, QueryType,
//         (
//             SELECT TOP 1 v.cnfCode
//             FROM VisaProcess v
//             WHERE v.visa_id = vp.reissues
//         ) AS oldPnrCode
//     FROM VisaProcess vp

//     UNION ALL

//     -- ✅ Flight
//     SELECT 
//         'Flight' AS SourceType,
//         CAST('Flight_' + CAST(id AS VARCHAR) AS VARCHAR) AS UniqueId,
//         id AS BookingId, NULL, NULL, NULL,
//         NULL, NULL, NULL, NULL, adults, children, infants, 
//         CAST(childrenAges AS NVARCHAR(50)) AS ChildrenAges, 
//         NULL, NULL, bookingStatus,
//         organization_Id, user_Code, remarks, createdAt, updatedAt,
//         bookingname, isActive, NULL, mobileNumber,
//         departureDate, returnDate, tripType, fareType,
//         segment1Date, segment2Date, segment3Date,
//         updatedAt, queryStatus, queryByUserCode, CustomerName, cnfCode, 
//         reissues, is_reissues, QueryType,
//         (
//             SELECT TOP 1 fb.cnfCode
//             FROM FlightBookings fb
//             WHERE fb.id = f.reissues
//         ) AS oldPnrCode
//     FROM FlightBookings f

//     UNION ALL

//     -- ✅ Hotel
//     SELECT 
//         'Hotel' AS SourceType,
//         CAST('Hotel_' + CAST(BookingId AS VARCHAR) AS VARCHAR) AS UniqueId,
//         BookingId, BookingType AS PackageType, Country, City,
//         CheckInDate, CheckOutDate, HotelName, CAST(HotelStarRating AS NVARCHAR(50)) AS HotelRating, 
//         NULL, Children, Infants, CAST(AgeOfChildren AS NVARCHAR(50)) AS ChildrenAges, 
//         BudgetRange, MealPlan, BookingStatus,
//         organizationId, userCode, Remarks, CreatedOn, NULL,
//         bookingname, isActive, NULL, mobileNumber,
//         NULL, NULL, NULL, NULL, NULL, NULL, NULL,
//         updatedAt, queryStatus, queryByUserCode, CustomerName, cnfCode, 
//         reissues, is_reissues, QueryType,
//         (
//             SELECT TOP 1 hb.cnfCode
//             FROM HotelBookings hb
//             WHERE hb.BookingId = h.reissues
//         ) AS oldPnrCode
//     FROM HotelBookings h
//     WHERE BookingType = 'Hotel'

//     UNION ALL

//     -- ✅ Package (Hotel type = Package)
//     SELECT 
//         'Package' AS SourceType,
//         CAST('Package_' + CAST(BookingId AS VARCHAR) AS VARCHAR) AS UniqueId,
//         BookingId, BookingType AS PackageType, Country, City,
//         CheckInDate, CheckOutDate, HotelName, CAST(HotelStarRating AS NVARCHAR(50)) AS HotelRating, 
//         NULL, Children, Infants, CAST(AgeOfChildren AS NVARCHAR(50)) AS ChildrenAges, 
//         BudgetRange, MealPlan, BookingStatus,
//         organizationId, userCode, Remarks, CreatedOn, NULL,
//         bookingname, isActive, NULL, mobileNumber,
//         NULL, NULL, NULL, NULL, NULL, NULL, NULL,
//         updatedAt, queryStatus, queryByUserCode, CustomerName, cnfCode, 
//         reissues, is_reissues, QueryType,
//         (
//             SELECT TOP 1 hb.cnfCode
//             FROM HotelBookings hb
//             WHERE hb.BookingId = h.reissues
//         ) AS oldPnrCode
//     FROM HotelBookings h
//     WHERE BookingType = 'Package'
// )

// -- ✅ Final SELECT
// SELECT 
//     cb.*, 
//     um.user_Name AS UserName,
//     um2.user_name AS UpdatedUser,
//     dbo.FormatMinutes(DATEDIFF(MINUTE, cb.CreatedOn, qt.update_Time)) AS duration
// FROM CombinedBookings cb
// LEFT JOIN user_MASTER um  ON cb.UserCode = um.user_code
// LEFT JOIN user_MASTER um2 ON cb.queryByUserCode = um2.user_code
// LEFT JOIN (
//     SELECT qt1.* 
//     FROM Query_Track qt1
//     WHERE qt1.id IN (SELECT MAX(id) FROM Query_Track GROUP BY orderid)
// ) qt ON cb.BookingId = qt.orderid AND qt.bookingType = cb.SourceType
// ORDER BY cb.CreatedOn DESC;



	 

//     `;
    
  let query=`

  WITH CombinedBookings AS ( 
    -- ✅ TravelPackage
    SELECT 
        'TravelPackage' AS SourceType,
        CAST('TravelPackage_' + CAST(tp.BookingId AS VARCHAR) AS VARCHAR) AS UniqueId,
        tp.BookingId, tp.PackageType, tp.Countries, tp.City,
        tp.CheckInDate, tp.CheckOutDate, tp.HotelName, CAST(tp.HotelRating AS NVARCHAR(50)) AS HotelRating, 
        tp.Adults, tp.Children, tp.Infants, CAST(tp.childrenAges AS NVARCHAR(50)) AS ChildrenAges, 
        tp.Budget, tp.MealPlan, tp.Status AS bookingStatus,
        tp.OrgId AS OrganizationId, tp.UserId AS UserCode, tp.Remarks, tp.CreatedOn, tp.UpdatedOn,
        tp.bookingname, tp.isActive, NULL AS VisaType, NULL AS MobileNumber,
        NULL AS DepartureDate, NULL AS ReturnDate, NULL AS TripType, NULL AS FareType,
        NULL AS Segment1Date, NULL AS Segment2Date, NULL AS Segment3Date,
        tp.updatedAt, tp.queryStatus, tp.queryByUserCode, tp.customername, tp.cnfCode, 
        tp.reissues, tp.is_reissues, tp.QueryType, tp.cnfCode AS oldPnrCode, NULL as QuoteGiven, NULL as FlightCity
    FROM TravelPackageBookings tp

    UNION ALL

    -- ✅ Visa
    SELECT 
        'Visa' AS SourceType,
        CAST('Visa_' + CAST(vp.visa_id AS VARCHAR) AS VARCHAR) AS UniqueId,
        vp.visa_id AS BookingId, NULL, vp.countries, NULL,
        NULL, NULL, NULL, NULL, vp.adults, vp.children, vp.infants,  
        CAST(vp.children_ages AS NVARCHAR(50)) AS ChildrenAges, 
        NULL, NULL, vp.visa_status,
        vp.OrganizationId, vp.usercode, vp.remarks, vp.created_on, NULL,
        vp.bookingname, vp.isActive, vp.visa_type, vp.mobile_number,
        vp.travel_date, NULL, NULL, NULL, NULL, NULL, NULL,
        vp.updatedAt, vp.queryStatus, vp.queryByUserCode, vp.CustomerName, vp.cnfCode, 
        vp.reissues, vp.is_reissues, vp.QueryType,
        (
            SELECT TOP 1 v.cnfCode
            FROM VisaProcess v
            WHERE v.visa_id = vp.reissues
        ) AS oldPnrCode,dbo.GetQuoteGivenDuration(vp.visa_id,vp.created_on,'visa') As QuoteDuration, NULL
    FROM VisaProcess vp

    UNION ALL

    -- ✅ Flight
    SELECT 
        'Flight' AS SourceType,
        CAST('Flight_' + CAST(f.id AS VARCHAR) AS VARCHAR) AS UniqueId,
        f.id AS BookingId, NULL, NULL, NULL,
        NULL, NULL, NULL, NULL, f.adults, f.children, f.infants, 
        CAST(f.childrenAges AS NVARCHAR(50)) AS ChildrenAges, 
        NULL, NULL, f.bookingStatus,
        f.organization_Id, f.user_Code, f.remarks, f.createdAt, f.updatedAt,
        f.bookingname, f.isActive, NULL, f.mobileNumber,
        f.departureDate, f.returnDate, f.tripType, f.fareType,
        f.segment1Date, f.segment2Date, f.segment3Date,
        f.updatedAt, f.queryStatus, f.queryByUserCode, f.CustomerName, f.cnfCode, 
        f.reissues, f.is_reissues, f.QueryType,
        (
            SELECT TOP 1 fb.cnfCode
            FROM FlightBookings fb
            WHERE fb.id = f.reissues
        ) AS oldPnrCode,
        dbo.GetQuoteGivenDuration(f.id, f.createdAt,'Flight') As QuoteDuration,
        dbo.GetFlightCity(f.id) As FlightCity
    FROM FlightBookings f
    LEFT JOIN (
        SELECT qt.*
        FROM Query_Track qt
        WHERE qt.id IN (SELECT MAX(qt2.id) FROM Query_Track qt2 GROUP BY qt2.orderid)
    ) qt ON f.id = qt.orderid AND qt.bookingType='Flight'

    UNION ALL

    -- ✅ Hotel
    SELECT 
        'Hotel' AS SourceType,
        CAST('Hotel_' + CAST(h.BookingId AS VARCHAR) AS VARCHAR) AS UniqueId,
        h.BookingId, h.BookingType AS PackageType, h.Country, h.City,
        h.CheckInDate, h.CheckOutDate, h.HotelName, CAST(h.HotelStarRating AS NVARCHAR(50)) AS HotelRating, 
        NULL, h.Children, h.Infants, CAST(h.AgeOfChildren AS NVARCHAR(50)) AS ChildrenAges, 
        h.BudgetRange, h.MealPlan, h.BookingStatus,
        h.organizationId, h.userCode, h.Remarks, h.CreatedOn, NULL,
        h.bookingname, h.isActive, NULL, h.mobileNumber,
        NULL, NULL, NULL, NULL, NULL, NULL, NULL,
        h.updatedAt, h.queryStatus, h.queryByUserCode, h.CustomerName, h.cnfCode, 
        h.reissues, h.is_reissues, h.QueryType,
        (
            SELECT TOP 1 hb.cnfCode
            FROM HotelBookings hb
            WHERE hb.BookingId = h.reissues
        ) AS oldPnrCode,  dbo.GetQuoteGivenDuration(h.BookingId, h.CreatedOn,'Hotel') As QuoteDuration, NULL
    FROM HotelBookings h
    WHERE h.BookingType = 'Hotel'

    UNION ALL

    -- ✅ Package (Hotel type = Package)
    SELECT 
        'Package' AS SourceType,
        CAST('Package_' + CAST(h.BookingId AS VARCHAR) AS VARCHAR) AS UniqueId,
        h.BookingId, h.BookingType AS PackageType, h.Country, h.City,
        h.CheckInDate, h.CheckOutDate, h.HotelName, CAST(h.HotelStarRating AS NVARCHAR(50)) AS HotelRating, 
        NULL, h.Children, h.Infants, CAST(h.AgeOfChildren AS NVARCHAR(50)) AS ChildrenAges, 
        h.BudgetRange, h.MealPlan, h.BookingStatus,
        h.organizationId, h.userCode, h.Remarks, h.CreatedOn, NULL,
        h.bookingname, h.isActive, NULL, h.mobileNumber,
        NULL, NULL, NULL, NULL, NULL, NULL, NULL,
        h.updatedAt, h.queryStatus, h.queryByUserCode, h.CustomerName, h.cnfCode, 
        h.reissues, h.is_reissues, h.QueryType,
        (
            SELECT TOP 1 hb.cnfCode
            FROM HotelBookings hb
            WHERE hb.BookingId = h.reissues
        ) AS oldPnrCode,  dbo.GetQuoteGivenDuration(h.BookingId, h.CreatedOn,'package') As QuoteDuration, NULL
    FROM HotelBookings h
    WHERE h.BookingType = 'Package'
)

-- ✅ Final SELECT
SELECT 
    cb.*, 
    um.user_Name AS UserName,
    um2.user_name AS UpdatedUser,
	  dbo.FormatMinutes(DateDiff(MINUTE,cb.CreatedOn,CASE WHEN qt.querStatus = 'COMPLETED' THEN qt.update_Time ELSE GETDATE() END)) AS duration,
    dbo.FormatMinutes(DATEDIFF(MINUTE, cb.CreatedOn, qt.update_Time)) AS duration
FROM CombinedBookings cb
LEFT JOIN user_MASTER um  ON cb.UserCode = um.user_code
LEFT JOIN user_MASTER um2 ON cb.queryByUserCode = um2.user_code
LEFT JOIN (
    SELECT qt1.* 
    FROM Query_Track qt1
    WHERE qt1.id IN (SELECT MAX(qt2.id) FROM Query_Track qt2 GROUP BY qt2.orderid)
) qt ON cb.BookingId = qt.orderid AND qt.bookingType = cb.SourceType
ORDER BY cb.CreatedOn DESC;


  `;
const request = new sql.Request();
    // const pool = await connectDB();
    // const request = pool.request();

    // Add status filter if provided
    if (status && status !== 'all') {
      query += ` AND f.bookingStatus = @status`;
      request.input('status', sql.VarChar(50), status);
    }

   // query += ` ORDER BY f.CreatedAt DESC`;

    const result = await request.query(query);

    res.json({
      success: true,
      data: result.recordset,
      count: result.recordset.length,
      tab: 'flight'
    });

  } catch (error) {
    console.error('Flight bookings error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch flight bookings',
      details: error.message
    });
  }
});

// 1. Get Flight Bookings
router.get('/flight', async (req, res) => {
  try {
    const { status } = req.query;

    let query = `
SELECT 
      f.[id],f.[tripType],f.[fareType],f.[organization_Id], f.[user_Code],
      u.[user_Name] AS userName, f.[departureDate],f.[returnDate],
      f.[segment1Date],f.[segment2Date],f.[segment3Date],f.[adults],
      f.[children], f.[infants], f.[childrenAges],f.[mobileNumber],
      f.[bookingStatus], f.[remarks], f.[createdAt],
      f.[updatedAt], f.[bookingname],  qu.[user_Name] AS queryByUserName,
      f.[isActive], f.[queryStatus], f.[queryByUserCode],
      f.[customername], f.[bookingType], f.[cnfCode], f.[travelDate],
      f.[reissues], f.[is_reissues], f.[QueryType],
	 qt.update_Time,
	  DateDiff(MINUTE,f.createdAt,qt.update_Time) ChkMin,
	  qt.querStatus,
      (SELECT TOP 1 fb.cnfCode FROM FlightBookings fb    WHERE fb.id = f.reissues) AS oldPnrCode,
	   dbo.FormatMinutes(DateDiff(MINUTE,f.createdAt,CASE WHEN qt.querStatus = 'COMPLETED' THEN qt.update_Time ELSE GETDATE() END)) AS duration,
	  dbo.GetQuoteGivenDuration(f.id,f.createdAt,'Flight') As QuoteDuration,
	  dbo.GetFlightCity(f.id) As FlightCity
FROM 
	FlightBookings f LEFT JOIN user_Master u     ON f.user_Code = u.user_Code 
	LEFT JOIN user_Master qu  ON f.queryByUserCode = qu.user_Code
	LEFT JOIN (Select * from Query_Track qt Where qt.id IN (Select Max(id) From Query_Track Group by orderid)) qt ON f.id = qt.orderid and qt.bookingType='Flight'
WHERE 
	f.bookingStatus NOT IN ('Cancelled', 'Issued')
    `;
    const request = new sql.Request();
    // const pool = await connectDB();
    // const request = pool.request();

    // Add status filter if provided
    if (status && status !== 'all') {
      query += ` AND f.bookingStatus = @status`;
      request.input('status', sql.VarChar(50), status);
    }

    query += ` ORDER BY f.CreatedAt DESC`;

    const result = await request.query(query);

    res.json({
      success: true,
      data: result.recordset,
      count: result.recordset.length,
      tab: 'flight'
    });

  } catch (error) {
    console.error('Flight bookings error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch flight bookings',
      details: error.message
    });
  }
});

// 2. Get Hotel Bookings
router.get('/hotel', async (req, res) => {
  try {
    const { status } = req.query;

    let query = `

	 SELECT 
      h.[BookingId] as id ,
      h.[BookingType],
      h.[Country],
      h.[City],
      h.[CheckInDate],
      h.[CheckOutDate],
      h.[HotelName],
      h.[HotelStarRating],
      h.[Adults],
      h.[Children],
      h.[Infants],
      h.[AgeOfChildren],
      h.[BudgetRange],
      h.[MealPlan],
      h.[BookingStatus] as bookingStatus,
      h.[Remarks],
      h.[CreatedOn],
      h.[organizationId],
      h.[userCode],
      u.[user_Name] AS userName,          -- ✅ main user name
      h.[bookingname],
      h.[isActive],
      h.[queryStatus],
      h.[queryByUserCode],
      qu.[user_Name] AS queryByUserName,  -- ✅ query raised by username
      h.[UpdatedAt],
      h.[CustomerName],
      h.[PrintPrice],
      h.[SellingPrice],
      h.[mobileNumber],
      h.[cnfCode],
      h.[reissues],
      h.[is_reissues],
      h.[QueryType],
      (
          SELECT TOP 1 hb.cnfCode
          FROM HotelBookings hb
          WHERE hb.BookingId = h.reissues
      ) AS oldPnrCode,
           dbo.FormatMinutes(DateDiff(MINUTE,h.CreatedOn,CASE WHEN qt.querStatus = 'COMPLETED' THEN qt.update_Time ELSE GETDATE() END)) AS duration,
	     dbo.GetQuoteGivenDuration(h.BookingId,h.CreatedOn,'Hotel') As QuoteDuration

FROM HotelBookings h
LEFT JOIN user_Master u 
       ON h.userCode = u.user_Code
LEFT JOIN user_Master qu 
       ON h.queryByUserCode = qu.user_Code
	LEFT JOIN (Select * from Query_Track qt Where qt.id IN (Select Max(id) From Query_Track Group by orderid)) qt ON h.BookingId = qt.orderid and qt.bookingType='Hotel'
WHERE  h.BookingStatus NOT IN ('Cancelled', 'Issued') and h.BookingType = 'Hotel'

    `;

    const request = new sql.Request();

    // Add status filter if provided
    if (status && status !== 'all') {
      query += ` AND h.BookingStatus = @status`;
      request.input('status', sql.VarChar(50), status);
    }

    query += ` ORDER BY h.CreatedOn DESC`;

    const result = await request.query(query);

    res.json({
      success: true,
      data: result.recordset,
      count: result.recordset.length,
      tab: 'hotel'
    });

  } catch (error) {
    console.error('Hotel bookings error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch hotel bookings',
      details: error.message
    });
  }
});

// 3. Get Package Bookings
router.get('/package', async (req, res) => {
  try {
    const { status } = req.query;

    let query = `
	 SELECT 
      h.[BookingId] as id ,
      h.[BookingType],
      h.[Country],
      h.[City],
      h.[CheckInDate],
      h.[CheckOutDate],
      h.[HotelName],
      h.[HotelStarRating],
      h.[Adults],
      h.[Children],
      h.[Infants],
      h.[AgeOfChildren],
      h.[BudgetRange],
      h.[MealPlan],
      h.[BookingStatus] as bookingStatus,
      h.[Remarks],
      h.[CreatedOn],
      h.[organizationId],
      h.[userCode],
      u.[user_Name] AS userName,          -- ✅ main user name
      h.[bookingname],
      h.[isActive],
      h.[queryStatus],
      h.[queryByUserCode],
      qu.[user_Name] AS queryByUserName,  -- ✅ query raised by username
      h.[UpdatedAt],
      h.[CustomerName],
      h.[PrintPrice],
      h.[SellingPrice],
      h.[mobileNumber],
      h.[cnfCode],
      h.[reissues],
      h.[is_reissues],
      h.[QueryType],
      (
          SELECT TOP 1 hb.cnfCode
          FROM HotelBookings hb
          WHERE hb.BookingId = h.reissues
      ) AS oldPnrCode,
	    dbo.FormatMinutes(DateDiff(MINUTE,h.CreatedOn,CASE WHEN qt.querStatus = 'COMPLETED' THEN qt.update_Time ELSE GETDATE() END)) AS duration,
       dbo.GetQuoteGivenDuration(h.BookingId,h.CreatedOn,'Package') As QuoteDuration

FROM HotelBookings h
LEFT JOIN user_Master u 
       ON h.userCode = u.user_Code
LEFT JOIN user_Master qu 
       ON h.queryByUserCode = qu.user_Code
	LEFT JOIN (Select * from Query_Track qt Where qt.id IN (Select Max(id) From Query_Track Group by orderid)) qt ON h.BookingId = qt.orderid and qt.bookingType='Package'
WHERE  h.BookingStatus NOT IN ('Cancelled', 'Issued') and h.BookingType = 'Package'

    `;

    const request = new sql.Request();
    // Add status filter if provided
    if (status && status !== 'all') {
      query += ` AND h.BookingStatus = @status`;
      request.input('status', sql.VarChar(50), status);
    }

    query += ` ORDER BY h.CreatedOn DESC`;

    const result = await request.query(query);

    res.json({
      success: true,
      data: result.recordset,
      count: result.recordset.length,
      tab: 'package'
    });

  } catch (error) {
    console.error('Package bookings error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch package bookings',
      details: error.message
    });
  }
});

// 4. Get Visa Process
router.get('/visa', async (req, res) => {
  try {
    const { status } = req.query;

    let query = `
SELECT 
      vp.[visa_id] as id,
      vp.[countries],
      vp.[OrganizationId],
      vp.[usercode],
      u.[user_Name] AS userName,
      vp.[visa_type],
      vp.[travel_date],
      vp.[adults],
      vp.[children],
      vp.[infants],
      vp.[children_ages],
      vp.[mobile_number],
      vp.[visa_status] as bookingStatus,
      vp.[remarks],
      vp.[created_on],
      vp.[bookingname],
      vp.[isActive],
      vp.[queryStatus],
      vp.[queryByUserCode],
      qu.[user_Name] AS queryByUserName,
      vp.[UpdatedAt],
      vp.[CustomerName],
      vp.[cnfCode],
      vp.[reissues],
      vp.[is_reissues],
      vp.[QueryType],
      (
          SELECT TOP 1 v.cnfCode
          FROM VisaProcess v
          WHERE v.visa_id = vp.reissues
      ) AS oldPnrCode,

    dbo.FormatMinutes(DateDiff(MINUTE,vp.created_on,CASE WHEN qt.querStatus = 'COMPLETED' THEN qt.update_Time ELSE GETDATE() END)) AS duration,
	     dbo.GetQuoteGivenDuration(vp.visa_id,vp.created_on,'visa') As QuoteDuration

FROM VisaProcess vp
LEFT JOIN user_Master u 
       ON vp.usercode = u.user_Code
LEFT JOIN user_Master qu 
       ON vp.queryByUserCode = qu.user_Code
	LEFT JOIN (Select * from Query_Track qt Where qt.id IN (Select Max(id) From Query_Track Group by orderid)) qt ON vp.visa_id = qt.orderid and qt.bookingType='visa'
  WHERE vp.visa_status NOT IN ('Cancelled', 'Issued')





    `;

    const request = new sql.Request();

    // Add status filter if provided
    if (status && status !== 'all') {
      query += ` AND vp.visa_status = @status`;
      request.input('status', sql.VarChar(50), status);
    }

    query += ` ORDER BY vp.created_on DESC`;

    const result = await request.query(query);

    res.json({
      success: true,
      data: result.recordset,
      count: result.recordset.length,
      tab: 'visa'
    });

  } catch (error) {
    console.error('Visa process error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch visa applications',
      details: error.message
    });
  }
});

// 5. Dynamic Booking API (Generic endpoint)
router.get('/api/bookings/:tab', async (req, res) => {
  try {
    const { tab } = req.params;
    const { status } = req.query;

    const config = getTableConfig(tab);

    let query = `SELECT * FROM ${config.table} WHERE 1=1 ${config.condition}`;

    const pool = await connectDB();
    const request =await pool.request();

    // Add status filter if provided
    if (status && status !== 'all') {
      query += ` AND Status = @status`;
      request.input('status', sql.VarChar(50), status);
    }

    query += ` ORDER BY CreatedDate DESC`;

    const result = await request.query(query);

    res.json({
      success: true,
      data: result.recordset,
      count: result.recordset.length,
      tab: tab,
      table: config.table
    });

  } catch (error) {
    console.error(`${req.params.tab} bookings error:`, error);
    res.status(500).json({
      success: false,
      error: `Failed to fetch ${req.params.tab} bookings`,
      details: error.message
    });
  }
});

// Update booking status with remarks
function editTableConfig(tab) {
  switch (tab.toLowerCase()) {
    case "flight":
      return {
        table: "FlightBookings",
        statusCol: "bookingStatus",
        idCol: "id"
      };
    case "hotel":
    case "package":
      return {
        table: "HotelBookings",
        statusCol: "BookingStatus",
        idCol: "BookingId"
      };
    case "visa":
      return {
        table: "VisaProcess",
        statusCol: "visa_status",
        idCol: "visa_id"
      };
    default:
      throw new Error("Invalid tab type");
  }
}

router.put("/:tab/:id/status",authMiddleware, async (req, res) => {
  try {
    const { tab, id } = req.params;
    const { status, remarks, pnrCode } = req.body;
   const user_Code=req.user.id;
      const user_Name=req.user.name;
    if (!status) {
      return res.status(400).json({
        success: false,
        error: "Status is required"
      });
    }

    const config = editTableConfig(tab);

    // ✅ dynamically build SET clause
    let setClauses = [
      `${config.statusCol} = @status`,
      "Remarks = @remarks",
      "queryByUserCode=@userCode",
      "UpdatedAt = GETDATE()"
    ];

    if (pnrCode) {
      setClauses.push("cnfCode = @cnfCode");
    }

    const query = `
      UPDATE ${config.table}
      SET ${setClauses.join(", ")}
      WHERE ${config.idCol} = @id
    `;

    const request = new sql.Request();

    request.input("id", sql.Int, parseInt(id));
    request.input("status", sql.VarChar(50), status);
    request.input("userCode", sql.VarChar(50), user_Code);
    request.input("remarks", sql.VarChar(1000), remarks || null);

    if (pnrCode) {
      request.input("cnfCode", sql.VarChar(100), pnrCode);
    }

    const result = await request.query(query);
     
    const QuerData = {
        user_Code: user_Code,
        user_Name: user_Name,
        bookingType:tab,

      
        orderId:id,
        queryStatus:status,
       }
      await Booking.createQueryTrack(QuerData);  

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({
        success: false,
        error: "Booking not found"
      });
    }

    res.json({
      success: true,
      message: "Status updated successfully",
      updatedRows: result.rowsAffected[0]
    });
  } catch (error) {
    console.error("Status update error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to update status",
      details: error.message
    });
  }
});


// Get booking statistics
router.get('/api/bookings/:tab/stats', async (req, res) => {
  try {
    const { tab } = req.params;
    const config = getTableConfig(tab);

    const query = `
      SELECT 
        Status,
        BookingType,
        COUNT(*) as Count,
        SUM(CASE 
          WHEN '${tab}' = 'visa' THEN ProcessingFee 
          ELSE Amount 
        END) as TotalAmount
      FROM ${config.table}
      WHERE 1=1 ${config.condition}
      GROUP BY Status, BookingType
      ORDER BY Status, BookingType
    `;
    const pool = await connectDB();
    
    const result = await pool.request().query(query);

    res.json({
      success: true,
      data: result.recordset,
      tab: tab,
      table: config.table
    });

  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch statistics',
      details: error.message
    });
  }
});

router.get('/flightcities', async (req, res) => {
  try {
    // Create a new SQL request object
    const request = new sql.Request();
    
    const result = await request.query(`
      SELECT DISTINCT [FromCity] FROM FlightBookingCities
      UNION
      SELECT DISTINCT [ToCity] FROM FlightBookingCities
    `);
    
    console.log("res", result);
    
    const cities = result.recordset.map(row => row.FromCity);
    
    res.json({
      success: true,
      data: cities,
    });

  } catch (error) {
    console.error('❌ Error fetching city list:', error);
    res.status(500).json({
      success: false, 
      message: 'Failed to retrieve city data.',
      error: error.message,
    });
  }
});

// API endpoint to get a unique list of cities from HotelBooking_Cities
router.get('/hotelcities', async (req, res) => {
  try {
    const request = new sql.Request();
    const result = await request.query('SELECT DISTINCT city FROM HotelBooking_Cities;');
    
    const cities = result.recordset.map(row => row.city);
    
    res.json({
      success: true,
      data: cities,
    });

  } catch (error) {
    console.error('❌ Error fetching city list:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve city data.',
      error: error.message,
    });
  }
});

// API endpoint to get a unique list of countries from HotelBooking_Cities
router.get('/hotelcountries', async (req, res) => {
  try {
const request = new sql.Request();
    const result = await request.query('SELECT DISTINCT country FROM HotelBooking_Cities;');
    
    const countries = result.recordset.map(row => row.country);
    
    res.json({
      success: true,
      data: countries,
    });

  } catch (error) {
    console.error('❌ Error fetching country list:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve country data.',
      error: error.message,
    });
  }
});

router.get('/visacountries', async (req, res) => {
  try {
const request = new sql.Request();
    const result = await request.query(' select  Country from Location where BkgTyp_Id=4 and active_Flag=1');
    
    console.log("result",result);
    
    const countries = result.recordset.map(row => row.Country);
    
    res.json({
      success: true,
      data: countries,
    });

  } catch (error) {
    console.error('❌ Error fetching country list:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve country data.',
      error: error.message,
    });
  }
});
// Health check endpoint
// app.get('/api/health', (req, res) => {
//   res.json({
//     success: true,
//     message: 'Travel Booking API is running',
//     timestamp: new Date().toISOString()
//   });
// });

// // Error handling middleware
// app.use((err, req, res, next) => {
//   console.error('Unhandled error:', err);
//   res.status(500).json({
//     success: false,
//     error: 'Internal server error',
//     details: err.message
//   });
// });

// // 404 handler
// app.use('*', (req, res) => {
//   res.status(404).json({
//     success: false,
//     error: 'Endpoint not found'
//   });
// });








module.exports = router;