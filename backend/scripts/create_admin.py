"""
scripts/create_admin.py
One-off script to create the demo officer account.
Run: python scripts/create_admin.py

Credentials are read from environment variables (SEED_OFFICER_ID /
SEED_OFFICER_PASSWORD in .env), never hardcoded in application logic.
"""
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from config import config
from models import user as user_model


def main():
    officer_id = config.SEED_OFFICER_ID
    password = config.SEED_OFFICER_PASSWORD
    if not password:
        print("SEED_OFFICER_PASSWORD is not set in your environment/.env file. Aborting.")
        sys.exit(1)

    existing = user_model.find_by_officer_id(officer_id)
    if existing:
        print(f"User '{officer_id}' already exists. Nothing to do.")
        return

    user_model.create_user(
        officer_id=officer_id,
        name="Demo Officer",
        email="demo.officer@pramaan.local",
        password=password,
        role="admin",
    )
    print(f"Created demo officer '{officer_id}'. Use the password from your .env to log in.")


if __name__ == "__main__":
    main()
