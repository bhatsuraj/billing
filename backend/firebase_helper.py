"""Firebase Admin SDK initialization + ID-token verification helpers.

Loaded once on FastAPI startup. The service-account JSON path is hard-coded
to /app/backend/secrets/firebase-admin.json (which is git-ignored).
"""
from pathlib import Path
from typing import Optional

import firebase_admin
from firebase_admin import credentials, auth as firebase_auth

_SECRET_PATH = Path(__file__).parent / "secrets" / "firebase-admin.json"


def init_firebase() -> firebase_admin.App:
    """Idempotent Firebase Admin initialization. Safe to call multiple times."""
    if firebase_admin._apps:
        return firebase_admin.get_app()
    if not _SECRET_PATH.exists():
        raise RuntimeError(
            f"Firebase service account file not found at {_SECRET_PATH}. "
            "Drop the JSON there before starting the server."
        )
    cred = credentials.Certificate(str(_SECRET_PATH))
    return firebase_admin.initialize_app(cred)


def verify_id_token(token: str) -> dict:
    """Verify a Firebase ID token. Raises on invalid/expired token.

    Returns the decoded token (contains uid, email, phone_number, etc.).
    """
    return firebase_auth.verify_id_token(token, check_revoked=False)


def get_firebase_user(uid: str) -> Optional[dict]:
    try:
        user = firebase_auth.get_user(uid)
        return {
            "uid": user.uid,
            "email": user.email,
            "phone_number": user.phone_number,
            "display_name": user.display_name,
        }
    except firebase_auth.UserNotFoundError:
        return None
