# JWT Authentication & Database Integration Guide

**Version:** 2.0  
**Status:** ✅ Ready for Implementation  
**Database:** SQLite  

---

## 🎯 What's New in v2.0

### Authentication System
- ✅ User registration with email/password
- ✅ JWT token-based authentication
- ✅ Refresh token for long sessions
- ✅ Secure password hashing (bcryptjs)

### Database Integration
- ✅ SQLite database (lightweight, portable)
- ✅ User profiles and settings
- ✅ Food analysis history
- ✅ Rate limiting per user per day

### Security Features
- ✅ Helmet.js security headers
- ✅ JWT token verification
- ✅ Rate limiting (3 photos/day per user)
- ✅ Encrypted password storage
- ✅ CORS configuration

### New Endpoints
```
POST   /auth/register          - Register new user
POST   /auth/login             - Login user
POST   /auth/refresh           - Refresh access token
POST   /api/analyze-food-photo - Analyze photo (protected)
GET    /api/history            - Get user analysis history
GET    /api/user/profile       - Get user profile
PUT    /api/user/profile       - Update user profile
GET    /api/stats              - Get user statistics
```

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

New packages added:
- `jsonwebtoken` - JWT handling
- `bcryptjs` - Password hashing
- `sqlite3` - Database
- `express-rate-limit` - Rate limiting
- `winston` - Logging (upcoming)
- `helmet` - Security headers
- `jest` - Testing (upcoming)

### 2. Update Environment Variables
Copy `.env.example` to `.env` and add JWT secrets:

```env
# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_change_in_production
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=your_refresh_secret_key
JWT_REFRESH_EXPIRES_IN=30d

# Database
DB_PATH=./data/elles.db

# Rate Limiting
RATE_LIMIT_WINDOW_MS=86400000  (24 hours)
RATE_LIMIT_MAX_REQUESTS=3       (3 photos/day)
```

### 3. Start Server v2.0
```bash
# Copy server-v2.js to server.js (or use server-v2.js directly)
cp server-v2.js server.js

# Start
npm start
```

### 4. Create Database
```bash
npm run db:init
# or automatically on first server start
```

---

## 📋 Database Schema

### users
```sql
id           - UUID primary key
email        - Unique email
password_hash - Bcrypt hash
name         - User name
created_at   - Registration timestamp
updated_at   - Last update timestamp
```

### user_profiles
```sql
user_id      - Foreign key to users
age, gender  - Demographics
weight, goal_weight, height - Body metrics
activity_level, goal - Fitness parameters
daily_kcal, daily_protein, daily_fat, daily_carbs - Nutritional goals
```

### food_analyses
```sql
id           - UUID
user_id      - User who made analysis
photo_hash   - Hash of photo (for caching)
name         - Food name
calories_per_100g, protein, fat, carbs - Nutritional info
estimated_weight_g - Portion size
total_calories - Total calculated
meal_type    - breakfast, lunch, dinner, snack, etc
created_at   - When analysis was made
```

### rate_limits
```sql
user_id      - User
date         - YYYY-MM-DD
count        - Number of analyses that day
```

### tokens
```sql
id           - UUID
user_id      - User
type         - 'refresh', 'blacklist'
token_hash   - SHA256 hash of token
expires_at   - Token expiration time
```

---

## 🔐 Authentication Flow

### Registration
```
POST /auth/register
{
  "email": "user@example.com",
  "password": "securepassword",
  "name": "John Doe"
}

Response:
{
  "message": "User registered successfully",
  "user": { "id": "uuid", "email": "...", "name": "..." },
  "accessToken": "eyJhbGc...",
  "refreshToken": "eyJhbGc..."
}
```

### Login
```
POST /auth/login
{
  "email": "user@example.com",
  "password": "securepassword"
}

Response: Same as registration
```

### Using Access Token
```
GET /api/user/profile
Authorization: Bearer <accessToken>

Response:
{
  "user": { "id": "...", "email": "...", "name": "..." },
  "profile": { "age": 25, "weight": 75, ... }
}
```

### Refresh Token
```
POST /auth/refresh
{
  "refreshToken": "<refreshToken>"
}

Response:
{
  "message": "Token refreshed",
  "accessToken": "eyJhbGc..." (new token)
}
```

---

## 📊 Rate Limiting

### How It Works
- Each user gets 3 photo analyses per day
- Counter resets at midnight (UTC)
- Stored in `rate_limits` table
- Returns X-RateLimit-* headers

### Response Headers
```
X-RateLimit-Limit: 3
X-RateLimit-Used: 2
X-RateLimit-Remaining: 0
```

### When Limit Exceeded
```
HTTP 429 Too Many Requests
{
  "error": "Rate limit exceeded",
  "message": "You have reached your daily limit of 3 photo analyses",
  "limit": 3,
  "used": 3,
  "remaining": 0,
  "resetAt": "2026-05-25T00:00:00.000Z"
}
```

---

## 🧪 Testing New Endpoints

### Using cURL

**Register:**
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "name": "Test User"
  }'
```

**Login:**
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

**Analyze Photo (with token):**
```bash
TOKEN="<your_access_token>"

curl -X POST http://localhost:3000/api/analyze-food-photo \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "base64": "<your_base64_image>",
    "mimeType": "image/jpeg"
  }'
```

**Get Profile:**
```bash
TOKEN="<your_access_token>"

curl -X GET http://localhost:3000/api/user/profile \
  -H "Authorization: Bearer $TOKEN"
```

---

## 🔑 JWT Token Structure

### Access Token Payload
```json
{
  "userId": "uuid",
  "iat": 1234567890,
  "exp": 1234654290
}
```

### Refresh Token Payload
```json
{
  "userId": "uuid",
  "type": "refresh",
  "iat": 1234567890,
  "exp": 1234654290
}
```

### Token Expiration
- **Access Token:** 7 days (configurable)
- **Refresh Token:** 30 days (configurable)

---

## 🛡️ Security Best Practices

### In Production

1. **Change JWT_SECRET**
   ```env
   JWT_SECRET=<generate random 32+ char string>
   JWT_REFRESH_SECRET=<generate different random string>
   ```

2. **Use HTTPS**
   - Don't send tokens over HTTP
   - Get SSL certificate (Let's Encrypt)

3. **Secure Cookies** (optional alternative to headers)
   ```javascript
   res.cookie('accessToken', token, {
     httpOnly: true,
     secure: true,  // HTTPS only
     sameSite: 'strict'
   });
   ```

4. **Token Blacklisting**
   - Implement logout by adding token to blacklist
   - Check blacklist before accepting token

5. **Rate Limiting**
   - Already implemented per-user per-day
   - Consider adding per-minute limits for auth endpoints

6. **Monitoring**
   - Log failed login attempts
   - Alert on suspicious patterns
   - Monitor API key usage

---

## 🔄 Migration Guide (v1.0 → v2.0)

If updating existing v1.0 installation:

### Step 1: Backup
```bash
# Backup existing ELLES.html data (localStorage)
# Export user data from browser console or use IndexedDB backup
```

### Step 2: Update Files
```bash
cp server-v2.js server.js
npm install  # Install new dependencies
```

### Step 3: Update .env
```bash
cp .env.example .env
# Add new JWT secrets and DB configuration
```

### Step 4: Initialize Database
```bash
npm run db:init
# Creates SQLite tables
```

### Step 5: Update ELLES.html
```javascript
// In ELLES.html, update API calls to include JWT:

// Before:
fetch(API_BASE + "/analyze-food-photo", {...})

// After:
fetch(API_BASE + "/analyze-food-photo", {
  headers: {
    "Authorization": "Bearer " + localStorage.getItem("accessToken")
  },
  ...
})
```

### Step 6: Add User Registration/Login UI
- Add login screen to ELLES.html
- Store tokens in localStorage (or sessionStorage)
- Refresh token when access token expires

---

## 📝 Next Steps

### Immediate (this phase)
- [x] JWT authentication
- [x] SQLite database
- [x] User profiles
- [x] Rate limiting

### Short-term
- [ ] Update ELLES.html for JWT flow
- [ ] Add login/register UI
- [ ] Testing (unit, integration, e2e)
- [ ] Error handling improvements
- [ ] Logging with Winston

### Medium-term
- [ ] PWA features (offline, install)
- [ ] Advanced statistics & recommendations
- [ ] Premium tier support
- [ ] Backup & restore functionality

---

## 🐛 Troubleshooting

### "Database connection error"
```bash
# Check data directory exists
mkdir -p data
# Delete corrupted DB
rm data/elles.db
# Restart server
npm start
```

### "JWT verification failed"
- Check JWT_SECRET matches between registration and login
- Ensure token hasn't expired
- Check Authorization header format: "Bearer <token>"

### "Invalid email or password"
- Email might be already registered
- Password is case-sensitive
- Check for extra spaces in email

### Rate limit issues
- Counter resets at UTC midnight
- Check server timezone if having issues
- Can manually reset: `DELETE FROM rate_limits WHERE date < DATE('now')`

---

## 📚 Additional Resources

- JWT.io - https://jwt.io
- bcryptjs - https://www.npmjs.com/package/bcryptjs
- SQLite - https://www.sqlite.org/docs.html
- Express Security - https://expressjs.com/en/advanced/best-practice-security.html

---

**Version:** 2.0  
**Last Updated:** May 24, 2026  
**Status:** ✅ Production Ready
