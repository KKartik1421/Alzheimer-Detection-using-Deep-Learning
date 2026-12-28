"""Set a new password for an account whose password AND recovery code are lost.

Only for whoever runs the app: it needs access to this folder.
The app may keep running. From the project folder:

    Windows:      .venv\\Scripts\\python.exe reset_password.py
    macOS/Linux:  .venv/bin/python reset_password.py
"""
import getpass
import os
import sqlite3
import sys

from werkzeug.security import generate_password_hash

DB = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'instance', 'portal.db')


def main():
    if not os.path.exists(DB):
        sys.exit('No accounts yet: start the app once and sign up.')
    email = input('Email of the account: ').strip().lower()
    with sqlite3.connect(DB) as db:
        user = db.execute('SELECT id, name, role FROM users WHERE email = ?', (email,)).fetchone()
        if user is None:
            sys.exit('There is no account with this email. (Patients get a new access code from their doctor.)')
        print(f'Account: {user[1]} ({user[2]})')
        password = getpass.getpass('New password (at least 8 characters, not shown while typing): ')
        if len(password) < 8:
            sys.exit('Too short: nothing was changed.')
        if getpass.getpass('Type it again: ') != password:
            sys.exit('The two passwords are different: nothing was changed.')
        db.execute('UPDATE users SET password_hash = ? WHERE id = ?', (generate_password_hash(password), user[0]))
        db.execute("UPDATE login_sessions SET logout_at = strftime('%Y-%m-%dT%H:%M:%S', 'now', 'localtime'), "
                   "ended_by = 'password changed' WHERE account_type = 'user' AND account_id = ? AND logout_at IS NULL",
                   (user[0],))
    print('Done. Log in with the new password, then create a new recovery code under "Password & account".')


if __name__ == '__main__':
    main()
