import React, { useEffect } from 'react';

/**
 * GhumiBookingWidget — React Component Wrapper for the official standalone widget
 * 
 * Usage:
 * import GhumiBookingWidget from '@/components/GhumiBookingWidget';
 * <GhumiBookingWidget apiUrl="https://api.theghumighumi.in" whatsappNumber="919876543210" />
 */
export default function GhumiBookingWidget({ apiUrl, whatsappNumber, className = "py-8" }) {
  useEffect(() => {
    if (apiUrl) {
      window.GHUMI_API_URL = apiUrl;
    } else if (process.env.REACT_APP_BACKEND_URL) {
      window.GHUMI_API_URL = process.env.REACT_APP_BACKEND_URL;
    }

    if (whatsappNumber) {
      window.GHUMI_WHATSAPP_NUMBER = whatsappNumber;
    }

    // Check if script is already present
    let script = document.getElementById('ghumi-widget-sdk-script');
    if (!script) {
      script = document.createElement('script');
      script.id = 'ghumi-widget-sdk-script';
      script.src = '/sdk/theghumighumi-widget.js';
      script.async = true;
      document.body.appendChild(script);
    } else if (window.initGhumiWidget) {
      window.initGhumiWidget();
    }
  }, [apiUrl, whatsappNumber]);

  return (
    <section className={`w-full ${className}`}>
      <div id="ghumi-trip-widget"></div>
    </section>
  );
}
