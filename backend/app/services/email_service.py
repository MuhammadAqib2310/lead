"""
Email Service
"""
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from typing import Optional
from app.core.config import settings


def send_email(to_email: str, subject: str, html_body: str, text_body: Optional[str] = None):
    """Send an email via SMTP."""
    if not settings.SMTP_USER or not settings.SMTP_PASSWORD:
        print(f"[EMAIL SKIPPED] To: {to_email} | Subject: {subject}")
        return

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = f"{settings.EMAILS_FROM_NAME} <{settings.EMAILS_FROM_EMAIL}>"
    msg["To"] = to_email

    if text_body:
        msg.attach(MIMEText(text_body, "plain"))
    msg.attach(MIMEText(html_body, "html"))

    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT) as server:
            if settings.SMTP_TLS:
                server.starttls()
            server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.sendmail(settings.EMAILS_FROM_EMAIL, to_email, msg.as_string())
    except Exception as e:
        print(f"[EMAIL ERROR] {e}")


def send_verification_email(to_email: str, token: str, full_name: str = ""):
    subject = "Verify your LeadGen account"
    verify_url = f"{settings.FRONTEND_URL}/verify-email?token={token}"
    html = f"""
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
      <h2 style="color:#3B82F6;">Welcome to LeadGen SaaS{', ' + full_name if full_name else ''}!</h2>
      <p>Please verify your email address to get started.</p>
      <a href="{verify_url}" style="background:#3B82F6;color:white;padding:12px 24px;
         border-radius:6px;text-decoration:none;display:inline-block;margin:16px 0;">
        Verify Email
      </a>
      <p style="color:#6B7280;font-size:12px;">Link expires in 24 hours. If you did not sign up, ignore this email.</p>
    </div>
    """
    send_email(to_email, subject, html)


def send_password_reset_email(to_email: str, token: str):
    subject = "Reset your LeadGen password"
    reset_url = f"{settings.FRONTEND_URL}/reset-password?token={token}"
    html = f"""
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
      <h2 style="color:#3B82F6;">Password Reset Request</h2>
      <p>Click the button below to reset your password. This link expires in 1 hour.</p>
      <a href="{reset_url}" style="background:#EF4444;color:white;padding:12px 24px;
         border-radius:6px;text-decoration:none;display:inline-block;margin:16px 0;">
        Reset Password
      </a>
      <p style="color:#6B7280;font-size:12px;">If you did not request this, please ignore this email.</p>
    </div>
    """
    send_email(to_email, subject, html)
