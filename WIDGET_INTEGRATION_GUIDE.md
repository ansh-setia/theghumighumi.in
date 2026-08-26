# 🚀 Ghumi Ghumi AI — Official Standalone Website Widget Integration Guide

Follow this guide to embed real-time trip inventory, live seat availability counters, and direct WhatsApp / Online booking on [theghumighumi.in](https://theghumighumi.in) or any partner website.

---

## 📋 Quick Start Summary

```html
<!-- 1. Widget Target Container -->
<div id="ghumi-trip-widget"></div>

<!-- 2. (Optional) Set Custom API URL / WhatsApp Number -->
<script>
  window.GHUMI_API_URL = "https://api.theghumighumi.in"; // or http://localhost:8080 for dev
  window.GHUMI_WHATSAPP_NUMBER = "919876543210"; // Ghumi Ghumi Official Booking Desk
</script>

<!-- 3. Load the Official Widget SDK -->
<script src="https://api.theghumighumi.in/sdk/theghumighumi-widget.js"></script>
```

---

## 🛠️ Step-by-Step Integration Options

### Option A: Standard HTML Page (e.g. `index.html` or `widget-demo.html`)

Paste this snippet into your HTML document where you want the live trips section to render:

```html
<!-- Trips Section Container -->
<section id="trips-section" style="padding: 40px 20px; background: #07060e;">
  <div id="ghumi-trip-widget"></div>
</section>

<!-- Configure & Load SDK -->
<script>
  window.GHUMI_API_URL = "https://api.theghumighumi.in";
</script>
<script src="/sdk/theghumighumi-widget.js"></script>
```

---

### Option B: React / Next.js Component

Use the included wrapper component `GhumiBookingWidget.jsx`:

```jsx
import React from 'react';
import GhumiBookingWidget from '@/components/GhumiBookingWidget';

export default function TripsPage() {
  return (
    <main className="min-h-screen bg-[#080612] text-white">
      <div className="max-w-7xl mx-auto py-12 px-4">
        <h1 className="text-3xl font-bold text-center mb-8">
          Upcoming Student Expeditions
        </h1>
        
        {/* Standalone Widget */}
        <GhumiBookingWidget 
          apiUrl={process.env.REACT_APP_BACKEND_URL || "https://api.theghumighumi.in"}
          whatsappNumber="919876543210"
        />
      </div>
    </main>
  );
}
```

Or inject dynamically with `useEffect`:

```jsx
import React, { useEffect } from 'react';

export default function TripsSection() {
  useEffect(() => {
    window.GHUMI_API_URL = process.env.REACT_APP_BACKEND_URL || "https://api.theghumighumi.in";
    
    const script = document.createElement('script');
    script.src = '/sdk/theghumighumi-widget.js';
    script.async = true;
    document.body.appendChild(script);

    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, []);

  return (
    <section className="py-12 bg-[#080612]">
      <div id="ghumi-trip-widget"></div>
    </section>
  );
}
```

---

## ⚙️ Configuration & Customization

| Variable | Default | Description |
| :--- | :--- | :--- |
| `window.GHUMI_API_URL` | Auto-detected / `http://localhost:8080` | URL of the backend API service |
| `window.GHUMI_WHATSAPP_NUMBER` | `"919876543210"` | Official WhatsApp booking desk number |

---

## 📡 Backend Endpoints Reference

The widget communicates with these backend endpoints on `backend/server.py`:

### 1. `GET /api/v1/trips`
Returns live active/upcoming trips with seat calculations:
```json
{
  "ok": true,
  "data": [
    {
      "id": "trip_6a7b8c",
      "title": "Kasol Kheerganga Trek",
      "destination": "Kasol, Himachal Pradesh",
      "duration": "2N / 3D",
      "remainingSeats": 8,
      "summary": "Scenic trek through Parvati Valley with natural hot springs and alpine meadows.",
      "price": 4999,
      "departure": "Chandigarh ISBT 43"
    }
  ]
}
```

### 2. `POST /api/v1/bookings`
Captures online quick reservations:
- **Request Body:**
```json
{
  "tripId": "trip_6a7b8c",
  "travellerName": "Aarav Sharma",
  "phone": "9876543210",
  "seats": 1
}
```
- **Response:**
```json
{
  "ok": true,
  "success": true,
  "bookingId": "GHUMI-8F2A1C",
  "message": "Seat reserved successfully! Our team will contact you on WhatsApp."
}
```

---

## 🧪 Local Testing & Verification

1. **Test in Browser**: Open `frontend/public/widget-demo.html` in your browser.
2. **Verify Features**:
   - ✅ Real-time trips load with prices in ₹ INR.
   - ✅ Seat counter highlights remaining capacity (`🔥 8 Seats Left`).
   - ✅ **WhatsApp Book** button opens WhatsApp prefilled with trip title and price.
   - ✅ **Reserve Online** captures contact details and returns a verified `GHUMI-XXXXXX` booking ID.
