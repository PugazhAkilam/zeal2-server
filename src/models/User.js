const { sql } = require('../config/database');

class User {
  // Check if email exists
  static async findByEmail(email) {
    try {
      const result = await sql.query`
        SELECT * FROM user_Master WHERE user_Email = ${email} AND active_Flag = 1 AND userType_Id IN (2,3)
      `;
      return result.recordset[0];
    } catch (error) {
      console.error('Error finding user by email:', error);
      throw error;
    }
  }

  // Generate a unique user code
  static async generateUserCode() {
    try {
      const result = await sql.query`
        SELECT TOP 1 user_Code FROM user_Master ORDER BY user_Id DESC
      `;
      
      if (result.recordset.length === 0) {
        return 'USR001';
      }
      
      const lastCode = result.recordset[0].user_Code;
      const numPart = parseInt(lastCode.substring(3));
      const newNumPart = numPart + 1;
      return `USR${newNumPart.toString().padStart(3, '0')}`;
    } catch (error) {
      console.error('Error generating user code:', error);
      throw error;
    }
  }

  // Create a new user
  static async create(userData) {
    try {
      const { user_Name, user_Email, dob,mobileNumber,otp } = userData;
      const user_Code = await this.generateUserCode();
      
      const result = await sql.query`
        INSERT INTO user_Master (
          user_Name, 
          user_Code, 
          user_Email, 
          otp, 
          organization_Id, 
          userType_Id,
          dob,
          mobileNumber,
          Created_On
         
        ) 
        VALUES (
          ${user_Name}, 
          ${user_Code}, 
          ${user_Email}, 
          ${otp}, 
          ${101}, 
          ${3},
          ${dob},
          ${mobileNumber},
          GETDATE()
        
        )
        
        SELECT SCOPE_IDENTITY() AS user_Id
      `;
      
      return result.recordset[0].user_Id;
    } catch (error) {
      console.error('Error creating user:', error);
      throw error;
    }
  }
//   static async registerByAdmin(userData) {
//     try {
//       const { user_Name, user_Email, dob, mobileNumber,password,userType_Id,  passportDetails,
//         gstDetails } = userData;
// const userdob=dob || passportDetails.dob
// const useremail=user_Email || gstDetails.email
//       const user_Code = await this.generateUserCode();
      
//       const result = await sql.query`
//         INSERT INTO user_Master (
//           user_Name, 
//           user_Code, 
//           user_Email, 
//           otp, 
//           organization_Id, 
//           userType_Id,
//           dob,
//           mobileNumber,
//           active_Flag,
//           password,
//              gst_Number,
//       company_Name,
//       gst_Address,
//       passport_Number,
//       passport_name,
//       passport_issueDate,
//       passport_expiryDate,
//       nationality,
//           Created_On
//         ) 
//         VALUES (
//           ${user_Name}, 
//           ${user_Code}, 
//           ${useremail}, 
//           ${'123456'}, 
//           ${101}, 
//            ${userType_Id},
//           ${userdob},
//           ${mobileNumber},
        
//           ${1},
//             ${password},
//             ${gstDetails.number},
//       ${gstDetails.companyName},
//       ${gstDetails.address},
//       ${passportDetails.number},
//       ${passportDetails.name},
//       ${passportDetails.issueDate},
//       ${passportDetails.expiryDate},
//       ${passportDetails.nationality},
//           GETDATE()
//         )
        
//         SELECT SCOPE_IDENTITY() AS user_Id
//       `;
      
//       return result.recordset[0].user_Id;
//     } catch (error) {
//       console.error('Error registering admin:', error);
//       throw error;
//     }
//   }
static async registerByAdmin(userData) {
  try {
    const { 
      user_Name, 
      user_Email, 
      dob, 
      mobileNumber,
      password,
      userType_Id, 
      passportDetails,
      gstDetails 
    } = userData;

    // Format date strings to SQL Server format (YYYY-MM-DD)
    const formatDate = (dateString) => {
      if (!dateString) return null;
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return null;
      return date.toISOString().slice(0, 10);
    };

    const user_Code = await this.generateUserCode();
    const formattedDob = formatDate(dob);
    const formattedPassportDob = formatDate(passportDetails?.dob);
    const formattedIssueDate = formatDate(passportDetails?.issueDate);
    const formattedExpiryDate = formatDate(passportDetails?.expiryDate);

    const request = new sql.Request();
    request.input('user_Name', sql.NVarChar, user_Name);
    request.input('user_Code', sql.NVarChar, user_Code);
    request.input('user_Email', sql.NVarChar, user_Email || gstDetails?.email);
    request.input('dob', sql.Date, formattedDob || formattedPassportDob);
    request.input('mobileNumber', sql.NVarChar, mobileNumber);
    request.input('password', sql.NVarChar, password);
    request.input('userType_Id', sql.Int, userType_Id);
    request.input('gstNumber', sql.NVarChar, gstDetails?.number);
    request.input('companyName', sql.NVarChar, gstDetails?.companyName);
    request.input('gstAddress', sql.NVarChar, gstDetails?.address);
    request.input('passportNumber', sql.NVarChar, passportDetails?.number);
    request.input('passportName', sql.NVarChar, passportDetails?.name);
    request.input('issueDate', sql.Date, formattedIssueDate);
    request.input('expiryDate', sql.Date, formattedExpiryDate);
    request.input('nationality', sql.NVarChar, passportDetails?.nationality);

    const query = `
      INSERT INTO user_Master (
        user_Name, user_Code, user_Email, otp, organization_Id, 
        userType_Id, dob, mobileNumber, active_Flag, password,
        gst_Number, company_Name, gst_Address, passport_Number,
        passport_name, passport_issueDate, passport_expiryDate,
        nationality, Created_On
      ) 
      VALUES (
        @user_Name, @user_Code, @user_Email, '123456', 101,
        @userType_Id, @dob, @mobileNumber, 1, @password,
        @gstNumber, @companyName, @gstAddress, @passportNumber,
        @passportName, @issueDate, @expiryDate, @nationality,
        GETDATE()
      );
      SELECT SCOPE_IDENTITY() AS user_Id;
    `;

    const result = await request.query(query);
    return result.recordset[0].user_Id;
  } catch (error) {
    console.error('Error registering admin:', error);
    throw error;
  }
}
  static async findById(userId) {
    try {
      const result = await sql.query`
        SELECT * FROM user_Master WHERE User_Id = ${userId}
      `;
      return result.recordset[0];
    } catch (error) {
      console.error('Error finding user by ID:', error);
      throw error;
    }
  }
  
  // Add this new method to get all admins
  static async getAllAdmins() {
    try {
      const result = await sql.query`
        SELECT 
          User_Id,
          user_Name,
          user_Code,
          user_Email,
          dob,
          userType_Id,
          mobileNumber,
          active_Flag,
		      gst_Address,
		      gst_Number,
		      company_Name,
		      passport_Number,
		      passport_name,
		      passport_expiryDate,
		      passport_issueDate,
		      nationality,
          Created_On
        FROM user_Master 
       WHERE userType_Id IN (2, 3,4)
        ORDER BY Created_On DESC
      `;
      return result.recordset;
    } catch (error) {
      console.error('Error getting admins:', error);
      throw error;
    }
  }
  // Add this method to update admin information
static async updateAdmin(userId, userData) {
  try {
    const { user_Name, user_Email, dob, mobileNumber,password,userType_Id, passportDetails,
      gstDetails } = userData;
    
      console.log("userdata",userData);
      
       const formatDate = (dateString) => {
      if (!dateString) return null;
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return null;
      return date.toISOString().slice(0, 10);
    };
     const formattedDob = formatDate(dob);
    const formattedPassportDob = formatDate(passportDetails?.dob);
    const formattedIssueDate = formatDate(passportDetails?.issueDate);
    const formattedExpiryDate = formatDate(passportDetails?.expiryDate);

    const request = new sql.Request();
    request.input('user_Name', sql.NVarChar, user_Name);

    request.input('user_Email', sql.NVarChar, user_Email || gstDetails?.email);
    request.input('dob', sql.Date, formattedDob || formattedPassportDob);
    request.input('mobileNumber', sql.NVarChar, mobileNumber);
    request.input('password', sql.NVarChar, password);
    request.input('userType_Id', sql.Int, userType_Id);
    request.input('gstNumber', sql.NVarChar, gstDetails?.number);
    request.input('companyName', sql.NVarChar, gstDetails?.companyName);
    request.input('gstAddress', sql.NVarChar, gstDetails?.address);
    request.input('passportNumber', sql.NVarChar, passportDetails?.number);
    request.input('passportName', sql.NVarChar, passportDetails?.name);
    request.input('issueDate', sql.Date, formattedIssueDate);
    request.input('expiryDate', sql.Date, formattedExpiryDate);
    request.input('nationality', sql.NVarChar, passportDetails?.nationality);

   const query =`
      UPDATE user_Master 
      SET user_Name = @user_Name,
          user_Email = @user_Email,
          dob = @dob,
          userType_Id = @userType_Id,
          mobileNumber = @mobileNumber,
          gst_Number=@gstNumber,
          company_Name=@companyName,
          gst_Address=@gstAddress,
          passport_Number=@passportNumber,
          passport_name=@passportName,
          passport_expiryDate=@expiryDate,
          passport_issueDate=@issueDate,
          nationality=@nationality,
         
          modified_On = GETDATE()
      WHERE User_Id = ${userId} 
    `;
    const result = await request.query(query);
      return result.recordset;
  } catch (error) {
    console.error('Error updating admin:', error);
    throw error;
  }
}
  // Add this new method to update admin status
  static async updateAdminStatus(userId, activeStatus) {
     console.log("userId", userId, "activeStatus", activeStatus);
     
    try {
      // Convert activeStatus to explicit integer 1 or 0
     // const activeFlagValue = activeStatus === true ? 1 : 0;
      
      await sql.query`
        UPDATE user_Master 
        SET active_Flag = ${activeStatus},
            modified_On = GETDATE()
        WHERE User_Id = ${userId} 
      `;
      return true;
    } catch (error) {
      console.error('Error updating admin status:', error);
      throw error;
    }
  }
  // Update user OTP
  static async updateOtp(email, otp) {
    try {
      await sql.query`
        UPDATE user_Master 
        SET otp = ${otp}
        WHERE user_Email = ${email}
      `;
      return true;
    } catch (error) {
      console.error('Error updating OTP:', error);
      throw error;
    }
  }

  // Verify OTP
  static async verifyOtp(email, otp) {
    try {
      const result = await sql.query`
        SELECT * FROM user_Master 
        WHERE user_Email = ${email} AND otp = ${otp}
      `;
      return result.recordset[0];
    } catch (error) {
      console.error('Error verifying OTP:', error);
      throw error;
    }
  }
    // Verify OTP
    static async login(email, password) {
      try {
        const result = await sql.query`
          SELECT * FROM user_Master 
          WHERE user_Email = ${email} AND password = ${password}
        `;
        return result.recordset[0];
      } catch (error) {
        console.error('Error verifying OTP:', error);
        throw error;
      }
    }

  static async getUserBookingSummary() {
    try {
      // Get users with basic info
      const usersResult = await sql.query`
  SELECT  
      u.user_Code AS id,
      u.user_Name AS name,
      u.mobileNumber AS phone,
      u.Created_On AS createdDate,
      u.otp as otp,
      CASE WHEN u.active_Flag = 1 THEN 'Active' ELSE 'Inactive' END AS status,
      (
          ISNULL(f.count, 0) +
          ISNULL(h.count, 0) +
          ISNULL(v.count, 0) +
          ISNULL(t.count, 0)
      ) AS Bookings
  FROM user_Master u
  LEFT JOIN (
      SELECT mobileNumber, COUNT(*) AS count FROM FlightBookings GROUP BY mobileNumber
  ) f ON f.mobileNumber = u.mobileNumber
  LEFT JOIN (
      SELECT mobileNumber, COUNT(*) AS count FROM HotelBookings GROUP BY mobileNumber
  ) h ON h.mobileNumber = u.mobileNumber
  LEFT JOIN (
      SELECT mobile_number, COUNT(*) AS count FROM VisaProcess GROUP BY mobile_number
  ) v ON v.mobile_number = u.mobileNumber
  LEFT JOIN (
      SELECT mobileNumber, COUNT(*) AS count FROM TravelPackageBookings GROUP BY mobileNumber
  ) t ON t.mobileNumber = u.mobileNumber
  WHERE u.userType_Id = 4 order by u.Created_On desc;
      `;
      
      // Get all bookings in a separate query
      const bookingsResult = await sql.query`
 


  SELECT 
    'Flight' AS type, 
    f.id, 
    f.mobileNumber, 
    f.createdAt AS date, 
    CAST(0 AS VARCHAR(50)) AS amount, 
    f.bookingStatus AS status,
    um.user_Name as updateBy
FROM FlightBookings f
JOIN user_Master AS um 
    ON f.queryByUserCode = um.user_Code

UNION ALL
SELECT 
    'Hotel' AS type, 
    h.BookingId AS id, 
    h.mobileNumber, 
    h.CreatedOn AS date, 
    CAST(ISNULL(BudgetRange, '') AS VARCHAR(50)) AS amount, 
    h.BookingStatus AS status,
     um.user_Name as updateBy
FROM HotelBookings h
JOIN user_Master AS um 
    ON h.queryByUserCode = um.user_Code
WHERE BookingType = 'Hotel'

UNION ALL
SELECT 
    'Package' AS type, 
   p.BookingId AS id, 
    p.mobileNumber, 
    p.CreatedOn AS date, 
    CAST(ISNULL(BudgetRange, '') AS VARCHAR(50)) AS amount, 
    p.BookingStatus AS status,
    um.user_Name as updateBy
FROM HotelBookings p
JOIN user_Master AS um 
    ON p.queryByUserCode = um.user_Code
WHERE BookingType = 'Package'

UNION ALL
SELECT 
    'Visa' AS type, 
    v.visa_id AS id, 
    v.mobile_number AS mobileNumber, 
    v.created_on AS date, 
    CAST(0 AS VARCHAR(50)) AS amount, 
    v.visa_status AS status,
    um.user_Name as updateBy
FROM VisaProcess v
JOIN user_Master AS um 
    ON v.queryByUserCode = um.user_Code

UNION ALL
SELECT 
    'Travel' AS type, 
    BookingId AS id, 
    mobileNumber, 
    CreatedOn AS date, 
    CAST(ISNULL(Budget, '') AS VARCHAR(50)) AS amount, 
    Status AS status,
    NULL AS updateBy
FROM TravelPackageBookings;


      `;
      
      // Process the data in JavaScript
      const users = usersResult.recordset;
      const bookings = bookingsResult.recordset;
      
      // Group bookings by mobileNumber
      const bookingsByUser = {};
      bookings.forEach(booking => {
        if (!bookingsByUser[booking.mobileNumber]) {
          bookingsByUser[booking.mobileNumber] = [];
        }
        bookingsByUser[booking.mobileNumber].push({
          id: `B${booking.id}${booking.type}`,
          type: booking.type,
            updateBy:booking.updateBy,
          date: booking.date instanceof Date ? booking.date.toISOString().split('T')[0] : booking.date,
          amount: booking.amount,
          status: booking.status
        });
      });
      
      // Combine user data with bookings
      users.forEach(user => {
        user.bookingsJson = JSON.stringify(bookingsByUser[user.phone] || []);
      });
      
      return users;
    } catch (error) {
      console.error('Error getUserBookingSummary:', error);
      throw error;
    }
  }
}

module.exports = User;

// Add this method to find user by ID

