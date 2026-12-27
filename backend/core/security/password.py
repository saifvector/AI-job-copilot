"""
Password hashing (Argon2id) and password policy enforcement.
Uses argon2-cffi with OWASP-recommended parameters.
"""
import re
from typing import Optional
from argon2 import PasswordHasher, Type
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError
from core.exceptions import ValidationException

# OWASP recommended Argon2id parameters (64 MiB memory, 2 iterations, 2 threads)
_hasher = PasswordHasher(
    time_cost=2,
    memory_cost=65536,
    parallelism=2,
    hash_len=32,
    salt_len=16,
    type=Type.ID,
)

# Dummy hash precomputed at import time for constant-time login mitigation
# when an email does not exist in the database.
_DUMMY_HASH = _hasher.hash("dummy-timing-equalization-password-!A1")

COMMON_WEAK_PASSWORDS = {
    "password", "password1", "password123", "12345678", "123456789",
    "1234567890", "qwerty123", "admin123", "letmein123", "welcome123",
    "changeme", "iloveyou", "abc123456",
}


def validate_password_strength(password: str, email: Optional[str] = None) -> None:
    """
    Enforces strong password requirements.
    Raises ValidationException with a clear, actionable message if violated.
    """
    if not password or len(password) < 10:
        raise ValidationException("Password must be at least 10 characters long.")
    if len(password) > 128:
        raise ValidationException("Password must not exceed 128 characters.")
    if password.strip() != password:
        raise ValidationException("Password must not start or end with whitespace.")
    if not re.search(r"[a-z]", password):
        raise ValidationException("Password must include at least one lowercase letter.")
    if not re.search(r"[A-Z]", password):
        raise ValidationException("Password must include at least one uppercase letter.")
    if not re.search(r"\d", password):
        raise ValidationException("Password must include at least one number.")
    if not re.search(r"[^A-Za-z0-9]", password):
        raise ValidationException("Password must include at least one special character.")
    if password.lower() in COMMON_WEAK_PASSWORDS:
        raise ValidationException("This password is too common. Please choose a stronger password.")
    if email:
        local_part = email.split("@")[0].strip().lower()
        if len(local_part) >= 4 and local_part in password.lower():
            raise ValidationException("Password must not contain your email address.")


def hash_password(password: str) -> str:
    """Hashes a plaintext password with Argon2id."""
    return _hasher.hash(password)


def verify_password(password: str, password_hash: Optional[str]) -> bool:
    """
    Verifies a plaintext password against an Argon2id hash.
    Performs constant-time dummy verification when hash is missing.
    """
    target_hash = password_hash if password_hash else _DUMMY_HASH
    try:
        verified = _hasher.verify(target_hash, password)
        return bool(password_hash) and verified
    except (VerifyMismatchError, VerificationError, InvalidHashError):
        return False


def needs_rehash(password_hash: str) -> bool:
    """Returns True if stored hash parameters should be upgraded."""
    try:
        return _hasher.check_needs_rehash(password_hash)
    except InvalidHashError:
        return True
