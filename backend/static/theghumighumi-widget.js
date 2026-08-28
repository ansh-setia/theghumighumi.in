/**
 * Ghumi Ghumi AI — Official Standalone Website Widget for theghumighumi.in
 * Drop this single script tag into theghumighumi.in to embed real-time trips,
 * live seat availability meters, and direct WhatsApp / Web booking forms.
 *
 * Usage on theghumighumi.in:
 * <div id="ghumi-trip-widget"></div>
 * <script src="https://api.theghumighumi.in/sdk/theghumighumi-widget.js"></script>
 */

(function () {
  // Determine API base url dynamically
  function resolveApiUrl() {
    if (window.GHUMI_API_URL) return window.GHUMI_API_URL.replace(/\/+$/, '');
    
    // Check if script tag has a domain
    const scripts = document.getElementsByTagName('script');
    for (let i = 0; i < scripts.length; i++) {
      const src = scripts[i].src || '';
      if (src.includes('theghumighumi-widget.js')) {
        try {
          const url = new URL(src);
          return url.origin;
        } catch (e) {}
      }
    }

    if (window.location.origin && window.location.origin.includes('localhost:3000')) {
      return 'http://localhost:8080';
    }
    if (window.location.origin && window.location.origin.startsWith('http')) {
      return window.location.origin;
    }
    return 'http://localhost:8080';
  }

  const DEFAULT_API = resolveApiUrl();
  const WHATSAPP_NUMBER = window.GHUMI_WHATSAPP_NUMBER || "919876543210"; // Ghumi Ghumi Official Booking Desk

  async function initGhumiWidget() {
    const container = document.getElementById("ghumi-trip-widget") || document.getElementById("ghumi-booking-widget");
    if (!container) return;

    container.innerHTML = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 840px; margin: 0 auto; background: #0F0D1B; border: 1px solid rgba(255, 107, 53, 0.3); border-radius: 20px; padding: 24px; color: #fff; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.7);">
        <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(255, 255, 255, 0.08); padding-bottom: 16px; margin-bottom: 20px; flex-wrap: wrap; gap: 10px;">
          <div>
            <div style="display: inline-flex; align-items: center; gap: 6px; background: rgba(255, 107, 53, 0.15); color: #FF6B35; padding: 4px 12px; border-radius: 20px; font-size: 11px; font-weight: 700; letter-spacing: 0.5px;">
              <span style="width: 8px; height: 8px; border-radius: 50%; background: #FF6B35; display: inline-block;"></span>
              THEGHUMIGHUMI.IN • LIVE TRIP INVENTORY
            </div>
            <h2 style="margin: 8px 0 0 0; font-size: 22px; font-weight: 800; color: #FFFFFF;">Weekend Escapes from Chandigarh ISBT 43</h2>
          </div>
          <span style="font-size: 12px; color: #94A3B8;">Verified AI Departures</span>
        </div>

        <div id="ghumi-trips-loading" style="text-align: center; padding: 30px 0; color: #94A3B8;">
          <div style="font-size: 24px; margin-bottom: 8px;">🏔️</div>
          <div>Loading upcoming departures for theghumighumi.in...</div>
        </div>

        <div id="ghumi-trips-content" style="display: none;">
          <!-- Dynamic Trip Card & Booking Form -->
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 20px;" id="ghumi-trips-grid"></div>
        </div>
      </div>
    `;

    try {
      let res = await fetch(`${DEFAULT_API}/api/v1/trips`);
      if (!res.ok) {
        // Fallback to /api/trips
        res = await fetch(`${DEFAULT_API}/api/trips`);
      }
      const json = await res.json();
      const rawTrips = Array.isArray(json) ? json : (json.data || []);

      const trips = rawTrips.map(t => {
        const title = t.title || t.name || "Student Expedition";
        const destination = t.destination || "Himachal Pradesh";
        const duration = t.duration || (t.start_date && t.end_date ? "2N / 3D" : "Weekend Trip");
        const remainingSeats = t.remainingSeats !== undefined ? t.remainingSeats : Math.max(1, (t.max_students || 30) - (t.enrolled_count || 0));
        const summary = t.summary || t.description || t.travel_details || "Curated student expedition with verified trek leaders, scenic campsites, and all-inclusive transport from ISBT 43.";
        
        const validPrices = [];
        if (t.price && Number(t.price) > 0) validPrices.push(Number(t.price));
        if (t.early_bird_enabled && t.early_bird_price && Number(t.early_bird_price) > 0) {
          validPrices.push(Number(t.early_bird_price));
        }
        if (t.sharing) {
          Object.values(t.sharing).forEach(v => {
            if (v && Number(v) > 0) validPrices.push(Number(v));
          });
        }
        if (t.early_bird_enabled && t.early_bird_sharing) {
          Object.values(t.early_bird_sharing).forEach(v => {
            if (v && Number(v) > 0) validPrices.push(Number(v));
          });
        }
        const price = validPrices.length > 0 ? Math.min(...validPrices) : 4999;

        const id = t.id || t._id || t.slug;
        return { id, title, destination, duration, remainingSeats, summary, price };
      });


      const loadingEl = document.getElementById("ghumi-trips-loading");
      if (loadingEl) loadingEl.style.display = "none";

      const contentEl = document.getElementById("ghumi-trips-content");
      if (contentEl) contentEl.style.display = "block";

      const grid = document.getElementById("ghumi-trips-grid");
      if (!grid) return;

      if (trips.length === 0) {
        grid.innerHTML = `
          <div style="grid-column: 1 / -1; text-align: center; padding: 24px; color: #94A3B8;">
            No departures scheduled right now. Check back soon!
          </div>
        `;
        return;
      }

      grid.innerHTML = trips.map(t => `
        <div style="background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 16px; padding: 20px; display: flex; flex-direction: column; justify-content: space-between; transition: transform 0.2s, border-color 0.2s;">
          <div>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; gap: 8px;">
              <span style="background: rgba(56, 189, 248, 0.15); color: #38BDF8; font-size: 12px; font-weight: 700; padding: 3px 10px; border-radius: 6px;">
                ${t.destination} • ${t.duration}
              </span>
              <span style="background: rgba(245, 158, 11, 0.15); color: #F59E0B; font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 6px; white-space: nowrap;">
                🔥 ${t.remainingSeats} Seats Left
              </span>
            </div>

            <h3 style="margin: 0 0 8px 0; font-size: 17px; font-weight: 700; color: #fff;">${t.title}</h3>
            <p style="font-size: 13px; color: #94A3B8; line-height: 1.5; margin: 0 0 16px 0;">${t.summary}</p>
          </div>

          <div>
            <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 16px; border-top: 1px solid rgba(255, 255, 255, 0.06); padding-top: 12px;">
              <div>
                <span style="font-size: 11px; color: #64748B; display: block; font-weight: 600; letter-spacing: 0.3px;">ALL-INCLUSIVE FROM ISBT 43</span>
                <span style="font-size: 22px; font-weight: 800; color: #10B981;">₹${Number(t.price).toLocaleString('en-IN')}</span>
              </div>
              <span style="font-size: 11px; color: #94A3B8;">Departure: Friday Night</span>
            </div>

            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              <a href="https://wa.me/${WHATSAPP_NUMBER}?text=Hi%20Ghumi%20Ghumi!%20I%20want%20to%20book%20the%20${encodeURIComponent(t.title)}%20(Price:%20₹${t.price})%20from%20Chandigarh." target="_blank" rel="noopener noreferrer" style="flex: 1; min-width: 130px; text-align: center; background: #25D366; color: #fff; text-decoration: none; padding: 10px; border-radius: 10px; font-size: 13px; font-weight: 700; display: flex; align-items: center; justify-content: center; gap: 6px; box-shadow: 0 4px 12px rgba(37, 211, 102, 0.2);">
                <span>💬 WhatsApp Book</span>
              </a>
              <button onclick="window.ghumiQuickBook('${t.id}', '${t.title.replace(/'/g, "\\'")}', ${t.price})" style="flex: 1; min-width: 130px; background: linear-gradient(135deg, #FF6B35, #E85D04); color: #fff; border: none; padding: 10px; border-radius: 10px; font-size: 13px; font-weight: 700; cursor: pointer; box-shadow: 0 4px 12px rgba(255, 107, 53, 0.3); transition: filter 0.2s;">
                ⚡ Reserve Online
              </button>
            </div>
          </div>
        </div>
      `).join('');

    } catch (err) {
      console.error("Ghumi Widget Error:", err);
      const loadingEl = document.getElementById("ghumi-trips-loading");
      if (loadingEl) {
        loadingEl.innerHTML = `
          <div style="color: #F43F5E; padding: 12px;">⚠️ Unable to connect to Ghumi Ghumi AI. Ensure the API server is active.</div>
        `;
      }
    }
  }

  // Global Quick Book Modal handler
  window.ghumiQuickBook = function (tripId, title, price) {
    const name = prompt(`Enter your Name to reserve seat for:\n${title} (₹${Number(price).toLocaleString('en-IN')})`);
    if (!name || !name.trim()) return;
    const phone = prompt(`Enter your WhatsApp number for ticket confirmation:`);
    if (!phone || !phone.trim()) return;

    fetch(`${DEFAULT_API}/api/v1/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tripId, travellerName: name.trim(), phone: phone.trim(), seats: 1 })
    })
    .then(r => {
      if (!r.ok) throw new Error("Failed to reserve seat");
      return r.json();
    })
    .then(data => {
      const bid = data.bookingId || data.booking_id || "CONFIRMED";
      alert(`🎉 Seat Reserved!\n\nBooking ID: ${bid}\nTrip: ${title}\nPickup: ISBT Sector 43 Chandigarh\n\nOur captain will send your itinerary on WhatsApp!`);
    })
    .catch(e => {
      alert(`Error creating booking: ${e.message}`);
    });
  };

  // Expose init for manual invocations
  window.initGhumiWidget = initGhumiWidget;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initGhumiWidget);
  } else {
    initGhumiWidget();
  }
})();
