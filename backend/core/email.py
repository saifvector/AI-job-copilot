"""
Outbound SMTP email delivery service for account verification and password reset.
Never fakes email verification: when SMTP is unconfigured, returns explicit
`delivery_status="smtp_not_configured"` without leaking raw tokens in production logs.
"""
import asyncio
import smtplib
import ssl
from dataclasses import dataclass
from email.message import EmailMessage
from core.config import settings
from core.logging import get_logger

logger = get_logger("core.email")


@dataclass
class EmailDeliveryResult:
    sent: bool
    status: str  # "sent" | "smtp_not_configured" | "failed"
    detail: str


def _send_smtp_sync(message: EmailMessage) -> None:
    if settings.SMTP_USE_SSL:
        context = ssl.create_default_context()
        with smtplib.SMTP_SSL(settings.SMTP_HOST, settings.SMTP_PORT, context=context, timeout=15) as server:
            if settings.SMTP_USER and settings.SMTP_PASSWORD:
                server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.send_message(message)
    else:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as server:
            server.ehlo()
            if settings.SMTP_USE_TLS:
                context = ssl.create_default_context()
                server.starttls(context=context)
                server.ehlo()
            if settings.SMTP_USER and settings.SMTP_PASSWORD:
                server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.send_message(message)


async def send_email(to_email: str, subject: str, text_body: str, html_body: str | None = None) -> EmailDeliveryResult:
    if not settings.smtp_configured:
        logger.warning(
            "Outbound email skipped because SMTP is not configured (set SMTP_HOST and EMAIL_FROM).",
            extra={"subject": subject},
        )
        return EmailDeliveryResult(
            sent=False,
            status="smtp_not_configured",
            detail="SMTP email delivery is not configured on this server.",
        )

    msg = EmailMessage()
    msg["From"] = settings.EMAIL_FROM
    msg["To"] = to_email
    msg["Subject"] = subject
    msg.set_content(text_body)
    if html_body:
        msg.add_alternative(html_body, subtype="html")

    try:
        await asyncio.to_thread(_send_smtp_sync, msg)
        logger.info("Transactional email dispatched successfully.", extra={"subject": subject})
        return EmailDeliveryResult(sent=True, status="sent", detail="Email sent.")
    except Exception as exc:
        logger.error("Failed to dispatch transactional email.", extra={"subject": subject, "error_type": type(exc).__name__})
        return EmailDeliveryResult(sent=False, status="failed", detail="Email delivery failed.")


async def send_verification_email(to_email: str, user_name: str, raw_token: str) -> EmailDeliveryResult:
    verify_url = f"{settings.FRONTEND_URL.rstrip('/')}/verify-email?token={raw_token}"
    subject = "Verify your Meridian account email"
    text_body = (
        f"Hello {user_name},\n\n"
        f"Please verify your email address by opening this link (valid for {settings.EMAIL_VERIFICATION_EXPIRE_HOURS} hours):\n"
        f"{verify_url}\n\n"
        f"If you did not create this account, you can safely ignore this message.\n"
    )
    html_body = (
        f"<p>Hello {user_name},</p>"
        f"<p>Please verify your email address by clicking the link below "
        f"(valid for {settings.EMAIL_VERIFICATION_EXPIRE_HOURS} hours):</p>"
        f'<p><a href="{verify_url}">Verify Email Address</a></p>'
        f"<p>If you did not create this account, you can safely ignore this message.</p>"
    )
    return await send_email(to_email, subject, text_body, html_body)


async def send_password_reset_email(to_email: str, user_name: str, raw_token: str) -> EmailDeliveryResult:
    reset_url = f"{settings.FRONTEND_URL.rstrip('/')}/reset-password?token={raw_token}"
    subject = "Reset your Meridian account password"
    text_body = (
        f"Hello {user_name},\n\n"
        f"A password reset was requested for your account. Open this single-use link "
        f"(valid for {settings.PASSWORD_RESET_EXPIRE_MINUTES} minutes):\n"
        f"{reset_url}\n\n"
        f"If you did not request a password reset, you can safely ignore this message.\n"
    )
    html_body = (
        f"<p>Hello {user_name},</p>"
        f"<p>A password reset was requested for your account. This single-use link expires in "
        f"{settings.PASSWORD_RESET_EXPIRE_MINUTES} minutes:</p>"
        f'<p><a href="{reset_url}">Reset Password</a></p>'
        f"<p>If you did not request a password reset, you can safely ignore this message.</p>"
    )
    return await send_email(to_email, subject, text_body, html_body)
