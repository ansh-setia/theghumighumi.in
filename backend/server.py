"""GhumiGhumi Backend - FastAPI server for trek management SaaS."""
from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import uuid
import logging
import secrets
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Literal

import bcrypt
import jwt as pyjwt
from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response, UploadFile, File
from fastapi.security import HTTPBearer
from starlette.middleware.cors import CORSMiddleware
from starlette.middleware.gzip import GZipMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from emergentintegrations.payments.stripe.checkout import (
    StripeCheckout, CheckoutSessionRequest,
)

# ---------- CONFIG ----------
MONGO_URL = os.environ['MONGO_URL']
DB_NAME = os.environ['DB_NAME']
JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_MINUTES = 60 * 24  # 1 day
STRIPE_API_KEY = os.environ.get('STRIPE_API_KEY', 'sk_test_emergent')

# Motor connection pooling for low-latency DB operations
client = AsyncIOMotorClient(MONGO_URL, maxPoolSize=50, minPoolSize=10, maxIdleTimeMS=45000)
db = client[DB_NAME]

app = FastAPI(title="GhumiGhumi API")
api = APIRouter(prefix="/api")

# Add GZip compression middleware for all JSON payloads > 500 bytes
app.add_middleware(GZipMiddleware, minimum_size=500)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("ghumighumi")

# ---------- HELPERS ----------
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
import asyncio

async def send_email_async(to_email: str, subject: str, body: str):
    # 1. Try Resend API if key is present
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

    # 2. Fallback to SMTP if SMTP credentials are provided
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
            return False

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
    spaced_code = " ".join(list(str(otp_code)))
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Ghumi Ghumi Verification</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #FAF7F2; font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; -webkit-text-size-adjust: 100%;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #FAF7F2; padding: 20px 0;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 600px; width: 100%; background-color: #FAF7F2; margin: 0 auto; text-align: left; border-collapse: collapse;">
          
          <!-- TOP HEADER LOGO -->
          <tr>
            <td align="center" style="padding: 30px 20px 18px 20px; background-color: #FAF7F2;">
              <div style="font-size: 14px; color: #7B8B7B; margin-bottom: 6px; font-family: serif;">✦</div>
              <div style="font-family: 'Playfair Display', Georgia, serif; font-size: 21px; font-weight: 600; letter-spacing: 0.28em; color: #1E3A29; text-transform: uppercase;">
                GHUMI GHUMI
              </div>
            </td>
          </tr>

          <!-- HERO BANNER -->
          <tr>
            <td style="padding: 0; background-color: #FAF7F2;">
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="width: 100%; border-collapse: collapse;">
                <tr>
                  <!-- Left Text Column -->
                  <td width="55%" style="vertical-align: middle; padding: 32px 24px 32px 36px; background-color: #F5EFDF; background: linear-gradient(135deg, #F6F1E5 0%, #EFE7D5 100%);">
                    <h1 style="font-family: 'Playfair Display', Georgia, serif; font-size: 28px; line-height: 1.2; font-weight: 600; color: #1E3A29; margin: 0 0 2px 0;">
                      {title_line1}
                    </h1>
                    <h1 style="font-family: 'Playfair Display', Georgia, serif; font-size: 28px; line-height: 1.2; font-weight: 400; font-style: italic; color: #1E3A29; margin: 0 0 18px 0;">
                      {title_line2}
                    </h1>
                    <p style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; font-size: 13px; line-height: 1.55; color: #4B564E; margin: 0;">
                      {subtext}
                    </p>
                  </td>
                  <!-- Right Image Column -->
                  <td width="45%" style="vertical-align: top; padding: 0;">
                    <img src="https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=700&q=80" alt="Traveler overlooking mountains" style="width: 100%; height: 100%; min-height: 220px; object-fit: cover; display: block; border: 0;" />
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- MAIN CONTENT -->
          <tr>
            <td style="padding: 36px 36px 20px 36px; background-color: #FAF7F2;">
              <p style="font-size: 16px; color: #2A2A2A; margin: 0 0 6px 0; font-family: 'Plus Jakarta Sans', Arial, sans-serif;">
                Hi <strong style="color: #1E3A29; font-weight: 700;">{formatted_name}</strong>,
              </p>
              <p style="font-size: 15px; color: #4A4A4A; margin: 0 0 24px 0; font-family: 'Plus Jakarta Sans', Arial, sans-serif;">
                Welcome to Ghumi Ghumi.
              </p>

              <!-- DIVIDER -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom: 24px;">
                <tr>
                  <td style="border-bottom: 1px solid #E3DDD3; font-size: 0; line-height: 0;">&nbsp;</td>
                </tr>
              </table>

              <!-- OTP LABEL -->
              <p style="font-size: 11px; font-weight: 700; letter-spacing: 0.12em; color: #5C635D; text-transform: uppercase; margin: 0 0 14px 0; font-family: 'Plus Jakarta Sans', Arial, sans-serif;">
                YOUR VERIFICATION CODE
              </p>

              <!-- OTP BOX -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom: 24px;">
                <tr>
                  <td align="center" style="background-color: #E4EAE1; border-radius: 6px; padding: 22px 10px;">
                    <div style="font-family: 'Plus Jakarta Sans', 'Inter', monospace, sans-serif; font-size: 38px; font-weight: 700; color: #1E3A29; text-align: center; letter-spacing: 0.35em; text-indent: 0.35em;">
                      {spaced_code}
                    </div>
                  </td>
                </tr>
              </table>

              <!-- SECURITY / EXPIRY NOTES -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom: 12px;">
                <tr>
                  <td width="26" style="vertical-align: middle; padding-bottom: 10px;">
                    <div style="width: 20px; height: 20px; background-color: #1E3A29; border-radius: 50%; text-align: center; line-height: 20px; color: #FFFFFF;">
                      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" style="display: block;">
                        <circle cx="10" cy="10" r="10" fill="#1E3A29"/>
                        <circle cx="10" cy="10" r="5" stroke="#FFFFFF" stroke-width="1.2"/>
                        <path d="M10 7V10L12 11" stroke="#FFFFFF" stroke-width="1.2" stroke-linecap="round"/>
                      </svg>
                    </div>
                  </td>
                  <td style="vertical-align: middle; font-size: 13.5px; color: #3A3D3A; padding-bottom: 10px; font-family: 'Plus Jakarta Sans', Arial, sans-serif;">
                    This verification code expires in <strong style="color: #1A1A1A; font-weight: 700;">{expiry_minutes} minutes</strong>.
                  </td>
                </tr>
                <tr>
                  <td width="26" style="vertical-align: middle; padding-bottom: 10px;">
                    <div style="width: 20px; height: 20px; background-color: #1E3A29; border-radius: 50%; text-align: center; line-height: 20px; color: #FFFFFF;">
                      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" style="display: block;">
                        <circle cx="10" cy="10" r="10" fill="#1E3A29"/>
                        <path d="M10 5L6 7V10.5C6 12.98 7.7 15.28 10 16C12.3 15.28 14 12.98 14 10.5V7L10 5Z" stroke="#FFFFFF" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
                      </svg>
                    </div>
                  </td>
                  <td style="vertical-align: middle; font-size: 13.5px; color: #3A3D3A; padding-bottom: 10px; font-family: 'Plus Jakarta Sans', Arial, sans-serif;">
                    For your security, <strong style="color: #1A1A1A; font-weight: 700;">never share this code</strong> with anyone.
                  </td>
                </tr>
                <tr>
                  <td width="26" style="vertical-align: middle; padding-bottom: 10px;">
                    <div style="width: 20px; height: 20px; background-color: #1E3A29; border-radius: 50%; text-align: center; line-height: 20px; color: #FFFFFF;">
                      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" style="display: block;">
                        <circle cx="10" cy="10" r="10" fill="#1E3A29"/>
                        <path d="M10 4V12M10 16H10.01" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round"/>
                      </svg>
                    </div>
                  </td>
                  <td style="vertical-align: middle; font-size: 13.5px; color: #3A3D3A; padding-bottom: 10px; font-family: 'Plus Jakarta Sans', Arial, sans-serif;">
                    Can't find our email? Please check your <strong style="color: #1E3A29; font-weight: 700;">Spam / Junk mailbox</strong> and mark as "Not Spam".
                  </td>
                </tr>
              </table>

              <!-- DIVIDER -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-top: 14px; margin-bottom: 24px;">
                <tr>
                  <td style="border-bottom: 1px solid #E3DDD3; font-size: 0; line-height: 0;">&nbsp;</td>
                </tr>
              </table>

              <!-- DIDN'T REQUEST THIS SECTION -->
              <h3 style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; font-size: 15px; font-weight: 700; color: #1E3A29; margin: 0 0 8px 0;">
                Didn't request this?
              </h3>
              <p style="font-size: 13px; color: #555555; line-height: 1.55; margin: 0 0 4px 0; font-family: 'Plus Jakarta Sans', Arial, sans-serif;">
                If you didn't request this verification code, you can safely ignore this email.
              </p>
              <p style="font-size: 13px; color: #555555; line-height: 1.55; margin: 0 0 10px 0; font-family: 'Plus Jakarta Sans', Arial, sans-serif;">
                No changes will be made to your account.
              </p>
            </td>
          </tr>

          <!-- DARK GREEN FOOTER CARD -->
          <tr>
            <td style="padding: 0; background-color: #FAF7F2;">
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #1C3524; width: 100%;">
                <tr>
                  <td style="padding: 26px 36px; vertical-align: middle;">
                    <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
                      <tr>
                        <!-- Left Footer Info -->
                        <td style="vertical-align: middle;">
                          <div style="font-size: 14px; color: #C5D6C9; margin-bottom: 4px; font-family: 'Plus Jakarta Sans', Arial, sans-serif;">
                            Happy Travels,
                          </div>
                          <div style="font-size: 16px; font-weight: 700; color: #FFFFFF; margin-bottom: 4px; font-family: 'Plus Jakarta Sans', Arial, sans-serif;">
                            Team Ghumi Ghumi
                          </div>
                          <div style="font-size: 13px; font-style: italic; color: #9FB5A5; font-family: 'Playfair Display', Georgia, serif;">
                            Travel the Story
                          </div>
                        </td>
                        <!-- Right Social Icons -->
                        <td align="right" style="vertical-align: middle;">
                          <table role="presentation" border="0" cellspacing="0" cellpadding="0">
                            <tr>
                              <td style="padding-left: 14px;">
                                <a href="https://facebook.com" target="_blank" style="text-decoration: none; color: #FFFFFF;">
                                  <svg width="18" height="18" viewBox="0 0 24 24" fill="#FFFFFF" style="display: block;">
                                    <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H7.5v-3H10V9.5C10 7.01 11.49 5.6 13.75 5.6c1.08 0 2.21.19 2.21.19v2.43h-1.25c-1.23 0-1.62.77-1.62 1.56V12h2.77l-.44 3h-2.33v6.8c4.56-.93 8-4.96 8-9.8z"/>
                                  </svg>
                                </a>
                              </td>
                              <td style="padding-left: 14px;">
                                <a href="https://x.com" target="_blank" style="text-decoration: none; color: #FFFFFF;">
                                  <svg width="16" height="16" viewBox="0 0 24 24" fill="#FFFFFF" style="display: block;">
                                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                                  </svg>
                                </a>
                              </td>
                              <td style="padding-left: 14px;">
                                <a href="https://instagram.com" target="_blank" style="text-decoration: none; color: #FFFFFF;">
                                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display: block;">
                                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
                                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
                                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
                                  </svg>
                                </a>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- SUB FOOTER -->
          <tr>
            <td style="padding: 24px 36px 30px 36px; background-color: #FAF7F2; text-align: center;">
              <!-- Divider with Website -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom: 16px;">
                <tr>
                  <td width="35%" style="border-bottom: 1px solid #E3DDD3; font-size: 0; line-height: 0;">&nbsp;</td>
                  <td width="30%" align="center" style="font-size: 13px; color: #5C635D; font-family: 'Plus Jakarta Sans', Arial, sans-serif; padding: 0 8px; white-space: nowrap;">
                    theghumighumi.in
                  </td>
                  <td width="35%" style="border-bottom: 1px solid #E3DDD3; font-size: 0; line-height: 0;">&nbsp;</td>
                </tr>
              </table>
              <p style="font-size: 12px; color: #777777; margin: 0; font-family: 'Plus Jakarta Sans', Arial, sans-serif;">
                &copy; 2026 Ghumi Ghumi. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""

def render_welcome_email(full_name: str) -> str:
    first_name = full_name.strip().split()[0] if full_name and full_name.strip() else "Member"
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to Ghumi Ghumi</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #FAF7F2; font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; -webkit-text-size-adjust: 100%;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #FAF7F2; padding: 20px 0;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 600px; width: 100%; background-color: #FAF7F2; margin: 0 auto; text-align: left; border-collapse: collapse;">
          
          <!-- TOP HEADER LOGO -->
          <tr>
            <td align="center" style="padding: 30px 20px 18px 20px; background-color: #FAF7F2;">
              <div style="font-size: 14px; color: #7B8B7B; margin-bottom: 6px; font-family: serif;">✦</div>
              <div style="font-family: 'Playfair Display', Georgia, serif; font-size: 21px; font-weight: 600; letter-spacing: 0.28em; color: #1E3A29; text-transform: uppercase;">
                GHUMI GHUMI
              </div>
            </td>
          </tr>

          <!-- HERO BANNER -->
          <tr>
            <td style="padding: 0; background-color: #FAF7F2;">
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td width="55%" style="vertical-align: middle; padding: 32px 24px 32px 36px; background-color: #F5EFDF; background: linear-gradient(135deg, #F6F1E5 0%, #EFE7D5 100%);">
                    <h1 style="font-family: 'Playfair Display', Georgia, serif; font-size: 26px; line-height: 1.2; font-weight: 600; color: #1E3A29; margin: 0 0 2px 0;">
                      Welcome to
                    </h1>
                    <h1 style="font-family: 'Playfair Display', Georgia, serif; font-size: 26px; line-height: 1.2; font-weight: 400; font-style: italic; color: #1E3A29; margin: 0 0 14px 0;">
                      Ghumi Ghumi
                    </h1>
                    <p style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; font-size: 13px; line-height: 1.55; color: #4B564E; margin: 0;">
                      Every remarkable journey begins with belonging.
                    </p>
                  </td>
                  <td width="45%" style="vertical-align: top; padding: 0;">
                    <img src="https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=700&q=80" alt="Traveler overlooking mountains" style="width: 100%; height: 100%; min-height: 220px; object-fit: cover; display: block; border: 0;" />
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- MAIN CONTENT -->
          <tr>
            <td style="padding: 36px 36px 20px 36px; background-color: #FAF7F2;">
              <p style="font-size: 16px; color: #2A2A2A; margin: 0 0 16px 0; font-family: 'Plus Jakarta Sans', Arial, sans-serif;">
                Dear <strong style="color: #1E3A29; font-weight: 700;">{first_name}</strong>,
              </p>
              
              <p style="font-size: 15px; color: #1E3A29; font-weight: 600; margin: 0 0 18px 0; font-family: 'Plus Jakarta Sans', Arial, sans-serif;">
                Welcome to <strong>Ghumi Ghumi</strong>.
              </p>

              <p style="font-size: 14px; color: #4A4A4A; line-height: 1.65; margin: 0 0 18px 0; font-family: 'Plus Jakarta Sans', Arial, sans-serif;">
                Every remarkable journey begins long before the first destination—it begins with belonging.
              </p>

              <p style="font-size: 14px; color: #4A4A4A; line-height: 1.65; margin: 0 0 18px 0; font-family: 'Plus Jakarta Sans', Arial, sans-serif;">
                Your application has been successfully received and is now being thoughtfully reviewed by our Membership Council. As we carefully curate every member of our community, this process ensures that the Ghumi Ghumi experience remains as exceptional as the adventures we create.
              </p>

              <p style="font-size: 14px; color: #4A4A4A; line-height: 1.65; margin: 0 0 18px 0; font-family: 'Plus Jakarta Sans', Arial, sans-serif;">
                Once your profile has been approved, you'll receive a personalised invitation granting you access to the community. Inside, you'll find your <strong>official Membership ID</strong>, exclusive member privileges, and everything you need to begin travelling with Ghumi Ghumi.
              </p>

              <p style="font-size: 14px; color: #4A4A4A; line-height: 1.65; margin: 0 0 24px 0; font-family: 'Plus Jakarta Sans', Arial, sans-serif;">
                Until then, consider this the first step of a journey reserved for those who seek stories worth living.
              </p>

              <p style="font-size: 14px; color: #2A2A2A; font-weight: 600; margin: 0 0 16px 0; font-family: 'Plus Jakarta Sans', Arial, sans-serif;">
                We look forward to welcoming you.
              </p>

              <div style="background-color: #F3EFE6; border-left: 3px solid #1E3A29; padding: 12px 16px; margin: 0 0 24px 0; border-radius: 4px;">
                <p style="font-size: 12.5px; color: #3E4B41; margin: 0; line-height: 1.5; font-family: 'Plus Jakarta Sans', Arial, sans-serif;">
                  📌 <strong>Important Notice:</strong> If this email landed in your <strong>Spam / Junk folder</strong>, please move it to your inbox or mark us as <em>"Not Spam"</em> so you don't miss important trek updates and booking confirmations!
                </p>
              </div>

              <!-- DIVIDER -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom: 24px;">
                <tr>
                  <td style="border-bottom: 1px solid #E3DDD3; font-size: 0; line-height: 0;">&nbsp;</td>
                </tr>
              </table>

              <p style="font-size: 14px; color: #4A4A4A; margin: 0 0 4px 0; font-family: 'Plus Jakarta Sans', Arial, sans-serif;">
                With anticipation,
              </p>
              <p style="font-size: 15px; font-weight: 700; color: #1E3A29; margin: 0 0 2px 0; font-family: 'Plus Jakarta Sans', Arial, sans-serif;">
                Team Ghumi Ghumi
              </p>
              <p style="font-size: 13px; font-style: italic; color: #7B8B7B; margin: 0 0 10px 0; font-family: 'Playfair Display', Georgia, serif;">
                Travel the Story.
              </p>
            </td>
          </tr>

          <!-- DARK GREEN FOOTER CARD -->
          <tr>
            <td style="padding: 0; background-color: #FAF7F2;">
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #1C3524; width: 100%;">
                <tr>
                  <td style="padding: 26px 36px; vertical-align: middle;">
                    <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
                      <tr>
                        <td style="vertical-align: middle;">
                          <div style="font-size: 14px; color: #C5D6C9; margin-bottom: 4px; font-family: 'Plus Jakarta Sans', Arial, sans-serif;">
                            Happy Travels,
                          </div>
                          <div style="font-size: 16px; font-weight: 700; color: #FFFFFF; margin-bottom: 4px; font-family: 'Plus Jakarta Sans', Arial, sans-serif;">
                            Team Ghumi Ghumi
                          </div>
                          <div style="font-size: 13px; font-style: italic; color: #9FB5A5; font-family: 'Playfair Display', Georgia, serif;">
                            Travel the Story
                          </div>
                        </td>
                        <td align="right" style="vertical-align: middle;">
                          <table role="presentation" border="0" cellspacing="0" cellpadding="0">
                            <tr>
                              <td style="padding-left: 14px;">
                                <a href="https://facebook.com" target="_blank" style="text-decoration: none; color: #FFFFFF;">
                                  <svg width="18" height="18" viewBox="0 0 24 24" fill="#FFFFFF" style="display: block;">
                                    <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H7.5v-3H10V9.5C10 7.01 11.49 5.6 13.75 5.6c1.08 0 2.21.19 2.21.19v2.43h-1.25c-1.23 0-1.62.77-1.62 1.56V12h2.77l-.44 3h-2.33v6.8c4.56-.93 8-4.96 8-9.8z"/>
                                  </svg>
                                </a>
                              </td>
                              <td style="padding-left: 14px;">
                                <a href="https://x.com" target="_blank" style="text-decoration: none; color: #FFFFFF;">
                                  <svg width="16" height="16" viewBox="0 0 24 24" fill="#FFFFFF" style="display: block;">
                                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                                  </svg>
                                </a>
                              </td>
                              <td style="padding-left: 14px;">
                                <a href="https://instagram.com" target="_blank" style="text-decoration: none; color: #FFFFFF;">
                                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display: block;">
                                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
                                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
                                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
                                  </svg>
                                </a>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- SUB FOOTER -->
          <tr>
            <td style="padding: 24px 36px 30px 36px; background-color: #FAF7F2; text-align: center;">
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom: 16px;">
                <tr>
                  <td width="35%" style="border-bottom: 1px solid #E3DDD3; font-size: 0; line-height: 0;">&nbsp;</td>
                  <td width="30%" align="center" style="font-size: 13px; color: #5C635D; font-family: 'Plus Jakarta Sans', Arial, sans-serif; padding: 0 8px; white-space: nowrap;">
                    theghumighumi.in
                  </td>
                  <td width="35%" style="border-bottom: 1px solid #E3DDD3; font-size: 0; line-height: 0;">&nbsp;</td>
                </tr>
              </table>
              <p style="font-size: 12px; color: #777777; margin: 0; font-family: 'Plus Jakarta Sans', Arial, sans-serif;">
                &copy; 2026 Ghumi Ghumi. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""

def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()

def new_id() -> str:
    return str(uuid.uuid4())

import re

async def check_contact_number_unique(contact_number: str, exclude_user_id: Optional[str] = None):
    if not contact_number or not str(contact_number).strip():
        return
    
    raw_contact = str(contact_number).strip()
    digits = re.sub(r"\D", "", raw_contact)
    
    match_conditions = [{"contact_number": raw_contact}]
    if digits:
        match_conditions.append({"contact_number": digits})
        if len(digits) >= 10:
            last_10 = digits[-10:]
            match_conditions.append({"contact_number": {"$regex": f"{last_10}$"}})
    
    user_query = {"$or": match_conditions}
    student_query = {"$or": match_conditions}
    leader_query = {"$or": match_conditions}

    if exclude_user_id:
        user_query["id"] = {"$ne": exclude_user_id}
        student_query["user_id"] = {"$ne": exclude_user_id}
        leader_query["user_id"] = {"$ne": exclude_user_id}
        
    existing_user = await db.users.find_one(user_query)
    if existing_user:
        raise HTTPException(400, "Contact number is already registered with another account")

    existing_student = await db.students.find_one(student_query)
    if existing_student:
        raise HTTPException(400, "Contact number is already registered with another account")

    existing_leader = await db.trek_leaders.find_one(leader_query)
    if existing_leader:
        raise HTTPException(400, "Contact number is already registered with another account")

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
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(401, "User not found")
    return user

def require_roles(*allowed_roles):
    async def _dep(user: dict = Depends(get_current_user)) -> dict:
        if user["role"] not in allowed_roles:
            raise HTTPException(403, f"Requires role: {allowed_roles}")
        return user
    return _dep

async def get_current_parent(request: Request) -> dict:
    token = get_token_from_request(request)
    if not token:
        raise HTTPException(401, "Not authenticated")
    payload = decode_token(token)
    if payload.get("type") != "parent_access":
        raise HTTPException(401, "Invalid parent token")
    # Check trip end date
    trip = await db.trips.find_one({"id": payload["sub"]}, {"_id": 0})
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

# ---------- PYDANTIC MODELS ----------
class SendOtpRequest(BaseModel):
    email: EmailStr
    full_name: Optional[str] = None
    contact_number: Optional[str] = None

class VerifyOtpRequest(BaseModel):
    email: EmailStr
    otp: str

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class ResetPasswordRequest(BaseModel):
    email: EmailStr
    otp: str
    new_password: str = Field(min_length=6)

class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    full_name: str
    contact_number: str
    otp: str
    role: Literal["student"] = "student"  # only self-register as student

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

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

class TripCreate(BaseModel):
    name: str
    destination: str
    start_date: str  # ISO date
    end_date: str
    description: str
    price: float
    sharing: TripSharing = TripSharing()
    departure_location: Optional[LocationPoint] = None
    destination_location: Optional[LocationPoint] = None
    checkpoints: List[LocationPoint] = []
    images: List[str] = []  # base64
    inclusions: List[str] = []
    exclusions: List[str] = []
    activities: List[str] = []
    hotels: List[str] = []
    travel_details: str = ""
    max_students: int = 30
    trip_code: str  # e.g. MANALI2027
    parent_password: str  # common password for parent access

class TripUpdate(BaseModel):
    model_config = ConfigDict(extra="ignore")
    name: Optional[str] = None
    destination: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    sharing: Optional[TripSharing] = None
    departure_location: Optional[LocationPoint] = None
    destination_location: Optional[LocationPoint] = None
    checkpoints: Optional[List[LocationPoint]] = None
    images: Optional[List[str]] = None
    inclusions: Optional[List[str]] = None
    exclusions: Optional[List[str]] = None
    activities: Optional[List[str]] = None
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
    profile_photo: str = ""  # base64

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

class TrekLeaderUpdate(BaseModel):
    full_name: Optional[str] = None
    contact_number: Optional[str] = None
    years_experience: Optional[int] = None
    treks_completed: Optional[int] = None
    certifications: Optional[List[str]] = None
    bio: Optional[str] = None
    emergency_contact: Optional[str] = None
    profile_photo: Optional[str] = None
    instagram: Optional[str] = None

class ItineraryItemCreate(BaseModel):
    day: int
    title: str
    description: str = ""
    scheduled_time: str = ""  # "Day 1 - 09:00"

class ItineraryUpdate(BaseModel):
    status: Optional[Literal["pending", "completed", "delayed"]] = None
    notes: Optional[str] = None
    photos: Optional[List[str]] = None

class AttendanceMark(BaseModel):
    trip_id: str
    date: str  # YYYY-MM-DD
    slot: Literal["morning", "night"]
    records: dict  # {student_id: "present"|"absent"}

class LocationUpdate(BaseModel):
    trip_id: str
    lat: float
    lng: float
    altitude: Optional[float] = None
    next_destination: Optional[str] = None

class CheckoutStart(BaseModel):
    trip_id: str
    sharing_type: Literal["single", "double", "triple", "quad"] = "single"
    origin_url: str

class AnnouncementCreate(BaseModel):
    trip_id: str
    title: str
    message: str

class EmergencyAlertCreate(BaseModel):
    trip_id: str
    message: str
    severity: Literal["low", "medium", "high"] = "high"

# ---------- STARTUP / SEEDING ----------
@app.on_event("startup")
async def startup():
    # Indexes
    await db.users.create_index("email", unique=True)
    await db.users.create_index("id", unique=True)
    await db.trips.create_index("id", unique=True)
    await db.trips.create_index("trip_code", unique=True)
    await db.students.create_index("id", unique=True)
    await db.students.create_index("user_id")
    await db.trek_leaders.create_index("id", unique=True)
    await db.trek_leaders.create_index("user_id")
    await db.attendance.create_index([("trip_id", 1), ("date", 1), ("slot", 1)])
    await db.itinerary.create_index("trip_id")
    await db.locations.create_index([("trip_id", 1), ("timestamp", -1)])
    await db.payment_transactions.create_index("session_id", unique=True)
    await db.announcements.create_index("trip_id")
    await db.emergency_alerts.create_index("trip_id")
    await db.photos.create_index("trip_id")

    # Seed admin
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@ghumighumi.test").lower()
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing = await db.users.find_one({"email": admin_email})
    if existing is None:
        await db.users.insert_one({
            "id": new_id(),
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "full_name": "Ansh Setia",
            "role": "admin",
            "created_at": now_iso(),
        })
        logger.info(f"Admin seeded: {admin_email}")
    else:
        if not verify_password(admin_password, existing["password_hash"]):
            await db.users.update_one({"email": admin_email},
                {"$set": {"password_hash": hash_password(admin_password)}})

    # Seed a test trek leader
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

    # Seed a test student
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

    logger.info("GhumiGhumi startup complete")

@app.on_event("shutdown")
async def shutdown():
    client.close()

# ---------- AUTH ROUTES ----------
otp_store = {}

@api.post("/auth/send-otp")
async def send_otp(req: SendOtpRequest):
    email = req.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(400, "Email already registered")
    
    if req.contact_number:
        await check_contact_number_unique(req.contact_number)
    
    # Rate limit check (30s cooldown)
    existing_otp = otp_store.get(email)
    if existing_otp and "sent_at" in existing_otp:
        time_since_last = (datetime.now(timezone.utc) - existing_otp["sent_at"]).total_seconds()
        if time_since_last < 30:
            raise HTTPException(429, f"Please wait {int(30 - time_since_last)}s before requesting a new code")

    # Generate 6 digit code
    otp_code = f"{secrets.randbelow(900000) + 100000:06d}"
    now = datetime.now(timezone.utc)
    otp_store[email] = {
        "code": otp_code,
        "expires": now + timedelta(minutes=5),
        "sent_at": now
    }
    logger.info(f"Generated OTP for {email}: {otp_code}")

    formatted_user_name = email.split("@")[0].replace(".", " ").replace("_", " ").title()
    email_html = render_verification_email(
        title_line1="Verify Your",
        title_line2="Email Address",
        subtext="Confirm your email to complete registration and begin your adventure.",
        formatted_name=formatted_user_name,
        otp_code=otp_code,
        expiry_minutes=5
    )

    email_sent = await send_email_async(email, "Your GhumiGhumi Verification Code", email_html)

    return {
        "ok": True,
        "message": "Verification OTP sent to your email address (please check your spam mailbox if not in inbox)." if email_sent else "OTP code generated.",
        "email_sent": email_sent,
        "otp_preview_dev": otp_code  # Dev fallback preview
    }

@api.post("/auth/verify-otp")
async def verify_otp(req: VerifyOtpRequest):
    email = req.email.lower()
    otp_entry = otp_store.get(email)
    if not otp_entry:
        raise HTTPException(400, "OTP not requested or expired")
    
    if datetime.now(timezone.utc) > otp_entry["expires"]:
        otp_store.pop(email, None)
        raise HTTPException(400, "OTP expired")
        
    if otp_entry["code"] != req.otp.strip():
        raise HTTPException(400, "Invalid OTP code")
        
    return {"ok": True, "message": "OTP verified successfully"}

@api.post("/auth/register")
async def register(req: RegisterRequest, response: Response):
    email = req.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(400, "Email already registered")
    
    await check_contact_number_unique(req.contact_number)
    
    # Verify OTP
    otp_entry = otp_store.get(email)
    if not otp_entry:
        raise HTTPException(400, "OTP not requested or expired")
    
    if datetime.now(timezone.utc) > otp_entry["expires"]:
        otp_store.pop(email, None)
        raise HTTPException(400, "OTP expired")
        
    if otp_entry["code"] != req.otp.strip():
        raise HTTPException(400, "Invalid OTP code")
        
    # Clear OTP
    otp_store.pop(email, None)
    
    uid = new_id()
    await db.users.insert_one({
        "id": uid, "email": email,
        "password_hash": hash_password(req.password),
        "full_name": req.full_name, "role": "student",
        "contact_number": req.contact_number,
        "created_at": now_iso(),
    })
    # Also create a student profile shell
    await db.students.insert_one({
        "id": new_id(), "user_id": uid, "full_name": req.full_name,
        "age": 0, "gender": "", "contact_number": req.contact_number,
        "parent_contact_number": "", "emergency_contact": "",
        "medical_conditions": "", "blood_group": "", "profile_photo": "",
        "created_at": now_iso(),
    })
    token = create_token(uid, "student", email)
    
    # Send welcome email asynchronously
    welcome_html = render_welcome_email(req.full_name)
    asyncio.create_task(send_email_async(email, "Welcome to Ghumi Ghumi", welcome_html))

    return {"access_token": token, "user": {"id": uid, "email": email,
        "full_name": req.full_name, "role": "student"}}

@api.post("/auth/forgot-password")
async def forgot_password(req: ForgotPasswordRequest):
    email = req.email.lower()
    user = await db.users.find_one({"email": email})
    if not user:
        # Don't leak user enumeration, but return ok
        return {"ok": True, "message": "If an account exists with this email, an OTP code has been sent."}

    # Rate limit check
    otp_key = f"reset_{email}"
    existing_otp = otp_store.get(otp_key)
    if existing_otp and "sent_at" in existing_otp:
        time_since_last = (datetime.now(timezone.utc) - existing_otp["sent_at"]).total_seconds()
        if time_since_last < 30:
            raise HTTPException(429, f"Please wait {int(30 - time_since_last)}s before requesting a new code")

    otp_code = f"{secrets.randbelow(900000) + 100000:06d}"
    now = datetime.now(timezone.utc)
    otp_store[otp_key] = {
        "code": otp_code,
        "expires": now + timedelta(minutes=5),
        "sent_at": now
    }
    logger.info(f"Generated Password Reset OTP for {email}: {otp_code}")

    user_name = user.get("full_name") if user and user.get("full_name") else email.split("@")[0].replace(".", " ").replace("_", " ").title()
    email_html = render_verification_email(
        title_line1="Reset Your",
        title_line2="Account Password",
        subtext="Use your verification code below to set a new password for your account.",
        formatted_name=user_name,
        otp_code=otp_code,
        expiry_minutes=5
    )

    email_sent = await send_email_async(email, "GhumiGhumi Password Reset OTP", email_html)

    return {
        "ok": True,
        "message": "Password reset OTP code sent to your email address (please check your spam mailbox if not in inbox).",
        "email_sent": email_sent,
        "otp_preview_dev": otp_code
    }

@api.post("/auth/reset-password")
async def reset_password(req: ResetPasswordRequest):
    email = req.email.lower()
    otp_key = f"reset_{email}"
    otp_entry = otp_store.get(otp_key)
    if not otp_entry:
        raise HTTPException(400, "Password reset OTP not requested or expired")
    
    if datetime.now(timezone.utc) > otp_entry["expires"]:
        otp_store.pop(otp_key, None)
        raise HTTPException(400, "OTP expired")
        
    if otp_entry["code"] != req.otp.strip():
        raise HTTPException(400, "Invalid OTP code")
        
    # Clear OTP
    otp_store.pop(otp_key, None)
    
    # Update password
    res = await db.users.update_one(
        {"email": email},
        {"$set": {"password_hash": hash_password(req.new_password)}}
    )
    if res.matched_count == 0:
        raise HTTPException(404, "User account not found")
        
    return {"ok": True, "message": "Password reset successfully. You can now log in."}

@api.post("/auth/login")
async def login(req: LoginRequest):
    email = req.email.lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(req.password, user["password_hash"]):
        raise HTTPException(401, "Invalid email or password")
    token = create_token(user["id"], user["role"], email)
    return {"access_token": token, "user": {
        "id": user["id"], "email": user["email"],
        "full_name": user["full_name"], "role": user["role"]
    }}

@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return user

@api.post("/auth/logout")
async def logout():
    return {"ok": True}

@api.post("/auth/parent-login")
async def parent_login(req: ParentLoginRequest):
    trip = await db.trips.find_one({"trip_code": req.trip_code.upper()}, {"_id": 0})
    if not trip:
        raise HTTPException(404, "Invalid trip code")
    if not verify_password(req.password, trip.get("parent_password_hash", "")):
        raise HTTPException(401, "Invalid password")
    # Check expiry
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

# ---------- TRIP ROUTES ----------
def _sanitize_trip(t: dict) -> dict:
    t.pop("_id", None)
    t.pop("parent_password_hash", None)
    return t

@api.get("/trips")
async def list_trips_public(status: Optional[str] = None):
    q = {}
    if status:
        q["status"] = status
    trips = await db.trips.find(q, {"_id": 0, "parent_password_hash": 0}).sort("start_date", 1).to_list(200)
    return trips

@api.get("/trips/{trip_id}")
async def get_trip_public(trip_id: str):
    trip = await db.trips.find_one({"id": trip_id}, {"_id": 0, "parent_password_hash": 0})
    if not trip:
        raise HTTPException(404, "Trip not found")
    # Attach counts & itinerary items
    trip["enrolled_count"] = await db.students.count_documents({"trip_ids": trip_id})
    itinerary = await db.itinerary.find({"trip_id": trip_id}, {"_id": 0}).to_list(500)
    trip["itinerary"] = itinerary
    return trip

@api.post("/admin/trips")
async def create_trip(req: TripCreate, admin: dict = Depends(require_roles("admin"))):
    if await db.trips.find_one({"trip_code": req.trip_code.upper()}):
        raise HTTPException(400, "Trip code already exists")
    trip = {
        "id": new_id(),
        "name": req.name,
        "destination": req.destination,
        "start_date": req.start_date,
        "end_date": req.end_date,
        "description": req.description,
        "price": req.price,
        "sharing": req.sharing.model_dump(),
        "departure_location": req.departure_location.model_dump() if req.departure_location else None,
        "destination_location": req.destination_location.model_dump() if req.destination_location else None,
        "checkpoints": [c.model_dump() for c in req.checkpoints],
        "images": req.images,
        "inclusions": req.inclusions,
        "exclusions": req.exclusions,
        "activities": req.activities,
        "hotels": req.hotels,
        "travel_details": req.travel_details,
        "max_students": req.max_students,
        "trip_code": req.trip_code.upper(),
        "parent_password_hash": hash_password(req.parent_password),
        "assigned_trek_leader_ids": [],
        "assigned_student_ids": [],
        "status": "upcoming",
        "created_at": now_iso(),
    }
    await db.trips.insert_one(trip)
    return _sanitize_trip(trip)

@api.patch("/admin/trips/{trip_id}")
async def update_trip(trip_id: str, req: TripUpdate, admin: dict = Depends(require_roles("admin"))):
    update = {}
    for k, v in req.model_dump(exclude_unset=True).items():
        if v is not None:
            if k in ("departure_location", "destination_location") and isinstance(v, dict):
                update[k] = v
            elif k == "checkpoints":
                update[k] = v
            elif k == "sharing":
                update[k] = v
            else:
                update[k] = v
    if not update:
        raise HTTPException(400, "No changes")
    result = await db.trips.update_one({"id": trip_id}, {"$set": update})
    if result.matched_count == 0:
        raise HTTPException(404, "Trip not found")
    trip = await db.trips.find_one({"id": trip_id}, {"_id": 0, "parent_password_hash": 0})
    return trip

@api.delete("/admin/trips/{trip_id}")
async def delete_trip(trip_id: str, admin: dict = Depends(require_roles("admin"))):
    result = await db.trips.delete_one({"id": trip_id})
    if result.deleted_count == 0:
        raise HTTPException(404, "Trip not found")
    await db.itinerary.delete_many({"trip_id": trip_id})
    await db.attendance.delete_many({"trip_id": trip_id})
    return {"ok": True}

@api.post("/admin/trips/{trip_id}/assign-trek-leader/{tl_id}")
async def assign_trek_leader(trip_id: str, tl_id: str, admin: dict = Depends(require_roles("admin"))):
    tl = await db.trek_leaders.find_one({"id": tl_id})
    if not tl:
        raise HTTPException(404, "Trek leader not found")
    await db.trips.update_one({"id": trip_id}, {"$addToSet": {"assigned_trek_leader_ids": tl_id}})
    return {"ok": True}

@api.delete("/admin/trips/{trip_id}/assign-trek-leader/{tl_id}")
async def unassign_trek_leader(trip_id: str, tl_id: str, admin: dict = Depends(require_roles("admin"))):
    await db.trips.update_one({"id": trip_id}, {"$pull": {"assigned_trek_leader_ids": tl_id}})
    return {"ok": True}

@api.post("/admin/trips/{trip_id}/assign-student/{student_id}")
async def assign_student(trip_id: str, student_id: str, admin: dict = Depends(require_roles("admin"))):
    student = await db.students.find_one({"id": student_id})
    if not student:
        raise HTTPException(404, "Student not found")
    trip = await db.trips.find_one({"id": trip_id})
    if not trip:
        raise HTTPException(404, "Trip not found")
    await db.trips.update_one({"id": trip_id}, {"$addToSet": {"assigned_student_ids": student_id}})
    await db.students.update_one({"id": student_id}, {"$addToSet": {"trip_ids": trip_id}})
    
    # Also record an enrollment transaction with contact_status: pending
    tx_id = f"tx_{new_id()}"
    await db.payment_transactions.insert_one({
        "id": tx_id,
        "session_id": tx_id,
        "user_id": student.get("user_id"),
        "student_id": student_id,
        "trip_id": trip_id,
        "amount": float(trip.get("price", 0)),
        "currency": "inr",
        "sharing_type": "single",
        "status": "completed",
        "payment_status": "enrolled",
        "contact_status": "pending",
        "created_at": now_iso(),
        "updated_at": now_iso(),
    })
    return {"ok": True}

@api.delete("/admin/trips/{trip_id}/assign-student/{student_id}")
async def unassign_student(trip_id: str, student_id: str, admin: dict = Depends(require_roles("admin"))):
    await db.trips.update_one({"id": trip_id}, {"$pull": {"assigned_student_ids": student_id}})
    await db.students.update_one({"id": student_id}, {"$pull": {"trip_ids": trip_id}})
    return {"ok": True}

@api.post("/admin/trips/{trip_id}/reset-parent-password")
async def reset_parent_password(trip_id: str, body: dict, admin: dict = Depends(require_roles("admin"))):
    new_pw = body.get("password")
    if not new_pw:
        raise HTTPException(400, "Password required")
    result = await db.trips.update_one({"id": trip_id}, {"$set": {"parent_password_hash": hash_password(new_pw)}})
    if result.matched_count == 0:
        raise HTTPException(404, "Trip not found")
    return {"ok": True}

# ---------- STUDENT ROUTES ----------
@api.get("/admin/students")
async def list_students(admin: dict = Depends(require_roles("admin"))):
    students = await db.students.find({}, {"_id": 0}).to_list(1000)
    return students

@api.post("/admin/students")
async def create_student(req: StudentProfileCreate, admin: dict = Depends(require_roles("admin"))):
    await check_contact_number_unique(req.contact_number)
    sid = new_id()
    doc = {"id": sid, "user_id": None, **req.model_dump(), "trip_ids": [], "created_at": now_iso()}
    await db.students.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api.get("/me/student-profile")
async def my_student_profile(user: dict = Depends(get_current_user)):
    if user["role"] != "student":
        raise HTTPException(403, "Not a student")
    profile = await db.students.find_one({"user_id": user["id"]}, {"_id": 0})
    return profile

@api.patch("/me/student-profile")
async def update_my_student_profile(body: dict, user: dict = Depends(get_current_user)):
    if user["role"] != "student":
        raise HTTPException(403, "Not a student")
    if "contact_number" in body and body["contact_number"]:
        await check_contact_number_unique(body["contact_number"], exclude_user_id=user["id"])
        await db.users.update_one({"id": user["id"]}, {"$set": {"contact_number": body["contact_number"]}})
    allowed = {"age", "gender", "contact_number", "parent_contact_number",
               "emergency_contact", "medical_conditions", "blood_group", "profile_photo", "full_name"}
    update = {k: v for k, v in body.items() if k in allowed}
    await db.students.update_one({"user_id": user["id"]}, {"$set": update})
    return await db.students.find_one({"user_id": user["id"]}, {"_id": 0})

@api.get("/me/trips")
async def my_trips(user: dict = Depends(get_current_user)):
    if user["role"] == "student":
        student = await db.students.find_one({"user_id": user["id"]}, {"_id": 0})
        if not student:
            return []
        trip_ids = student.get("trip_ids", [])
        trips = await db.trips.find({"id": {"$in": trip_ids}}, {"_id": 0, "parent_password_hash": 0}).to_list(100)
        return trips
    if user["role"] == "trek_leader":
        tl = await db.trek_leaders.find_one({"user_id": user["id"]}, {"_id": 0})
        if not tl:
            return []
        trips = await db.trips.find({"assigned_trek_leader_ids": tl["id"]}, {"_id": 0, "parent_password_hash": 0}).to_list(100)
        return trips
    return []

# ---------- TREK LEADER ROUTES ----------
@api.get("/admin/trek-leaders")
async def list_trek_leaders(admin: dict = Depends(require_roles("admin"))):
    leaders = await db.trek_leaders.find({}, {"_id": 0}).to_list(500)
    return leaders

@api.post("/admin/trek-leaders")
async def create_trek_leader(req: TrekLeaderCreate, admin: dict = Depends(require_roles("admin"))):
    email = req.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(400, "Email already exists")
    await check_contact_number_unique(req.contact_number)
    uid = new_id()
    await db.users.insert_one({
        "id": uid, "email": email,
        "password_hash": hash_password(req.password),
        "full_name": req.full_name, "role": "trek_leader",
        "contact_number": req.contact_number,
        "created_at": now_iso(),
    })
    tl_id = new_id()
    doc = {
        "id": tl_id, "user_id": uid, "full_name": req.full_name,
        "contact_number": req.contact_number, "email": email,
        "years_experience": req.years_experience,
        "treks_completed": req.treks_completed,
        "certifications": req.certifications, "bio": req.bio,
        "emergency_contact": req.emergency_contact,
        "profile_photo": req.profile_photo,
        "instagram": req.instagram,
        "created_at": now_iso(),
    }
    await db.trek_leaders.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api.patch("/admin/trek-leaders/{tl_id}")
async def update_trek_leader(tl_id: str, req: TrekLeaderUpdate,
                              admin: dict = Depends(require_roles("admin"))):
    tl = await db.trek_leaders.find_one({"id": tl_id})
    if not tl:
        raise HTTPException(404, "Trek leader not found")
    if req.contact_number:
        await check_contact_number_unique(req.contact_number, exclude_user_id=tl.get("user_id"))
    update = {k: v for k, v in req.model_dump(exclude_unset=True).items() if v is not None}
    if not update:
        raise HTTPException(400, "No changes")
    result = await db.trek_leaders.update_one({"id": tl_id}, {"$set": update})
    if "full_name" in update or "contact_number" in update:
        user_update = {}
        if "full_name" in update:
            user_update["full_name"] = update["full_name"]
        if "contact_number" in update:
            user_update["contact_number"] = update["contact_number"]
        if tl.get("user_id"):
            await db.users.update_one({"id": tl["user_id"]}, {"$set": user_update})
    return await db.trek_leaders.find_one({"id": tl_id}, {"_id": 0})

@api.delete("/admin/trek-leaders/{tl_id}")
async def delete_trek_leader(tl_id: str, admin: dict = Depends(require_roles("admin"))):
    tl = await db.trek_leaders.find_one({"id": tl_id})
    if not tl:
        raise HTTPException(404, "Trek leader not found")
    await db.trek_leaders.delete_one({"id": tl_id})
    if tl.get("user_id"):
        await db.users.delete_one({"id": tl["user_id"]})
    await db.trips.update_many({}, {"$pull": {"assigned_trek_leader_ids": tl_id}})
    return {"ok": True}

@api.get("/me/trek-leader-profile")
async def my_tl_profile(user: dict = Depends(get_current_user)):
    if user["role"] != "trek_leader":
        raise HTTPException(403, "Not a trek leader")
    return await db.trek_leaders.find_one({"user_id": user["id"]}, {"_id": 0})

# ---------- TRIP DETAILS FOR PARENTS / TREK LEADERS / STUDENTS ----------
async def _fetch_trip_view(trip_id: str) -> dict:
    trip = await db.trips.find_one({"id": trip_id}, {"_id": 0, "parent_password_hash": 0})
    if not trip:
        raise HTTPException(404, "Trip not found")
    student_ids = trip.get("assigned_student_ids", [])
    tl_ids = trip.get("assigned_trek_leader_ids", [])
    students = await db.students.find({"id": {"$in": student_ids}}, {"_id": 0}).to_list(200)
    trek_leaders = await db.trek_leaders.find({"id": {"$in": tl_ids}}, {"_id": 0}).to_list(20)
    itinerary = await db.itinerary.find({"trip_id": trip_id}, {"_id": 0}).sort([("day", 1), ("scheduled_time", 1)]).to_list(500)
    return {"trip": trip, "students": students, "trek_leaders": trek_leaders, "itinerary": itinerary}

@api.get("/parent/dashboard")
async def parent_dashboard(parent: dict = Depends(get_current_parent)):
    view = await _fetch_trip_view(parent["trip_id"])
    return view

@api.get("/parent/attendance")
async def parent_attendance(parent: dict = Depends(get_current_parent)):
    records = await db.attendance.find({"trip_id": parent["trip_id"]}, {"_id": 0}).sort("date", -1).to_list(500)
    return records

@api.get("/parent/location")
async def parent_location(parent: dict = Depends(get_current_parent)):
    latest = await db.locations.find({"trip_id": parent["trip_id"]}, {"_id": 0}).sort("timestamp", -1).limit(60).to_list(60)
    return latest

@api.get("/parent/announcements")
async def parent_announcements(parent: dict = Depends(get_current_parent)):
    ann = await db.announcements.find({"trip_id": parent["trip_id"]}, {"_id": 0}).sort("created_at", -1).to_list(50)
    return ann

# Trek leader / admin trip view
@api.get("/trips/{trip_id}/full")
async def trip_full(trip_id: str, user: dict = Depends(get_current_user)):
    # Access rule: admin, trek_leader assigned to trip, or student enrolled
    view = await _fetch_trip_view(trip_id)
    trip = view["trip"]
    if user["role"] == "admin":
        pass
    elif user["role"] == "trek_leader":
        tl = await db.trek_leaders.find_one({"user_id": user["id"]})
        if not tl or tl["id"] not in trip.get("assigned_trek_leader_ids", []):
            raise HTTPException(403, "Not assigned")
    elif user["role"] == "student":
        st = await db.students.find_one({"user_id": user["id"]})
        if not st or st["id"] not in trip.get("assigned_student_ids", []):
            raise HTTPException(403, "Not enrolled")
    return view

# ---------- ITINERARY ROUTES ----------
@api.post("/admin/trips/{trip_id}/itinerary")
async def create_itinerary_item(trip_id: str, req: ItineraryItemCreate,
                                 admin: dict = Depends(require_roles("admin"))):
    doc = {
        "id": new_id(), "trip_id": trip_id, "day": req.day, "title": req.title,
        "description": req.description, "scheduled_time": req.scheduled_time,
        "status": "pending", "notes": "", "photos": [],
        "completed_by": None, "completed_at": None,
        "created_at": now_iso(),
    }
    await db.itinerary.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api.patch("/itinerary/{item_id}")
async def update_itinerary(item_id: str, req: ItineraryUpdate,
                            user: dict = Depends(require_roles("admin", "trek_leader"))):
    item = await db.itinerary.find_one({"id": item_id})
    if not item:
        raise HTTPException(404, "Itinerary item not found")
    if user["role"] == "trek_leader":
        tl = await db.trek_leaders.find_one({"user_id": user["id"]})
        trip = await db.trips.find_one({"id": item["trip_id"]})
        if not tl or tl["id"] not in trip.get("assigned_trek_leader_ids", []):
            raise HTTPException(403, "Not assigned")
    update = {}
    if req.status:
        update["status"] = req.status
        if req.status == "completed":
            update["completed_by"] = user["full_name"]
            update["completed_at"] = now_iso()
    if req.notes is not None:
        update["notes"] = req.notes
    if req.photos is not None:
        update["photos"] = req.photos
    await db.itinerary.update_one({"id": item_id}, {"$set": update})
    return await db.itinerary.find_one({"id": item_id}, {"_id": 0})

@api.delete("/admin/itinerary/{item_id}")
async def delete_itinerary(item_id: str, admin: dict = Depends(require_roles("admin"))):
    await db.itinerary.delete_one({"id": item_id})
    return {"ok": True}

# ---------- ATTENDANCE ----------
@api.post("/attendance/mark")
async def mark_attendance(req: AttendanceMark,
                          user: dict = Depends(require_roles("admin", "trek_leader"))):
    key = {"trip_id": req.trip_id, "date": req.date, "slot": req.slot}
    doc = {**key,
           "records": req.records,
           "marked_by": user["full_name"],
           "marked_at": now_iso()}
    await db.attendance.update_one(key, {"$set": doc}, upsert=True)
    await db.announcements.insert_one({
        "id": new_id(), "trip_id": req.trip_id,
        "title": f"Attendance submitted ({req.slot})",
        "message": f"{req.slot.title()} attendance recorded on {req.date} by {user['full_name']}",
        "created_at": now_iso(),
    })
    return {"ok": True}

@api.get("/attendance/{trip_id}")
async def get_attendance(trip_id: str, user: dict = Depends(get_current_user)):
    records = await db.attendance.find({"trip_id": trip_id}, {"_id": 0}).sort("date", -1).to_list(500)
    return records

# ---------- LOCATION TRACKING ----------
@api.post("/location/update")
async def location_update(req: LocationUpdate, user: dict = Depends(require_roles("trek_leader", "admin"))):
    doc = {
        "id": new_id(), "trip_id": req.trip_id,
        "lat": req.lat, "lng": req.lng,
        "altitude": req.altitude, "next_destination": req.next_destination,
        "updated_by": user["full_name"],
        "timestamp": now_iso(),
    }
    await db.locations.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api.get("/location/{trip_id}")
async def get_locations(trip_id: str, user: dict = Depends(get_current_user)):
    locs = await db.locations.find({"trip_id": trip_id}, {"_id": 0}).sort("timestamp", -1).limit(100).to_list(100)
    return locs

# ---------- ANNOUNCEMENTS / EMERGENCY ----------
@api.post("/admin/announcements")
async def create_announcement(req: AnnouncementCreate, admin: dict = Depends(require_roles("admin", "trek_leader"))):
    doc = {"id": new_id(), "trip_id": req.trip_id, "title": req.title,
           "message": req.message, "created_at": now_iso()}
    await db.announcements.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api.get("/announcements/{trip_id}")
async def get_announcements(trip_id: str, user: dict = Depends(get_current_user)):
    ann = await db.announcements.find({"trip_id": trip_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return ann

@api.post("/emergency/alert")
async def emergency_alert(req: EmergencyAlertCreate, user: dict = Depends(require_roles("trek_leader", "admin"))):
    doc = {"id": new_id(), "trip_id": req.trip_id, "message": req.message,
           "severity": req.severity, "raised_by": user["full_name"],
           "status": "open", "created_at": now_iso()}
    await db.emergency_alerts.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api.get("/admin/emergency-alerts")
async def list_emergency(admin: dict = Depends(require_roles("admin"))):
    alerts = await db.emergency_alerts.find({}, {"_id": 0}).sort("created_at", -1).to_list(200)
    # Enrich with trip name
    trip_ids = list({a["trip_id"] for a in alerts if a.get("trip_id")})
    trips = await db.trips.find({"id": {"$in": trip_ids}}, {"_id": 0, "id": 1, "name": 1, "destination": 1, "trip_code": 1}).to_list(500)
    trip_map = {t["id"]: t for t in trips}
    for a in alerts:
        t = trip_map.get(a.get("trip_id"))
        a["trip_name"] = t["name"] if t else "Unknown trip"
        a["trip_destination"] = t["destination"] if t else ""
        a["trip_code"] = t["trip_code"] if t else ""
    return alerts

@api.patch("/admin/emergency-alerts/{alert_id}")
async def acknowledge_alert(alert_id: str, body: dict, admin: dict = Depends(require_roles("admin"))):
    status = body.get("status")
    if status not in ("open", "acknowledged", "resolved"):
        raise HTTPException(400, "Invalid status")
    result = await db.emergency_alerts.update_one({"id": alert_id}, {"$set": {"status": status, "updated_at": now_iso()}})
    if result.matched_count == 0:
        raise HTTPException(404, "Alert not found")
    return {"ok": True}

# ---------- ADMIN DASHBOARD STATS ----------
@api.get("/admin/stats")
async def admin_stats(admin: dict = Depends(require_roles("admin"))):
    return {
        "total_trips": await db.trips.count_documents({}),
        "upcoming_trips": await db.trips.count_documents({"status": "upcoming"}),
        "ongoing_trips": await db.trips.count_documents({"status": "ongoing"}),
        "completed_trips": await db.trips.count_documents({"status": "completed"}),
        "total_students": await db.students.count_documents({}),
        "total_trek_leaders": await db.trek_leaders.count_documents({}),
        "total_bookings": await db.payment_transactions.count_documents({}),
        "pending_contacts": await db.payment_transactions.count_documents({"contact_status": {"$ne": "contacted"}}),
        "open_alerts": await db.emergency_alerts.count_documents({"status": "open"}),
    }

# ---------- ENROLLMENT NOTIFICATIONS & FOLLOW-UPS ----------
@api.get("/admin/enrollments")
async def list_enrollments(admin: dict = Depends(require_roles("admin"))):
    txs = await db.payment_transactions.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    
    # Batch load associated records
    user_ids = list({t["user_id"] for t in txs if t.get("user_id")})
    student_ids = list({t.get("student_id") for t in txs if t.get("student_id")})
    trip_ids = list({t["trip_id"] for t in txs if t.get("trip_id")})
    
    users = await db.users.find({"id": {"$in": user_ids}}, {"_id": 0}).to_list(500)
    students = await db.students.find({"$or": [{"user_id": {"$in": user_ids}}, {"id": {"$in": student_ids}}]}, {"_id": 0}).to_list(500)
    trips = await db.trips.find({"id": {"$in": trip_ids}}, {"_id": 0, "id": 1, "name": 1, "destination": 1, "trip_code": 1, "price": 1}).to_list(500)
    
    user_map = {u["id"]: u for u in users}
    student_map_by_user = {s.get("user_id"): s for s in students if s.get("user_id")}
    student_map_by_id = {s["id"]: s for s in students}
    trip_map = {t["id"]: t for t in trips}
    
    enrollments = []
    for tx in txs:
        u = user_map.get(tx.get("user_id"))
        s = student_map_by_user.get(tx.get("user_id")) or student_map_by_id.get(tx.get("student_id"))
        t = trip_map.get(tx.get("trip_id"))
        
        student_name = (s.get("full_name") if s else None) or (u.get("full_name") if u else None) or "Student"
        student_email = u.get("email") if u else (s.get("email") if s else "")
        student_contact = (s.get("contact_number") if s else None) or (u.get("contact_number") if u else None) or ""
        
        enrollments.append({
            "id": tx.get("session_id") or tx.get("id"),
            "session_id": tx.get("session_id") or tx.get("id"),
            "user_id": tx.get("user_id"),
            "trip_id": tx.get("trip_id"),
            "student_name": student_name,
            "student_email": student_email,
            "student_contact": student_contact,
            "parent_contact": s.get("parent_contact_number") if s else "",
            "trip_name": t["name"] if t else "Trek Expedition",
            "trip_destination": t["destination"] if t else "",
            "trip_code": t["trip_code"] if t else "",
            "amount": tx.get("amount", t.get("price", 0) if t else 0),
            "sharing_type": tx.get("sharing_type", "single"),
            "contact_status": tx.get("contact_status", "pending"),
            "created_at": tx.get("created_at", now_iso()),
            "updated_at": tx.get("updated_at", now_iso()),
        })
        
    return enrollments

@api.patch("/admin/enrollments/{enrollment_id}/contact-status")
async def update_contact_status(enrollment_id: str, body: dict, admin: dict = Depends(require_roles("admin"))):
    status = body.get("contact_status")
    if status not in ("pending", "contacted"):
        raise HTTPException(400, "Status must be 'pending' or 'contacted'")
        
    res = await db.payment_transactions.update_one(
        {"$or": [{"session_id": enrollment_id}, {"id": enrollment_id}]},
        {"$set": {"contact_status": status, "updated_at": now_iso()}}
    )
    if res.matched_count == 0:
        raise HTTPException(404, "Enrollment record not found")
        
    return {"ok": True, "contact_status": status}

# ---------- PAYMENTS / ENROLLMENT ----------
def _get_stripe_checkout(request: Request) -> StripeCheckout:
    host_url = str(request.base_url).rstrip("/")
    webhook_url = f"{host_url}/api/webhook/stripe"
    return StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)

def is_student_profile_complete(student: Optional[dict]) -> tuple[bool, str]:
    if not student:
        return False, "Student profile record not found."
    required_fields = {
        "full_name": "Full name",
        "age": "Age",
        "gender": "Gender",
        "blood_group": "Blood group",
        "contact_number": "Contact number",
        "parent_contact_number": "Parent contact number",
        "emergency_contact": "Emergency contact number",
    }
    missing = []
    for key, label in required_fields.items():
        val = student.get(key)
        if val is None or str(val).strip() == "" or (key == "age" and (not isinstance(val, (int, float)) or val <= 0)):
            missing.append(label)
    if missing:
        return False, f"Profile incomplete. Mandatory fields missing: {', '.join(missing)}"
    return True, ""

@api.post("/payments/checkout")
async def create_checkout(req: CheckoutStart, request: Request,
                          user: dict = Depends(get_current_user)):
    if user["role"] != "student":
        raise HTTPException(403, "Only students can book trips")
    trip = await db.trips.find_one({"id": req.trip_id})
    if not trip:
        raise HTTPException(404, "Trip not found")

    # Mandatory profile completion check
    student = await db.students.find_one({"user_id": user["id"]})
    complete, err_msg = is_student_profile_complete(student)
    if not complete:
        raise HTTPException(400, err_msg)
    
    # Compute amount
    amount = float(trip["price"])
    sharing = trip.get("sharing") or {}
    if req.sharing_type != "single" and sharing.get(req.sharing_type):
        amount = float(sharing[req.sharing_type])
        
    # Directly enroll student
    if student:
        await db.students.update_one({"user_id": user["id"]},
            {"$addToSet": {"trip_ids": req.trip_id}})
        await db.trips.update_one({"id": req.trip_id},
            {"$addToSet": {"assigned_student_ids": student["id"]}})
            
    tx_id = f"tx_{new_id()}"
    await db.payment_transactions.insert_one({
        "id": tx_id,
        "session_id": tx_id,
        "user_id": user["id"], "trip_id": req.trip_id,
        "amount": amount, "currency": "inr",
        "sharing_type": req.sharing_type,
        "status": "completed", "payment_status": "enrolled",
        "contact_status": "pending",
        "created_at": now_iso(), "updated_at": now_iso(),
    })
    
    return {
        "ok": True,
        "enrolled": True,
        "session_id": tx_id,
        "message": "You will be contacted shortly",
        "whatsapp_number": "9149151900",
        "whatsapp_link": "https://wa.me/919149151900"
    }

async def _process_paid_session(session_id: str):
    """Idempotent enrollment on paid session."""
    record = await db.payment_transactions.find_one({"session_id": session_id})
    if not record or record.get("payment_status") == "paid":
        return
    await db.payment_transactions.update_one(
        {"session_id": session_id, "payment_status": {"$ne": "paid"}},
        {"$set": {"status": "completed", "payment_status": "paid", "updated_at": now_iso()}}
    )
    # Enroll student in trip
    user_id = record["user_id"]
    trip_id = record["trip_id"]
    student = await db.students.find_one({"user_id": user_id})
    if student:
        await db.students.update_one({"user_id": user_id},
            {"$addToSet": {"trip_ids": trip_id}})
        await db.trips.update_one({"id": trip_id},
            {"$addToSet": {"assigned_student_ids": student["id"]}})

@api.get("/payments/status/{session_id}")
async def payment_status(session_id: str, request: Request):
    record = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
    if not record:
        raise HTTPException(404, "Transaction not found")
    if record.get("payment_status") != "paid":
        try:
            checkout = _get_stripe_checkout(request)
            status = await checkout.get_checkout_status(session_id)
            if status.payment_status == "paid" or status.status == "complete":
                await _process_paid_session(session_id)
                record = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
        except Exception as e:
            logger.warning(f"Stripe status check failed: {e}")
    return {"session_id": record["session_id"],
            "status": record["status"],
            "payment_status": record["payment_status"],
            "trip_id": record.get("trip_id"),
            "amount": record.get("amount")}

@api.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    body = await request.body()
    sig = request.headers.get("Stripe-Signature", "")
    try:
        checkout = _get_stripe_checkout(request)
        result = await checkout.handle_webhook(body, sig)
        if result.payment_status == "paid":
            await _process_paid_session(result.session_id)
    except Exception as e:
        logger.exception(f"Webhook error: {e}")
        raise HTTPException(400, "Webhook processing failed")
    return {"ok": True}

# ---------- STUDENT SELF-PHOTO UPLOAD ----------
@api.post("/photos/upload")
async def upload_photo(body: dict, user: dict = Depends(get_current_user)):
    trip_id = body.get("trip_id")
    image = body.get("image")  # base64
    caption = body.get("caption", "")
    if not trip_id or not image:
        raise HTTPException(400, "trip_id and image required")
    doc = {"id": new_id(), "trip_id": trip_id,
           "uploaded_by": user["full_name"], "user_id": user["id"],
           "image": image, "caption": caption, "created_at": now_iso()}
    await db.photos.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api.get("/photos/{trip_id}")
async def get_photos(trip_id: str, user: dict = Depends(get_current_user)):
    return await db.photos.find({"trip_id": trip_id}, {"_id": 0}).sort("created_at", -1).to_list(200)

# ---------- ROOT ----------
@api.get("/")
async def root():
    return {"service": "GhumiGhumi API", "status": "ok"}

# ---------- STARTUP INDEX INITIALIZATION ----------
@app.on_event("startup")
async def startup_event():
    try:
        await db.users.create_index("email")
        await db.users.create_index("id", unique=True)
        await db.trips.create_index("id", unique=True)
        await db.trips.create_index("trip_code")
        await db.trips.create_index([("start_date", 1), ("status", 1)])
        await db.payments.create_index([("user_id", 1), ("trip_id", 1)])
        await db.itinerary.create_index([("trip_id", 1), ("day", 1)])
        await db.announcements.create_index([("trip_id", 1), ("created_at", -1)])
        await db.photos.create_index([("trip_id", 1), ("created_at", -1)])
        await db.student_profiles.create_index("user_id")
        logger.info("Database indexes successfully initialized.")
    except Exception as e:
        logger.warning(f"Index initialization note: {e}")

app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
