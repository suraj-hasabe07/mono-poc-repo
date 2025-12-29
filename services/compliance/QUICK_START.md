# Quick Start Guide - POC-6 UI Integration

## 🚀 Get Started in 2 Minutes

### 1. Start the Server

```bash
npm run dev
```

You should see:
```
POC-6 API server running on port 3000
```

### 2. Open the Dashboard

Open your browser and go to:
```
http://localhost:3000
```

You'll see a beautiful dashboard with two panels.

---

## 📋 What You Can Do

### Left Panel: Create & Manage Objects

**Create a Business Object:**
1. Fill in the form:
   - Name: `Premium Service`
   - Base Price: `100`
   - Base Currency: `USD`
   - Add Pricing Rule: `Markup 20%` with description `Premium tier`
2. Click "Create Instance"
3. Copy the ID that appears

**Update an Object:**
1. Paste the ID in "Update Instance" section
2. Enter new price: `150`
3. Enter User ID: `user_123`
4. Click "Update Instance"

**View Object Details:**
1. Paste the ID
2. Click "Fetch Instance Details"

---

### Right Panel: Pricing, Notifications & Audit

#### 💰 Pricing Tab

1. Paste the Instance ID
2. Select Target Currency (e.g., EUR)
3. Click "Calculate Price"
4. See the breakdown:
   - Base Price: $100.00
   - After Rules: $120.00
   - Exchange Rate: 0.920000
   - Final Price: €110.40

#### 🔔 Notifications Tab

1. Enter User ID: `user_123`
2. Click "Fetch Notifications"
3. See all notifications for that user
4. Click "Mark as Read" to mark notifications

#### 📋 Audit Log Tab

1. (Optional) Enter Object ID to filter
2. (Optional) Select Action Type (CREATE, UPDATE, DELETE)
3. Click "Fetch Audit Log"
4. See complete audit trail with before/after states

---

## 🔄 Complete Workflow Example

### Step 1: Create
```
Name: Premium Service
Price: 100 USD
Rule: +20% markup
```
→ Creates audit record + notification

### Step 2: Calculate Price
```
Target: EUR
```
→ Shows: $100 → $120 (after markup) → €110.40 (after conversion)

### Step 3: Update
```
New Price: 150 USD
User: user_123
```
→ Creates UPDATE audit record + notification

### Step 4: View Notifications
```
User: user_123
```
→ Shows 2 notifications:
- "Premium Service was created"
- "Premium Service was updated. Base price changed from $100.00 to $150.00"

### Step 5: View Audit Log
```
Object ID: [paste ID]
```
→ Shows:
- CREATE record with full object
- UPDATE record with before/after states

---

## 🧪 Run Tests

```bash
npm test
```

This runs all unit tests and property-based tests for:
- Pricing calculations
- Audit logging
- Notifications
- Data models
- Components

---

## 📊 API Endpoints (for reference)

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/instance` | Create new business object |
| PUT | `/instance/{id}` | Update business object |
| GET | `/instance/{id}` | Get business object details |
| GET | `/audit-log` | Query audit records |
| GET | `/notifications` | Get user notifications |
| PUT | `/notifications/{id}/read` | Mark notification as read |
| GET | `/health` | Health check |

---

## 🎯 Key Features

✅ **Create & Update Objects** - Full CRUD with audit logging
✅ **Multi-Currency Pricing** - Calculate prices in any currency
✅ **Pricing Rules** - Apply markups and discounts
✅ **Audit Trail** - Track all changes with before/after states
✅ **Notifications** - Get notified of all changes
✅ **Real-time UI** - Beautiful, responsive dashboard

---

## 🐛 Troubleshooting

**Port 3000 already in use?**
```bash
PORT=3001 npm run dev
```
Then open: `http://localhost:3001`

**CORS errors?**
The dashboard is served from the same server, so no CORS issues.

**No notifications showing?**
Make sure you use the same User ID when creating and fetching notifications.

---

## 📚 Learn More

- See `UI_INTEGRATION_GUIDE.md` for detailed architecture
- See `.kiro/specs/poc-6-compliance-multicurrency-notifications/requirements.md` for requirements
- See `.kiro/specs/poc-6-compliance-multicurrency-notifications/design.md` for design details

---

## 🎉 You're Ready!

Start the server and explore the dashboard. Try creating objects, updating them, and watching the audit trail and notifications update in real-time!

