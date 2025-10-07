-- Create FlightBookings table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='FlightBookings' AND xtype='U')
CREATE TABLE FlightBookings (
    id INT IDENTITY(1,1) PRIMARY KEY,
    tripType VARCHAR(20) NOT NULL,
    departureDate DATE,
    returnDate DATE,
    segment1Date DATE,
    segment2Date DATE,
    segment3Date DATE,
    adults INT DEFAULT 1,
    children INT DEFAULT 0,
    infants INT DEFAULT 0,
    childrenAges VARCHAR(100),
    mobileNumber VARCHAR(20),
    bookingStatus VARCHAR(20) DEFAULT 'Pending',
    remarks TEXT,
    createdAt DATETIME DEFAULT GETDATE(),
    updatedAt DATETIME DEFAULT GETDATE()
);

-- Create index on frequently queried columns
CREATE INDEX idx_booking_status ON FlightBookings(bookingStatus);
CREATE INDEX idx_departure_date ON FlightBookings(departureDate);



-- Create HotelBookings table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='HotelBookings' AND xtype='U')
CREATE TABLE HotelBookings (
    BookingId INT IDENTITY(1,1) PRIMARY KEY,
    BookingType NVARCHAR(50) NOT NULL,
    Country NVARCHAR(100) NOT NULL,
    City NVARCHAR(100) NOT NULL,
    CheckInDate DATE NOT NULL,
    CheckOutDate DATE NOT NULL,
    HotelName NVARCHAR(200) NOT NULL,
    HotelStarRating INT,
    Adults INT DEFAULT 1,
    Children INT DEFAULT 0,
    Infants INT DEFAULT 0,
    AgeOfChildren NVARCHAR(100),
    BudgetRange NVARCHAR(50),
    MealPlan NVARCHAR(50),
    BookingStatus NVARCHAR(50) DEFAULT 'Pending',
    OrganizationId INT,
    UserCode NVARCHAR(10) NOT NULL,
    Remarks NVARCHAR(MAX),
    CreatedOn DATETIME DEFAULT GETDATE(),
    UpdatedOn DATETIME DEFAULT GETDATE()
);

CREATE INDEX idx_hotel_checkin ON HotelBookings(CheckInDate);
CREATE INDEX idx_hotel_status ON HotelBookings(BookingStatus);

-- Create TravelPackageBookings table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='TravelPackageBookings' AND xtype='U')
CREATE TABLE TravelPackageBookings (
    BookingId INT IDENTITY(1,1) PRIMARY KEY,
    PackageType NVARCHAR(20) NOT NULL,
    Countries NVARCHAR(500) NOT NULL,
    City NVARCHAR(100) NOT NULL,
    CheckInDate DATE NOT NULL,
    CheckOutDate DATE NOT NULL,
    HotelName NVARCHAR(200) NOT NULL,
    HotelRating INT,
    Adults INT DEFAULT 1,
    Children INT DEFAULT 0,
    Infants INT DEFAULT 0,
    ChildrenAges NVARCHAR(100),
    Budget NVARCHAR(50),
    MealPlan NVARCHAR(20),
    Status NVARCHAR(20) DEFAULT 'Pending',
    OrgId INT,
    UserId NVARCHAR(10) NOT NULL,
    Remarks NVARCHAR(MAX),
    CreatedOn DATETIME DEFAULT GETDATE(),
    UpdatedOn DATETIME DEFAULT GETDATE()
);

CREATE INDEX idx_package_checkin ON TravelPackageBookings(CheckInDate);
CREATE INDEX idx_package_status ON TravelPackageBookings(Status);

-- Create stored procedure for creating a new booking
-- CREATE OR ALTER PROCEDURE sp_CreateBooking
--     @tripType VARCHAR(20),
--     @departureDate DATE,
--     @returnDate DATE,
--     @segment1Date DATE,
--     @segment2Date DATE,
--     @segment3Date DATE,
--     @adults INT,
--     @children INT,
--     @infants INT,
--     @childrenAges VARCHAR(100),
--     @mobileNumber VARCHAR(20),
--     @bookingStatus VARCHAR(20),
--     @remarks TEXT
-- AS
-- BEGIN
--     INSERT INTO FlightBookings (
--         tripType, departureDate, returnDate, segment1Date, segment2Date, segment3Date,
--         adults, children, infants, childrenAges, mobileNumber, bookingStatus, remarks
--     )
--     VALUES (
--         @tripType, @departureDate, @returnDate, @segment1Date, @segment2Date, @segment3Date,
--         @adults, @children, @infants, @childrenAges, @mobileNumber, @bookingStatus, @remarks
--     );
    
--     SELECT SCOPE_IDENTITY() AS id;
-- END;

-- -- Create stored procedure for getting all bookings
-- CREATE OR ALTER PROCEDURE sp_GetAllBookings
-- AS
-- BEGIN
--     SELECT * FROM FlightBookings ORDER BY createdAt DESC;
-- END;