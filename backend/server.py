"""GhumiGhumi Backend - FastAPI server for trek management SaaS."""
from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import re
import html
import time
import uuid
import logging
import secrets
import asyncio
import urllib.parse
import urllib.request
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Literal
from contextlib import asynccontextmanager

import requests
import bcrypt
import jwt as pyjwt
from pymongo.errors import DuplicateKeyError
from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response, UploadFile, File, BackgroundTasks, Query
from fastapi.security import HTTPBearer
from starlette.middleware.cors import CORSMiddleware
from starlette.middleware.gzip import GZipMiddleware
from pydantic import BaseModel, Field, EmailStr, ConfigDict

# Import service layers
from services.database import db, client, init_indexes
from services.cache import get_cache, set_cache, invalidate_cache
from services.cloudinary import upload_image, delete_image

# ---------- CONFIG & ENV VALIDATION ----------
MONGO_URL = os.environ.get('MONGO_URL', '')
DB_NAME = os.environ.get('DB_NAME', 'ghumighumi')
JWT_SECRET = os.environ.get('JWT_SECRET', '')
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_MINUTES = 60 * 24  # 1 day
GOOGLE_CLIENT_ID = os.environ.get('GOOGLE_CLIENT_ID', '')
STRIPE_API_KEY = os.environ.get('STRIPE_API_KEY', 'sk_test_emergent')
STRIPE_WEBHOOK_URL = os.environ.get('STRIPE_WEBHOOK_URL', 'https://theghumighumi.in/api/payments/webhook')

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("ghumighumi")

APP_START_TIME = datetime.now(timezone.utc)

def validate_environment():
    """Verify essential environment variables on startup."""
    missing = []
    if not MONGO_URL:
        missing.append("MONGO_URL")
    if not JWT_SECRET:
        missing.append("JWT_SECRET")
    elif len(JWT_SECRET) < 16:
        logger.warning("SECURITY WARNING: JWT_SECRET should be at least 16 characters for cryptographic safety.")
    if missing:
        logger.error(f"CRITICAL: Missing required environment variables: {', '.join(missing)}")
        raise RuntimeError(f"Missing required environment variables: {', '.join(missing)}")
    if not GOOGLE_CLIENT_ID:
        logger.warning("SECURITY NOTICE: GOOGLE_CLIENT_ID is not configured. Google Sign-In endpoint will reject tokens until configured.")
    logger.info("Environment variables successfully validated.")

validate_environment()

# ---------- SENTRY INITIALIZATION ----------
# Sentry must be initialized before FastAPI instantiation to auto-hook routes and middleware
SENTRY_DSN = os.environ.get(
    "SENTRY_DSN",
    "https://f5c8e5631a7603ff549ed859742ec5a4@o4512242458492928.ingest.us.sentry.io/4512242458492928"
)
SENTRY_ENVIRONMENT = os.environ.get("SENTRY_ENVIRONMENT", "production").strip() or "production"

if SENTRY_DSN:
    try:
        import sentry_sdk
        sentry_sdk.init(
            dsn=SENTRY_DSN,
            environment=SENTRY_ENVIRONMENT,
            send_default_pii=False,
            enable_logs=True,
            traces_sample_rate=0.2,
            profile_session_sample_rate=0.2,
            profile_lifecycle="trace",
        )
        logger.info(f"Sentry SDK initialized successfully for GhumiGhumi API (environment: {SENTRY_ENVIRONMENT}).")
    except ImportError:
        logger.warning("sentry-sdk package not installed. Sentry tracking is disabled.")
    except Exception as e:
        logger.error(f"Failed to initialize Sentry: {e}")

app = FastAPI(title="GhumiGhumi API")
api = APIRouter(prefix="/api")

# Add GZip compression middleware for all payloads > 500 bytes
app.add_middleware(GZipMiddleware, minimum_size=500)

# Security Response Headers Middleware
@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "SAMEORIGIN"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=(self)"
    return response

# Request Timing & Structured Logging Middleware
@app.middleware("http")
async def add_process_time_and_logging(request: Request, call_next):
    start_time = time.time()
    response = await call_next(request)
    process_time = (time.time() - start_time) * 1000
    response.headers["X-Response-Time"] = f"{process_time:.2f}ms"
    # Log request method, URL path, status, and duration
    logger.info(f"{request.method} {request.url.path} -> {response.status_code} ({process_time:.2f}ms)")
    return response

# ---------- EMAIL HELPERS ----------
RESEND_API_KEY = os.environ.get("RESEND_API_KEY", "")
RESEND_FROM = os.environ.get("RESEND_FROM", "Ghumi Ghumi <membership@ghumighumi.site>")

SMTP_HOST = os.environ.get("SMTP_HOST", "smtp.gmail.com")
SMTP_PORT = int(os.environ.get("SMTP_PORT", "587"))
SMTP_USER = os.environ.get("SMTP_USER", "")
SMTP_PASSWORD = os.environ.get("SMTP_PASSWORD", "")
SMTP_FROM = os.environ.get("SMTP_FROM", SMTP_USER)

import smtplib
import resend
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

async def send_email_async(to_email: str, subject: str, body: str):
    if RESEND_API_KEY:
        try:
            resend.api_key = RESEND_API_KEY

            def _send_resend():
                return resend.Emails.send({
                    "from": RESEND_FROM,
                    "to": [to_email],
                    "subject": subject,
                    "html": body,
                })

            loop = asyncio.get_event_loop()
            await loop.run_in_executor(None, _send_resend)
            logger.info(f"Email sent successfully via Resend to {to_email}")
            return True
        except Exception as e:
            logger.error(f"Failed to send email via Resend to {to_email}: {e}")

    if SMTP_USER and SMTP_PASSWORD:
        try:
            msg = MIMEMultipart()
            msg['From'] = SMTP_FROM or SMTP_USER
            msg['To'] = to_email
            msg['Subject'] = subject
            msg.attach(MIMEText(body, 'html'))
            
            def _send_smtp():
                with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as server:
                    server.starttls()
                    server.login(SMTP_USER, SMTP_PASSWORD)
                    server.sendmail(SMTP_FROM or SMTP_USER, to_email, msg.as_string())
            
            loop = asyncio.get_event_loop()
            await loop.run_in_executor(None, _send_smtp)
            logger.info(f"Email sent successfully via SMTP to {to_email}")
            return True
        except Exception as e:
            logger.error(f"Failed to send email via SMTP to {to_email}: {e}")

    logger.warning(f"No Resend or SMTP credentials configured. Email logged: Subject: '{subject}' to {to_email}")
    return False

def render_verification_email(
    title_line1: str,
    title_line2: str,
    subtext: str,
    formatted_name: str,
    otp_code: str,
    expiry_minutes: int = 5
) -> str:
    clean_code = html.escape(str(otp_code).strip())
    safe_name = html.escape(str(formatted_name).strip())
    safe_title1 = html.escape(str(title_line1).strip())
    safe_title2 = html.escape(str(title_line2).strip())
    safe_subtext = html.escape(str(subtext).strip())
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="x-apple-disable-message-reformatting">
  <title>Ghumi Ghumi Verification</title>
  <style>
    @media only screen and (max-width: 600px) {{
      .email-container {{ width: 100% !important; padding: 10px !important; }}
      .hero-title {{ font-size: 22px !important; }}
      .content-padding {{ padding: 24px 18px !important; }}
      .otp-box {{ font-size: 28px !important; letter-spacing: 0.2em !important; padding: 14px 12px !important; }}
    }}
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #FAF7F2; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #FAF7F2; width: 100% !important; padding: 16px 0;">
    <tr>
      <td align="center" style="padding: 0 8px;">
        <table role="presentation" class="email-container" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 540px; background-color: #FFFFFF; border-radius: 20px; border: 1px solid #E5E0D8; overflow: hidden; margin: 0 auto; text-align: left; box-shadow: 0 4px 14px rgba(0,0,0,0.03);">
          
          <!-- HEADER LOGO STRIP -->
          <tr>
            <td align="center" style="padding: 24px 20px 18px 20px; background-color: #FAF7F2; border-bottom: 1px solid #EAE5DC;">
              <div style="font-size: 13px; color: #7B8B7B; margin-bottom: 4px;">✦</div>
              <div style="font-family: Georgia, 'Times New Roman', serif; font-size: 20px; font-weight: 700; letter-spacing: 0.25em; color: #1E3A29; text-transform: uppercase;">
                GHUMI GHUMI
              </div>
              <div style="font-size: 9.5px; font-weight: 600; letter-spacing: 0.15em; color: #667568; text-transform: uppercase; margin-top: 4px;">
                STUDENT EXPEDITIONS
              </div>
            </td>
          </tr>

          <!-- HERO BANNER SECTION -->
          <tr>
            <td style="padding: 28px 20px; background-color: #F5EFDF; text-align: center;">
              <h1 class="hero-title" style="font-family: Georgia, 'Times New Roman', serif; font-size: 25px; line-height: 1.3; font-weight: 700; color: #1E3A29; margin: 0 0 6px 0;">
                {safe_title1} {safe_title2}
              </h1>
              <p style="font-size: 13px; line-height: 1.5; color: #4B564E; margin: 0; max-width: 420px; display: inline-block;">
                {safe_subtext}
              </p>
            </td>
          </tr>

          <!-- CONTENT SECTION -->
          <tr>
            <td class="content-padding" style="padding: 30px 28px 26px 28px; background-color: #FFFFFF;">
              <p style="font-size: 15px; color: #2A2A2A; margin: 0 0 6px 0; font-weight: 500;">
                Hi <strong style="color: #1E3A29;">{safe_name}</strong>,
              </p>
              <p style="font-size: 13.5px; color: #555555; margin: 0 0 22px 0; line-height: 1.5;">
                Use the verification code below to confirm your account.
              </p>

              <div style="text-align: center; margin-bottom: 10px;">
                <span style="font-size: 10.5px; font-weight: 700; letter-spacing: 0.14em; color: #667568; text-transform: uppercase;">
                  YOUR VERIFICATION CODE
                </span>
              </div>

              <!-- GUARANTEED SINGLE-LINE NO-WRAP OTP CODE BOX -->
              <table role="presentation" align="center" border="0" cellspacing="0" cellpadding="0" style="margin: 0 auto 22px auto; max-width: 100%;">
                <tr>
                  <td align="center" class="otp-box" style="background-color: #EBF1EA; border-radius: 12px; padding: 16px 24px; border: 1px solid #D2E0D0; white-space: nowrap !important; text-align: center;">
                    <span style="font-family: 'Courier New', Courier, monospace, sans-serif; font-size: 32px; font-weight: 800; color: #1E3A29; text-align: center; letter-spacing: 0.22em; white-space: nowrap !important; display: inline-block; word-break: keep-all !important;">
                      {clean_code}
                    </span>
                  </td>
                </tr>
              </table>

              <div style="text-align: center;">
                <p style="font-size: 13px; color: #555555; margin: 0; line-height: 1.5;">
                  ⏱️ This code expires in <strong>{expiry_minutes} minutes</strong>.
                </p>
                <p style="font-size: 11.5px; color: #888888; margin: 12px 0 0 0;">
                  If you did not request this email, please ignore this message.
                </p>
              </div>
            </td>
          </tr>

          <!-- FOOTER -->
          <tr>
            <td align="center" style="padding: 18px 20px; background-color: #FAF7F2; border-top: 1px solid #EAE5DC; text-align: center;">
              <p style="font-size: 11px; color: #888888; margin: 0; line-height: 1.5;">
                © Ghumi Ghumi Student Expeditions. All rights reserved.<br>
                Curated expeditions for verified university students.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""

def render_welcome_membership_email(formatted_name: str) -> str:
    safe_name = html.escape(str(formatted_name).strip())
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="x-apple-disable-message-reformatting">
  <title>Welcome to Ghumi Ghumi</title>
  <style>
    @media only screen and (max-width: 600px) {{
      .email-container {{ width: 100% !important; padding: 10px !important; }}
      .hero-title {{ font-size: 22px !important; }}
      .content-padding {{ padding: 24px 18px !important; }}
    }}
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #FAF7F2; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #FAF7F2; width: 100% !important; padding: 16px 0;">
    <tr>
      <td align="center" style="padding: 0 8px;">
        <table role="presentation" class="email-container" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 540px; background-color: #FFFFFF; border-radius: 20px; border: 1px solid #E5E0D8; overflow: hidden; margin: 0 auto; text-align: left; box-shadow: 0 4px 14px rgba(0,0,0,0.03);">
          
          <!-- HEADER LOGO STRIP -->
          <tr>
            <td align="center" style="padding: 24px 20px 18px 20px; background-color: #FAF7F2; border-bottom: 1px solid #EAE5DC;">
              <div style="font-size: 13px; color: #7B8B7B; margin-bottom: 4px;">✦</div>
              <div style="font-family: Georgia, 'Times New Roman', serif; font-size: 20px; font-weight: 700; letter-spacing: 0.25em; color: #1E3A29; text-transform: uppercase;">
                GHUMI GHUMI
              </div>
              <div style="font-size: 9.5px; font-weight: 600; letter-spacing: 0.15em; color: #667568; text-transform: uppercase; margin-top: 4px;">
                STUDENT EXPEDITIONS
              </div>
            </td>
          </tr>

          <!-- HERO BANNER SECTION -->
          <tr>
            <td style="padding: 30px 20px; background-color: #1E3A29; text-align: center; color: #FFFFFF;">
              <div style="font-size: 26px; margin-bottom: 6px;">🏔️</div>
              <h1 class="hero-title" style="font-family: Georgia, 'Times New Roman', serif; font-size: 25px; line-height: 1.3; font-weight: 700; color: #FFFFFF; margin: 0 0 6px 0;">
                Welcome to Ghumi Ghumi
              </h1>
              <p style="font-size: 13px; line-height: 1.5; color: #D1E0D5; margin: 0;">
                Your student membership account is now verified and active.
              </p>
            </td>
          </tr>

          <!-- CONTENT SECTION -->
          <tr>
            <td class="content-padding" style="padding: 30px 28px 26px 28px; background-color: #FFFFFF;">
              <p style="font-size: 15px; color: #2A2A2A; margin: 0 0 10px 0; font-weight: 500;">
                Dear <strong style="color: #1E3A29;">{safe_name}</strong>,
              </p>
              <p style="font-size: 13.5px; color: #4A4A4A; line-height: 1.65; margin: 0 0 20px 0;">
                Thank you for joining <strong>Ghumi Ghumi Student Expeditions</strong>. Your profile has been verified, giving you access to curated mountain adventures with verified university student peers.
              </p>
              
              <div style="background-color: #F5EFDF; border-radius: 12px; padding: 18px; margin-bottom: 22px; border: 1px solid #E8DFCE;">
                <div style="font-weight: 700; font-size: 13px; color: #1E3A29; margin-bottom: 6px;">
                  ✨ What you can do next:
                </div>
                <ul style="font-size: 12.5px; color: #4B564E; margin: 0; padding-left: 18px; line-height: 1.65;">
                  <li>Explore upcoming student expeditions</li>
                  <li>Reserve your seats with early bird discounts</li>
                  <li>Access live GPS trip updates and parent portal tracking</li>
                </ul>
              </div>

              <p style="font-size: 13.5px; color: #2A2A2A; font-weight: 600; margin: 0;">
                We look forward to welcoming you on our upcoming journeys!
              </p>
            </td>
          </tr>

          <!-- FOOTER -->
          <tr>
            <td align="center" style="padding: 18px 20px; background-color: #FAF7F2; border-top: 1px solid #EAE5DC; text-align: center;">
              <p style="font-size: 11px; color: #888888; margin: 0; line-height: 1.5;">
                © Ghumi Ghumi Student Expeditions. All rights reserved.<br>
                Curated expeditions for verified university students.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""

def render_trip_confirmation_email(
    student_name: str,
    trip_name: str,
    destination: str,
    start_date: str,
    end_date: str,
    sharing_type: str,
    amount: float,
    session_id: str,
    whatsapp_url: str
) -> str:
    safe_name = html.escape(str(student_name).strip())
    safe_trip = html.escape(str(trip_name).strip())
    safe_dest = html.escape(str(destination).strip())
    safe_sharing = html.escape(str(sharing_type).replace("_", " ").title())
    safe_session = html.escape(str(session_id).strip())
    safe_wa = html.escape(str(whatsapp_url).strip())
    safe_start = html.escape(str(start_date).split("T")[0] if start_date else "Upcoming")
    safe_end = html.escape(str(end_date).split("T")[0] if end_date else "")
    dates_str = f"{safe_start} to {safe_end}" if safe_end else safe_start
    amt_str = f"₹{amount:,.0f}" if amount else "Direct Reservation"

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Expedition Confirmed: {safe_trip}</title>
  <style>
    @media only screen and (max-width: 600px) {{
      .email-container {{ width: 100% !important; padding: 10px !important; }}
      .hero-title {{ font-size: 22px !important; }}
      .content-padding {{ padding: 22px 18px !important; }}
    }}
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #FAF7F2; -webkit-text-size-adjust: 100%; font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #FAF7F2; padding: 16px 0;">
    <tr>
      <td align="center" style="padding: 0 8px;">
        <table role="presentation" class="email-container" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 560px; background-color: #FFFFFF; border-radius: 20px; border: 1px solid #E5E0D8; overflow: hidden; margin: 0 auto; text-align: left; box-shadow: 0 4px 14px rgba(0,0,0,0.03);">
          
          <!-- HEADER -->
          <tr>
            <td align="center" style="padding: 24px 20px 18px 20px; background-color: #FAF7F2; border-bottom: 1px solid #EAE5DC;">
              <div style="font-size: 13px; color: #7B8B7B; margin-bottom: 4px;">✦</div>
              <div style="font-family: Georgia, 'Times New Roman', serif; font-size: 20px; font-weight: 700; letter-spacing: 0.25em; color: #1E3A29; text-transform: uppercase;">
                GHUMI GHUMI
              </div>
              <div style="font-size: 9.5px; font-weight: 600; letter-spacing: 0.15em; color: #667568; text-transform: uppercase; margin-top: 4px;">
                STUDENT EXPEDITIONS
              </div>
            </td>
          </tr>

          <!-- HERO BANNER -->
          <tr>
            <td style="padding: 30px 24px; background-color: #1E3A29; text-align: center; color: #FFFFFF;">
              <div style="font-size: 28px; margin-bottom: 8px;">🎉</div>
              <h1 class="hero-title" style="font-family: Georgia, 'Times New Roman', serif; font-size: 24px; line-height: 1.3; font-weight: 700; color: #FFFFFF; margin: 0 0 8px 0;">
                Expedition Reserved!
              </h1>
              <p style="font-size: 13.5px; line-height: 1.5; color: #D1E0D5; margin: 0;">
                Your seat for <strong>{safe_trip}</strong> is successfully registered.
              </p>
            </td>
          </tr>

          <!-- CONTENT -->
          <tr>
            <td class="content-padding" style="padding: 30px 28px; background-color: #FFFFFF;">
              <p style="font-size: 15px; color: #2A2A2A; margin: 0 0 12px 0; font-weight: 500;">
                Hey <strong style="color: #1E3A29;">{safe_name}</strong>,
              </p>
              <p style="font-size: 13.5px; color: #4A4A4A; line-height: 1.6; margin: 0 0 20px 0;">
                Get ready for an incredible adventure! Your booking has been received by the Ghumi Ghumi team. Below are your reservation details:
              </p>

              <!-- BOOKING SUMMARY BOX -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #F8F6F1; border-radius: 14px; border: 1px solid #E8E2D5; margin-bottom: 24px; overflow: hidden;">
                <tr>
                  <td style="padding: 16px 20px; border-bottom: 1px solid #EAE4D8;">
                    <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: #7B8B7B; font-weight: 600;">Expedition</div>
                    <div style="font-size: 16px; font-weight: 700; color: #1E3A29; margin-top: 3px;">{safe_trip}</div>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 14px 20px; border-bottom: 1px solid #EAE4D8;">
                    <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: #7B8B7B; font-weight: 600;">Destination & Dates</div>
                    <div style="font-size: 13.5px; font-weight: 600; color: #2A2A2A; margin-top: 3px;">📍 {safe_dest} • 📅 {dates_str}</div>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 14px 20px; border-bottom: 1px solid #EAE4D8;">
                    <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: #7B8B7B; font-weight: 600;">Room Sharing & Total</div>
                    <div style="font-size: 13.5px; font-weight: 600; color: #2A2A2A; margin-top: 3px;">🛏️ {safe_sharing} • 💰 {amt_str}</div>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 14px 20px;">
                    <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: #7B8B7B; font-weight: 600;">Booking Reference</div>
                    <div style="font-family: monospace; font-size: 13px; font-weight: 700; color: #1E3A29; margin-top: 3px;">{safe_session}</div>
                  </td>
                </tr>
              </table>

              <!-- WHATSAPP CALLOUT -->
              <div style="background-color: #E8F5E9; border-radius: 14px; padding: 20px; border: 1px solid #C8E6C9; text-align: center; margin-bottom: 24px;">
                <div style="font-size: 14px; font-weight: 700; color: #1B5E20; margin-bottom: 6px;">
                  📱 Join the Trip WhatsApp Coordinator Chat
                </div>
                <p style="font-size: 12.5px; color: #2E7D32; line-height: 1.5; margin: 0 0 16px 0;">
                  Connect with our team to receive your trip WhatsApp group link, live pickup timings, and packing checklist.
                </p>
                <a href="{safe_wa}" style="display: inline-block; background-color: #25D366; color: #FFFFFF; font-weight: 700; font-size: 14px; padding: 12px 28px; border-radius: 50px; text-decoration: none; box-shadow: 0 2px 8px rgba(37,211,102,0.3);">
                  Open WhatsApp Chat (+91 9149151900) →
                </a>
              </div>

              <p style="font-size: 13px; color: #555555; line-height: 1.6; margin: 0;">
                If you have any questions or need parent assistance, reply to this email or contact us at <strong>+91 9149151900</strong>.
              </p>
            </td>
          </tr>

          <!-- FOOTER -->
          <tr>
            <td align="center" style="padding: 18px 20px; background-color: #FAF7F2; border-top: 1px solid #EAE5DC; text-align: center;">
              <p style="font-size: 11px; color: #888888; margin: 0; line-height: 1.5;">
                © Ghumi Ghumi Student Expeditions. All rights reserved.<br>
                Curated mountain adventures for verified university students.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""

# ---------- HELPER UTILS & SECURITY ----------
_rate_limit_store: dict = {}
_trip_capacity_locks: dict = {}

def get_trip_capacity_lock(trip_id: str) -> asyncio.Lock:
    if trip_id not in _trip_capacity_locks:
        _trip_capacity_locks[trip_id] = asyncio.Lock()
    return _trip_capacity_locks[trip_id]

@asynccontextmanager
async def acquire_distributed_trip_capacity_lock(trip_id: str, lease_seconds: float = 10.0, timeout_seconds: float = 5.0):
    """
    Two-tiered distributed lock for multi-worker/multi-instance Azure deployment:
    1. In-process asyncio.Lock to queue coroutines within the local event loop.
    2. MongoDB collection-backed distributed lock (db.distributed_locks) using unique document insert
       with TTL/lease timestamp to synchronize across all Gunicorn worker processes and Azure autoscale instances.
    """
    in_proc_lock = get_trip_capacity_lock(trip_id)
    async with in_proc_lock:
        lock_key = f"trip_capacity:{trip_id}"
        owner = str(uuid.uuid4())
        loop = asyncio.get_event_loop()
        start = loop.time()
        acquired = False
        try:
            while True:
                now = datetime.now(timezone.utc)
                # Purge expired lock if previously orphaned by a crashed process or worker restart
                try:
                    await db.distributed_locks.delete_one({
                        "_id": lock_key,
                        "expires_at": {"$lt": now}
                    })
                except Exception:
                    pass

                expires = now + timedelta(seconds=lease_seconds)
                try:
                    await db.distributed_locks.insert_one({
                        "_id": lock_key,
                        "owner": owner,
                        "expires_at": expires,
                        "acquired_at": now
                    })
                    acquired = True
                    break
                except DuplicateKeyError:
                    if loop.time() - start >= timeout_seconds:
                        logger.warning(f"Timeout acquiring distributed capacity lock for trip {trip_id}")
                        raise HTTPException(503, "Payment confirmation is currently processing for this expedition. Please retry in a moment.")
                    await asyncio.sleep(0.05)
            yield
        finally:
            if acquired:
                try:
                    await db.distributed_locks.delete_one({"_id": lock_key, "owner": owner})
                except Exception:
                    pass

def get_client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"

def check_rate_limit(key: str, max_requests: int = 5, window_seconds: int = 60):
    now = time.time()
    timestamps = _rate_limit_store.get(key, [])
    cutoff = now - window_seconds
    valid_timestamps = [t for t in timestamps if t > cutoff]
    if len(valid_timestamps) >= max_requests:
        retry_after = int(window_seconds - (now - valid_timestamps[0]))
        raise HTTPException(
            status_code=429,
            detail=f"Too many requests. Please try again in {max(1, retry_after)} seconds."
        )
    valid_timestamps.append(now)
    _rate_limit_store[key] = valid_timestamps

_account_failed_login_store: dict = {}

def _normalize_failed_login_key(key: str) -> str:
    k = (key or "").strip().lower()
    if k.startswith("failed_login:"):
        return k[13:].strip().lower()
    return k

async def record_failed_login(key: str, window_seconds: int = 60):
    norm_key = _normalize_failed_login_key(key)
    now = time.time()
    cutoff = now - window_seconds
    
    # 1. Update in-memory fallback for local worker resilience
    timestamps = _account_failed_login_store.get(norm_key, [])
    valid_timestamps = [t for t in timestamps if t > cutoff]
    valid_timestamps.append(now)
    _account_failed_login_store[norm_key] = valid_timestamps
    
    # 2. Update MongoDB collection atomically for multi-worker / multi-instance consistency
    try:
        if db is not None:
            await db.login_failures.update_one(
                {"_id": norm_key},
                {
                    "$push": {
                        "timestamps": {
                            "$each": [now],
                            "$slice": -20
                        }
                    },
                    "$set": {"updated_at": datetime.now(timezone.utc)}
                },
                upsert=True
            )
    except Exception as e:
        logger.warning(f"Error persisting failed login attempt to db.login_failures: {e}")

async def check_failed_login_limit(key: str, max_failures: int = 5, window_seconds: int = 60):
    norm_key = _normalize_failed_login_key(key)
    now = time.time()
    cutoff = now - window_seconds
    
    db_queried = False
    db_timestamps = []

    # Primary: Query shared MongoDB collection (authoritative across all workers)
    if db is not None:
        try:
            doc = await db.login_failures.find_one({"_id": norm_key})
            db_queried = True
            if doc and "timestamps" in doc:
                db_timestamps = [t for t in doc["timestamps"] if isinstance(t, (int, float)) and t > cutoff]
        except Exception as e:
            logger.warning(f"Database error checking db.login_failures for {norm_key}: {e}; applying outage policy")
            db_queried = False

    if db_queried:
        # Authoritative database result: do NOT trust or fall back to local memory if empty
        if len(db_timestamps) >= max_failures:
            retry_after = int(window_seconds - (now - db_timestamps[0]))
            raise HTTPException(
                status_code=429,
                detail=f"Too many failed login attempts for this account. Please try again in {max(1, retry_after)} seconds."
            )
        return

    # Database outage / uninitialized DB fallback policy:
    # 1. Fail-closed: if this worker locally observed >= max_failures, block the request to protect account
    local_timestamps = [t for t in _account_failed_login_store.get(norm_key, []) if t > cutoff]
    if len(local_timestamps) >= max_failures:
        retry_after = int(window_seconds - (now - local_timestamps[0]))
        raise HTTPException(
            status_code=429,
            detail=f"Too many failed login attempts for this account (enforced locally). Please try again in {max(1, retry_after)} seconds."
        )
    # 2. Fail-open: if local memory does not show abuse, allow the request to proceed to downstream authentication

async def clear_failed_logins(key: str):
    norm_key = _normalize_failed_login_key(key)
    _account_failed_login_store.pop(norm_key, None)
    try:
        if db is not None:
            await db.login_failures.delete_one({"_id": norm_key})
    except Exception as e:
        logger.warning(f"Error clearing failed logins from db.login_failures: {e}")

def new_id() -> str:
    return str(uuid.uuid4())

def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()

def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()

def verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except Exception:
        return False

def create_token(user_id: str, role: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "role": role,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_MINUTES),
        "type": "access",
    }
    return pyjwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def create_parent_token(trip_id: str, trip_code: str, expires_at: str) -> str:
    payload = {
        "sub": trip_id,
        "trip_code": trip_code,
        "role": "parent",
        "exp": datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_MINUTES),
        "trip_expires_at": expires_at,
        "type": "parent_access",
    }
    return pyjwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_token(token: str) -> dict:
    try:
        return pyjwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except pyjwt.ExpiredSignatureError:
        raise HTTPException(401, "Token expired")
    except pyjwt.InvalidTokenError:
        raise HTTPException(401, "Invalid token")

def get_token_from_request(request: Request) -> Optional[str]:
    auth = request.headers.get("Authorization", "")
    if auth.startswith("Bearer "):
        return auth[7:]
    return request.cookies.get("access_token")

async def get_current_user(request: Request) -> dict:
    token = get_token_from_request(request)
    if not token:
        raise HTTPException(401, "Not authenticated")
    payload = decode_token(token)
    if payload.get("type") != "access":
        raise HTTPException(401, "Invalid token type")
    
    uid = payload["sub"]
    cached_user = get_cache(f"user_session:{uid}")
    if cached_user:
        return cached_user

    # Projection for fast user retrieval
    user = await db.users.find_one({"id": uid}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(401, "User not found")
    set_cache(f"user_session:{uid}", user, ttl_seconds=15)
    return user

def require_roles(*allowed_roles):
    async def _dep(user: dict = Depends(get_current_user)) -> dict:
        if user["role"] not in allowed_roles:
            raise HTTPException(403, f"Requires role: {allowed_roles}")
        return user
    return _dep

async def check_trek_leader_assigned(user: dict, trip_id: str) -> bool:
    """Verifies that an admin or assigned trek leader has management access to the specified trip."""
    if user.get("role") == "admin":
        return True
    if user.get("role") != "trek_leader":
        return False
    leader = await db.trek_leaders.find_one({"user_id": user["id"]}, {"_id": 0})
    tl_id = leader.get("id") if leader else None
    query_ids = [user["id"]]
    if tl_id:
        query_ids.append(tl_id)

    trip = await db.trips.find_one({
        "id": trip_id,
        "$or": [
            {"assigned_leader_ids": {"$in": query_ids}},
            {"assigned_trek_leader_ids": {"$in": query_ids}}
        ]
    }, {"_id": 1})
    return trip is not None

async def check_trip_member_access(user: dict, trip_id: str) -> bool:
    """Verifies that the user is an admin, assigned trek leader, or enrolled student for the trip."""
    role = user.get("role")
    if role == "admin":
        return True
    if role == "trek_leader":
        return await check_trek_leader_assigned(user, trip_id)
    if role == "student":
        student = await db.students.find_one({"user_id": user["id"]}, {"_id": 0})
        student_trips = student.get("trip_ids", []) if student else []
        if trip_id in student_trips:
            return True
        payment = await db.payments.find_one({
            "user_id": user["id"],
            "trip_id": trip_id,
            "status": "paid"
        }, {"_id": 1})
        return payment is not None
    return False

async def get_current_parent(request: Request) -> dict:
    token = get_token_from_request(request)
    if not token:
        raise HTTPException(401, "Not authenticated")
    payload = decode_token(token)
    if payload.get("type") != "parent_access":
        raise HTTPException(401, "Invalid parent token")
    
    trip = await db.trips.find_one({"id": payload["sub"]}, {"_id": 0, "parent_password_hash": 0})
    if not trip:
        raise HTTPException(404, "Trip not found")
    try:
        end_date = datetime.fromisoformat(trip["end_date"])
        if end_date.tzinfo is None:
            end_date = end_date.replace(tzinfo=timezone.utc)
        if datetime.now(timezone.utc) > end_date + timedelta(days=1):
            raise HTTPException(403, "Parent access expired — trip completed")
    except (KeyError, ValueError):
        pass
    return {"trip_id": payload["sub"], "trip_code": payload["trip_code"], "trip": trip}

def validate_phone_number(val: Optional[str], field_name: str = "Contact number", required: bool = True) -> str:
    if not val or not str(val).strip():
        if required:
            raise HTTPException(400, f"{field_name} is required")
        return ""
    
    raw = str(val).strip()
    digits = re.sub(r"\D", "", raw)
    
    # Strip country code prefix (+91 or 91) if 12 digits
    if len(digits) == 12 and digits.startswith("91"):
        digits = digits[2:]
    # Strip leading 0 if 11 digits
    elif len(digits) == 11 and digits.startswith("0"):
        digits = digits[1:]
        
    if len(digits) != 10:
        raise HTTPException(400, f"{field_name} must be a valid 10-digit mobile number (e.g. 9876543210)")
    
    if not re.match(r"^[6-9]\d{9}$", digits):
        raise HTTPException(400, f"{field_name} must be a valid 10-digit mobile number starting with 6, 7, 8, or 9")
        
    return digits

async def check_contact_number_unique(contact_num: str, exclude_user_id: str = None) -> str:
    if not contact_num:
        return ""
    num = validate_phone_number(contact_num, "Contact number", required=True)
    student_query = {"contact_number": num}
    leader_query = {"contact_number": num}
    if exclude_user_id:
        student_query["user_id"] = {"$ne": exclude_user_id}
        leader_query["user_id"] = {"$ne": exclude_user_id}

    # Parallelize student and leader uniqueness check
    s_fut = db.students.find_one(student_query)
    l_fut = db.trek_leaders.find_one(leader_query)
    existing_student, existing_leader = await asyncio.gather(s_fut, l_fut)

    if existing_student or existing_leader:
        raise HTTPException(400, "Contact number is already registered with another account")
    return num

EMAIL_REGEX = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")

def clean_email(val: str) -> str:
    if not val or not isinstance(val, str):
        raise HTTPException(400, "Email address is required")
    email = val.strip().lower()
    if not EMAIL_REGEX.match(email):
        raise HTTPException(400, "Please enter a valid email address (e.g. name@domain.com)")
    return email

# ---------- PYDANTIC SCHEMAS ----------
class SendOtpRequest(BaseModel):
    email: str
    full_name: Optional[str] = None
    contact_number: Optional[str] = None

class VerifyOtpRequest(BaseModel):
    email: str
    otp: str

class ForgotPasswordRequest(BaseModel):
    email: str

class ResetPasswordRequest(BaseModel):
    email: str
    otp: str
    new_password: str = Field(min_length=6)

class RegisterRequest(BaseModel):
    email: str
    password: str = Field(min_length=6)
    full_name: str
    contact_number: str
    otp: str
    role: Literal["student"] = "student"
    referral_code: Optional[str] = None

class ReferralCodeCreate(BaseModel):
    name: str
    code: Optional[str] = None
    category: Literal["Influencer", "Volunteer", "Campus Ambassador", "Instagram", "WhatsApp", "Event", "College", "Other"] = "Influencer"
    description: Optional[str] = ""
    status: Literal["active", "disabled"] = "active"

class ReferralCodeUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    category: Optional[Literal["Influencer", "Volunteer", "Campus Ambassador", "Instagram", "WhatsApp", "Event", "College", "Other"]] = None
    description: Optional[str] = None
    status: Optional[Literal["active", "disabled"]] = None

class ReferralCodeValidate(BaseModel):
    code: str

class LoginRequest(BaseModel):
    email: str
    password: str

class GoogleAuthRequest(BaseModel):
    credential: str
    referral_code: Optional[str] = None

class ParentLoginRequest(BaseModel):
    trip_code: str
    password: str

class TripSharing(BaseModel):
    double: Optional[float] = None
    triple: Optional[float] = None
    quad: Optional[float] = None

class LocationPoint(BaseModel):
    lat: float
    lng: float
    name: Optional[str] = None
    address: Optional[str] = None

class LocationData(BaseModel):
    name: str
    placeId: Optional[str] = ""
    latitude: float
    longitude: float
    formattedAddress: Optional[str] = ""

class WaypointItem(BaseModel):
    order: int
    name: str
    latitude: float
    longitude: float
    type: Optional[str] = "stop"
    arrivalTime: Optional[str] = ""
    description: Optional[str] = ""
    formattedAddress: Optional[str] = ""

class OptionalActivityItem(BaseModel):
    id: str
    name: str
    description: Optional[str] = ""
    price: float
    capacity: Optional[int] = None
    image: Optional[str] = ""
    included_in_combo: Optional[bool] = True

class ActivityDiscountTier(BaseModel):
    min_activities: int
    discount_amount: float

class TripCreate(BaseModel):
    name: str
    destination: str
    start_date: str
    end_date: str
    description: Optional[str] = ""
    price: float
    sharing: TripSharing = TripSharing()
    early_bird_enabled: Optional[bool] = False
    early_bird_price: Optional[float] = None
    early_bird_sharing: Optional[TripSharing] = TripSharing()
    offer_start: Optional[str] = ""
    offer_end: Optional[str] = ""
    departure_location: Optional[LocationPoint] = None
    destination_location: Optional[LocationPoint] = None
    checkpoints: List[LocationPoint] = []
    departure_data: Optional[LocationData] = None
    destination_data: Optional[LocationData] = None
    waypoints: List[WaypointItem] = []
    route_polyline: Optional[str] = ""
    total_distance: Optional[float] = 0
    estimated_duration: Optional[str] = ""
    images: List[str] = []
    inclusions: List[str] = []
    exclusions: List[str] = []
    activities: List[str] = []
    optional_activities: List[OptionalActivityItem] = []
    activity_discounts_enabled: Optional[bool] = True
    activity_discount_tiers: List[ActivityDiscountTier] = []
    combo_enabled: Optional[bool] = False
    combo_price: Optional[float] = None
    hotels: List[str] = []
    travel_details: str = ""
    max_students: int = 30
    trip_code: str
    parent_password: str
    status: Optional[Literal["upcoming", "ongoing", "completed"]] = None

class TripUpdate(BaseModel):
    model_config = ConfigDict(extra="ignore")
    name: Optional[str] = None
    destination: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    sharing: Optional[TripSharing] = None
    early_bird_enabled: Optional[bool] = None
    early_bird_price: Optional[float] = None
    early_bird_sharing: Optional[TripSharing] = None
    offer_start: Optional[str] = None
    offer_end: Optional[str] = None
    departure_location: Optional[LocationPoint] = None
    destination_location: Optional[LocationPoint] = None
    checkpoints: Optional[List[LocationPoint]] = None
    departure_data: Optional[LocationData] = None
    destination_data: Optional[LocationData] = None
    waypoints: Optional[List[WaypointItem]] = None
    route_polyline: Optional[str] = None
    total_distance: Optional[float] = None
    estimated_duration: Optional[str] = None
    images: Optional[List[str]] = None
    inclusions: Optional[List[str]] = None
    exclusions: Optional[List[str]] = None
    activities: Optional[List[str]] = None
    optional_activities: Optional[List[OptionalActivityItem]] = None
    activity_discounts_enabled: Optional[bool] = None
    activity_discount_tiers: Optional[List[ActivityDiscountTier]] = None
    combo_enabled: Optional[bool] = None
    combo_price: Optional[float] = None
    hotels: Optional[List[str]] = None
    travel_details: Optional[str] = None
    max_students: Optional[int] = None
    status: Optional[Literal["upcoming", "ongoing", "completed"]] = None

class StudentProfileCreate(BaseModel):
    full_name: str
    age: int
    gender: str
    contact_number: str
    parent_contact_number: str
    emergency_contact: str
    medical_conditions: str = ""
    blood_group: str = ""
    profile_photo: str = ""

class TrekLeaderCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    contact_number: str
    years_experience: int = 0
    treks_completed: int = 0
    certifications: List[str] = []
    bio: str = ""
    emergency_contact: str = ""
    profile_photo: str = ""
    instagram: str = ""

class ItineraryItemCreate(BaseModel):
    day: int
    title: str
    description: str = ""
    scheduled_time: str = ""

class ItineraryUpdate(BaseModel):
    model_config = ConfigDict(extra="ignore")
    day: Optional[int] = None
    title: Optional[str] = None
    description: Optional[str] = None
    scheduled_time: Optional[str] = None
    status: Optional[Literal["pending", "completed", "delayed"]] = None
    notes: Optional[str] = None
    photos: Optional[List[str]] = None

class LocationUpdate(BaseModel):
    trip_id: str
    lat: float
    lng: float
    altitude: Optional[float] = None
    next_destination: Optional[str] = None

class CheckoutStart(BaseModel):
    trip_id: str
    sharing_type: Literal["quad", "triple", "double", "single", "standard"] = "single"
    activity_ids: List[str] = []
    activity_mode: Optional[str] = "none"
    origin_url: str
    referral_code: Optional[str] = None

class AnnouncementCreate(BaseModel):
    trip_id: str
    title: str
    message: str

class EmergencyAlertCreate(BaseModel):
    trip_id: str
    message: str
    severity: Literal["low", "medium", "high"] = "high"

class FeedbackCreate(BaseModel):
    trip_id: str
    rating: int = Field(ge=1, le=5)
    review: str
    organization_rating: Optional[int] = Field(default=5, ge=1, le=5)
    trip_leader_rating: Optional[int] = Field(default=5, ge=1, le=5)
    safety_rating: Optional[int] = Field(default=5, ge=1, le=5)
    experience_rating: Optional[int] = Field(default=5, ge=1, le=5)
    liked_most: Optional[str] = ""
    improvement_suggestion: Optional[str] = ""
    would_travel_again: Optional[str] = "yes"

class FeedbackModerate(BaseModel):
    status: Optional[Literal["pending", "approved", "rejected"]] = None
    is_published: Optional[bool] = None
    is_featured: Optional[bool] = None
    admin_response: Optional[str] = None

class TripMemoryCreate(BaseModel):
    trip_id: str
    image: str
    caption: Optional[str] = ""
    sort_order: Optional[int] = 0
    is_featured: Optional[bool] = False



async def sync_trip_completion_statuses():
    """Automatically marks trips as COMPLETED when their end_date has passed."""
    try:
        today_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        trips = await db.trips.find({
            "status": {"$in": ["upcoming", "ongoing"]},
            "end_date": {"$lt": today_str}
        }).to_list(500)
        
        for t in trips:
            await db.trips.update_one(
                {"id": t["id"]},
                {"$set": {"status": "completed", "updated_at": now_iso()}}
            )
            logger.info(f"Auto-marked trip '{t.get('name')}' ({t['id']}) as COMPLETED")
        
        if trips:
            invalidate_cache("public_trips")
    except Exception as e:
        logger.error(f"Error syncing trip completion statuses: {e}")

# ---------- SINGLE STARTUP INITIALIZATION ----------
@app.on_event("startup")
async def single_startup_event():
    """Single unified startup initialization."""
    # 1. Initialize MongoDB indexes safely
    await init_indexes()

    # 2. Seed admin account only if explicitly configured with secure credentials
    admin_email = os.environ.get("ADMIN_EMAIL", "").strip().lower()
    admin_password = os.environ.get("ADMIN_PASSWORD", "").strip()
    if admin_email and admin_password and admin_password != "admin123":
        existing_admin = await db.users.find_one({"email": admin_email})
        if existing_admin is None:
            await db.users.insert_one({
                "id": new_id(),
                "email": admin_email,
                "password_hash": hash_password(admin_password),
                "full_name": os.environ.get("ADMIN_NAME", "Administrator"),
                "role": "admin",
                "created_at": now_iso(),
            })
            logger.info(f"Initialized administrative account for {admin_email}")

    # 3. Seed dev accounts only if explicitly requested in non-production
    if os.environ.get("SEED_DEV_ACCOUNTS") == "true":
        tl_email = "leader@ghumighumi.com"
        if not await db.users.find_one({"email": tl_email}):
            uid = new_id()
            await db.users.insert_one({
                "id": uid, "email": tl_email,
                "password_hash": hash_password("Leader@2026"),
                "full_name": "Rohan Sharma", "role": "trek_leader",
                "created_at": now_iso(),
            })
            await db.trek_leaders.insert_one({
                "id": new_id(), "user_id": uid, "full_name": "Rohan Sharma",
                "contact_number": "+91 98765 43210", "email": tl_email,
                "years_experience": 8, "treks_completed": 42,
                "certifications": ["Wilderness First Aid", "IMF Certified"],
                "bio": "Experienced Himalayan trek leader with 8 years guiding student groups.",
                "emergency_contact": "+91 98765 43211",
                "profile_photo": "",
                "instagram": "rohan.explores",
                "created_at": now_iso(),
            })

        st_email = "student@ghumighumi.com"
        if not await db.users.find_one({"email": st_email}):
            uid = new_id()
            await db.users.insert_one({
                "id": uid, "email": st_email,
                "password_hash": hash_password("Student@2026"),
                "full_name": "Aarav Kapoor", "role": "student",
                "created_at": now_iso(),
            })
            await db.students.insert_one({
                "id": new_id(), "user_id": uid, "full_name": "Aarav Kapoor",
                "age": 19, "gender": "Male",
                "contact_number": "+91 90000 11111",
                "parent_contact_number": "+91 90000 22222",
                "emergency_contact": "+91 90000 33333",
                "medical_conditions": "None", "blood_group": "O+",
                "profile_photo": "",
                "created_at": now_iso(),
            })

    # 5. Automatically backfill and synchronize slugs for existing trips
    all_trips = await db.trips.find({}).to_list(500)
    for trip_doc in all_trips:
        if "name" in trip_doc and trip_doc["name"]:
            expected_slug = generate_slug(trip_doc["name"])
            if trip_doc.get("slug") != expected_slug:
                await db.trips.update_one({"_id": trip_doc["_id"]}, {"$set": {"slug": expected_slug}})
                logger.info(f"Auto-synced slug '{expected_slug}' for trip '{trip_doc['name']}'")

    # 6. Auto-sync completed trip statuses
    await sync_trip_completion_statuses()

    logger.info("GhumiGhumi unified startup initialization complete.")

@app.on_event("shutdown")
async def shutdown_event():
    if client:
        client.close()

# ---------- SYSTEM HEALTH ENDPOINT ----------
@api.get("/health")
@app.get("/health")
async def health_check():
    db_status = "connected"
    try:
        await db.command("ping")
    except Exception:
        db_status = "disconnected"
    
    uptime_seconds = int((datetime.now(timezone.utc) - APP_START_TIME).total_seconds())
    return {
        "status": "ok",
        "database": db_status,
        "uptime": f"{uptime_seconds}s"
    }

# ---------- AUTH ROUTES ----------
otp_store = {}

@api.post("/auth/send-otp")
async def send_otp(req: SendOtpRequest, request: Request, background_tasks: BackgroundTasks):
    ip = get_client_ip(request)
    check_rate_limit(f"send_otp:{ip}", max_requests=5, window_seconds=60)

    email = clean_email(req.email)
    if await db.users.find_one({"email": email}):
        raise HTTPException(400, "Email already registered")
    
    if req.contact_number:
        await check_contact_number_unique(req.contact_number)
    
    # Rate limit check (30s cooldown per email)
    existing_otp = otp_store.get(email)
    if existing_otp and "sent_at" in existing_otp:
        time_since_last = (datetime.now(timezone.utc) - existing_otp["sent_at"]).total_seconds()
        if time_since_last < 30:
            raise HTTPException(429, f"Please wait {int(30 - time_since_last)}s before requesting a new code")

    otp_code = f"{secrets.randbelow(900000) + 100000:06d}"
    now = datetime.now(timezone.utc)
    otp_store[email] = {
        "code": otp_code,
        "expires": now + timedelta(minutes=5),
        "sent_at": now,
        "attempts": 0
    }
    logger.info(f"Generated registration verification OTP for email {email}")

    formatted_user_name = email.split("@")[0].replace(".", " ").replace("_", " ").title()
    email_html = render_verification_email(
        title_line1="Verify Your",
        title_line2="Email Address",
        subtext="Confirm your email to complete registration and begin your adventure.",
        formatted_name=formatted_user_name,
        otp_code=otp_code,
        expiry_minutes=5
    )

    # Queue email sending as non-blocking background task
    background_tasks.add_task(send_email_async, email, "Your GhumiGhumi Verification Code", email_html)

    return {
        "ok": True,
        "message": "Verification OTP sent to your email address.",
        "email_sent": True
    }

@api.post("/auth/verify-otp")
async def verify_otp(req: VerifyOtpRequest, request: Request):
    ip = get_client_ip(request)
    check_rate_limit(f"verify_otp:{ip}", max_requests=5, window_seconds=60)

    email = clean_email(req.email)
    otp_entry = otp_store.get(email)
    if not otp_entry:
        raise HTTPException(400, "OTP not requested or expired")
    
    if datetime.now(timezone.utc) > otp_entry["expires"]:
        otp_store.pop(email, None)
        raise HTTPException(400, "OTP expired")
        
    otp_entry["attempts"] = otp_entry.get("attempts", 0) + 1
    if otp_entry["attempts"] > 5:
        otp_store.pop(email, None)
        raise HTTPException(429, "Too many failed attempts. This OTP has been invalidated. Please request a new code.")

    if otp_entry["code"] != req.otp.strip():
        raise HTTPException(400, "Invalid OTP code")
        
    return {"ok": True, "message": "OTP verified successfully"}

@api.post("/auth/forgot-password")
async def forgot_password(req: ForgotPasswordRequest, request: Request, background_tasks: BackgroundTasks):
    ip = get_client_ip(request)
    check_rate_limit(f"forgot_password:{ip}", max_requests=5, window_seconds=60)

    email = clean_email(req.email)
    user = await db.users.find_one({"email": email})
    if not user:
        raise HTTPException(404, "Account with this email address was not found")

    existing_otp = otp_store.get(email)
    if existing_otp and "sent_at" in existing_otp:
        time_since_last = (datetime.now(timezone.utc) - existing_otp["sent_at"]).total_seconds()
        if time_since_last < 30:
            raise HTTPException(429, f"Please wait {int(30 - time_since_last)}s before requesting a new reset code")

    otp_code = f"{secrets.randbelow(900000) + 100000:06d}"
    now = datetime.now(timezone.utc)
    otp_store[email] = {
        "code": otp_code,
        "expires": now + timedelta(minutes=5),
        "sent_at": now,
        "purpose": "password_reset",
        "attempts": 0
    }
    logger.info(f"Password reset OTP initiated for {email}")

    formatted_user_name = user.get("full_name") or email.split("@")[0].title()
    email_html = render_verification_email(
        title_line1="Reset Your",
        title_line2="Password",
        subtext="Use this code to securely reset your account password.",
        formatted_name=formatted_user_name,
        otp_code=otp_code,
        expiry_minutes=5
    )

    background_tasks.add_task(send_email_async, email, "Reset Your GhumiGhumi Password", email_html)

    return {
        "ok": True,
        "message": "Password reset code sent to your email address.",
        "email_sent": True
    }

@api.post("/auth/reset-password")
async def reset_password(req: ResetPasswordRequest, request: Request):
    ip = get_client_ip(request)
    check_rate_limit(f"reset_password:{ip}", max_requests=5, window_seconds=60)

    email = clean_email(req.email)
    otp_entry = otp_store.get(email)
    if not otp_entry or otp_entry.get("purpose") != "password_reset":
        raise HTTPException(400, "Reset request expired or invalid")

    if datetime.now(timezone.utc) > otp_entry["expires"]:
        otp_store.pop(email, None)
        raise HTTPException(400, "Reset code expired")

    otp_entry["attempts"] = otp_entry.get("attempts", 0) + 1
    if otp_entry["attempts"] > 5:
        otp_store.pop(email, None)
        raise HTTPException(429, "Too many failed attempts. This reset code has been invalidated. Please request a new code.")

    if otp_entry["code"] != req.otp.strip():
        raise HTTPException(400, "Invalid reset code")

    user = await db.users.find_one({"email": email})
    if not user:
        raise HTTPException(404, "User not found")

    new_hash = hash_password(req.new_password)
    await db.users.update_one({"email": email}, {"$set": {"password_hash": new_hash}})
    invalidate_cache(f"user_session:{user['id']}")
    otp_store.pop(email, None)

    return {"ok": True, "message": "Password reset successfully. You can now log in."}

@api.post("/auth/register")
async def register(req: RegisterRequest, background_tasks: BackgroundTasks):
    email = clean_email(req.email)
    if await db.users.find_one({"email": email}):
        raise HTTPException(400, "Email already registered")

    clean_contact = await check_contact_number_unique(req.contact_number)

    otp_entry = otp_store.get(email)
    if not otp_entry or otp_entry["code"] != req.otp.strip():
        raise HTTPException(400, "Invalid or unverified OTP code")

    if datetime.now(timezone.utc) > otp_entry["expires"]:
        otp_store.pop(email, None)
        raise HTTPException(400, "OTP code expired. Please request a new code.")

    ref_id = None
    ref_code = None
    if req.referral_code:
        clean_ref = req.referral_code.strip().upper()
        ref_doc = await db.referral_codes.find_one({"code": clean_ref, "status": "active"}, {"_id": 0})
        if ref_doc:
            ref_id = ref_doc["id"]
            ref_code = ref_doc["code"]

    uid = new_id()
    user_doc = {
        "id": uid,
        "email": email,
        "password_hash": hash_password(req.password),
        "full_name": req.full_name,
        "role": req.role,
        "contact_number": clean_contact,
        "referral_code_id": ref_id,
        "referral_code": ref_code,
        "created_at": now_iso(),
    }
    await db.users.insert_one(user_doc)

    if req.role == "student":
        await db.students.insert_one({
            "id": new_id(),
            "user_id": uid,
            "full_name": req.full_name,
            "contact_number": clean_contact,
            "referral_code_id": ref_id,
            "referral_code": ref_code,
            "created_at": now_iso(),
            "trip_ids": []
        })

    otp_store.pop(email, None)

    welcome_html = render_welcome_membership_email(req.full_name)
    background_tasks.add_task(send_email_async, email, "Welcome to Ghumi Ghumi Membership", welcome_html)

    token = create_token(uid, req.role, email)
    return {
        "access_token": token,
        "user": {"id": uid, "email": email, "full_name": req.full_name, "role": req.role}
    }

@api.post("/auth/login")
async def login(req: LoginRequest, request: Request):
    ip = get_client_ip(request)
    check_rate_limit(f"login:{ip}", max_requests=30, window_seconds=60)
    email = clean_email(req.email)
    await check_failed_login_limit(email, max_failures=5, window_seconds=60)
    user = await db.users.find_one({"email": email}, {"_id": 0})
    if not user or not user.get("password_hash") or not verify_password(req.password, user.get("password_hash", "")):
        await record_failed_login(email)
        raise HTTPException(401, "Invalid email or password")
    await clear_failed_logins(email)
    token = create_token(user["id"], user["role"], email)
    return {"access_token": token, "user": {
        "id": user["id"], "email": user["email"],
        "full_name": user.get("full_name") or email.split("@")[0].title(), "role": user["role"]
    }}

@api.post("/auth/google")
async def google_auth(req: GoogleAuthRequest, request: Request, background_tasks: BackgroundTasks):
    ip = get_client_ip(request)
    check_rate_limit(f"google_auth:{ip}", max_requests=10, window_seconds=60)

    if not req.credential or not isinstance(req.credential, str) or not req.credential.strip():
        raise HTTPException(400, "Missing Google credential token")

    credential_token = req.credential.strip()

    # Verify the Google ID token with Google's tokeninfo endpoint
    try:
        loop = asyncio.get_running_loop()
        resp = await loop.run_in_executor(
            None,
            lambda: requests.get(
                "https://oauth2.googleapis.com/tokeninfo",
                params={"id_token": credential_token},
                timeout=10
            )
        )
    except Exception as e:
        logger.error(f"Google tokeninfo request failed: {e}")
        raise HTTPException(502, "Failed to connect to Google verification services")

    if resp.status_code != 200:
        logger.warning(f"Google token rejected: status={resp.status_code}, body={resp.text[:200]}")
        raise HTTPException(400, "Invalid or expired Google authentication credential")

    g_data = resp.json()

    # Check issuer
    iss = g_data.get("iss", "")
    if iss not in ["accounts.google.com", "https://accounts.google.com"]:
        raise HTTPException(400, "Invalid token issuer from Google")

    # Check audience configuration and match
    if not GOOGLE_CLIENT_ID:
        logger.error("Google OAuth login attempted but GOOGLE_CLIENT_ID is not configured on the server")
        raise HTTPException(500, "Google Sign-In is not configured on the server")

    token_aud = g_data.get("aud", "")
    if token_aud != GOOGLE_CLIENT_ID:
        logger.warning(f"Google token audience mismatch: {token_aud} != {GOOGLE_CLIENT_ID}")
        raise HTTPException(400, "Google Client ID mismatch")

    # Check verified email
    email_raw = g_data.get("email")
    if not email_raw:
        raise HTTPException(400, "No email address returned from Google account")

    verified = g_data.get("email_verified")
    if verified not in [True, "true", "True", 1, "1"]:
        raise HTTPException(400, "Google account email is not verified")

    email = clean_email(email_raw)
    google_sub = g_data.get("sub", "")
    full_name = (g_data.get("name") or "").strip() or email.split("@")[0]
    picture = g_data.get("picture", "")

    # Find existing user by email or google_id
    user = await db.users.find_one({"$or": [{"email": email}, {"google_id": google_sub}]})

    if user:
        update_fields = {}
        if not user.get("google_id") and google_sub:
            update_fields["google_id"] = google_sub
        if picture and not user.get("profile_photo"):
            update_fields["profile_photo"] = picture

        if update_fields:
            await db.users.update_one({"id": user["id"]}, {"$set": update_fields})

        await clear_failed_logins(user["email"])
        token = create_token(user["id"], user["role"], user["email"])
        return {
            "access_token": token,
            "user": {
                "id": user["id"],
                "email": user["email"],
                "full_name": user["full_name"],
                "role": user["role"],
                "contact_number": user.get("contact_number", ""),
                "profile_photo": user.get("profile_photo") or picture,
            },
            "is_new": False
        }

    # New user: auto-register as student
    ref_id = None
    ref_code = None
    if req.referral_code:
        clean_ref = req.referral_code.strip().upper()
        ref_doc = await db.referral_codes.find_one({"code": clean_ref, "status": "active"}, {"_id": 0})
        if ref_doc:
            ref_id = ref_doc["id"]
            ref_code = ref_doc["code"]

    uid = new_id()
    user_doc = {
        "id": uid,
        "email": email,
        "google_id": google_sub,
        "password_hash": "",
        "full_name": full_name,
        "role": "student",
        "contact_number": "",
        "referral_code_id": ref_id,
        "referral_code": ref_code,
        "profile_photo": picture,
        "auth_provider": "google",
        "created_at": now_iso(),
    }
    await db.users.insert_one(user_doc)

    await db.students.insert_one({
        "id": new_id(),
        "user_id": uid,
        "full_name": full_name,
        "contact_number": "",
        "referral_code_id": ref_id,
        "referral_code": ref_code,
        "created_at": now_iso(),
        "trip_ids": []
    })

    welcome_html = render_welcome_membership_email(full_name)
    background_tasks.add_task(send_email_async, email, "Welcome to Ghumi Ghumi Membership", welcome_html)

    await clear_failed_logins(email)
    token = create_token(uid, "student", email)
    return {
        "access_token": token,
        "user": {
            "id": uid,
            "email": email,
            "full_name": full_name,
            "role": "student",
            "contact_number": "",
            "profile_photo": picture,
        },
        "is_new": True
    }

@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return user

@api.post("/auth/logout")
async def logout():
    return {"ok": True}

@api.post("/auth/parent-login")
async def parent_login(req: ParentLoginRequest, request: Request):
    ip = get_client_ip(request)
    check_rate_limit(f"parent_login:{ip}:{req.trip_code.upper()}", max_requests=5, window_seconds=60)
    trip = await db.trips.find_one({"trip_code": req.trip_code.upper()}, {"_id": 0})
    if not trip:
        raise HTTPException(404, "Invalid trip code")
    if not verify_password(req.password, trip.get("parent_password_hash", "")):
        raise HTTPException(401, "Invalid password")
    try:
        end_date = datetime.fromisoformat(trip["end_date"])
        if end_date.tzinfo is None:
            end_date = end_date.replace(tzinfo=timezone.utc)
        if datetime.now(timezone.utc) > end_date + timedelta(days=1):
            raise HTTPException(403, "Access denied — trip has ended")
    except ValueError:
        pass
    token = create_parent_token(trip["id"], trip["trip_code"], trip["end_date"])
    return {"access_token": token, "trip": {
        "id": trip["id"], "name": trip["name"], "destination": trip["destination"],
        "start_date": trip["start_date"], "end_date": trip["end_date"],
        "trip_code": trip["trip_code"],
    }}

# ---------- TRIP ROUTES (PARALLELIZED & CACHED) ----------
import re

KNOWN_SLUG_ALIASES = {
    "shimla-kufri-2d-1n": "shimla-kufri",
    "kasauli-day-out": "kasauli-day-out-27-sep",
    "kasauli-day-out-16aug": "kasauli-day-out-27-sep",
    "kasauli-day-out-26-sep": "kasauli-day-out-27-sep",
}

def generate_slug(name: str) -> str:
    s = name.lower()
    s = re.sub(r'[^a-z0-9]+', '-', s)
    return s.strip('-') or "expedition"

def _sanitize_trip(t: dict) -> dict:
    t.pop("_id", None)
    t.pop("parent_password_hash", None)
    if "name" in t and "slug" not in t:
        t["slug"] = generate_slug(t["name"])
    return t

@api.get("/trips")
async def list_trips_public(status: Optional[str] = None, page: int = 1, limit: int = 100, full_details: bool = False):
    t_start = time.perf_counter()
    cache_key = f"public_trips:{status}:{page}:{limit}:{full_details}"
    cached = get_cache(cache_key)
    if cached:
        return cached

    q = {}
    if status:
        q["status"] = status
    
    skip = (max(1, page) - 1) * min(200, max(1, limit))
    proj = {
        "_id": 0, "parent_password_hash": 0, "itinerary": 0,
    }
    if not full_details:
        proj.update({
            "checkpoints": 0, "waypoints": 0, "route_polyline": 0,
            "optional_activities": 0, "hotels": 0, "travel_details": 0,
            "departure_data": 0, "destination_data": 0,
            "inclusions": 0, "exclusions": 0,
            "images": {"$slice": 1}
        })
    
    trips_fut = db.trips.find(q, proj).sort("start_date", -1).skip(skip).limit(min(200, max(1, limit))).to_list(200)
    
    cached_counts_map = get_cache("trip_enrollment_counts_map")
    if cached_counts_map is not None:
        raw_trips = await trips_fut
        counts_map = cached_counts_map
    else:
        counts_fut = db.students.aggregate([
            {"$unwind": "$trip_ids"},
            {"$group": {"_id": "$trip_ids", "count": {"$sum": 1}}}
        ]).to_list(1000)
        raw_trips, counts_list = await asyncio.gather(trips_fut, counts_fut)
        counts_map = {c["_id"]: c["count"] for c in counts_list if isinstance(c, dict) and "_id" in c}
        set_cache("trip_enrollment_counts_map", counts_map, ttl_seconds=60)
    
    t_db = time.perf_counter()

    trips = []
    today_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    for t in raw_trips:
        if not t.get("slug"):
            t["slug"] = generate_slug(t.get("name", ""))

        if t.get("end_date") and str(t["end_date"])[:10] < today_str and t.get("status") != "completed":
            t["status"] = "completed"
            asyncio.create_task(db.trips.update_one({"id": t["id"]}, {"$set": {"status": "completed"}}))

        t["enrolled_count"] = counts_map.get(t["id"], 0)
        t["assigned_trek_leader_ids"] = list(set((t.get("assigned_trek_leader_ids") or []) + (t.get("assigned_leader_ids") or [])))
        t["assigned_student_ids"] = t.get("assigned_student_ids") or []
        trips.append(t)
    
    t_end = time.perf_counter()
    logger.info(f"[PERF] GET /api/trips -> DB & Aggregation: {(t_db - t_start)*1000:.1f}ms, Mapping: {(t_end - t_db)*1000:.1f}ms, Total: {(t_end - t_start)*1000:.1f}ms")

    set_cache(cache_key, trips, ttl_seconds=300)
    return trips

@api.get("/trips/{trip_id_or_slug}")
async def get_trip_public(trip_id_or_slug: str):
    decoded_param = urllib.parse.unquote(trip_id_or_slug).strip()
    norm_param = generate_slug(decoded_param)
    alias_target = (
        KNOWN_SLUG_ALIASES.get(norm_param) or
        KNOWN_SLUG_ALIASES.get(trip_id_or_slug) or
        KNOWN_SLUG_ALIASES.get(decoded_param)
    )

    # Multi-key cache lookup for instant 0ms responses
    cached = (
        get_cache(f"trip_detail:{trip_id_or_slug}") or
        get_cache(f"trip_detail:{norm_param}") or
        get_cache(f"trip_detail:{decoded_param}") or
        (get_cache(f"trip_detail:{alias_target}") if alias_target else None)
    )
    if cached:
        return cached

    lookup_or = [
        {"slug": trip_id_or_slug},
        {"slug": decoded_param},
        {"slug": norm_param},
        {"id": trip_id_or_slug},
        {"id": decoded_param}
    ]
    if alias_target:
        lookup_or.extend([{"slug": alias_target}, {"id": alias_target}])

    # 1. Direct lookup by slug or id (indexed fields first, avoiding regex overhead)
    trip = await db.trips.find_one(
        {"$or": lookup_or},
        {"_id": 0, "parent_password_hash": 0}
    )

    # 1b. Name match fallback
    if not trip:
        trip = await db.trips.find_one(
            {"name": {"$regex": f"^{re.escape(decoded_param)}$", "$options": "i"}},
            {"_id": 0, "parent_password_hash": 0}
        )

    # 2. Fallback: match normalized slug against lightweight projection of all trips (avoid loading 2MB+ docs)
    if not trip:
        all_trips = await db.trips.find({}, {"_id": 0, "id": 1, "slug": 1, "name": 1}).to_list(1000)
        matched_id = None
        for t in all_trips:
            computed = t.get("slug") or generate_slug(t.get("name", ""))
            raw_name_slug = generate_slug(t.get("name", ""))
            if (computed == norm_param or computed == decoded_param or 
                raw_name_slug == norm_param or raw_name_slug == decoded_param or
                t.get("id") == decoded_param or t.get("id") == trip_id_or_slug or
                (alias_target and (computed == alias_target or t.get("id") == alias_target))):
                matched_id = t.get("id")
                break
        if matched_id:
            trip = await db.trips.find_one({"id": matched_id}, {"_id": 0, "parent_password_hash": 0})

    if not trip:
        raise HTTPException(404, "Trip not found")

    real_trip_id = trip["id"]
    expected_slug = generate_slug(trip.get("name", ""))
    if expected_slug and trip.get("slug") != expected_slug:
        trip["slug"] = expected_slug
        asyncio.create_task(db.trips.update_one({"id": real_trip_id}, {"$set": {"slug": expected_slug}}))
    elif not trip.get("slug"):
        trip["slug"] = generate_slug(trip.get("name", ""))
        asyncio.create_task(db.trips.update_one({"id": real_trip_id}, {"$set": {"slug": trip["slug"]}}))

    # Auto-sync trip status if end_date has passed
    today_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    if trip.get("end_date") and str(trip["end_date"])[:10] < today_str and trip.get("status") != "completed":
        trip["status"] = "completed"
        asyncio.create_task(db.trips.update_one({"id": real_trip_id}, {"$set": {"status": "completed"}}))

    # Parallelize ALL data queries (enrollment count, itinerary, activity bookings, reviews, memories)
    enrolled_fut = db.students.count_documents({"trip_ids": real_trip_id})
    itinerary_fut = db.itinerary.find({"trip_id": real_trip_id}, {"_id": 0}).to_list(500)
    act_counts_fut = db.payments.aggregate([
        {"$match": {"trip_id": real_trip_id, "status": {"$in": ["paid", "unpaid", "initiated", "completed"]}}},
        {"$unwind": "$activity_ids"},
        {"$group": {"_id": "$activity_ids", "count": {"$sum": 1}}}
    ]).to_list(100)
    reviews_fut = db.feedback.find(
        {"trip_id": real_trip_id, "status": "approved", "is_published": True},
        {"_id": 0, "user_id": 0, "booking_id": 0}
    ).sort("created_at", -1).to_list(200)
    memories_fut = db.trip_memories.find(
        {"trip_id": real_trip_id, "is_published": True},
        {"_id": 0}
    ).sort("sort_order", 1).to_list(200)

    enrolled_count, itinerary, act_counts_list, reviews_list, memories_list = await asyncio.gather(
        enrolled_fut, itinerary_fut, act_counts_fut, reviews_fut, memories_fut
    )

    act_counts_map = {c["_id"]: c["count"] for c in act_counts_list if isinstance(c, dict) and "_id" in c}
    enriched_activities = []
    for act in trip.get("optional_activities") or []:
        act_id = act.get("id")
        booked = act_counts_map.get(act_id, 0)
        cap = act.get("capacity")
        is_sold_out = bool(cap is not None and cap > 0 and booked >= cap)
        enriched_activities.append({
            **act,
            "booked_count": booked,
            "is_sold_out": is_sold_out,
            "remaining_slots": max(0, cap - booked) if cap is not None and cap > 0 else None
        })

    # Fallback to shared photos collection if trip_memories is empty
    if not memories_list:
        photos = await db.photos.find({"trip_id": {"$in": [real_trip_id, trip_id_or_slug]}}, {"_id": 0}).sort("created_at", -1).to_list(50)
        memories_list = [{
            "id": p.get("id", new_id()),
            "trip_id": real_trip_id,
            "image_url": p.get("image") or p.get("image_url", ""),
            "thumbnail_url": p.get("image") or p.get("image_url", ""),
            "caption": p.get("caption", ""),
            "is_featured": False,
            "is_published": True,
            "created_at": p.get("created_at", now_iso())
        } for p in photos if p.get("image") or p.get("image_url")]

    total_reviews = len(reviews_list)
    avg_rating = round(sum(r.get("rating", 5) for r in reviews_list) / max(1, total_reviews), 1) if total_reviews else 5.0

    trip["enrolled_count"] = enrolled_count
    trip["itinerary"] = itinerary
    trip["optional_activities"] = enriched_activities
    trip["reviews"] = reviews_list
    trip["reviews_stats"] = {"total_reviews": total_reviews, "average_rating": avg_rating}
    trip["memories"] = memories_list

    # Hydrate cache across all potential lookup keys
    set_cache(f"trip_detail:{trip_id_or_slug}", trip, ttl_seconds=300)
    set_cache(f"trip_detail:{norm_param}", trip, ttl_seconds=300)
    set_cache(f"trip_detail:{real_trip_id}", trip, ttl_seconds=300)
    if trip.get("slug"):
        set_cache(f"trip_detail:{trip['slug']}", trip, ttl_seconds=300)
    if alias_target:
        set_cache(f"trip_detail:{alias_target}", trip, ttl_seconds=300)

    return trip



# ---------- VERCEL REBUILD HOOK (SEO FRESHNESS) ----------
VERCEL_DEPLOY_HOOK_URL = os.environ.get("VERCEL_DEPLOY_HOOK_URL", "")
_last_deploy_time = 0

def _do_trigger_vercel(url: str):
    try:
        req = urllib.request.Request(url, data=b"", method="POST")
        with urllib.request.urlopen(req, timeout=10) as resp:
            return resp.status
    except Exception as e:
        logger.warning(f"[SEO Deploy Hook] Webhook error: {e}")
        return None

async def trigger_vercel_rebuild(force: bool = False):
    global _last_deploy_time
    if not VERCEL_DEPLOY_HOOK_URL:
        logger.info("[SEO Rebuild] VERCEL_DEPLOY_HOOK_URL not configured. Skipping deploy trigger.")
        return {"ok": False, "message": "VERCEL_DEPLOY_HOOK_URL not configured"}

    now = time.time()
    if not force and (now - _last_deploy_time) < 300:
        logger.info(f"[SEO Rebuild] Deploy trigger throttled by 5-min cooldown ({int(now - _last_deploy_time)}s elapsed).")
        return {"ok": True, "message": "Throttled by 5-minute cooldown"}

    _last_deploy_time = now
    status = await asyncio.to_thread(_do_trigger_vercel, VERCEL_DEPLOY_HOOK_URL)
    logger.info(f"[SEO Rebuild] Triggered Vercel deploy hook: status={status}")
    return {"ok": status is not None and status < 400, "status": status}

@api.post("/admin/trigger-deploy")
async def admin_trigger_deploy(admin: dict = Depends(require_roles("admin"))):
    res = await trigger_vercel_rebuild(force=True)
    return res

@api.post("/admin/trips")
async def create_trip(req: TripCreate, admin: dict = Depends(require_roles("admin"))):
    if await db.trips.find_one({"trip_code": req.trip_code.upper()}):
        raise HTTPException(400, "Trip code already exists")

    # Upload images via Cloudinary abstraction
    uploaded_images = []
    for img in req.images:
        res = await upload_image(img, folder="trips")
        uploaded_images.append(res["secure_url"])

    slug = generate_slug(req.name)
    if await db.trips.find_one({"slug": slug}):
        slug = f"{slug}-{new_id()[:6]}"

    today_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    initial_status = req.status
    if not initial_status:
        if req.end_date and str(req.end_date)[:10] < today_str:
            initial_status = "completed"
        else:
            initial_status = "upcoming"

    trip = {
        "id": new_id(),
        "slug": slug,
        "name": req.name,
        "destination": req.destination,
        "start_date": req.start_date,
        "end_date": req.end_date,
        "description": req.description or "",
        "price": req.price,
        "sharing": req.sharing.model_dump(),
        "early_bird_enabled": bool(req.early_bird_enabled),
        "early_bird_price": req.early_bird_price,
        "early_bird_sharing": req.early_bird_sharing.model_dump() if req.early_bird_sharing else {},
        "offer_start": req.offer_start or "",
        "offer_end": req.offer_end or "",
        "departure_location": req.departure_location.model_dump() if req.departure_location else None,
        "destination_location": req.destination_location.model_dump() if req.destination_location else None,
        "checkpoints": [c.model_dump() for c in req.checkpoints],
        "departure_data": req.departure_data.model_dump() if req.departure_data else None,
        "destination_data": req.destination_data.model_dump() if req.destination_data else None,
        "waypoints": [w.model_dump() for w in req.waypoints],
        "route_polyline": req.route_polyline or "",
        "total_distance": req.total_distance or 0,
        "estimated_duration": req.estimated_duration or "",
        "images": uploaded_images,
        "inclusions": req.inclusions,
        "exclusions": req.exclusions,
        "activities": req.activities,
        "optional_activities": [a.model_dump() for a in req.optional_activities],
        "activity_discounts_enabled": bool(req.activity_discounts_enabled) if req.activity_discounts_enabled is not None else True,
        "activity_discount_tiers": [t.model_dump() for t in req.activity_discount_tiers] if req.activity_discount_tiers else [],
        "combo_enabled": bool(req.combo_enabled),
        "combo_price": req.combo_price,
        "hotels": req.hotels,
        "travel_details": req.travel_details,
        "max_students": req.max_students,
        "trip_code": req.trip_code.upper(),
        "parent_password_hash": hash_password(req.parent_password),
        "status": initial_status,
        "created_at": now_iso(),
    }
    await db.trips.insert_one(trip)
    invalidate_cache("public_trips")
    asyncio.create_task(trigger_vercel_rebuild())
    return _sanitize_trip(trip)

@api.put("/admin/trips/{trip_id}")
@api.patch("/admin/trips/{trip_id}")
async def update_trip(trip_id: str, req: TripUpdate, admin: dict = Depends(require_roles("admin"))):
    existing = await db.trips.find_one({"id": trip_id})
    if not existing:
        raise HTTPException(404, "Trip not found")
    data = req.model_dump(exclude_unset=True)
    if "name" in data and data["name"] and "slug" not in data:
        data["slug"] = generate_slug(data["name"])
    if "images" in data and data["images"]:
        uploaded_images = []
        for img in data["images"]:
            res = await upload_image(img, folder="trips")
            uploaded_images.append(res["secure_url"])
        data["images"] = uploaded_images

    if "optional_activities" in data and data["optional_activities"] is not None:
        data["optional_activities"] = [a.model_dump() for a in req.optional_activities]

    if "activity_discount_tiers" in data and data["activity_discount_tiers"] is not None:
        data["activity_discount_tiers"] = [t.model_dump() for t in req.activity_discount_tiers]

    if "sharing" in data and data["sharing"] is not None:
        data["sharing"] = req.sharing.model_dump(exclude_unset=True)
    if "early_bird_sharing" in data and data["early_bird_sharing"] is not None:
        data["early_bird_sharing"] = req.early_bird_sharing.model_dump(exclude_unset=True)

    if "departure_data" in data and data["departure_data"] is not None:
        data["departure_data"] = req.departure_data.model_dump()
    if "destination_data" in data and data["destination_data"] is not None:
        data["destination_data"] = req.destination_data.model_dump()
    if "waypoints" in data and data["waypoints"] is not None:
        data["waypoints"] = [w.model_dump() for w in req.waypoints]

    today_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    if "status" not in data and ("end_date" in data and data["end_date"]) or existing.get("end_date"):
        chk_date = data.get("end_date") or existing.get("end_date")
        if str(chk_date)[:10] < today_str:
            data["status"] = "completed"

    if data:
        await db.trips.update_one({"id": trip_id}, {"$set": data})
    
    invalidate_cache("public_trips")
    invalidate_cache("trip_detail")
    asyncio.create_task(trigger_vercel_rebuild())
    updated = await db.trips.find_one({"id": trip_id}, {"_id": 0})
    return _sanitize_trip(updated)

@api.post("/admin/trips/{trip_id}/reset-parent-password")
async def reset_parent_password(trip_id: str, body: dict, admin: dict = Depends(require_roles("admin"))):
    pw = body.get("password")
    if not pw:
        raise HTTPException(400, "Password required")
    await db.trips.update_one({"id": trip_id}, {"$set": {"parent_password_hash": hash_password(pw)}})
    invalidate_cache("public_trips")
    invalidate_cache(f"trip_detail:{trip_id}")
    return {"ok": True}

def is_promo_active_time(start_str: str | None, end_str: str | None) -> bool:
    """
    Evaluates whether the current time falls between start_str and end_str.
    Correctly handles ISO formats, datetime-local inputs, and timezones (assuming IST +05:30 for naive local timestamps).
    """
    now_utc = datetime.now(timezone.utc)
    ist_tz = timezone(timedelta(hours=5, minutes=30))

    def parse_dt(val: str | None):
        if not val or not str(val).strip():
            return None
        s = str(val).strip()
        try:
            if s.endswith("Z"):
                return datetime.fromisoformat(s.replace("Z", "+00:00"))
            if "+" in s or (s.count("-") >= 3):
                return datetime.fromisoformat(s)
            dt_naive = datetime.fromisoformat(s)
            return dt_naive.replace(tzinfo=ist_tz)
        except Exception:
            return None

    dt_start = parse_dt(start_str)
    if dt_start and now_utc < dt_start:
        return False

    dt_end = parse_dt(end_str)
    if dt_end and now_utc > dt_end:
        return False

    return True

# ---------- FEATURED TRIP PROMOTION ENDPOINTS ----------
@api.get("/featured-promo")
async def get_public_featured_promo():
    cached = get_cache("public_featured_promo")
    if cached is not None:
        return cached

    config = await db.promotions.find_one({"id": "featured_promo"}, {"_id": 0})
    if not config:
        first_trip = await db.trips.find_one({"status": "upcoming"}, {"_id": 0, "id": 1}) or await db.trips.find_one({}, {"_id": 0, "id": 1})
        config = {
            "id": "featured_promo",
            "enabled": True,
            "trip_id": first_trip["id"] if first_trip else "",
            "promo_start": "",
            "promo_end": "",
            "redisplay_hours": 24,
            "priority": 1,
        }

    is_enabled = bool(config.get("enabled", True))
    if not is_enabled:
        res = {"active": False, "config": config, "trip": None}
        set_cache("public_featured_promo", res, ttl_seconds=180)
        return res

    if not is_promo_active_time(config.get("promo_start"), config.get("promo_end")):
        res = {"active": False, "config": config, "trip": None}
        set_cache("public_featured_promo", res, ttl_seconds=180)
        return res

    trip_id = config.get("trip_id")
    trip_proj = {
        "_id": 0, "parent_password_hash": 0, "itinerary": 0,
        "optional_activities": 0, "hotels": 0, "travel_details": 0,
        "departure_data": 0, "destination_data": 0, "inclusions": 0, "exclusions": 0,
        "checkpoints": 0, "waypoints": 0, "route_polyline": 0,
        "images": {"$slice": 1}
    }
    trip = None
    if trip_id:
        trip = await db.trips.find_one({"id": trip_id}, trip_proj)
        
    if not trip:
        trip = await db.trips.find_one({"status": "upcoming"}, trip_proj)
    if not trip:
        trip = await db.trips.find_one({}, trip_proj)

    if not trip:
        res = {"active": False, "config": config, "trip": None}
        set_cache("public_featured_promo", res, ttl_seconds=15)
        return res

    res = {
        "active": True,
        "config": {
            **config,
            "enabled": True,
            "redisplay_hours": config.get("redisplay_hours", 24),
            "trip_id": trip["id"]
        },
        "trip": trip
    }
    set_cache("public_featured_promo", res, ttl_seconds=180)
    return res

@api.get("/admin/featured-promo")
async def get_admin_featured_promo(admin: dict = Depends(require_roles("admin"))):
    config = await db.promotions.find_one({"id": "featured_promo"}, {"_id": 0})
    if not config or not config.get("trip_id"):
        first_trip = await db.trips.find_one({"status": "upcoming"}, {"_id": 0, "id": 1}) or await db.trips.find_one({}, {"_id": 0, "id": 1})
        config = {
            "id": "featured_promo",
            "enabled": True,
            "trip_id": first_trip["id"] if first_trip else "",
            "promo_start": "",
            "promo_end": "",
            "redisplay_hours": 24,
            "priority": 1,
        }
        await db.promotions.update_one({"id": "featured_promo"}, {"$set": config}, upsert=True)
    return config

@api.put("/admin/featured-promo")
async def update_admin_featured_promo(body: dict, admin: dict = Depends(require_roles("admin"))):
    doc = {
        "id": "featured_promo",
        "enabled": bool(body.get("enabled", False)),
        "trip_id": body.get("trip_id", ""),
        "promo_start": body.get("promo_start", ""),
        "promo_end": body.get("promo_end", ""),
        "redisplay_hours": int(body.get("redisplay_hours", 24)),
        "priority": int(body.get("priority", 1)),
        "updated_at": now_iso()
    }
    await db.promotions.update_one({"id": "featured_promo"}, {"$set": doc}, upsert=True)
    invalidate_cache("public_trips")
    invalidate_cache("public_featured_promo")
    return {"ok": True, "config": doc}

@api.delete("/admin/trips/{trip_id}")
async def delete_trip(trip_id: str, admin: dict = Depends(require_roles("admin"))):
    await asyncio.gather(
        db.trips.delete_one({"id": trip_id}),
        db.itinerary.delete_many({"trip_id": trip_id}),
        db.announcements.delete_many({"trip_id": trip_id}),
        db.photos.delete_many({"trip_id": trip_id})
    )
    invalidate_cache("public_trips")
    invalidate_cache(f"trip_detail:{trip_id}")
    asyncio.create_task(trigger_vercel_rebuild())
    return {"ok": True}

# ---------- ITINERARY MANAGEMENT ----------
@api.get("/admin/trips/{trip_id}/itinerary")
async def get_admin_itinerary(trip_id: str, admin: dict = Depends(require_roles("admin", "trek_leader"))):
    if admin.get("role") == "trek_leader":
        if not await check_trek_leader_assigned(admin, trip_id):
            raise HTTPException(403, "You are not assigned as a trek leader for this trip")
    return await db.itinerary.find({"trip_id": trip_id}, {"_id": 0}).sort([("day", 1), ("scheduled_time", 1)]).to_list(500)

@api.post("/admin/trips/{trip_id}/itinerary")
async def add_itinerary_item(trip_id: str, req: ItineraryItemCreate, admin: dict = Depends(require_roles("admin"))):
    item = {
        "id": new_id(),
        "trip_id": trip_id,
        "day": req.day,
        "title": req.title,
        "description": req.description,
        "scheduled_time": req.scheduled_time,
        "status": "pending",
        "created_at": now_iso(),
    }
    await db.itinerary.insert_one(item)
    invalidate_cache(f"trip_detail:{trip_id}")
    item.pop("_id", None)
    return item

@api.put("/admin/itinerary/{item_id}")
async def update_itinerary_item(item_id: str, req: ItineraryUpdate, user: dict = Depends(require_roles("admin", "trek_leader"))):
    item = await db.itinerary.find_one({"id": item_id})
    if not item:
        raise HTTPException(404, "Itinerary item not found")

    if user.get("role") == "trek_leader":
        if not await check_trek_leader_assigned(user, item["trip_id"]):
            raise HTTPException(403, "You are not assigned as a trek leader for this trip")

    data = req.model_dump(exclude_unset=True)
    if data:
        await db.itinerary.update_one({"id": item_id}, {"$set": data})

    invalidate_cache(f"trip_detail:{item['trip_id']}")
    updated = await db.itinerary.find_one({"id": item_id}, {"_id": 0})
    return updated

@api.delete("/admin/itinerary/{item_id}")
async def delete_itinerary_item(item_id: str, admin: dict = Depends(require_roles("admin"))):
    item = await db.itinerary.find_one({"id": item_id})
    if item:
        await db.itinerary.delete_one({"id": item_id})
        invalidate_cache(f"trip_detail:{item['trip_id']}")
    return {"ok": True}

# ---------- DASHBOARDS (PARALLELIZED QUERY EXECUTION) ----------
@api.get("/admin/stats")
async def get_admin_stats(admin: dict = Depends(require_roles("admin"))):
    t_start = time.perf_counter()
    cached = get_cache("admin_stats")
    if cached:
        return cached

    # Parallelize document counts and collections
    users_fut = db.users.count_documents({})
    students_fut = db.students.count_documents({})
    leaders_fut = db.trek_leaders.count_documents({})
    leader_users_fut = db.users.count_documents({"role": "trek_leader"})
    bookings_fut = db.payments.count_documents({"status": {"$ne": "cancelled"}})
    pending_contacts_fut = db.payments.count_documents({"status": {"$ne": "cancelled"}, "contact_status": {"$ne": "contacted"}})
    alerts_fut = db.emergency_alerts.count_documents({"status": {"$ne": "resolved"}})

    trips_list_fut = db.trips.find({}, {"_id": 0, "status": 1, "start_date": 1, "end_date": 1}).to_list(1000)
    
    recent_proj = {
        "_id": 0, "id": 1, "name": 1, "destination": 1, "price": 1,
        "start_date": 1, "end_date": 1, "status": 1, "trip_code": 1
    }
    recent_trips_fut = db.trips.find({}, recent_proj).sort("created_at", -1).limit(5).to_list(5)

    (
        total_users,
        total_students,
        total_leaders_docs,
        leader_users_count,
        total_bookings,
        pending_contacts,
        open_alerts,
        all_trips,
        recent_trips,
    ) = await asyncio.gather(
        users_fut,
        students_fut,
        leaders_fut,
        leader_users_fut,
        bookings_fut,
        pending_contacts_fut,
        alerts_fut,
        trips_list_fut,
        recent_trips_fut,
    )

    total_trips = len(all_trips)
    today_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    upcoming_trips = 0
    ongoing_trips = 0
    completed_trips = 0

    for t in all_trips:
        st = (t.get("status") or "").strip().lower()
        s_date = str(t.get("start_date") or "")[:10]
        e_date = str(t.get("end_date") or "")[:10]

        if e_date and e_date < today_str:
            completed_trips += 1
        elif s_date and s_date <= today_str and (not e_date or e_date >= today_str):
            ongoing_trips += 1
        elif st == "completed":
            completed_trips += 1
        elif st == "ongoing":
            ongoing_trips += 1
        else:
            upcoming_trips += 1

    total_trek_leaders = max(total_leaders_docs, leader_users_count)

    res = {
        "total_users": total_users,
        "total_trips": total_trips,
        "upcoming_trips": upcoming_trips,
        "ongoing_trips": ongoing_trips,
        "completed_trips": completed_trips,
        "total_students": total_students,
        "total_leaders": total_trek_leaders,
        "total_trek_leaders": total_trek_leaders,
        "total_bookings": total_bookings,
        "pending_contacts": pending_contacts,
        "open_alerts": open_alerts,
        "recent_trips": recent_trips,
    }
    t_end = time.perf_counter()
    logger.info(f"[PERF] GET /api/admin/stats -> DB Queries: {(t_end - t_start)*1000:.1f}ms")

    set_cache("admin_stats", res, ttl_seconds=30)
    return res

@api.get("/admin/students")
async def list_students(admin: dict = Depends(require_roles("admin")), page: int = 1, limit: int = 50):
    raw_students = await db.students.find({}, {"_id": 0}).to_list(500)
    student_users = await db.users.find({"role": "student"}, {"_id": 0, "password_hash": 0}).to_list(500)
    payments_list = await db.payments.find({}, {"_id": 0}).to_list(500)

    users_map = {u["id"]: u for u in student_users if "id" in u}
    users_by_name = {u["full_name"].strip().lower(): u for u in student_users if u.get("full_name")}
    users_by_email = {u["email"].strip().lower(): u for u in student_users if u.get("email")}

    payments_by_uid = {p["user_id"]: p for p in payments_list if p.get("user_id")}
    payments_by_name = {p["student_name"].strip().lower(): p for p in payments_list if p.get("student_name")}
    payments_by_email = {p["student_email"].strip().lower(): p for p in payments_list if p.get("student_email")}

    existing_uids = set(s.get("user_id") for s in raw_students if s.get("user_id"))
    existing_names = set(s.get("full_name", "").strip().lower() for s in raw_students if s.get("full_name"))
    existing_emails = set(s.get("email", "").strip().lower() for s in raw_students if s.get("email"))

    merged_students = []

    for s in raw_students:
        st = dict(s)
        uid = st.get("user_id")
        name_key = (st.get("full_name") or "").strip().lower()
        email_key = (st.get("email") or "").strip().lower()

        u_doc = (users_map.get(uid) if uid else None) or users_by_email.get(email_key) or users_by_name.get(name_key)
        p_doc = (payments_by_uid.get(uid) if uid else None) or payments_by_email.get(email_key) or payments_by_name.get(name_key)

        contact = (
            st.get("contact_number") or st.get("phone") or st.get("student_contact") or
            (u_doc.get("contact_number") if u_doc else None) or (u_doc.get("phone") if u_doc else None) or
            (p_doc.get("student_contact") if p_doc else None) or (p_doc.get("contact_number") if p_doc else None) or ""
        )
        parent_contact = (
            st.get("parent_contact_number") or st.get("parent_contact") or st.get("emergency_contact") or
            (p_doc.get("parent_contact") if p_doc else None) or (p_doc.get("parent_contact_number") if p_doc else None) or ""
        )
        emergency = (
            st.get("emergency_contact") or st.get("parent_contact_number") or
            (p_doc.get("parent_contact") if p_doc else None) or (p_doc.get("parent_contact_number") if p_doc else None) or ""
        )
        email = st.get("email") or (u_doc.get("email") if u_doc else None) or (p_doc.get("student_email") if p_doc else None) or ""
        full_name = st.get("full_name") or (u_doc.get("full_name") if u_doc else None) or (p_doc.get("student_name") if p_doc else None) or "Student"
        age = st.get("age") or (p_doc.get("age") if p_doc else None) or ""
        blood_group = st.get("blood_group") or ""

        st["contact_number"] = contact
        st["phone"] = contact
        st["student_contact"] = contact
        st["parent_contact_number"] = parent_contact
        st["parent_contact"] = parent_contact
        st["emergency_contact"] = emergency
        st["email"] = email
        st["full_name"] = full_name
        st["age"] = age
        st["blood_group"] = blood_group
        merged_students.append(st)

    # Backfill students from users table missing from raw_students
    for u in student_users:
        u_uid = u.get("id")
        u_name_key = (u.get("full_name") or "").strip().lower()
        u_email_key = (u.get("email") or "").strip().lower()

        if u_uid not in existing_uids and u_name_key not in existing_names and u_email_key not in existing_emails:
            p_doc = payments_by_uid.get(u_uid) or payments_by_email.get(u_email_key) or payments_by_name.get(u_name_key)
            contact = u.get("contact_number") or u.get("phone") or (p_doc.get("student_contact") if p_doc else None) or (p_doc.get("contact_number") if p_doc else None) or ""
            parent_contact = (p_doc.get("parent_contact") if p_doc else None) or (p_doc.get("parent_contact_number") if p_doc else None) or ""
            
            merged_students.append({
                "id": u_uid,
                "user_id": u_uid,
                "full_name": u.get("full_name", "Student"),
                "email": u.get("email", ""),
                "contact_number": contact,
                "phone": contact,
                "student_contact": contact,
                "parent_contact_number": parent_contact,
                "parent_contact": parent_contact,
                "emergency_contact": parent_contact,
                "created_at": u.get("created_at", ""),
                "trip_ids": []
            })
            if u_uid: existing_uids.add(u_uid)
            if u_name_key: existing_names.add(u_name_key)

    # Backfill students from payments table missing from raw_students & users
    for p in payments_list:
        p_uid = p.get("user_id")
        p_name = p.get("student_name", "").strip()
        p_name_key = p_name.lower()
        p_email_key = p.get("student_email", "").strip().lower()

        if p_name and (not p_uid or p_uid not in existing_uids) and p_name_key not in existing_names and (not p_email_key or p_email_key not in existing_emails):
            contact = p.get("student_contact") or p.get("contact_number") or ""
            parent_contact = p.get("parent_contact") or p.get("parent_contact_number") or ""
            merged_students.append({
                "id": new_id(),
                "user_id": p_uid or new_id(),
                "full_name": p_name,
                "email": p.get("student_email", ""),
                "contact_number": contact,
                "phone": contact,
                "student_contact": contact,
                "parent_contact_number": parent_contact,
                "parent_contact": parent_contact,
                "emergency_contact": parent_contact,
                "created_at": p.get("created_at", ""),
                "trip_ids": [p["trip_id"]] if p.get("trip_id") else []
            })
            if p_uid: existing_uids.add(p_uid)
            if p_name_key: existing_names.add(p_name_key)

    return merged_students

@api.get("/admin/trek-leaders")
async def list_trek_leaders(admin: dict = Depends(require_roles("admin")), page: int = 1, limit: int = 50):
    skip = (max(1, page) - 1) * min(100, max(1, limit))
    return await db.trek_leaders.find({}, {"_id": 0}).sort("created_at", -1).skip(skip).limit(min(100, max(1, limit))).to_list(100)

@api.post("/admin/trek-leaders")
async def create_trek_leader(req: TrekLeaderCreate, admin: dict = Depends(require_roles("admin"))):
    email = req.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(400, "Email already registered")

    clean_contact = await check_contact_number_unique(req.contact_number)

    uid = new_id()
    await db.users.insert_one({
        "id": uid, "email": email, "password_hash": hash_password(req.password),
        "full_name": req.full_name, "role": "trek_leader", "contact_number": clean_contact, "created_at": now_iso(),
    })

    uploaded_photo = ""
    if req.profile_photo:
        res = await upload_image(req.profile_photo, folder="leaders")
        uploaded_photo = res["secure_url"]

    leader = {
        "id": new_id(), "user_id": uid, "full_name": req.full_name,
        "contact_number": clean_contact, "email": email,
        "years_experience": req.years_experience, "treks_completed": req.treks_completed,
        "certifications": req.certifications, "bio": req.bio,
        "emergency_contact": req.emergency_contact, "profile_photo": uploaded_photo,
        "instagram": req.instagram, "created_at": now_iso(),
    }
    await db.trek_leaders.insert_one(leader)
    leader.pop("_id", None)
    return leader

@api.patch("/admin/trek-leaders/{leader_id}")
async def update_trek_leader(leader_id: str, body: dict, admin: dict = Depends(require_roles("admin"))):
    leader = await db.trek_leaders.find_one({"$or": [{"id": leader_id}, {"user_id": leader_id}]})
    if not leader:
        raise HTTPException(404, "Trek leader not found")

    if "contact_number" in body and body["contact_number"]:
        body["contact_number"] = await check_contact_number_unique(body["contact_number"], exclude_user_id=leader.get("user_id"))

    allowed = ["full_name", "contact_number", "years_experience", "treks_completed", "certifications", "bio", "emergency_contact", "profile_photo", "instagram"]
    updates = {k: v for k, v in body.items() if k in allowed}
    if updates:
        await db.trek_leaders.update_one({"$or": [{"id": leader_id}, {"user_id": leader_id}]}, {"$set": updates})
        if "full_name" in updates or "contact_number" in updates:
            u_updates = {}
            if "full_name" in updates:
                u_updates["full_name"] = updates["full_name"]
            if "contact_number" in updates:
                u_updates["contact_number"] = updates["contact_number"]
            await db.users.update_one({"id": leader.get("user_id")}, {"$set": u_updates})
    updated = await db.trek_leaders.find_one({"$or": [{"id": leader_id}, {"user_id": leader_id}]}, {"_id": 0})
    return updated

# ---------- REFERRAL CODES ENDPOINTS (ATTRIBUTION ONLY) ----------
@api.post("/referrals/validate")
async def validate_referral_code(req: ReferralCodeValidate, request: Request):
    ip = get_client_ip(request)
    check_rate_limit(f"referral_validate:{ip}", max_requests=15, window_seconds=60)
    if not req.code or not req.code.strip():
        return {"valid": False, "message": "Referral code is required"}
    
    clean_code = req.code.strip().upper()
    if len(clean_code) > 20:
        return {"valid": False, "message": "Invalid referral code"}

    ref = await db.referral_codes.find_one({"code": clean_code}, {"_id": 0})
    if not ref or ref.get("status") != "active":
        return {"valid": False, "message": "Invalid referral code"}

    return {
        "valid": True,
        "id": ref["id"],
        "name": ref["name"],
        "code": ref["code"],
        "category": ref.get("category", "Other"),
    }

@api.get("/referrals")
async def list_referral_codes(
    search: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
    admin: dict = Depends(require_roles("admin"))
):
    query = {}
    if search and search.strip():
        q_clean = search.strip()
        query["$or"] = [
            {"name": {"$regex": q_clean, "$options": "i"}},
            {"code": {"$regex": q_clean, "$options": "i"}},
        ]
    if category and category.strip() and category != "all":
        query["category"] = category.strip()
    if status and status.strip() and status != "all":
        query["status"] = status.strip()

    raw_codes = await db.referral_codes.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)

    # Pre-fetch users and payments for fast in-memory aggregation
    all_users = await db.users.find({"referral_code_id": {"$ne": None}}, {"_id": 0, "id": 1, "referral_code_id": 1}).to_list(5000)
    all_payments = await db.payments.find({"referral_code_id": {"$ne": None}}, {"_id": 0, "id": 1, "session_id": 1, "user_id": 1, "amount": 1, "status": 1, "referral_code_id": 1}).to_list(5000)

    user_counts = {}
    for u in all_users:
        rid = u.get("referral_code_id")
        if rid:
            user_counts[rid] = user_counts.get(rid, 0) + 1

    pmt_counts = {}
    paid_pmt_counts = {}
    revenue_counts = {}

    for p in all_payments:
        rid = p.get("referral_code_id")
        if rid:
            pmt_counts[rid] = pmt_counts.get(rid, 0) + 1
            if p.get("status") == "paid":
                paid_pmt_counts[rid] = paid_pmt_counts.get(rid, 0) + 1
                revenue_counts[rid] = revenue_counts.get(rid, 0) + float(p.get("amount", 0))

    result = []
    for ref in raw_codes:
        rid = ref["id"]
        result.append({
            **ref,
            "registrations": user_counts.get(rid, 0),
            "bookings": pmt_counts.get(rid, 0),
            "paid_bookings": paid_pmt_counts.get(rid, 0),
            "revenue_generated": revenue_counts.get(rid, 0),
        })
    return result

@api.post("/referrals")
async def create_referral_code(req: ReferralCodeCreate, admin: dict = Depends(require_roles("admin"))):
    name = req.name.strip()
    if not name:
        raise HTTPException(400, "Referral Name is required")

    code = req.code.strip().upper() if req.code and req.code.strip() else ""
    if not code:
        base = re.sub(r'[^A-Z0-9]', '', name.upper())[:6]
        if not base:
            base = "REF"
        
        counter = 1
        code = f"{base}{counter:02d}"
        while await db.referral_codes.find_one({"code": code}):
            counter += 1
            code = f"{base}{counter:02d}"

    if len(code) > 20:
        raise HTTPException(400, "Referral code must not exceed 20 characters")

    existing = await db.referral_codes.find_one({"code": code})
    if existing:
        raise HTTPException(400, f"Referral code '{code}' already exists")

    doc = {
        "id": new_id(),
        "name": name,
        "code": code,
        "category": req.category,
        "description": (req.description or "").strip(),
        "status": req.status,
        "created_by": admin.get("email", "admin"),
        "created_at": now_iso(),
        "updated_at": now_iso(),
    }
    await db.referral_codes.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api.put("/referrals/{ref_id}")
async def update_referral_code(ref_id: str, req: ReferralCodeUpdate, admin: dict = Depends(require_roles("admin"))):
    ref = await db.referral_codes.find_one({"id": ref_id})
    if not ref:
        raise HTTPException(404, "Referral code not found")

    updates = {"updated_at": now_iso()}
    if req.name is not None:
        updates["name"] = req.name.strip()
    if req.category is not None:
        updates["category"] = req.category
    if req.description is not None:
        updates["description"] = req.description.strip()
    if req.status is not None:
        updates["status"] = req.status
    if req.code is not None and req.code.strip():
        new_code = req.code.strip().upper()
        if len(new_code) > 20:
            raise HTTPException(400, "Referral code must not exceed 20 characters")
        if new_code != ref["code"]:
            existing = await db.referral_codes.find_one({"code": new_code, "id": {"$ne": ref_id}})
            if existing:
                raise HTTPException(400, f"Referral code '{new_code}' already exists")
            updates["code"] = new_code

    await db.referral_codes.update_one({"id": ref_id}, {"$set": updates})
    updated = await db.referral_codes.find_one({"id": ref_id}, {"_id": 0})
    return updated

@api.delete("/referrals/{ref_id}")
async def delete_referral_code(ref_id: str, admin: dict = Depends(require_roles("admin"))):
    ref = await db.referral_codes.find_one({"id": ref_id})
    if ref:
        await db.referral_codes.delete_one({"id": ref_id})
    return {"ok": True}

@api.get("/referrals/dashboard")
async def get_referrals_dashboard(admin: dict = Depends(require_roles("admin"))):
    all_codes_fut = db.referral_codes.find({}, {"_id": 0}).to_list(1000)
    all_users_fut = db.users.find({"referral_code_id": {"$ne": None}}, {"_id": 0}).to_list(5000)
    all_payments_fut = db.payments.find({"referral_code_id": {"$ne": None}}, {"_id": 0}).to_list(5000)

    codes, users, payments = await asyncio.gather(all_codes_fut, all_users_fut, all_payments_fut)

    active_codes_count = sum(1 for c in codes if c.get("status") == "active")
    total_registrations = len(users)

    paid_payments = [p for p in payments if p.get("status") == "paid"]
    total_revenue = sum(float(p.get("amount", 0)) for p in paid_payments)

    code_map = {c["id"]: c for c in codes}
    stats_by_code = {}

    for c in codes:
        stats_by_code[c["id"]] = {
            "name": c.get("name", ""),
            "code": c.get("code", ""),
            "category": c.get("category", "Other"),
            "status": c.get("status", "active"),
            "registrations": 0,
            "bookings": 0,
            "paid_bookings": 0,
            "revenue": 0.0,
        }

    for u in users:
        rid = u.get("referral_code_id")
        if rid in stats_by_code:
            stats_by_code[rid]["registrations"] += 1

    for p in payments:
        rid = p.get("referral_code_id")
        if rid in stats_by_code:
            stats_by_code[rid]["bookings"] += 1
            if p.get("status") == "paid":
                stats_by_code[rid]["paid_bookings"] += 1
                stats_by_code[rid]["revenue"] += float(p.get("amount", 0))

    sorted_codes = sorted(stats_by_code.values(), key=lambda x: (x["revenue"], x["paid_bookings"], x["registrations"]), reverse=True)
    top_performing = sorted_codes[:10]

    categories = ["Influencer", "Volunteer", "Campus Ambassador", "Instagram", "WhatsApp", "Event", "College", "Other"]
    category_perf = {cat: {"category": cat, "registrations": 0, "paid_bookings": 0, "revenue": 0.0, "code_count": 0} for cat in categories}

    for c in codes:
        cat = c.get("category", "Other")
        if cat not in category_perf:
            category_perf[cat] = {"category": cat, "registrations": 0, "paid_bookings": 0, "revenue": 0.0, "code_count": 0}
        category_perf[cat]["code_count"] += 1

    for st in stats_by_code.values():
        cat = st["category"]
        if cat not in category_perf:
            category_perf[cat] = {"category": cat, "registrations": 0, "paid_bookings": 0, "revenue": 0.0, "code_count": 0}
        category_perf[cat]["registrations"] += st["registrations"]
        category_perf[cat]["paid_bookings"] += st["paid_bookings"]
        category_perf[cat]["revenue"] += st["revenue"]

    return {
        "widgets": {
            "total_referral_registrations": total_registrations,
            "total_referral_revenue": total_revenue,
            "active_referral_codes": active_codes_count,
            "total_referral_codes": len(codes),
            "top_code": top_performing[0] if top_performing else None,
        },
        "top_10_codes": top_performing,
        "category_performance": list(category_perf.values())
    }

@api.get("/referrals/{ref_id}/analytics")
async def get_referral_analytics(ref_id: str, admin: dict = Depends(require_roles("admin"))):
    ref = await db.referral_codes.find_one({"id": ref_id}, {"_id": 0})
    if not ref:
        raise HTTPException(404, "Referral code not found")

    users_fut = db.users.find({"referral_code_id": ref_id}, {"_id": 0}).to_list(1000)
    payments_fut = db.payments.find({"referral_code_id": ref_id}, {"_id": 0}).to_list(1000)
    students_fut = db.students.find({"referral_code_id": ref_id}, {"_id": 0}).to_list(1000)

    users, payments, students = await asyncio.gather(users_fut, payments_fut, students_fut)

    registrations = len(users)
    paid_bookings = [p for p in payments if p.get("status") == "paid"]
    pending_bookings = [p for p in payments if p.get("status") not in ["paid", "cancelled"]]
    cancelled_bookings = [p for p in payments if p.get("status") == "cancelled"]

    revenue_generated = sum(float(p.get("amount", 0)) for p in paid_bookings)
    total_paid_count = len(paid_bookings)

    conversion_rate = 0.0
    if registrations > 0:
        conversion_rate = round((total_paid_count / registrations) * 100, 1)
    elif len(payments) > 0:
        conversion_rate = round((total_paid_count / len(payments)) * 100, 1)

    recent_students = []
    student_by_user = {s.get("user_id"): s for s in students if s.get("user_id")}
    user_by_id = {u.get("id"): u for u in users if u.get("id")}

    for p in sorted(payments, key=lambda x: x.get("created_at", ""), reverse=True):
        uid = p.get("user_id")
        st = student_by_user.get(uid)
        us = user_by_id.get(uid)

        student_name = p.get("student_name") or (st.get("full_name") if st else None) or (us.get("full_name") if us else "Student")
        student_phone = p.get("student_contact") or (st.get("contact_number") if st else "")

        recent_students.append({
            "booking_id": p.get("id") or p.get("session_id"),
            "student_name": student_name,
            "phone": student_phone,
            "trip": p.get("trip_name", "Expedition"),
            "booking_status": p.get("status", "unpaid"),
            "booking_date": p.get("created_at", ""),
            "amount": p.get("amount", 0),
        })

    booked_uids = set(p.get("user_id") for p in payments if p.get("user_id"))
    for u in users:
        if u["id"] not in booked_uids:
            st = student_by_user.get(u["id"])
            recent_students.append({
                "booking_id": f"reg_{u['id']}",
                "student_name": u.get("full_name", "Student"),
                "phone": (st.get("contact_number") if st else ""),
                "trip": "Registered User",
                "booking_status": "registered",
                "booking_date": u.get("created_at", ""),
                "amount": 0,
            })

    return {
        "meta": ref,
        "statistics": {
            "registrations": registrations,
            "paid_bookings": total_paid_count,
            "pending_bookings": len(pending_bookings),
            "cancelled_bookings": len(cancelled_bookings),
            "revenue_generated": revenue_generated,
            "conversion_rate": conversion_rate,
        },
        "recent_students": recent_students[:50]
    }

@api.delete("/admin/trek-leaders/{leader_id}")
async def delete_trek_leader(leader_id: str, admin: dict = Depends(require_roles("admin"))):
    leader = await db.trek_leaders.find_one({"id": leader_id})
    if leader:
        await asyncio.gather(
            db.trek_leaders.delete_one({"id": leader_id}),
            db.users.delete_one({"id": leader["user_id"]})
        )
    return {"ok": True}

@api.post("/admin/trips/{trip_id}/assign-trek-leader/{tl_id}")
async def assign_trek_leader(trip_id: str, tl_id: str, admin: dict = Depends(require_roles("admin"))):
    leader = await db.trek_leaders.find_one({"$or": [{"id": tl_id}, {"user_id": tl_id}]})
    ids_to_add = set([tl_id])
    if leader:
        if leader.get("id"):
            ids_to_add.add(leader["id"])
        if leader.get("user_id"):
            ids_to_add.add(leader["user_id"])

    await db.trips.update_one(
        {"id": trip_id},
        {"$addToSet": {
            "assigned_leader_ids": {"$each": list(ids_to_add)},
            "assigned_trek_leader_ids": {"$each": list(ids_to_add)}
        }}
    )
    invalidate_cache("public_trips")
    invalidate_cache(f"trip_detail:{trip_id}")
    return {"ok": True}

@api.delete("/admin/trips/{trip_id}/assign-trek-leader/{tl_id}")
async def unassign_trek_leader(trip_id: str, tl_id: str, admin: dict = Depends(require_roles("admin"))):
    leader = await db.trek_leaders.find_one({"$or": [{"id": tl_id}, {"user_id": tl_id}]})
    ids_to_pull = set([tl_id])
    if leader:
        if leader.get("id"):
            ids_to_pull.add(leader["id"])
        if leader.get("user_id"):
            ids_to_pull.add(leader["user_id"])

    await db.trips.update_one(
        {"id": trip_id},
        {"$pull": {
            "assigned_leader_ids": {"$in": list(ids_to_pull)},
            "assigned_trek_leader_ids": {"$in": list(ids_to_pull)}
        }}
    )
    invalidate_cache("public_trips")
    invalidate_cache(f"trip_detail:{trip_id}")
    return {"ok": True}

@api.post("/admin/trips/{trip_id}/assign-student/{sid}")
async def assign_student_admin(trip_id: str, sid: str, admin: dict = Depends(require_roles("admin"))):
    trip = await db.trips.find_one({"id": trip_id})
    if not trip:
        raise HTTPException(404, "Trip not found")

    student = await db.students.find_one({"$or": [{"id": sid}, {"user_id": sid}]})
    if not student:
        user = await db.users.find_one({"id": sid, "role": "student"})
        if not user:
            raise HTTPException(404, "Student not found")
        student = {
            "id": new_id(),
            "user_id": user["id"],
            "full_name": user.get("full_name", "Student"),
            "contact_number": user.get("contact_number", ""),
            "created_at": now_iso(),
            "trip_ids": []
        }
        await db.students.insert_one(student)

    real_sid = student["id"]
    await asyncio.gather(
        db.students.update_one({"id": real_sid}, {"$addToSet": {"trip_ids": trip_id}}),
        db.trips.update_one({"id": trip_id}, {"$addToSet": {"assigned_student_ids": real_sid, "assigned_student_uids": student.get("user_id", "")}})
    )
    invalidate_cache("public_trips")
    invalidate_cache(f"trip_detail:{trip_id}")
    return {"ok": True}

@api.delete("/admin/trips/{trip_id}/assign-student/{sid}")
async def unassign_student_admin(trip_id: str, sid: str, admin: dict = Depends(require_roles("admin"))):
    student = await db.students.find_one({"$or": [{"id": sid}, {"user_id": sid}]})
    real_sid = student["id"] if student else sid
    user_id = student.get("user_id") if student else sid
    await asyncio.gather(
        db.students.update_one({"id": real_sid}, {"$pull": {"trip_ids": trip_id}}),
        db.trips.update_one({"id": trip_id}, {"$pull": {"assigned_student_ids": real_sid, "assigned_student_uids": user_id}})
    )
    invalidate_cache("public_trips")
    invalidate_cache(f"trip_detail:{trip_id}")
    return {"ok": True}

@api.get("/trips/{trip_id}/full")
async def get_trip_full(trip_id: str, user: dict = Depends(require_roles("admin", "trek_leader"))):
    if user.get("role") == "trek_leader":
        if not await check_trek_leader_assigned(user, trip_id):
            raise HTTPException(403, "You are not assigned as a trek leader for this trip")

    trip_fut = db.trips.find_one({"id": trip_id}, {"_id": 0, "parent_password_hash": 0})
    itinerary_fut = db.itinerary.find({"trip_id": trip_id}, {"_id": 0}).sort([("day", 1), ("scheduled_time", 1)]).to_list(500)
    payments_fut = db.payments.find({"trip_id": trip_id, "status": {"$ne": "cancelled"}}, {"_id": 0}).to_list(500)
    
    trip, itinerary, payments = await asyncio.gather(trip_fut, itinerary_fut, payments_fut)
    if not trip:
        raise HTTPException(404, "Trip not found")
    trip["itinerary"] = itinerary

    student_ids = trip.get("assigned_student_ids", [])
    student_uids = trip.get("assigned_student_uids", [])
    puids = [p["user_id"] for p in payments if p.get("user_id")]
    all_uids = list(set(student_uids + puids))

    if student_ids or all_uids:
        raw_students = await db.students.find({
            "$or": [
                {"id": {"$in": student_ids}},
                {"user_id": {"$in": all_uids}},
                {"trip_ids": trip_id}
            ]
        }, {"_id": 0}).to_list(500)
    else:
        raw_students = await db.students.find({"trip_ids": trip_id}, {"_id": 0}).to_list(500)

    # Fetch matching users and payments for fallback contact information
    student_user_ids = list(set(
        [s.get("user_id") for s in raw_students if s.get("user_id")] + all_uids
    ))
    users_list = await db.users.find({"id": {"$in": student_user_ids}}, {"_id": 0, "password_hash": 0}).to_list(500) if student_user_ids else []
    
    users_map = {u["id"]: u for u in users_list if "id" in u}
    payments_by_uid = {p["user_id"]: p for p in payments if p.get("user_id")}
    payments_by_email = {p["student_email"].lower(): p for p in payments if p.get("student_email")}

    existing_uids = set(s.get("user_id") for s in raw_students if s.get("user_id"))

    # Also include any student who has a payment record for this trip but no student profile doc yet
    for p in payments:
        p_uid = p.get("user_id")
        if p_uid and p_uid not in existing_uids:
            u_doc = users_map.get(p_uid)
            raw_students.append({
                "id": new_id(),
                "user_id": p_uid,
                "full_name": p.get("student_name") or (u_doc.get("full_name") if u_doc else "Student"),
                "contact_number": p.get("student_contact") or p.get("contact_number") or (u_doc.get("contact_number") if u_doc else ""),
                "parent_contact_number": p.get("parent_contact") or p.get("parent_contact_number") or "",
                "emergency_contact": p.get("parent_contact") or "",
                "blood_group": "",
                "medical_conditions": "None",
                "created_at": p.get("created_at", now_iso()),
                "trip_ids": [trip_id]
            })
            existing_uids.add(p_uid)

    enriched_students = []
    for s in raw_students:
        st = dict(s)
        uid = st.get("user_id")
        u_doc = users_map.get(uid) if uid else None
        p_doc = payments_by_uid.get(uid) if uid else None
        if not p_doc and u_doc and u_doc.get("email"):
            p_doc = payments_by_email.get(u_doc["email"].lower())

        contact = (
            st.get("contact_number") or st.get("phone") or st.get("student_contact") or
            (u_doc.get("contact_number") if u_doc else None) or (u_doc.get("phone") if u_doc else None) or
            (p_doc.get("student_contact") if p_doc else None) or (p_doc.get("contact_number") if p_doc else None) or ""
        )
        parent_contact = (
            st.get("parent_contact_number") or st.get("parent_contact") or st.get("emergency_contact") or
            (p_doc.get("parent_contact") if p_doc else None) or (p_doc.get("parent_contact_number") if p_doc else None) or ""
        )
        email = st.get("email") or (u_doc.get("email") if u_doc else None) or (p_doc.get("student_email") if p_doc else None) or ""
        full_name = st.get("full_name") or (u_doc.get("full_name") if u_doc else None) or (p_doc.get("student_name") if p_doc else None) or "Student"

        st["contact_number"] = contact
        st["phone"] = contact
        st["student_contact"] = contact
        st["parent_contact_number"] = parent_contact
        st["parent_contact"] = parent_contact
        st["email"] = email
        st["full_name"] = full_name

        enriched_students.append(st)

    trip["students"] = enriched_students
    return trip

# ---------- EMERGENCY ALERTS ----------
@api.get("/admin/emergency-alerts")
async def get_emergency_alerts(admin: dict = Depends(require_roles("admin", "trek_leader"))):
    alerts = await db.emergency_alerts.find({}, {"_id": 0}).sort("created_at", -1).limit(50).to_list(50)
    missing_trip_ids = list(set([
        a.get("trip_id") for a in alerts 
        if a.get("trip_id") and (not a.get("trip_name") or a.get("trip_name") in ("Unknown Trip", "Unknown trip") or not a.get("trip_code"))
    ]))
    if missing_trip_ids:
        trips = await db.trips.find(
            {"id": {"$in": missing_trip_ids}},
            {"_id": 0, "id": 1, "name": 1, "destination": 1, "trip_code": 1}
        ).to_list(len(missing_trip_ids) + 1)
        trip_map = {t["id"]: t for t in trips}
        for a in alerts:
            if not a.get("trip_name") or a.get("trip_name") in ("Unknown Trip", "Unknown trip"):
                t = trip_map.get(a.get("trip_id"))
                if t:
                    a["trip_name"] = t.get("name", "Unknown trip")
                    a["trip_destination"] = t.get("destination", "Unknown")
                    a["trip_code"] = t.get("trip_code", "UNKNOWN")
    for a in alerts:
        a.setdefault("trip_name", "Unknown trip")
        a.setdefault("trip_destination", "Unknown")
        a.setdefault("trip_code", "UNKNOWN")
    return alerts

@api.post("/admin/emergency-alerts")
async def create_emergency_alert(req: EmergencyAlertCreate, user: dict = Depends(require_roles("admin", "trek_leader"))):
    if user.get("role") == "trek_leader":
        if not await check_trek_leader_assigned(user, req.trip_id):
            raise HTTPException(403, "You are not assigned as a trek leader for this trip")
    trip = await db.trips.find_one({"id": req.trip_id}, {"_id": 0})
    trip_name = trip.get("name", "Unknown trip") if trip else "Unknown trip"
    trip_dest = trip.get("destination", "Unknown") if trip else "Unknown"
    trip_code = trip.get("trip_code", "UNKNOWN") if trip else "UNKNOWN"
    doc = {
        "id": new_id(),
        "trip_id": req.trip_id,
        "trip_name": trip_name,
        "trip_destination": trip_dest,
        "trip_code": trip_code,
        "message": req.message,
        "severity": req.severity,
        "sender_name": user.get("full_name", "Trek Leader"),
        "status": "open",
        "created_at": now_iso()
    }
    await db.emergency_alerts.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api.patch("/admin/emergency-alerts/{alert_id}")
async def update_emergency_alert(alert_id: str, body: dict, admin: dict = Depends(require_roles("admin"))):
    status = body.get("status", "resolved")
    valid_statuses = {"open", "acknowledged", "resolved"}
    if status not in valid_statuses:
        raise HTTPException(400, f"Invalid emergency alert status '{status}'. Must be one of {valid_statuses}")
    await db.emergency_alerts.update_one({"id": alert_id}, {"$set": {"status": status, "resolved_at": now_iso()}})
    return {"ok": True}

# ---------- ENROLLMENTS ----------
@api.get("/admin/enrollments")
async def get_admin_enrollments(
    limit: int = Query(300, ge=1, le=1000),
    skip: int = Query(0, ge=0),
    trip_id: Optional[str] = None,
    admin: dict = Depends(require_roles("admin"))
):
    t_start = time.perf_counter()
    cache_key = f"admin_enrollments_list:{trip_id or 'all'}:{limit}:{skip}"
    is_default = (trip_id is None and limit == 300 and skip == 0)
    cached = get_cache("admin_enrollments_list") if is_default else get_cache(cache_key)
    if cached:
        return cached

    pmt_query = {"status": {"$ne": "cancelled"}}
    if trip_id and trip_id != "all":
        pmt_query["trip_id"] = trip_id

    pmt_proj = {
        "_id": 0, "id": 1, "session_id": 1, "user_id": 1, "trip_id": 1,
        "student_name": 1, "student_contact": 1, "contact_number": 1,
        "parent_contact": 1, "parent_contact_number": 1, "student_email": 1,
        "trip_name": 1, "amount": 1, "base_amount": 1, "activity_mode": 1,
        "activity_ids": 1, "activities_selected": 1, "activities_subtotal": 1,
        "discount_amount": 1, "discount_tier_applied": 1, "activities_total_after_discount": 1,
        "activity_amount": 1,
        "sharing_type": 1, "status": 1, "contact_status": 1,
        "created_at": 1, "paid_at": 1
    }
    raw_payments = await db.payments.find(pmt_query, pmt_proj).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    t_pmt = time.perf_counter()

    need_student_uids = set()
    need_user_uids = set()
    for p in raw_payments:
        uid = p.get("user_id")
        if not uid:
            continue
        has_name = bool(p.get("student_name"))
        has_contact = bool(p.get("student_contact") or p.get("contact_number"))
        has_parent = bool(p.get("parent_contact") or p.get("parent_contact_number"))
        has_email = bool(p.get("student_email"))
        if not (has_name and has_contact and has_parent):
            need_student_uids.add(uid)
        if not (has_name and has_email):
            need_user_uids.add(uid)

    user_student_ids = list(need_student_uids)
    user_user_ids = list(need_user_uids)
    trip_ids = list(set(p.get("trip_id") for p in raw_payments if p.get("trip_id")))

    st_proj = {"_id": 0, "user_id": 1, "full_name": 1, "contact_number": 1, "parent_contact_number": 1}
    u_proj = {"_id": 0, "id": 1, "full_name": 1, "email": 1, "contact_number": 1}
    tr_proj = {"_id": 0, "id": 1, "name": 1, "destination": 1, "trip_code": 1}

    students_fut = db.students.find({"user_id": {"$in": user_student_ids}}, st_proj).to_list(len(user_student_ids) + 10) if user_student_ids else asyncio.sleep(0, result=[])
    users_fut = db.users.find({"id": {"$in": user_user_ids}}, u_proj).to_list(len(user_user_ids) + 10) if user_user_ids else asyncio.sleep(0, result=[])
    trips_fut = db.trips.find({"id": {"$in": trip_ids}}, tr_proj).to_list(len(trip_ids) + 10) if trip_ids else asyncio.sleep(0, result=[])

    students_list, users_list, trips_list = await asyncio.gather(students_fut, users_fut, trips_fut)
    t_batch = time.perf_counter()

    students_map = {s["user_id"]: s for s in students_list if isinstance(s, dict) and "user_id" in s}
    users_map = {u["id"]: u for u in users_list if isinstance(u, dict) and "id" in u}
    trips_map = {t["id"]: t for t in trips_list if isinstance(t, dict) and "id" in t}

    enrollments = []
    for p in raw_payments:
        uid = p.get("user_id")
        tid = p.get("trip_id")
        student = students_map.get(uid)
        user = users_map.get(uid)
        trip = trips_map.get(tid)

        student_name = p.get("student_name") or (student.get("full_name") if student else None) or (user.get("full_name") if user else "Student")
        student_phone = p.get("student_contact") or p.get("contact_number") or (student.get("contact_number") if student else None) or ""
        parent_phone = p.get("parent_contact") or p.get("parent_contact_number") or (student.get("parent_contact_number") if student else None) or ""
        student_email = p.get("student_email") or (user.get("email") if user else "")
        trip_name = p.get("trip_name") or (trip.get("name") if trip else "Trip")
        trip_dest = trip.get("destination", "") if trip else ""
        trip_code = trip.get("trip_code", "") if trip else ""
        date_val = p.get("created_at") or p.get("paid_at") or now_iso()
        payment_st = p.get("status", "unpaid")

        enrollments.append({
            "id": p.get("id") or p.get("session_id", new_id()),
            "session_id": p.get("session_id") or p.get("id", new_id()),
            "user_id": uid or "",
            "trip_id": tid or "",
            "student_name": student_name,
            "student_contact": student_phone,
            "contact_number": student_phone,
            "parent_contact": parent_phone,
            "parent_contact_number": parent_phone,
            "student_email": student_email,
            "trip_name": trip_name,
            "trip_destination": trip_dest,
            "trip_code": trip_code,
            "amount": p.get("amount", 0),
            "base_amount": p.get("base_amount", p.get("amount", 0)),
            "activity_mode": p.get("activity_mode", "none"),
            "activity_ids": p.get("activity_ids", []),
            "activities_selected": p.get("activities_selected", []),
            "activities_subtotal": p.get("activities_subtotal", 0),
            "discount_amount": p.get("discount_amount", 0),
            "discount_tier_applied": p.get("discount_tier_applied"),
            "activities_total_after_discount": p.get("activities_total_after_discount", p.get("activity_amount", 0)),
            "activity_amount": p.get("activity_amount", 0),
            "sharing_type": p.get("sharing_type", "single"),
            "status": payment_st,
            "payment_status": payment_st,
            "contact_status": p.get("contact_status", "pending"),
            "created_at": date_val,
            "paid_at": date_val,
        })

    t_end = time.perf_counter()
    logger.info(f"[PERF] GET /api/admin/enrollments -> Payments Query: {(t_pmt - t_start)*1000:.1f}ms, Batch Lookups: {(t_batch - t_pmt)*1000:.1f}ms, Mapping: {(t_end - t_batch)*1000:.1f}ms, Total: {(t_end - t_start)*1000:.1f}ms")

    set_cache("admin_enrollments_list", enrollments, ttl_seconds=30)
    if not is_default:
        set_cache(cache_key, enrollments, ttl_seconds=30)
    return enrollments

@api.get("/admin/activities-report")
async def get_activities_report(trip_id: Optional[str] = None, admin: dict = Depends(require_roles("admin"))):
    match_q = {"status": {"$in": ["paid", "unpaid", "initiated", "completed"]}}
    if trip_id and trip_id != "all":
        match_q["trip_id"] = trip_id

    # Fetch all matching payments
    payments = await db.payments.find(match_q, {
        "_id": 0, "trip_id": 1, "trip_name": 1,
        "activity_ids": 1, "activities_selected": 1, "activities_subtotal": 1,
        "discount_amount": 1, "discount_tier_applied": 1, "activities_total_after_discount": 1,
        "activity_amount": 1, "base_amount": 1, "amount": 1, "status": 1
    }).to_list(5000)

    # Fetch all trips to map activity definitions
    trips_q = {"id": trip_id} if trip_id and trip_id != "all" else {}
    all_trips = await db.trips.find(trips_q, {
        "_id": 0, "id": 1, "name": 1, "optional_activities": 1, "activity_discounts_enabled": 1, "activity_discount_tiers": 1
    }).to_list(1000)

    total_bookings = len(payments)
    total_base_revenue = 0.0
    total_activity_subtotal = 0.0
    total_discount_awarded = 0.0
    total_activity_revenue = 0.0
    total_activity_bookings = 0

    # Tier breakdown map: key e.g. "tier_2" or "no_tier" or "no_activities"
    tier_counts = {
        "no_activities": {"label": "No Activities Selected", "count": 0, "total_discount": 0.0},
        "no_tier_single": {"label": "1 Activity (No Tier)", "count": 0, "total_discount": 0.0},
    }

    activities_stats = {}

    # Initialize all configured activities from trips
    for t in all_trips:
        t_id = t.get("id")
        t_name = t.get("name")
        for act in t.get("optional_activities", []):
            a_id = act.get("id")
            if a_id:
                activities_stats[a_id] = {
                    "id": a_id,
                    "name": act.get("name", "Unnamed Activity"),
                    "price": float(act.get("price", 0)),
                    "trip_id": t_id,
                    "trip_name": t_name,
                    "capacity": act.get("capacity"),
                    "headcount": 0,
                    "gross_revenue": 0.0,
                    "net_revenue": 0.0,
                }

    for p in payments:
        b_amt = float(p.get("base_amount") or p.get("amount") or 0)
        total_base_revenue += b_amt

        act_ids = p.get("activity_ids") or []
        subtotal = float(p.get("activities_subtotal") or 0)
        disc = float(p.get("discount_amount") or 0)
        net_act = float(p.get("activities_total_after_discount") if "activities_total_after_discount" in p else (p.get("activity_amount") or 0))
        tier_applied = p.get("discount_tier_applied")
        t_id = p.get("trip_id")
        t_name = p.get("trip_name")

        # Backwards compatibility fallback if activities_subtotal wasn't recorded
        if subtotal == 0 and net_act > 0:
            subtotal = net_act + disc

        total_activity_subtotal += subtotal
        total_discount_awarded += disc
        total_activity_revenue += net_act

        num_acts = len(act_ids)
        if num_acts == 0:
            tier_counts["no_activities"]["count"] += 1
        else:
            total_activity_bookings += 1
            if tier_applied and isinstance(tier_applied, dict) and tier_applied.get("min_activities"):
                min_a = tier_applied["min_activities"]
                disc_val = tier_applied.get("discount_amount", disc)
                tier_key = f"tier_{min_a}"
                if tier_key not in tier_counts:
                    tier_counts[tier_key] = {
                        "label": f"Tier: {min_a}+ Activities (₹{int(disc_val)} off)",
                        "min_activities": min_a,
                        "discount_amount": disc_val,
                        "count": 0,
                        "total_discount": 0.0
                    }
                tier_counts[tier_key]["count"] += 1
                tier_counts[tier_key]["total_discount"] += disc
            elif num_acts == 1:
                tier_counts["no_tier_single"]["count"] += 1
            else:
                tier_key = f"{num_acts}_acts_no_tier"
                if tier_key not in tier_counts:
                    tier_counts[tier_key] = {
                        "label": f"{num_acts} Activities (No Tier)",
                        "count": 0,
                        "total_discount": 0.0
                    }
                tier_counts[tier_key]["count"] += 1

        # Per activity stats
        # Proportionally attribute net revenue per activity in multi-activity bookings
        discount_ratio = (1.0 - (disc / subtotal)) if subtotal > 0 else 1.0

        for a_id in act_ids:
            if a_id not in activities_stats:
                activities_stats[a_id] = {
                    "id": a_id,
                    "name": "Activity",
                    "price": (subtotal / max(1, num_acts)),
                    "trip_id": t_id,
                    "trip_name": t_name,
                    "capacity": None,
                    "headcount": 0,
                    "gross_revenue": 0.0,
                    "net_revenue": 0.0,
                }
            
            act_price = activities_stats[a_id]["price"]
            act_net = act_price * discount_ratio
            activities_stats[a_id]["headcount"] += 1
            activities_stats[a_id]["gross_revenue"] += act_price
            activities_stats[a_id]["net_revenue"] += act_net

    return {
        "summary": {
            "total_bookings": total_bookings,
            "total_base_revenue": total_base_revenue,
            "total_activity_subtotal": total_activity_subtotal,
            "total_discount_awarded": total_discount_awarded,
            "total_activity_revenue": total_activity_revenue,
            "total_combined_revenue": total_base_revenue + total_activity_revenue,
            "total_activity_bookings": total_activity_bookings,
            "activity_attachment_rate": round((total_activity_bookings / max(1, total_bookings)) * 100, 1),
        },
        "tier_breakdown": list(tier_counts.values()),
        "activities": list(activities_stats.values())
    }

@api.patch("/admin/enrollments/{enrollment_id}/payment-status")
async def update_enrollment_payment_status(enrollment_id: str, body: dict, admin: dict = Depends(require_roles("admin"))):
    status = body.get("status", "paid")
    pmt = await db.payments.find_one({"$or": [{"id": enrollment_id}, {"session_id": enrollment_id}]})
    if not pmt:
        raise HTTPException(404, "Enrollment not found")

    user_id = pmt.get("user_id")
    trip_id = pmt.get("trip_id")

    # If promoting an unpaid/pending booking to paid, atomically verify trip capacity
    if status == "paid" and pmt.get("status") != "paid" and trip_id:
        async with acquire_distributed_trip_capacity_lock(trip_id):
            trip = await db.trips.find_one({"id": trip_id})
            if trip:
                max_students = trip.get("max_students")
                if max_students:
                    current_enrolled = await db.students.count_documents({"trip_ids": trip_id})
                    student = await db.students.find_one({"$or": [{"user_id": user_id}, {"id": user_id}]})
                    is_already_enrolled = (trip_id in student.get("trip_ids", [])) if student else False
                    if not is_already_enrolled and current_enrolled >= max_students:
                        raise HTTPException(
                            400,
                            f"Cannot confirm payment: Trip '{trip.get('name', 'Expedition')}' is already fully booked ({current_enrolled}/{max_students} seats filled)."
                        )

            await db.payments.update_one(
                {"$or": [{"id": enrollment_id}, {"session_id": enrollment_id}]},
                {"$set": {"status": status, "updated_at": now_iso()}}
            )

            if user_id:
                await db.students.update_one(
                    {"$or": [{"user_id": user_id}, {"id": user_id}]},
                    {"$addToSet": {"trip_ids": trip_id}}
                )
                await db.trips.update_one(
                    {"id": trip_id},
                    {"$addToSet": {"assigned_student_ids": user_id, "assigned_student_uids": user_id}}
                )
    else:
        await db.payments.update_one(
            {"$or": [{"id": enrollment_id}, {"session_id": enrollment_id}]},
            {"$set": {"status": status, "updated_at": now_iso()}}
        )

        if status == "paid" and user_id and trip_id:
            await db.students.update_one(
                {"$or": [{"user_id": user_id}, {"id": user_id}]},
                {"$addToSet": {"trip_ids": trip_id}}
            )
            await db.trips.update_one(
                {"id": trip_id},
                {"$addToSet": {"assigned_student_ids": user_id, "assigned_student_uids": user_id}}
            )
        elif status != "paid" and user_id and trip_id:
            await db.students.update_one(
                {"$or": [{"user_id": user_id}, {"id": user_id}]},
                {"$pull": {"trip_ids": trip_id}}
            )
            await db.trips.update_one(
                {"id": trip_id},
                {"$pull": {"assigned_student_ids": user_id, "assigned_student_uids": user_id}}
            )

    invalidate_cache("admin_enrollments_list")
    invalidate_cache("admin_stats")
    invalidate_cache("public_trips")
    if trip_id:
        invalidate_cache(f"trip_detail:{trip_id}")
    return {"ok": True, "status": status}

@api.patch("/admin/enrollments/{enrollment_id}/contact-status")
async def update_enrollment_contact_status(enrollment_id: str, body: dict, admin: dict = Depends(require_roles("admin"))):
    status = body.get("contact_status", "contacted")
    await db.payments.update_one(
        {"$or": [{"id": enrollment_id}, {"session_id": enrollment_id}]},
        {"$set": {"contact_status": status}}
    )
    invalidate_cache("admin_enrollments_list")
    return {"ok": True}

@api.delete("/admin/enrollments/{enrollment_id}")
async def delete_enrollment_admin(enrollment_id: str, admin: dict = Depends(require_roles("admin"))):
    pmt = await db.payments.find_one({"$or": [{"id": enrollment_id}, {"session_id": enrollment_id}]})
    if not pmt:
        raise HTTPException(404, "Enrollment not found")

    user_id = pmt.get("user_id")
    trip_id = pmt.get("trip_id")

    await db.payments.delete_one({"_id": pmt["_id"]})

    if user_id and trip_id:
        # Only remove trip from student's enrolled trips if no other active payment exists
        remaining = await db.payments.count_documents({
            "user_id": user_id,
            "trip_id": trip_id,
            "status": {"$ne": "cancelled"}
        })
        if remaining == 0:
            await db.students.update_one(
                {"$or": [{"user_id": user_id}, {"id": user_id}]},
                {"$pull": {"trip_ids": trip_id}}
            )
            await db.trips.update_one(
                {"id": trip_id},
                {"$pull": {"assigned_student_ids": user_id, "assigned_student_uids": user_id}}
            )

    invalidate_cache("public_trips")
    if trip_id:
        invalidate_cache(f"trip_detail:{trip_id}")
    invalidate_cache("admin_enrollments_list")
    invalidate_cache("admin_stats")
    return {"ok": True}

@api.get("/me/student-profile")
async def get_student_profile(user: dict = Depends(require_roles("student"))):
    prof = await db.students.find_one({"user_id": user["id"]}, {"_id": 0})
    if not prof:
        prof = {
            "id": new_id(),
            "user_id": user["id"],
            "full_name": user.get("full_name", ""),
            "contact_number": user.get("contact_number", ""),
            "created_at": now_iso(),
            "trip_ids": []
        }
        await db.students.insert_one(prof)
        prof.pop("_id", None)
    
    trip_ids = list(prof.get("trip_ids") or [])
    active_payments = await db.payments.find({"user_id": user["id"], "status": {"$ne": "cancelled"}}, {"trip_id": 1, "_id": 0}).to_list(100)
    for p in active_payments:
        tid = p.get("trip_id")
        if tid and tid not in trip_ids:
            trip_ids.append(tid)
    prof["trip_ids"] = trip_ids
    return prof

@api.patch("/me/student-profile")
async def update_student_profile(body: dict, user: dict = Depends(require_roles("student"))):
    if "contact_number" in body and body["contact_number"]:
        body["contact_number"] = await check_contact_number_unique(body["contact_number"], exclude_user_id=user["id"])

    if "parent_contact_number" in body and body["parent_contact_number"]:
        body["parent_contact_number"] = validate_phone_number(body["parent_contact_number"], "Parent contact number", required=False)

    if "profile_photo" in body and body["profile_photo"]:
        res = await upload_image(body["profile_photo"], folder="students")
        body["profile_photo"] = res["secure_url"]

    allowed = ["full_name", "age", "gender", "contact_number", "parent_contact_number", "emergency_contact", "medical_conditions", "blood_group", "profile_photo"]
    updates = {k: v for k, v in body.items() if k in allowed}
    if updates:
        await db.students.update_one({"user_id": user["id"]}, {"$set": updates})
        u_updates = {}
        if "full_name" in updates:
            u_updates["full_name"] = updates["full_name"]
        if "contact_number" in updates:
            u_updates["contact_number"] = updates["contact_number"]
        if u_updates:
            await db.users.update_one({"id": user["id"]}, {"$set": u_updates})
    invalidate_cache("admin_enrollments_list")
    invalidate_cache(f"user_session:{user['id']}")
    prof = await get_student_profile(user)
    return prof

@api.get("/me/trips")
async def get_my_trips(user: dict = Depends(require_roles("student", "trek_leader"))):
    await sync_trip_completion_statuses()

    if user.get("role") == "trek_leader":
        leader = await db.trek_leaders.find_one({"user_id": user["id"]}, {"_id": 0})
        tl_id = leader.get("id") if leader else None
        query_ids = [user["id"]]
        if tl_id:
            query_ids.append(tl_id)

        trips = await db.trips.find({
            "$or": [
                {"assigned_leader_ids": {"$in": query_ids}},
                {"assigned_trek_leader_ids": {"$in": query_ids}}
            ]
        }, {"_id": 0, "parent_password_hash": 0}).sort("start_date", -1).to_list(100)
        return trips

    student = await db.students.find_one({"user_id": user["id"]}, {"_id": 0})
    trip_ids = list(student.get("trip_ids", [])) if student else []

    # Include any trips enrolled via payments (paid or awaiting verification)
    payments = await db.payments.find({"user_id": user["id"], "status": {"$ne": "cancelled"}}, {"_id": 0}).to_list(100)
    for p in payments:
        if p.get("trip_id") and p["trip_id"] not in trip_ids:
            trip_ids.append(p["trip_id"])

    if not trip_ids:
        return []

    trips = await db.trips.find({"id": {"$in": trip_ids}}, {"_id": 0, "parent_password_hash": 0}).sort("start_date", -1).to_list(100)
    return trips

@api.get("/student/dashboard")
async def get_student_dashboard(user: dict = Depends(require_roles("student"))):
    await sync_trip_completion_statuses()

    # Execute profile, enrollments, and upcoming trips concurrently
    prof_fut = db.students.find_one({"user_id": user["id"]}, {"_id": 0})
    trips_fut = db.trips.find({"status": "upcoming"}, {"_id": 0, "parent_password_hash": 0}).sort("start_date", -1).to_list(50)
    payments_fut = db.payments.find({"user_id": user["id"]}, {"_id": 0}).to_list(100)

    prof, upcoming_trips, payments = await asyncio.gather(prof_fut, trips_fut, payments_fut)
    enrolled_trip_ids = [p["trip_id"] for p in payments]

    enrolled_trips = []
    if enrolled_trip_ids:
        enrolled_trips = await db.trips.find({"id": {"$in": enrolled_trip_ids}}, {"_id": 0, "parent_password_hash": 0}).sort("start_date", -1).to_list(50)

    return {
        "profile": prof,
        "enrolled_trips": enrolled_trips,
        "upcoming_trips": upcoming_trips,
        "payments": payments,
    }


@api.get("/trek-leader/dashboard")
async def get_trek_leader_dashboard(user: dict = Depends(require_roles("trek_leader"))):
    leader_fut = db.trek_leaders.find_one({"user_id": user["id"]}, {"_id": 0})
    trips_fut = db.trips.find({}, {"_id": 0, "parent_password_hash": 0}).sort("start_date", 1).to_list(100)

    leader, trips = await asyncio.gather(leader_fut, trips_fut)
    return {
        "leader": leader,
        "trips": trips,
    }

@api.get("/parent/dashboard")
async def get_parent_dashboard(parent: dict = Depends(get_current_parent)):
    trip_id = parent["trip_id"]

    # Concurrently execute queries
    itn_fut = db.itinerary.find({"trip_id": trip_id}, {"_id": 0}).sort([("day", 1), ("scheduled_time", 1)]).to_list(500)
    ann_fut = db.announcements.find({"trip_id": trip_id}, {"_id": 0}).sort("created_at", -1).to_list(50)
    pho_fut = db.photos.find({"trip_id": trip_id}, {"_id": 0}).sort("created_at", -1).to_list(50)
    loc_fut = db.locations.find({"trip_id": trip_id}, {"_id": 0}).sort("timestamp", -1).to_list(100)
    att_fut = db.attendance.find({"trip_id": trip_id}, {"_id": 0}).to_list(500)

    # Students enrolled on trip (paid or non-cancelled)
    payments = await db.payments.find({"trip_id": trip_id, "status": {"$ne": "cancelled"}}, {"_id": 0}).to_list(500)
    uids = [p["user_id"] for p in payments if p.get("user_id")]
    students_fut = db.students.find({"$or": [{"user_id": {"$in": uids}}, {"trip_ids": trip_id}]}, {"_id": 0}).to_list(500) if uids else db.students.find({"trip_ids": trip_id}, {"_id": 0}).to_list(500)

    # Assigned Trek leaders
    leader_ids = list(set((parent["trip"].get("assigned_leader_ids") or []) + (parent["trip"].get("assigned_trek_leader_ids") or [])))
    leaders_fut = db.trek_leaders.find({"$or": [{"id": {"$in": leader_ids}}, {"user_id": {"$in": leader_ids}}]}, {"_id": 0}).to_list(100) if leader_ids else asyncio.sleep(0)

    itinerary, announcements, photos, locations, attendance, raw_students, leaders_res = await asyncio.gather(
        itn_fut, ann_fut, pho_fut, loc_fut, att_fut, students_fut, leaders_fut
    )

    # Sanitize student records to protect student privacy and parent contact information
    sanitized_students = [
        {"id": s.get("id"), "full_name": s.get("full_name", "Student")}
        for s in (raw_students or [])
        if s.get("id")
    ]

    trek_leaders = leaders_res if isinstance(leaders_res, list) else []
    latest_location = locations[0] if locations else None

    return {
        "trip": parent["trip"],
        "students": sanitized_students,
        "trek_leaders": trek_leaders or [],
        "itinerary": itinerary or [],
        "announcements": announcements or [],
        "photos": photos or [],
        "latest_location": latest_location,
        "locations": locations or [],
        "attendance": attendance or [],
    }

@api.get("/parent/attendance")
async def get_parent_attendance(parent: dict = Depends(get_current_parent)):
    return await db.attendance.find({"trip_id": parent["trip_id"]}, {"_id": 0}).to_list(500)

@api.get("/parent/location")
async def get_parent_location(parent: dict = Depends(get_current_parent)):
    return await db.locations.find({"trip_id": parent["trip_id"]}, {"_id": 0}).sort("timestamp", -1).to_list(100)

@api.get("/parent/announcements")
async def get_parent_announcements(parent: dict = Depends(get_current_parent)):
    return await db.announcements.find({"trip_id": parent["trip_id"]}, {"_id": 0}).sort("created_at", -1).to_list(50)

# ---------- ATTENDANCE & LOCATION ----------
@api.post("/attendance/mark")
async def mark_attendance(req: dict, user: dict = Depends(require_roles("admin", "trek_leader"))):
    trip_id = req.get("trip_id")
    date = req.get("date")
    slot = req.get("slot", "morning")
    records = req.get("records", {})
    if not trip_id:
        raise HTTPException(400, "trip_id required")

    if user.get("role") == "trek_leader":
        if not await check_trek_leader_assigned(user, trip_id):
            raise HTTPException(403, "You are not assigned as a trek leader for this trip")

    doc = {
        "id": new_id(),
        "trip_id": trip_id,
        "date": date or now_iso()[:10],
        "slot": slot,
        "records": records,
        "marked_by": user.get("full_name", "Trek Leader"),
        "created_at": now_iso()
    }
    await db.attendance.update_one(
        {"trip_id": trip_id, "date": doc["date"], "slot": slot},
        {"$set": doc},
        upsert=True
    )
    return {"ok": True}

@api.get("/attendance/{trip_id}")
async def get_attendance(trip_id: str, user: dict = Depends(get_current_user)):
    if not await check_trip_member_access(user, trip_id):
        raise HTTPException(403, "You do not have permission to view attendance for this trip")
    return await db.attendance.find({"trip_id": trip_id}, {"_id": 0}).sort("created_at", -1).to_list(500)

@api.post("/location/update")
async def update_location(req: dict, user: dict = Depends(require_roles("admin", "trek_leader"))):
    trip_id = req.get("trip_id")
    if not trip_id:
        raise HTTPException(400, "trip_id required")

    if user.get("role") == "trek_leader":
        if not await check_trek_leader_assigned(user, trip_id):
            raise HTTPException(403, "You are not assigned as a trek leader for this trip")

    doc = {
        "id": new_id(),
        "trip_id": trip_id,
        "lat": float(req.get("lat", 0)),
        "lng": float(req.get("lng", 0)),
        "altitude": float(req["altitude"]) if req.get("altitude") is not None else None,
        "next_destination": req.get("next_destination"),
        "updated_by": user.get("full_name", "Trek Leader"),
        "timestamp": now_iso()
    }
    await db.locations.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api.get("/location/{trip_id}")
async def get_location(trip_id: str, user: dict = Depends(get_current_user)):
    if not await check_trip_member_access(user, trip_id):
        raise HTTPException(403, "You do not have permission to view live location for this trip")
    return await db.locations.find({"trip_id": trip_id}, {"_id": 0}).sort("timestamp", -1).to_list(100)

@api.post("/emergency/alert")
async def create_emergency_alert_alias(req: EmergencyAlertCreate, user: dict = Depends(require_roles("admin", "trek_leader"))):
    return await create_emergency_alert(req, user)

@api.patch("/itinerary/{item_id}")
async def update_itinerary_item_alias(item_id: str, body: dict, user: dict = Depends(require_roles("admin", "trek_leader"))):
    item = await db.itinerary.find_one({"id": item_id})
    if not item:
        raise HTTPException(404, "Itinerary item not found")

    if user.get("role") == "trek_leader":
        if not await check_trek_leader_assigned(user, item["trip_id"]):
            raise HTTPException(403, "You are not assigned as a trek leader for this trip")

    allowed = ["status", "notes", "title", "description", "day", "scheduled_time"]
    updates = {k: v for k, v in body.items() if k in allowed}
    if updates:
        await db.itinerary.update_one({"id": item_id}, {"$set": updates})

    invalidate_cache(f"trip_detail:{item['trip_id']}")
    updated = await db.itinerary.find_one({"id": item_id}, {"_id": 0})
    return updated

# ---------- ANNOUNCEMENTS & PHOTOS ----------
@api.post("/announcements")
@api.post("/admin/announcements")
async def create_announcement(req: AnnouncementCreate, user: dict = Depends(require_roles("admin", "trek_leader"))):
    if user.get("role") == "trek_leader":
        if not await check_trek_leader_assigned(user, req.trip_id):
            raise HTTPException(403, "You are not assigned as a trek leader for this trip")

    doc = {
        "id": new_id(), "trip_id": req.trip_id, "title": req.title,
        "message": req.message, "author_name": user["full_name"], "created_at": now_iso(),
    }
    await db.announcements.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api.get("/announcements/{trip_id}")
async def get_announcements(trip_id: str, user: dict = Depends(get_current_user), page: int = 1, limit: int = 25):
    if not await check_trip_member_access(user, trip_id):
        raise HTTPException(403, "You do not have permission to view announcements for this trip")
    skip = (max(1, page) - 1) * min(100, max(1, limit))
    return await db.announcements.find({"trip_id": trip_id}, {"_id": 0}).sort("created_at", -1).skip(skip).limit(min(100, max(1, limit))).to_list(100)

@api.post("/photos/upload")
async def upload_photo(body: dict, user: dict = Depends(get_current_user)):
    trip_id = body.get("trip_id")
    image = body.get("image")
    caption = body.get("caption", "")
    if not trip_id or not image:
        raise HTTPException(400, "trip_id and image required")

    trip = await db.trips.find_one({"id": trip_id}, {"_id": 0})
    if not trip:
        raise HTTPException(404, "Trip not found")

    # Authorize: Admins and assigned trek leaders can upload; students must be enrolled in the trip
    if user.get("role") == "trek_leader":
        if not await check_trek_leader_assigned(user, trip_id):
            raise HTTPException(403, "You are not assigned as a trek leader for this trip")
    elif user.get("role") != "admin":
        if not await check_trip_member_access(user, trip_id):
            raise HTTPException(403, "You can only upload photos to trips you are enrolled in.")

    res = await upload_image(image, folder="user_photos")
    doc = {
        "id": new_id(), "trip_id": trip_id,
        "uploaded_by": user["full_name"], "user_id": user["id"],
        "image": res["secure_url"], "caption": caption, "created_at": now_iso()
    }
    await db.photos.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api.get("/photos/{trip_id}")
async def get_photos(trip_id: str, user: dict = Depends(get_current_user), page: int = 1, limit: int = 25):
    if not await check_trip_member_access(user, trip_id):
        raise HTTPException(403, "You do not have permission to view photos for this trip")
    skip = (max(1, page) - 1) * min(100, max(1, limit))
    return await db.photos.find({"trip_id": trip_id}, {"_id": 0}).sort("created_at", -1).skip(skip).limit(min(100, max(1, limit))).to_list(100)

# ---------- PAYMENTS (STRIPE CHECKOUT) ----------
def is_student_profile_complete(prof: dict) -> bool:
    if not prof:
        return False
    required = ["full_name", "gender", "blood_group", "contact_number", "parent_contact_number", "emergency_contact"]
    for f in required:
        if not prof.get(f) or not str(prof.get(f)).strip():
            return False
    age = prof.get("age")
    try:
        if not age or int(age) <= 0:
            return False
    except (ValueError, TypeError):
        return False
    return True

def is_early_bird_active(trip: dict) -> bool:
    if not trip.get("early_bird_enabled"):
        return False
    now = datetime.now(timezone.utc)
    start_str = trip.get("offer_start")
    end_str = trip.get("offer_end")

    if start_str:
        try:
            start_dt = datetime.fromisoformat(start_str.replace("Z", "+00:00"))
            if now < start_dt:
                return False
        except Exception:
            pass

    if end_str:
        try:
            end_dt = datetime.fromisoformat(end_str.replace("Z", "+00:00"))
            if now > end_dt:
                return False
        except Exception:
            pass

    return True

def get_effective_price(trip: dict, sharing_type: str = "single") -> float:
    # Gather all non-zero base prices to ensure base_price is never 0
    all_prices = []
    if trip.get("price") and float(trip.get("price")) > 0:
        all_prices.append(float(trip.get("price")))
    
    sh = trip.get("sharing") or {}
    for k in ["quad", "triple", "double"]:
        if k in sh and sh[k] is not None and float(sh[k]) > 0:
            all_prices.append(float(sh[k]))
            
    default_base = min(all_prices) if all_prices else float(trip.get("price", 0) or 0)
    
    base_price = default_base
    if sharing_type in sh and sh[sharing_type] is not None and float(sh[sharing_type]) > 0:
        base_price = float(sh[sharing_type])
    elif trip.get("price") and float(trip.get("price")) > 0:
        base_price = float(trip.get("price"))

    if is_early_bird_active(trip):
        eb_price = trip.get("early_bird_price")
        eb_sh = trip.get("early_bird_sharing") or {}
        if sharing_type in eb_sh and eb_sh[sharing_type] is not None and float(eb_sh[sharing_type]) > 0:
            return float(eb_sh[sharing_type])
        elif eb_price is not None and float(eb_price) > 0:
            return float(eb_price)

    return base_price


@api.post("/payments/checkout")
async def create_checkout(req: CheckoutStart, user: dict = Depends(require_roles("student"))):
    check_rate_limit(f"checkout:{user['id']}", max_requests=10, window_seconds=60)
    prof = await db.students.find_one({"user_id": user["id"]}) or {}

    # 1. Direct lookup by id or slug
    trip = await db.trips.find_one({"$or": [{"id": req.trip_id}, {"slug": req.trip_id}]})
    if not trip:
        # 2. Fallback scan for computed slug
        all_trips = await db.trips.find({}, {"_id": 0}).to_list(500)
        for t in all_trips:
            computed = t.get("slug") or generate_slug(t.get("name", ""))
            if computed == req.trip_id or t.get("name", "").lower().replace(" ", "-") == req.trip_id.lower():
                trip = t
                break

    if not trip:
        raise HTTPException(404, f"Trip '{req.trip_id}' not found")

    real_trip_id = trip["id"]

    # Prevent multiple registrations for the same trip
    existing_payment = await db.payments.find_one({
        "user_id": user["id"],
        "trip_id": real_trip_id,
        "status": {"$in": ["paid", "unpaid", "initiated", "completed"]}
    })
    enrolled_trips = prof.get("trip_ids") or []
    if existing_payment or real_trip_id in enrolled_trips:
        raise HTTPException(400, f"You are already registered for '{trip.get('name', 'this trip')}'. Multiple registrations for the same trip are not allowed.")

    max_students = trip.get("max_students", 30)
    enrolled_count = await db.students.count_documents({"trip_ids": real_trip_id})
    if max_students and enrolled_count >= max_students:
        raise HTTPException(400, f"Trip '{trip.get('name', 'Expedition')}' is fully booked ({enrolled_count}/{max_students} seats filled)")

    base_amount = get_effective_price(trip, req.sharing_type)

    # Activity calculation & capacity validation (Flat-₹ Quantity-Based Discount Tiers)
    activity_ids = req.activity_ids or []
    # Deduplicate while preserving order
    unique_act_ids = list(dict.fromkeys(activity_ids))
    optional_acts = trip.get("optional_activities") or []
    acts_by_id = {a.get("id"): a for a in optional_acts if a.get("id")}

    activities_subtotal = 0.0
    selected_acts_snapshot = []

    for act_id in unique_act_ids:
        if act_id not in acts_by_id:
            raise HTTPException(400, f"Selected activity '{act_id}' not found on this trip")
        act = acts_by_id[act_id]
        cap = act.get("capacity")
        if cap is not None and cap > 0:
            booked = await db.payments.count_documents({
                "trip_id": real_trip_id,
                "activity_ids": act_id,
                "status": {"$in": ["paid", "unpaid", "initiated", "completed"]}
            })
            if booked >= cap:
                raise HTTPException(400, f"Activity '{act.get('name')}' is sold out ({booked}/{cap} slots filled)")
        
        price = float(act.get("price", 0))
        activities_subtotal += price
        selected_acts_snapshot.append({
            "id": act_id,
            "name": act.get("name", ""),
            "price": price,
            "image": act.get("image", "")
        })

    # Calculate flat-rupee tiered discount
    discount_amount = 0.0
    discount_tier_applied = None
    count_selected = len(unique_act_ids)

    if count_selected > 0 and trip.get("activity_discounts_enabled", True):
        raw_tiers = trip.get("activity_discount_tiers") or []
        # Sort tiers by min_activities descending to find highest applicable tier
        sorted_tiers = sorted(
            [t for t in raw_tiers if isinstance(t, dict) and t.get("min_activities") and t.get("discount_amount")],
            key=lambda t: t.get("min_activities", 0),
            reverse=True
        )
        for t in sorted_tiers:
            if count_selected >= t["min_activities"]:
                raw_discount = float(t.get("discount_amount", 0))
                # Guardrail: cap discount at activities_subtotal so it never exceeds subtotal or goes negative
                discount_amount = min(raw_discount, activities_subtotal)
                discount_tier_applied = {
                    "min_activities": t["min_activities"],
                    "discount_amount": raw_discount,
                    "effective_discount": discount_amount
                }
                break

    activities_total_after_discount = max(0.0, activities_subtotal - discount_amount)
    total_amount = base_amount + activities_total_after_discount
    session_id = f"direct_{new_id()}"

    # Referral code attribution
    ref_id = None
    ref_code = None
    if req.referral_code:
        clean_ref = req.referral_code.strip().upper()
        ref_doc = await db.referral_codes.find_one({"code": clean_ref, "status": "active"}, {"_id": 0})
        if ref_doc:
            ref_id = ref_doc["id"]
            ref_code = ref_doc["code"]
    
    if not ref_id:
        # Fallback to student profile or user record's referral code
        ref_id = prof.get("referral_code_id") or user.get("referral_code_id")
        ref_code = prof.get("referral_code") or user.get("referral_code")

    student_name = prof.get("full_name") or user.get("full_name", "Student")
    student_phone = prof.get("contact_number") or user.get("contact_number", "")
    parent_phone = prof.get("parent_contact_number", "")
    student_email = user.get("email", "")

    doc = {
        "id": new_id(),
        "session_id": session_id,
        "user_id": user["id"],
        "student_name": student_name,
        "student_contact": student_phone,
        "contact_number": student_phone,
        "parent_contact": parent_phone,
        "parent_contact_number": parent_phone,
        "student_email": student_email,
        "trip_id": real_trip_id,
        "trip_name": trip["name"],
        "base_amount": base_amount,
        "activity_ids": unique_act_ids,
        "activities_selected": selected_acts_snapshot,
        "activities_subtotal": activities_subtotal,
        "discount_amount": discount_amount,
        "discount_tier_applied": discount_tier_applied,
        "activities_total_after_discount": activities_total_after_discount,
        "activity_amount": activities_total_after_discount,
        "amount": total_amount,
        "sharing_type": req.sharing_type,
        "status": "unpaid",
        "contact_status": "pending",
        "referral_code_id": ref_id,
        "referral_code": ref_code,
        "created_at": now_iso(),
    }
    if max_students:
        final_enrolled_check = await db.students.count_documents({"trip_ids": real_trip_id})
        if final_enrolled_check >= max_students:
            raise HTTPException(400, f"Trip '{trip.get('name', 'Expedition')}' is fully booked ({final_enrolled_check}/{max_students} seats filled)")

    await db.payments.insert_one(doc)

    # Ensure student record exists without granting active trip membership before payment is confirmed
    await db.students.update_one(
        {"user_id": user["id"]},
        {
            "$setOnInsert": {
                "id": new_id(),
                "user_id": user["id"],
                "full_name": student_name,
                "contact_number": student_phone,
                "created_at": now_iso(),
                "trip_ids": []
            }
        },
        upsert=True
    )

    invalidate_cache("public_trips")
    invalidate_cache(f"trip_detail:{real_trip_id}")
    invalidate_cache("admin_enrollments_list")
    invalidate_cache("admin_stats")

    profile_complete = is_student_profile_complete(prof)
    
    act_summary = ""
    if selected_acts_snapshot:
        names = " + ".join([a.get("name", "") for a in selected_acts_snapshot if a.get("name")])
        if names:
            act_summary = f" with activity: {names}"

    wa_msg = f"Hi Ghumi Ghumi Team! I just reserved my seat for {trip['name']}{act_summary}. My registered name is {student_name}. Please share the booking details!"
    wa_url = f"https://wa.me/919149151900?text={urllib.parse.quote(wa_msg)}"

    # Send official Booking Confirmation Email to student asynchronously
    if student_email:
        try:
            email_html = render_trip_confirmation_email(
                student_name=student_name,
                trip_name=trip["name"],
                destination=trip.get("destination", "Mountain Expedition"),
                start_date=str(trip.get("start_date", "")),
                end_date=str(trip.get("end_date", "")),
                sharing_type=req.sharing_type,
                amount=total_amount,
                session_id=session_id,
                whatsapp_url=wa_url
            )
            asyncio.create_task(send_email_async(
                to_email=student_email,
                subject=f"🎉 Expedition Reserved: {trip['name']} — Ghumi Ghumi",
                body=email_html
            ))
        except Exception as e:
            logger.error(f"Error creating booking confirmation email task: {e}")

    return {
        "ok": True,
        "direct": True,
        "session_id": session_id,
        "message": f"Successfully reserved seat in {trip['name']}!",
        "whatsapp_url": wa_url,
        "whatsapp_link": wa_url,
        "whatsapp_number": "+91 9149151900",
        "profile_complete": profile_complete,
        "booking": {
            "session_id": session_id,
            "trip_name": trip["name"],
            "destination": trip.get("destination", "Mountain Expedition"),
            "start_date": trip.get("start_date", ""),
            "end_date": trip.get("end_date", ""),
            "amount": total_amount,
            "sharing_type": req.sharing_type,
            "student_name": student_name,
            "student_contact": student_phone,
            "student_email": student_email,
            "whatsapp_url": wa_url,
            "whatsapp_link": wa_url,
            "whatsapp_number": "+91 9149151900",
        }
    }

@api.get("/payments/verify")
async def verify_payment(session_id: str, user: dict = Depends(get_current_user)):
    pmt = await db.payments.find_one({"session_id": session_id}, {"_id": 0})
    if not pmt:
        raise HTTPException(404, "Payment session not found")
    if user.get("role") != "admin" and pmt.get("user_id") != user["id"]:
        raise HTTPException(403, "You do not have permission to view this payment session")
    return pmt

@api.get("/payments/status/{session_id}")
async def get_payment_status(session_id: str, user: dict = Depends(get_current_user)):
    pmt = await db.payments.find_one({"session_id": session_id}, {"_id": 0})
    if not pmt:
        raise HTTPException(404, "Payment session not found")
    if user.get("role") != "admin" and pmt.get("user_id") != user["id"]:
        raise HTTPException(403, "You do not have permission to view this payment status")
    return {
        "session_id": pmt.get("session_id"),
        "trip_id": pmt.get("trip_id"),
        "amount": pmt.get("amount"),
        "payment_status": pmt.get("status", "unpaid"),
        "status": pmt.get("status", "unpaid")
    }

# ---------- POST-TRIP FEEDBACK & REVIEWS ENDPOINTS ----------
@api.get("/me/pending-feedback")
async def get_my_pending_feedback(user: dict = Depends(require_roles("student"))):
    await sync_trip_completion_statuses()
    student = await db.students.find_one({"user_id": user["id"]}, {"_id": 0})
    student_trip_ids = list(student.get("trip_ids", [])) if student else []
    
    payments = await db.payments.find({"user_id": user["id"], "status": {"$ne": "cancelled"}}, {"_id": 0}).to_list(100)
    for p in payments:
        if p.get("trip_id") and p["trip_id"] not in student_trip_ids:
            student_trip_ids.append(p["trip_id"])

    if not student_trip_ids:
        return []

    completed_trips = await db.trips.find({
        "id": {"$in": student_trip_ids},
        "status": "completed"
    }, {"_id": 0, "parent_password_hash": 0}).to_list(100)

    my_feedbacks = await db.feedback.find({"user_id": user["id"]}, {"_id": 0}).to_list(200)
    submitted_trip_ids = set(f["trip_id"] for f in my_feedbacks if f.get("trip_id"))

    pending_feedback_trips = [t for t in completed_trips if t["id"] not in submitted_trip_ids]
    return pending_feedback_trips

@api.post("/feedback")
async def submit_feedback(req: FeedbackCreate, user: dict = Depends(require_roles("student"))):
    await sync_trip_completion_statuses()
    trip = await db.trips.find_one({"id": req.trip_id}, {"_id": 0})
    if not trip:
        raise HTTPException(404, "Trip not found")

    # Idempotency / Duplicate Check: 1 feedback per user per trip
    existing = await db.feedback.find_one({"trip_id": req.trip_id, "user_id": user["id"]})
    if existing:
        raise HTTPException(400, "You have already submitted feedback for this expedition.")

    # Verify user attended this trip via booking/student record
    student = await db.students.find_one({"user_id": user["id"]}, {"_id": 0})
    payment = await db.payments.find_one({"user_id": user["id"], "trip_id": req.trip_id, "status": {"$ne": "cancelled"}}, {"_id": 0})
    
    student_trip_ids = student.get("trip_ids", []) if student else []
    if not payment and req.trip_id not in student_trip_ids:
        raise HTTPException(403, "Feedback can only be submitted for completed trips you have attended.")

    student_name = (student.get("full_name") if student else None) or (payment.get("student_name") if payment else None) or user.get("full_name", "Verified Traveller")
    
    doc = {
        "id": new_id(),
        "trip_id": req.trip_id,
        "trip_name": trip.get("name", "Expedition"),
        "trip_destination": trip.get("destination", ""),
        "trip_end_date": trip.get("end_date", ""),
        "user_id": user["id"],
        "user_name": student_name,
        "booking_id": payment.get("id") if payment else f"b_{user['id']}",
        "rating": req.rating,
        "review": req.review.strip(),
        "organization_rating": req.organization_rating,
        "trip_leader_rating": req.trip_leader_rating,
        "safety_rating": req.safety_rating,
        "experience_rating": req.experience_rating,
        "liked_most": req.liked_most.strip() if req.liked_most else "",
        "improvement_suggestion": req.improvement_suggestion.strip() if req.improvement_suggestion else "",
        "would_travel_again": req.would_travel_again or "yes",
        "status": "pending",
        "is_published": False,
        "is_featured": False,
        "admin_response": "",
        "created_at": now_iso(),
        "updated_at": now_iso()
    }
    await db.feedback.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api.get("/feedback/my/{trip_id}")
async def get_my_trip_feedback(trip_id: str, user: dict = Depends(get_current_user)):
    fb = await db.feedback.find_one({"trip_id": trip_id, "user_id": user["id"]}, {"_id": 0})
    return fb or {}

@api.get("/reviews/featured")
async def get_featured_public_reviews():
    cached = get_cache("featured_public_reviews")
    if cached is not None:
        return cached

    reviews = await db.feedback.find({
        "status": "approved",
        "is_published": True,
        "is_featured": True
    }, {"_id": 0, "user_id": 0, "booking_id": 0}).sort("created_at", -1).limit(10).to_list(10)
    
    if not reviews:
        reviews = await db.feedback.find({
            "status": "approved",
            "is_published": True
        }, {"_id": 0, "user_id": 0, "booking_id": 0}).sort("rating", -1).limit(6).to_list(6)
    
    set_cache("featured_public_reviews", reviews, ttl_seconds=300 if reviews else 15)
    return reviews

@api.get("/trips/{trip_id}/reviews")
async def get_trip_public_reviews(trip_id: str):
    cache_key = f"trip_reviews:{trip_id}"
    cached = get_cache(cache_key)
    if cached is not None:
        return cached

    reviews = await db.feedback.find({
        "trip_id": trip_id,
        "status": "approved",
        "is_published": True
    }, {"_id": 0, "user_id": 0, "booking_id": 0}).sort("created_at", -1).to_list(200)

    total_reviews = len(reviews)
    avg_rating = round(sum(r.get("rating", 5) for r in reviews) / max(1, total_reviews), 1) if total_reviews else 5.0

    res = {
        "reviews": reviews,
        "statistics": {
            "total_reviews": total_reviews,
            "average_rating": avg_rating,
        }
    }
    set_cache(cache_key, res, ttl_seconds=300)
    return res

# ---------- ADMIN FEEDBACK MODERATION ENDPOINTS ----------
@api.get("/admin/feedback")
async def list_admin_feedback(
    trip_id: Optional[str] = None,
    status: Optional[str] = None,
    rating: Optional[int] = None,
    admin: dict = Depends(require_roles("admin"))
):
    q = {}
    if trip_id:
        q["trip_id"] = trip_id
    if status:
        q["status"] = status
    if rating:
        q["rating"] = rating

    items = await db.feedback.find(q, {"_id": 0}).sort("created_at", -1).to_list(300)
    return items

@api.patch("/admin/feedback/{feedback_id}")
async def moderate_admin_feedback(feedback_id: str, body: FeedbackModerate, admin: dict = Depends(require_roles("admin"))):
    updates = {}
    if body.status is not None:
        updates["status"] = body.status
        updates["is_published"] = (body.status == "approved")
    if body.is_published is not None:
        updates["is_published"] = body.is_published
    if body.is_featured is not None:
        updates["is_featured"] = body.is_featured
    if body.admin_response is not None:
        updates["admin_response"] = body.admin_response.strip()

    updates["updated_at"] = now_iso()
    await db.feedback.update_one({"id": feedback_id}, {"$set": updates})
    invalidate_cache("featured_public_reviews")
    invalidate_cache("trip_reviews")
    invalidate_cache("trip_detail")
    updated = await db.feedback.find_one({"id": feedback_id}, {"_id": 0})
    return updated or {"ok": True}

# ---------- TRIP MEMORIES & PHOTO GALLERY ENDPOINTS ----------
@api.get("/trips/{trip_id_or_slug}/memories")
async def get_trip_public_memories(trip_id_or_slug: str):
    trip = await db.trips.find_one(
        {"$or": [{"id": trip_id_or_slug}, {"slug": trip_id_or_slug}]},
        {"_id": 0, "id": 1, "slug": 1}
    )
    target_ids = list(set([trip_id_or_slug] + ([trip["id"]] if trip and "id" in trip else []) + ([trip["slug"]] if trip and "slug" in trip else [])))

    memories = await db.trip_memories.find({
        "trip_id": {"$in": target_ids},
        "is_published": True
    }, {"_id": 0}).sort("sort_order", 1).to_list(200)

    # Fallback to shared photos collection if trip_memories is empty
    if not memories:
        photos = await db.photos.find({"trip_id": {"$in": target_ids}}, {"_id": 0}).sort("created_at", -1).to_list(100)
        memories = [{
            "id": p.get("id", new_id()),
            "trip_id": target_ids[0],
            "image_url": p.get("image") or p.get("image_url", ""),
            "thumbnail_url": p.get("image") or p.get("image_url", ""),
            "caption": p.get("caption", ""),
            "is_featured": False,
            "is_published": True,
            "created_at": p.get("created_at", now_iso())
        } for p in photos if p.get("image") or p.get("image_url")]

    return memories

@api.post("/admin/trips/{trip_id}/memories")
@api.post("/trek-leader/trips/{trip_id}/memories")
async def upload_trip_memory_admin(trip_id: str, req: TripMemoryCreate, current_user: dict = Depends(require_roles("admin", "trek_leader"))):
    trip = await db.trips.find_one({"$or": [{"id": trip_id}, {"slug": trip_id}]}, {"_id": 0})
    if not trip:
        raise HTTPException(404, "Trip not found")

    real_trip_id = trip["id"]
    if current_user.get("role") == "trek_leader":
        if not await check_trek_leader_assigned(current_user, real_trip_id):
            raise HTTPException(403, "You are not assigned as a trek leader for this trip")
    image_url = req.image
    if req.image.startswith("data:image"):
        res = await upload_image(req.image, folder="memories")
        image_url = res["secure_url"]

    doc = {
        "id": new_id(),
        "trip_id": real_trip_id,
        "image_url": image_url,
        "thumbnail_url": image_url,
        "caption": req.caption.strip() if req.caption else "",
        "sort_order": req.sort_order or 0,
        "is_featured": req.is_featured or False,
        "is_published": True,
        "uploaded_by": current_user.get("full_name", "Staff"),
        "created_at": now_iso(),
        "updated_at": now_iso()
    }
    await db.trip_memories.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api.delete("/admin/memories/{memory_id}")
async def delete_trip_memory_admin(memory_id: str, admin: dict = Depends(require_roles("admin"))):
    await db.trip_memories.delete_one({"id": memory_id})
    return {"ok": True}

@api.patch("/admin/memories/{memory_id}")
async def update_trip_memory_admin(memory_id: str, body: dict, admin: dict = Depends(require_roles("admin"))):
    allowed = ["caption", "sort_order", "is_featured", "is_published"]
    updates = {k: v for k, v in body.items() if k in allowed}
    updates["updated_at"] = now_iso()
    await db.trip_memories.update_one({"id": memory_id}, {"$set": updates})
    return {"ok": True}

# ---------- ROOT & HEALTHCHECK ENDPOINTS ----------
@app.get("/")
@app.head("/")
@api.get("/")
async def app_root_healthcheck():
    return {"service": "GhumiGhumi API", "status": "ok", "uptime": "healthy"}

@app.get("/sentry-debug")
@api.get("/sentry-debug")
async def trigger_sentry_debug_error():
    """Intentional error endpoint for Sentry verification."""
    division_by_zero = 1 / 0
    return {"result": division_by_zero}

app.include_router(api)

DEFAULT_ALLOWED_ORIGINS = [
    "https://theghumighumi.in",
    "https://www.theghumighumi.in",
    "https://theghumighumi-frontend.vercel.app",
    "http://localhost:3000",
    "http://localhost:5173",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:5173",
]

cors_env = os.environ.get('CORS_ORIGINS', '')
if cors_env and cors_env.strip() != '*':
    cors_origins = [o.strip() for o in cors_env.split(',') if o.strip()]
else:
    cors_origins = DEFAULT_ALLOWED_ORIGINS

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
