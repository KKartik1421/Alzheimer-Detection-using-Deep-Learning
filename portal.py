"""
Doctor / patient / developer portal.

Three kinds of accounts share one local SQLite database (instance/portal.db):

  Doctor     signs up with a medical registration number, creates patient
             records, uploads EEG recordings for AI screening, writes the
             diagnosis and prescription, releases reports to patients, messages
             patients, shares de-identified recordings with developers (with the
             patient's consent) and sends improvement suggestions to developers.
  Patient    has no password account. The doctor gives them a Patient ID and an
             access code. They log in with: doctor's registration number +
             Patient ID + access code, then see only reports the doctor released
             and can message their doctor.
  Developer  signs up with the developer key (instance/developer_key.txt),
             answers doctors' suggestions and downloads shared, de-identified
             recordings.
  User       (role 'researcher') a student or researcher who is neither a
             doctor nor a patient. Signs up with email + password and uses the
             Launch Studio with their own recordings.

Every logged-in account (and a logged-in patient) can upload its own EEG
recordings to the Launch Studio: a raw clinical file (EDF, BDF, ...) is
converted to the model's 16-channel 200 Hz format, which can be downloaded as
a CSV. Only the converted signal is kept, never the original file.

Passwords and patient access codes are stored only as salted hashes.
This is a local demonstration system, not a certified medical records system.
"""
import io
import json
import math
import os
import re
import secrets
import sqlite3
import time
import uuid
from datetime import date, datetime
from functools import wraps

import numpy as np
from flask import Blueprint, g, jsonify, request, send_file, session
from werkzeug.security import check_password_hash, generate_password_hash

portal = Blueprint('portal', __name__)

_state = {}  # filled by init_portal(): db path, upload dir, converter and analysis callbacks

# No 0/O/1/I/L so codes are easy to read out and type
CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
MAX_UPLOAD_BYTES = 300 * 1024 * 1024  # a long clinical EDF can be a few hundred MB
MAX_ATTACHMENT_BYTES = 15 * 1024 * 1024
ATTACHMENT_KINDS = {'prescription': 'Handwritten prescription', 'eeg_report': 'EEG lab report', 'other': 'Other document'}
# Attachment types are checked by their first bytes, not just the name
ATTACHMENT_TYPES = {
    '.pdf': ('application/pdf', [b'%PDF']),
    '.png': ('image/png', [b'\x89PNG\r\n\x1a\n']),
    '.jpg': ('image/jpeg', [b'\xff\xd8\xff']),
    '.jpeg': ('image/jpeg', [b'\xff\xd8\xff']),
    '.webp': ('image/webp', [b'RIFF']),
}
MAX_MEDICINES = 30
SIGNAL_WINDOW_MAX_S = 30
MAX_ANALYSED_CLIPS = 120
SUGGESTION_CATEGORIES = ['Model accuracy', 'New feature', 'Bug report', 'Usability', 'Performance', 'Data & datasets', 'Other']
SUGGESTION_STATUSES = ['Open', 'In progress', 'Done', 'Declined']

SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    role TEXT NOT NULL CHECK (role IN ('doctor', 'developer', 'researcher')),
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    registration_no TEXT UNIQUE COLLATE NOCASE,
    specialization TEXT,
    hospital TEXT,
    created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS patients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_code TEXT NOT NULL UNIQUE,
    doctor_id INTEGER NOT NULL REFERENCES users(id),
    name TEXT NOT NULL,
    age INTEGER,
    sex TEXT,
    contact TEXT,
    access_code_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS evaluations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_id INTEGER NOT NULL REFERENCES patients(id),
    doctor_id INTEGER NOT NULL REFERENCES users(id),
    original_filename TEXT NOT NULL,
    stored_filename TEXT NOT NULL,
    created_at TEXT NOT NULL,
    total_clips INTEGER,
    evaluated_clips INTEGER,
    prob_ad REAL,
    prob_control REAL,
    votes_ad INTEGER,
    votes_control INTEGER,
    avg_tar REAL,
    pt_tar REAL,
    slowing_index REAL,
    dominant_frequency_hz REAL,
    diagnosis TEXT DEFAULT '',
    prescription TEXT DEFAULT '',
    private_notes TEXT DEFAULT '',
    released INTEGER NOT NULL DEFAULT 0,
    released_at TEXT,
    shared INTEGER NOT NULL DEFAULT 0,
    shared_at TEXT,
    share_note TEXT DEFAULT ''
);
CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_id INTEGER NOT NULL REFERENCES patients(id),
    doctor_id INTEGER NOT NULL REFERENCES users(id),
    sender TEXT NOT NULL CHECK (sender IN ('doctor', 'patient')),
    body TEXT NOT NULL,
    created_at TEXT NOT NULL,
    read_at TEXT
);
CREATE TABLE IF NOT EXISTS suggestions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    doctor_id INTEGER NOT NULL REFERENCES users(id),
    category TEXT NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    related_evaluation_id INTEGER REFERENCES evaluations(id),
    status TEXT NOT NULL DEFAULT 'Open',
    developer_reply TEXT DEFAULT '',
    replied_by INTEGER REFERENCES users(id),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    doctor_seen_reply INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS attachments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    evaluation_id INTEGER NOT NULL REFERENCES evaluations(id),
    kind TEXT NOT NULL,
    title TEXT DEFAULT '',
    original_filename TEXT NOT NULL,
    stored_filename TEXT NOT NULL,
    mime TEXT NOT NULL,
    size INTEGER NOT NULL,
    created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS studio_recordings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_role TEXT NOT NULL CHECK (owner_role IN ('user', 'patient')),
    owner_id INTEGER NOT NULL,
    original_filename TEXT NOT NULL,
    signal_filename TEXT NOT NULL,
    upload_mode TEXT NOT NULL,
    conversion TEXT DEFAULT '',
    analysis TEXT DEFAULT '',
    total_clips INTEGER,
    created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS login_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    account_type TEXT NOT NULL CHECK (account_type IN ('user', 'patient')),
    account_id INTEGER NOT NULL,
    login_at TEXT NOT NULL,
    last_seen_at TEXT NOT NULL,
    active_seconds INTEGER NOT NULL DEFAULT 0,
    logout_at TEXT,
    ended_by TEXT
);
CREATE INDEX IF NOT EXISTS idx_login_sessions_account ON login_sessions (account_type, account_id);
"""

# Columns added after the first release; added to older databases on start-up
EVALUATION_COLUMNS = {
    'signal_filename': 'TEXT',
    'conversion': "TEXT DEFAULT ''",
    'medicines': "TEXT DEFAULT '[]'",
    'follow_up': "TEXT DEFAULT ''",
    'rejected_clips': 'INTEGER DEFAULT 0',
}
PATIENT_COLUMNS = {
    'archived_at': 'TEXT',  # doctor moved the patient to the Archived list (doctor-side only)
    'removed_at': 'TEXT',   # doctor deleted the patient from their account; the patient keeps released reports
    'former_names': "TEXT DEFAULT '[]'",  # names before a correction, so they stay hidden from developers too
}
USER_COLUMNS = {
    'recovery_hash': 'TEXT',  # hash of the recovery code that resets a forgotten password
}


def _migrate_user_roles(conn):
    """Databases created before research users existed only allow the roles
    doctor and developer; rebuild the users table so 'researcher' is allowed."""
    row = conn.execute("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'users'").fetchone()
    if row is None or 'researcher' in row[0]:
        return
    conn.commit()
    conn.execute('PRAGMA foreign_keys = OFF')
    create = SCHEMA.split('CREATE TABLE IF NOT EXISTS users', 1)[1].split(';', 1)[0]
    conn.executescript(
        'BEGIN; CREATE TABLE users_new' + create + '; '
        'INSERT INTO users_new (id, role, name, email, password_hash, registration_no, specialization, hospital, created_at) '
        'SELECT id, role, name, email, password_hash, registration_no, specialization, hospital, created_at FROM users; '
        'DROP TABLE users; ALTER TABLE users_new RENAME TO users; COMMIT;')
    conn.execute('PRAGMA foreign_keys = ON')


def _ensure_schema(conn):
    conn.executescript(SCHEMA)
    _migrate_user_roles(conn)
    for table, columns in (('evaluations', EVALUATION_COLUMNS), ('patients', PATIENT_COLUMNS), ('users', USER_COLUMNS)):
        existing = {row[1] for row in conn.execute(f'PRAGMA table_info({table})')}
        for column, decl in columns.items():
            if column not in existing:
                conn.execute(f'ALTER TABLE {table} ADD COLUMN {column} {decl}')
    conn.commit()


# ---------------------------------------------------------------------------
# Setup
# ---------------------------------------------------------------------------

def init_portal(app, base_dir, eeg_import, analyze_eeg_array, describe_clip):
    """Register the portal on the Flask app. `eeg_import` is the clinical file
    converter module; `analyze_eeg_array` is app.py's own analysis, so results
    match the Studio; `describe_clip` gives the Studio's traces and biomarkers
    for one 1-second clip."""
    instance_dir = os.path.join(base_dir, 'instance')
    os.makedirs(os.path.join(instance_dir, 'uploads'), exist_ok=True)
    _state.update(
        db_path=os.path.join(instance_dir, 'portal.db'),
        upload_dir=os.path.join(instance_dir, 'uploads'),
        eeg_import=eeg_import,
        analyze_eeg_array=analyze_eeg_array,
        describe_clip=describe_clip,
    )

    app.secret_key = _read_or_create_secret(os.path.join(instance_dir, 'secret_key.txt'), lambda: secrets.token_hex(32))
    _state['developer_key'] = _read_or_create_secret(
        os.path.join(instance_dir, 'developer_key.txt'), lambda: 'DEV-' + _random_code(10))
    app.config.update(SESSION_COOKIE_HTTPONLY=True, SESSION_COOKIE_SAMESITE='Lax')

    with sqlite3.connect(_state['db_path']) as conn:
        _ensure_schema(conn)

    app.register_blueprint(portal)
    app.teardown_appcontext(_close_db)


def _read_or_create_secret(path, make):
    if os.path.exists(path):
        with open(path, 'r', encoding='utf-8') as f:
            value = f.read().strip()
        if value:
            return value
    value = make()
    with open(path, 'w', encoding='utf-8') as f:
        f.write(value)
    return value


def _random_code(length):
    return ''.join(secrets.choice(CODE_ALPHABET) for _ in range(length))


def get_db():
    if 'portal_db' not in g:
        missing = not os.path.exists(_state['db_path'])
        g.portal_db = sqlite3.connect(_state['db_path'])
        g.portal_db.row_factory = sqlite3.Row
        g.portal_db.execute('PRAGMA foreign_keys = ON')
        if missing:
            _ensure_schema(g.portal_db)  # portal.db was deleted while running
    return g.portal_db


def _close_db(exc):
    db = g.pop('portal_db', None)
    if db is not None:
        db.close()


def now():
    return datetime.now().isoformat(timespec='seconds')


def text(data, key, limit=2000):
    return str(data.get(key, '') or '').strip()[:limit]


def error(message, status=400):
    return jsonify({'success': False, 'error': message}), status


def json_body():
    """The request's JSON object; anything else counts as empty."""
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else {}


# Too many wrong passwords or access codes for one account pause that login.
# shortcut: kept in memory (a restart clears it), move to the database if the app runs in several processes
MAX_LOGIN_FAILURES = 8
LOGIN_PAUSE_S = 300
_login_failures = {}  # (visitor address, account) -> [failures, time of the last one]
_NO_ACCOUNT_HASH = generate_password_hash(secrets.token_hex(16))


def _login_paused(key):
    count, last = _login_failures.get(key, (0, 0))
    if time.time() - last > LOGIN_PAUSE_S:
        _login_failures.pop(key, None)
        return False
    return count >= MAX_LOGIN_FAILURES


def _login_failed(key):
    if len(_login_failures) > 5000:
        cutoff = time.time() - LOGIN_PAUSE_S
        for k in [k for k, v in _login_failures.items() if v[1] < cutoff]:
            _login_failures.pop(k, None)
    _login_failures[key] = [_login_failures.get(key, (0, 0))[0] + 1, time.time()]


# ---------------------------------------------------------------------------
# Session helpers and access control
# ---------------------------------------------------------------------------

def current_user():
    uid = session.get('user_id')
    if not uid:
        return None
    return get_db().execute('SELECT * FROM users WHERE id = ?', (uid,)).fetchone()


def current_patient():
    pid = session.get('patient_id')
    if not pid:
        return None
    return get_db().execute('SELECT * FROM patients WHERE id = ?', (pid,)).fetchone()


def require_role(role):
    def decorator(view):
        @wraps(view)
        def wrapped(*args, **kwargs):
            if role == 'patient':
                patient = current_patient()
                if patient is None:
                    return error('Please log in as a patient.', 401)
                g.patient = patient
            else:
                user = current_user()
                if user is None or user['role'] != role:
                    return error(f'Please log in as a {role}.', 401)
                g.user = user
            return view(*args, **kwargs)
        return wrapped
    return decorator


# ---------------------------------------------------------------------------
# Login activity (shown to developers): one row per login, with the time the
# account was last active and how long it was actually used. The pages send a
# heartbeat every minute while they are open and visible; a gap longer than
# ACTIVE_GAP_S counts as idle time, not usage.
# ---------------------------------------------------------------------------

ACTIVE_GAP_S = 150
TOUCH_EVERY_S = 30


def _ts(iso):
    return datetime.fromisoformat(iso).timestamp()


def _start_login_session(account_type, account_id):
    t = now()
    cur = get_db().execute('INSERT INTO login_sessions (account_type, account_id, login_at, last_seen_at) VALUES (?, ?, ?, ?)',
                           (account_type, account_id, t, t))
    get_db().commit()
    session['login_session_id'] = cur.lastrowid
    session['seen_ts'] = time.time()


def _touch_login_session(ended_by=None):
    """Record activity for this browser's login; with ended_by, also close it."""
    sid = session.get('login_session_id')
    if not sid:
        return
    if ended_by is None and time.time() - session.get('seen_ts', 0) < TOUCH_EVERY_S:
        return
    db = get_db()
    row = db.execute('SELECT last_seen_at, logout_at FROM login_sessions WHERE id = ?', (sid,)).fetchone()
    if row is None or row['logout_at']:
        session.pop('login_session_id', None)
        return
    t = now()
    gap = max(0, _ts(t) - _ts(row['last_seen_at']))
    used = int(gap) if gap <= ACTIVE_GAP_S else 0
    db.execute('UPDATE login_sessions SET last_seen_at = ?, active_seconds = active_seconds + ?, '
               'logout_at = COALESCE(?, logout_at), ended_by = COALESCE(?, ended_by) WHERE id = ?',
               (t, used, t if ended_by else None, ended_by, sid))
    db.commit()
    session['seen_ts'] = time.time()


@portal.before_app_request
def _record_activity():
    if request.endpoint == 'static' or request.path.startswith('/static/'):
        return
    if not (session.get('user_id') or session.get('patient_id')):
        return
    # The cookie alone is not enough: a login that was ended (log out, new access
    # code) stays ended, even if an old copy of the cookie is sent again.
    row = get_db().execute('SELECT logout_at FROM login_sessions WHERE id = ?',
                           (session.get('login_session_id'),)).fetchone()
    if row is None or row['logout_at']:
        session.clear()
        return
    _touch_login_session()


def _login(account_type, account_id):
    """Start a fresh browser session for this account (closing any earlier one)."""
    _touch_login_session('new login')
    session.clear()
    session['patient_id' if account_type == 'patient' else 'user_id'] = account_id
    _start_login_session(account_type, account_id)


def own_patient_or_404(patient_id):
    return get_db().execute(
        'SELECT * FROM patients WHERE id = ? AND doctor_id = ? AND removed_at IS NULL',
        (patient_id, g.user['id'])).fetchone()


def active_patient_or_error(patient_id):
    """(patient, None) for an active patient of this doctor, else (None, error response)."""
    patient = own_patient_or_404(patient_id)
    if patient is None:
        return None, error('Patient not found.', 404)
    if patient['archived_at']:
        return None, error('This patient is archived. Restore the patient to add new recordings.', 409)
    return patient, None


def own_evaluation_or_404(evaluation_id):
    return get_db().execute(
        'SELECT e.* FROM evaluations e JOIN patients p ON p.id = e.patient_id '
        'WHERE e.id = ? AND e.doctor_id = ? AND p.removed_at IS NULL', (evaluation_id, g.user['id'])).fetchone()


# ---------------------------------------------------------------------------
# Serializers
# ---------------------------------------------------------------------------

def doctor_public(user):
    return {
        'name': user['name'],
        'registration_no': user['registration_no'],
        'specialization': user['specialization'] or '',
        'hospital': user['hospital'] or '',
    }


def user_dict(user):
    d = {'id': user['id'], 'role': user['role'], 'name': user['name'], 'email': user['email']}
    if user['role'] == 'doctor':
        d.update(doctor_public(user))
    elif user['role'] == 'researcher':
        d['institution'] = user['hospital'] or ''
    return d


def patient_dict(p):
    return {
        'id': p['id'], 'patient_code': p['patient_code'], 'name': p['name'],
        'age': p['age'], 'sex': p['sex'] or '', 'contact': p['contact'] or '', 'created_at': p['created_at'],
        'archived_at': p['archived_at'],
    }


def _json_or(value, default):
    try:
        return json.loads(value) if value else default
    except (TypeError, ValueError):
        return default


def attachment_dict(a):
    return {'id': a['id'], 'kind': a['kind'], 'kind_label': ATTACHMENT_KINDS.get(a['kind'], 'Document'),
            'title': a['title'] or '', 'mime': a['mime'], 'size': a['size'], 'created_at': a['created_at'],
            'url': f'/api/attachments/{a["id"]}'}


def evaluation_dict(e, for_patient=False):
    conversion = _json_or(e['conversion'], {})
    attachments = get_db().execute('SELECT * FROM attachments WHERE evaluation_id = ? ORDER BY id', (e['id'],)).fetchall()
    d = {
        'id': e['id'], 'created_at': e['created_at'],
        'total_clips': e['total_clips'], 'evaluated_clips': e['evaluated_clips'],
        'rejected_clips': e['rejected_clips'] or 0,
        'prob_ad': e['prob_ad'], 'prob_control': e['prob_control'],
        'votes_ad': e['votes_ad'], 'votes_control': e['votes_control'],
        'avg_tar': e['avg_tar'], 'pt_tar': e['pt_tar'],
        'slowing_index': e['slowing_index'], 'dominant_frequency_hz': e['dominant_frequency_hz'],
        'diagnosis': e['diagnosis'] or '', 'prescription': e['prescription'] or '',
        'medicines': _json_or(e['medicines'], []), 'follow_up': e['follow_up'] or '',
        'released': bool(e['released']), 'released_at': e['released_at'],
        'attachments': [attachment_dict(a) for a in attachments],
        'engine': conversion.get('engine'),  # None for reports made before the AI engine could be changed
        # Conversion summary without file-specific labels for the patient
        'recording': {k: conversion.get(k) for k in ('source_format', 'source_fs', 'duration_s', 'target_fs')},
    }
    if not for_patient:
        d['conversion'] = conversion
        d.update({
            'original_filename': e['original_filename'],
            'private_notes': e['private_notes'] or '',
            'shared': bool(e['shared']), 'shared_at': e['shared_at'], 'share_note': e['share_note'] or '',
        })
    return d


def message_dict(m):
    return {'id': m['id'], 'sender': m['sender'], 'body': m['body'], 'created_at': m['created_at'], 'read': m['read_at'] is not None}


def suggestion_dict(s, include_doctor=False):
    d = {
        'id': s['id'], 'category': s['category'], 'title': s['title'], 'body': s['body'],
        'related_evaluation_id': s['related_evaluation_id'], 'status': s['status'],
        'developer_reply': s['developer_reply'] or '', 'created_at': s['created_at'], 'updated_at': s['updated_at'],
        'unseen_reply': not bool(s['doctor_seen_reply']),
    }
    if include_doctor:
        d['doctor'] = {'name': s['doctor_name'], 'email': s['doctor_email'], 'hospital': s['doctor_hospital'] or '',
                       'specialization': s['doctor_specialization'] or ''}
    return d


# ---------------------------------------------------------------------------
# Authentication
# ---------------------------------------------------------------------------

@portal.route('/api/auth/me', methods=['GET'])
def auth_me():
    user = current_user()
    if user is not None:
        return jsonify({'role': user['role'], 'user': {**user_dict(user), 'has_recovery_code': bool(user['recovery_hash'])}})
    patient = current_patient()
    if patient is not None:
        return jsonify({'role': 'patient', 'user': {'name': patient['name'], 'patient_code': patient['patient_code']}})
    return jsonify({'role': None, 'user': None})


MIN_PASSWORD = 8


def _new_recovery_code(db, user_id):
    """Replace the account's recovery code; only its hash is kept, so it is shown once."""
    code = _random_code(12)
    db.execute('UPDATE users SET recovery_hash = ? WHERE id = ?', (generate_password_hash(code), user_id))
    return '-'.join(code[i:i + 4] for i in range(0, 12, 4))


def _set_password(db, user_id, password, keep_session=None):
    """Store a new password and log the account out everywhere else."""
    db.execute('UPDATE users SET password_hash = ? WHERE id = ?', (generate_password_hash(password), user_id))
    db.execute("UPDATE login_sessions SET logout_at = ?, ended_by = 'password changed' "
               "WHERE account_type = 'user' AND account_id = ? AND logout_at IS NULL AND id IS NOT ?",
               (now(), user_id, keep_session))


def _register(role, data, extra):
    name, email, password = text(data, 'name', 120), text(data, 'email', 200).lower(), str(data.get('password', ''))
    if not name or not re.fullmatch(r'[^@\s]+@[^@\s]+\.[^@\s]+', email):
        return error('Please enter your name and a valid email address.')
    if len(password) < MIN_PASSWORD:
        return error(f'Password must be at least {MIN_PASSWORD} characters.')
    db = get_db()
    if db.execute('SELECT 1 FROM users WHERE email = ?', (email,)).fetchone():
        return error('An account with this email already exists.')
    cur = db.execute(
        'INSERT INTO users (role, name, email, password_hash, registration_no, specialization, hospital, created_at) '
        'VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        (role, name, email, generate_password_hash(password), extra.get('registration_no'),
         extra.get('specialization'), extra.get('hospital'), now()))
    recovery_code = _new_recovery_code(db, cur.lastrowid)
    db.commit()
    _login('user', cur.lastrowid)
    return jsonify({'success': True, 'role': role, 'recovery_code': recovery_code})


@portal.route('/api/auth/doctor/register', methods=['POST'])
def doctor_register():
    data = json_body()
    reg = text(data, 'registration_no', 60).upper()
    if not reg:
        return error('Please enter your medical registration number.')
    if get_db().execute('SELECT 1 FROM users WHERE registration_no = ?', (reg,)).fetchone():
        return error('This registration number is already registered.')
    return _register('doctor', data, {
        'registration_no': reg,
        'specialization': text(data, 'specialization', 120),
        'hospital': text(data, 'hospital', 200),
    })


@portal.route('/api/auth/developer/register', methods=['POST'])
def developer_register():
    data = json_body()
    if not secrets.compare_digest(text(data, 'developer_key', 100).encode(), _state['developer_key'].encode()):
        return error('Invalid developer key. Find it in instance/developer_key.txt on the server.', 403)
    return _register('developer', data, {})


@portal.route('/api/auth/user/register', methods=['POST'])
def researcher_register():
    """A user who is neither a doctor nor a patient (student, researcher)."""
    data = json_body()
    return _register('researcher', data, {'hospital': text(data, 'institution', 200)})


@portal.route('/api/auth/login', methods=['POST'])
def user_login():
    """Doctors, developers and users (researchers) log in with email + password."""
    data = json_body()
    role = text(data, 'role', 20)
    key = (request.remote_addr, role, text(data, 'email', 200).lower())
    if _login_paused(key):
        return error('Too many wrong attempts. Please wait 5 minutes and try again.', 429)
    user = get_db().execute('SELECT * FROM users WHERE email = ? AND role = ?',
                            (text(data, 'email', 200).lower(), role)).fetchone()
    # Always check a hash, so the reply takes as long whether or not the account exists
    ok = check_password_hash(user['password_hash'] if user else _NO_ACCOUNT_HASH, str(data.get('password', '')))
    if user is None or not ok:
        _login_failed(key)
        return error('Incorrect email or password.', 401)
    _login_failures.pop(key, None)
    _login('user', user['id'])
    return jsonify({'success': True, 'role': user['role']})


@portal.route('/api/auth/reset-password', methods=['POST'])
def reset_password():
    """Forgotten password: the recovery code (shown at sign-up) sets a new one.
    The code works once; a new one is returned."""
    data = json_body()
    role, email = text(data, 'role', 20), text(data, 'email', 200).lower()
    password = str(data.get('new_password', ''))
    if len(password) < MIN_PASSWORD:
        return error(f'The new password must be at least {MIN_PASSWORD} characters.')
    key = (request.remote_addr, 'reset', role, email)
    if _login_paused(key):
        return error('Too many wrong attempts. Please wait 5 minutes and try again.', 429)
    db = get_db()
    user = db.execute('SELECT * FROM users WHERE email = ? AND role = ?', (email, role)).fetchone()
    code = re.sub(r'[\s-]', '', text(data, 'recovery_code', 40)).upper()
    stored = user['recovery_hash'] if user else None
    ok = check_password_hash(stored or _NO_ACCOUNT_HASH, code)
    if not stored or not ok:
        _login_failed(key)
        return error('This email and recovery code don\'t match.', 401)
    _login_failures.pop(key, None)
    _login_failures.pop((request.remote_addr, role, email), None)
    _set_password(db, user['id'], password)
    recovery_code = _new_recovery_code(db, user['id'])
    db.commit()
    _login('user', user['id'])
    return jsonify({'success': True, 'role': role, 'recovery_code': recovery_code})


def _confirm_password(data):
    """(user, None) if the logged-in person typed their current password, else (None, error response)."""
    user = current_user()
    if user is None:
        return None, error('Please log in.', 401)
    key = (request.remote_addr, 'confirm', user['id'])
    if _login_paused(key):
        return None, error('Too many wrong attempts. Please wait 5 minutes and try again.', 429)
    if not check_password_hash(user['password_hash'], str(data.get('current_password', ''))):
        _login_failed(key)
        return None, error('Your current password is not correct.', 403)
    _login_failures.pop(key, None)
    return user, None


@portal.route('/api/auth/change-password', methods=['POST'])
def change_password():
    data = json_body()
    password = str(data.get('new_password', ''))
    user, problem = _confirm_password(data)
    if problem:
        return problem
    if len(password) < MIN_PASSWORD:
        return error(f'The new password must be at least {MIN_PASSWORD} characters.')
    db = get_db()
    _set_password(db, user['id'], password, keep_session=session.get('login_session_id'))
    db.commit()
    return jsonify({'success': True})


@portal.route('/api/auth/recovery-code', methods=['POST'])
def new_recovery_code():
    """A new recovery code for the logged-in account; the old one stops working."""
    user, problem = _confirm_password(json_body())
    if problem:
        return problem
    db = get_db()
    recovery_code = _new_recovery_code(db, user['id'])
    db.commit()
    return jsonify({'success': True, 'recovery_code': recovery_code})


@portal.route('/api/auth/patient/login', methods=['POST'])
def patient_login():
    data = json_body()
    reg = text(data, 'registration_no', 60).upper()
    code = text(data, 'patient_code', 30).upper()
    access = text(data, 'access_code', 30).upper().replace(' ', '').replace('-', '')
    key = (request.remote_addr, 'patient', reg, code)
    if _login_paused(key):
        return error('Too many wrong attempts. Please wait 5 minutes and try again.', 429)
    row = get_db().execute(
        'SELECT p.* FROM patients p JOIN users u ON u.id = p.doctor_id '
        'WHERE u.registration_no = ? AND p.patient_code = ?', (reg, code)).fetchone()
    # Same message whichever part is wrong, so details can't be guessed one at a time
    ok = check_password_hash(row['access_code_hash'] if row else _NO_ACCOUNT_HASH, access)
    if row is None or not ok:
        _login_failed(key)
        return error('These details don\'t match. Check them with your doctor.', 401)
    _login_failures.pop(key, None)
    _login('patient', row['id'])
    return jsonify({'success': True, 'role': 'patient'})


@portal.route('/api/auth/logout', methods=['POST'])
def logout():
    _touch_login_session('logout')
    session.clear()
    return jsonify({'success': True})


@portal.route('/api/auth/heartbeat', methods=['POST'])
def heartbeat():
    """Sent by open pages once a minute; the activity itself is recorded by _record_activity()."""
    return jsonify({'success': True, 'logged_in': bool(session.get('login_session_id'))})


# ---------------------------------------------------------------------------
# Doctor
# ---------------------------------------------------------------------------

@portal.route('/api/doctor/overview', methods=['GET'])
@require_role('doctor')
def doctor_overview():
    db = get_db()
    rows = db.execute(
        """SELECT p.*,
                  (SELECT COUNT(*) FROM evaluations e WHERE e.patient_id = p.id) AS evaluation_count,
                  (SELECT MAX(created_at) FROM evaluations e WHERE e.patient_id = p.id) AS last_evaluation,
                  (SELECT prob_ad FROM evaluations e WHERE e.patient_id = p.id ORDER BY id DESC LIMIT 1) AS last_prob_ad,
                  (SELECT COUNT(*) FROM messages m WHERE m.patient_id = p.id AND m.sender = 'patient' AND m.read_at IS NULL) AS unread,
                  (SELECT GROUP_CONCAT(substr(created_at, 1, 10)) FROM evaluations e WHERE e.patient_id = p.id) AS exam_dates
           FROM patients p WHERE p.doctor_id = ? AND p.removed_at IS NULL ORDER BY p.id DESC""", (g.user['id'],)).fetchall()
    patients = []
    for r in rows:
        d = patient_dict(r)
        d.update(evaluation_count=r['evaluation_count'], last_evaluation=r['last_evaluation'],
                 last_prob_ad=r['last_prob_ad'], unread=r['unread'],
                 exam_dates=sorted(set((r['exam_dates'] or '').split(',')) - {''}))
        patients.append(d)
    stats = db.execute(
        """SELECT (SELECT COUNT(*) FROM evaluations e JOIN patients p ON p.id = e.patient_id
                   WHERE e.doctor_id = :d AND p.removed_at IS NULL) AS evaluations,
                  (SELECT COUNT(*) FROM evaluations WHERE doctor_id = :d AND shared = 1) AS shared,
                  (SELECT COUNT(*) FROM suggestions WHERE doctor_id = :d AND doctor_seen_reply = 0) AS new_replies""",
        {'d': g.user['id']}).fetchone()
    stats = dict(stats)
    stats['active_patients'] = sum(1 for p in patients if not p['archived_at'])
    stats['archived_patients'] = len(patients) - stats['active_patients']
    return jsonify({'doctor': user_dict(g.user), 'patients': patients, 'stats': stats})


def _patient_details(data):
    """((name, age, sex, contact), None) from the patient form, or (None, error response)."""
    name = text(data, 'name', 120)
    if not name:
        return None, error('Please enter the patient\'s name.')
    age = data.get('age')
    try:
        age = int(age) if age not in (None, '') else None
    except (TypeError, ValueError):
        return None, error('Age must be a number.')
    if age is not None and not 0 <= age <= 120:
        return None, error('Age must be between 0 and 120.')
    return (name, age, text(data, 'sex', 20), text(data, 'contact', 200)), None


@portal.route('/api/doctor/patients', methods=['POST'])
@require_role('doctor')
def doctor_create_patient():
    details, problem = _patient_details(json_body())
    if problem:
        return problem
    name, age, sex, contact = details
    db = get_db()
    while True:
        patient_code = 'P-' + _random_code(6)
        if not db.execute('SELECT 1 FROM patients WHERE patient_code = ?', (patient_code,)).fetchone():
            break
    access_code = _random_code(6)
    cur = db.execute(
        'INSERT INTO patients (patient_code, doctor_id, name, age, sex, contact, access_code_hash, created_at) '
        'VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        (patient_code, g.user['id'], name, age, sex, contact,
         generate_password_hash(access_code), now()))
    db.commit()
    patient = db.execute('SELECT * FROM patients WHERE id = ?', (cur.lastrowid,)).fetchone()
    # The access code is only ever shown here, at creation (or on reset)
    return jsonify({'success': True, 'patient': patient_dict(patient), 'access_code': access_code,
                    'registration_no': g.user['registration_no']})


@portal.route('/api/doctor/patients/<int:patient_id>', methods=['GET'])
@require_role('doctor')
def doctor_patient_detail(patient_id):
    patient = own_patient_or_404(patient_id)
    if patient is None:
        return error('Patient not found.', 404)
    db = get_db()
    evaluations = db.execute('SELECT * FROM evaluations WHERE patient_id = ? ORDER BY id DESC', (patient_id,)).fetchall()
    messages = db.execute('SELECT * FROM messages WHERE patient_id = ? ORDER BY id', (patient_id,)).fetchall()
    return jsonify({
        'patient': patient_dict(patient),
        'evaluations': [evaluation_dict(e) for e in evaluations],
        'messages': [message_dict(m) for m in messages],
    })


@portal.route('/api/doctor/patients/<int:patient_id>', methods=['PUT'])
@require_role('doctor')
def doctor_edit_patient(patient_id):
    """Correct the patient's details. The Patient ID and access code stay the same."""
    patient = own_patient_or_404(patient_id)
    if patient is None:
        return error('Patient not found.', 404)
    details, problem = _patient_details(json_body())
    if problem:
        return problem
    former = _json_or(patient['former_names'], [])
    if details[0] != patient['name'] and patient['name'] not in former:
        former.append(patient['name'])
    db = get_db()
    db.execute('UPDATE patients SET name = ?, age = ?, sex = ?, contact = ?, former_names = ? WHERE id = ?',
               (*details, json.dumps(former), patient_id))
    db.commit()
    return jsonify({'success': True, 'patient': patient_dict(own_patient_or_404(patient_id))})


@portal.route('/api/doctor/patients/<int:patient_id>/messages/read', methods=['POST'])
@require_role('doctor')
def doctor_read_messages(patient_id):
    """Called when the doctor opens the Messages tab, not when the patient is merely selected."""
    if own_patient_or_404(patient_id) is None:
        return error('Patient not found.', 404)
    db = get_db()
    db.execute("UPDATE messages SET read_at = ? WHERE patient_id = ? AND sender = 'patient' AND read_at IS NULL",
               (now(), patient_id))
    db.commit()
    return jsonify({'success': True})


@portal.route('/api/doctor/patients/<int:patient_id>/reset-code', methods=['POST'])
@require_role('doctor')
def doctor_reset_code(patient_id):
    patient = own_patient_or_404(patient_id)
    if patient is None:
        return error('Patient not found.', 404)
    access_code = _random_code(6)
    db = get_db()
    db.execute('UPDATE patients SET access_code_hash = ? WHERE id = ?', (generate_password_hash(access_code), patient_id))
    # Whoever is logged in with the old code is logged out
    db.execute("UPDATE login_sessions SET logout_at = ?, ended_by = 'new access code' "
               "WHERE account_type = 'patient' AND account_id = ? AND logout_at IS NULL", (now(), patient_id))
    db.commit()
    return jsonify({'success': True, 'access_code': access_code, 'patient_code': patient['patient_code'],
                    'registration_no': g.user['registration_no']})


@portal.route('/api/doctor/patients/<int:patient_id>/archive', methods=['POST', 'DELETE'])
@require_role('doctor')
def doctor_archive_patient(patient_id):
    """POST archives, DELETE restores. Archiving only tidies the doctor's list:
    nothing is deleted and the patient's access is unchanged."""
    patient = own_patient_or_404(patient_id)
    if patient is None:
        return error('Patient not found.', 404)
    db = get_db()
    db.execute('UPDATE patients SET archived_at = ? WHERE id = ?',
               (now() if request.method == 'POST' else None, patient_id))
    db.commit()
    return jsonify({'success': True, 'patient': patient_dict(
        db.execute('SELECT * FROM patients WHERE id = ?', (patient_id,)).fetchone())})


def _remove_uploads(names):
    """Delete stored files by their server-generated names (never a path)."""
    upload_dir = _state['upload_dir']
    for name in names:
        if not name or name != os.path.basename(name):
            continue
        path = os.path.join(upload_dir, name)
        try:
            if os.path.isfile(path):
                os.remove(path)
        except OSError:
            pass  # e.g. still open on Windows; the database rows are gone either way


def _delete_evaluations(db, evaluation_ids):
    """Delete reports with their attachments; returns the files to remove after commit."""
    files = []
    for eid in evaluation_ids:
        e = db.execute('SELECT stored_filename, signal_filename FROM evaluations WHERE id = ?', (eid,)).fetchone()
        files += [e['stored_filename'], e['signal_filename']]
        files += [a['stored_filename'] for a in
                  db.execute('SELECT stored_filename FROM attachments WHERE evaluation_id = ?', (eid,))]
        db.execute('DELETE FROM attachments WHERE evaluation_id = ?', (eid,))
        db.execute('UPDATE suggestions SET related_evaluation_id = NULL WHERE related_evaluation_id = ?', (eid,))
        db.execute('DELETE FROM evaluations WHERE id = ?', (eid,))
    return files


@portal.route('/api/doctor/patients/<int:patient_id>', methods=['DELETE'])
@require_role('doctor')
def doctor_delete_patient(patient_id):
    """Delete an archived patient from the doctor's account (type the Patient ID to confirm).

    Deleted: unreleased draft reports with their files, private notes, and any
    copy shared with developers. Released reports belong to the patient's
    record, so they stay available in the patient portal with the message
    history (read-only). A patient with no released report is deleted entirely."""
    patient = own_patient_or_404(patient_id)
    if patient is None:
        return error('Patient not found.', 404)
    if not patient['archived_at']:
        return error('Archive the patient before deleting them.', 409)
    typed = text(json_body(), 'confirm_patient_code', 30).upper()
    if typed != patient['patient_code']:
        return error(f'Type the Patient ID {patient["patient_code"]} exactly to confirm.')
    db = get_db()
    drafts = [r['id'] for r in db.execute('SELECT id FROM evaluations WHERE patient_id = ? AND released = 0', (patient_id,))]
    kept = [r['id'] for r in db.execute('SELECT id FROM evaluations WHERE patient_id = ? AND released = 1', (patient_id,))]
    files = _delete_evaluations(db, drafts)
    for eid in kept:
        db.execute("UPDATE evaluations SET private_notes = '', shared = 0, shared_at = NULL, share_note = '' "
                   "WHERE id = ?", (eid,))
        db.execute('UPDATE suggestions SET related_evaluation_id = NULL WHERE related_evaluation_id = ?', (eid,))
    if kept:
        db.execute('UPDATE patients SET removed_at = ? WHERE id = ?', (now(), patient_id))
    else:
        files += [r['signal_filename'] for r in db.execute(
            "SELECT signal_filename FROM studio_recordings WHERE owner_role = 'patient' AND owner_id = ?", (patient_id,))]
        db.execute("DELETE FROM studio_recordings WHERE owner_role = 'patient' AND owner_id = ?", (patient_id,))
        db.execute('DELETE FROM messages WHERE patient_id = ?', (patient_id,))
        db.execute('DELETE FROM patients WHERE id = ?', (patient_id,))
    db.commit()
    _remove_uploads(files)
    return jsonify({'success': True, 'deleted_drafts': len(drafts), 'kept_for_patient': len(kept)})


@portal.route('/api/doctor/evaluations/<int:evaluation_id>', methods=['DELETE'])
@require_role('doctor')
def doctor_delete_evaluation(evaluation_id):
    """Permanently delete one report (e.g. the wrong file was uploaded)."""
    evaluation = own_evaluation_or_404(evaluation_id)
    if evaluation is None:
        return error('Report not found.', 404)
    if not (json_body()).get('confirm'):
        return error('Confirm that you want to delete this report permanently.')
    db = get_db()
    files = _delete_evaluations(db, [evaluation_id])
    db.commit()
    _remove_uploads(files)
    return jsonify({'success': True})


@portal.route('/api/doctor/patients/<int:patient_id>/evaluations', methods=['POST'])
@require_role('doctor')
def doctor_upload_evaluation(patient_id):
    patient, err = active_patient_or_error(patient_id)
    if err:
        return err
    upload = request.files.get('file')
    if upload is None or not upload.filename:
        return error('Please choose an EEG file to upload.')
    converter = _state['eeg_import']
    ext = os.path.splitext(upload.filename.lower())[1]
    if ext not in converter.SUPPORTED_EXTENSIONS:
        return error('Unsupported file type. Export the recording from your EEG system as EDF/EDF+ '
                     '(or upload BDF, a BrainVision/EEGLAB .zip, CNT, GDF, FIF, CSV, TXT, JSON or NPY).')
    data_bytes = upload.read(MAX_UPLOAD_BYTES + 1)
    if len(data_bytes) > MAX_UPLOAD_BYTES:
        return error(f'File is too large (limit {MAX_UPLOAD_BYTES // (1024 * 1024)} MB).')
    fs_hint = None
    if request.form.get('sampling_rate'):
        try:
            fs_hint = float(request.form['sampling_rate'])
            if not 20 <= fs_hint <= 20000:
                raise ValueError
        except ValueError:
            return error('Sampling rate must be a number of Hz between 20 and 20000.')
    try:
        arr, conversion = converter.convert_recording(upload.filename, data_bytes, fs_hint)
    except converter.EEGImportError as e:
        return error(str(e))
    except Exception as e:
        return error(f'Could not read this recording: {e}')
    if len(arr) < 200:
        return error('The recording is shorter than one second after conversion; the model needs at least 1 s.')
    good_clips, rejected = converter.clip_quality(arr, conversion['clinical'])
    if rejected:
        conversion['steps'].append(f'Skipped {rejected} clip{"s" if rejected != 1 else ""} with artefacts '
                                   '(over 500 µV or a flat channel)')
    try:
        analysis = _state['analyze_eeg_array'](arr, clip_indices=good_clips, max_clips=MAX_ANALYSED_CLIPS)
    except Exception as e:
        return error(f'The AI analysis failed: {e}')
    pred = analysis['prediction']
    if pred is None:
        return error('No AI model is loaded on the server.', 503)
    conversion['engine'] = analysis['engine']
    conversion['steps'].append(f'AI analysed {pred["evaluated_clips"]} clips spread across the recording (engine: {analysis["engine"]})')

    base = uuid.uuid4().hex
    stored = f'{base}{ext}'
    signal_name = f'{base}.signal.npy'
    with open(os.path.join(_state['upload_dir'], stored), 'wb') as f:
        f.write(data_bytes)
    np.save(os.path.join(_state['upload_dir'], signal_name), arr)

    sm = analysis['spectral_metrics']
    db = get_db()
    cur = db.execute(
        """INSERT INTO evaluations (patient_id, doctor_id, original_filename, stored_filename, created_at,
               total_clips, evaluated_clips, prob_ad, prob_control, votes_ad, votes_control,
               avg_tar, pt_tar, slowing_index, dominant_frequency_hz, signal_filename, conversion, rejected_clips)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (patient_id, g.user['id'], upload.filename[:200], stored, now(),
         analysis['total_clips'], pred['evaluated_clips'], pred['prob_ad'], pred['prob_control'],
         pred['votes_ad'], pred['votes_control'], sm.get('avg_tar'), sm.get('pt_tar'),
         sm.get('slowing_index'), sm.get('dominant_frequency_hz'), signal_name, json.dumps(conversion), rejected))
    db.commit()
    evaluation = db.execute('SELECT * FROM evaluations WHERE id = ?', (cur.lastrowid,)).fetchone()
    return jsonify({'success': True, 'evaluation': evaluation_dict(evaluation)})


def _signal_array(e):
    """The converted 16-channel 200 Hz signal for an evaluation (memory-mapped).
    Reports created before signals were cached are converted on first use."""
    upload_dir = _state['upload_dir']
    if e['signal_filename'] and os.path.exists(os.path.join(upload_dir, e['signal_filename'])):
        return np.load(os.path.join(upload_dir, e['signal_filename']), mmap_mode='r')
    original = os.path.join(upload_dir, e['stored_filename'])
    if not os.path.exists(original):
        return None
    with open(original, 'rb') as f:
        arr, _ = _state['eeg_import'].convert_recording(e['original_filename'], f.read())
    signal_name = os.path.splitext(e['stored_filename'])[0] + '.signal.npy'
    np.save(os.path.join(upload_dir, signal_name), arr)
    db = get_db()
    db.execute('UPDATE evaluations SET signal_filename = ? WHERE id = ?', (signal_name, e['id']))
    db.commit()
    return arr


def _signal_window(e):
    """JSON for one window of the EEG: ?start=<seconds>&seconds=<length>."""
    arr = _signal_array(e)
    if arr is None:
        return error('The recording file is missing on the server.', 404)
    fs = 200
    duration = len(arr) / fs
    try:
        seconds, start = float(request.args.get('seconds', 10)), float(request.args.get('start', 0))
        if not (math.isfinite(seconds) and math.isfinite(start)):
            raise ValueError
        seconds = min(max(seconds, 1), SIGNAL_WINDOW_MAX_S)
        start = min(max(start, 0), max(duration - 1, 0))
    except ValueError:
        return error('start and seconds must be numbers.')
    a, b = int(start * fs), int(min(duration, start + seconds) * fs)
    step = 2 if seconds > 10 else 1  # keep long windows light
    window = np.asarray(arr[a:b:step], dtype=np.float32)
    channels = _state['eeg_import'].MODEL_CHANNELS
    return jsonify({
        'fs': fs / step, 'start': a / fs, 'seconds': (b - a) / fs, 'duration': duration,
        'channels': channels,
        'data': [np.round(window[:, i], 2).tolist() for i in range(len(channels))],
    })


@portal.route('/api/doctor/evaluations/<int:evaluation_id>/signal', methods=['GET'])
@require_role('doctor')
def doctor_signal(evaluation_id):
    e = own_evaluation_or_404(evaluation_id)
    if e is None:
        return error('Report not found.', 404)
    return _signal_window(e)


@portal.route('/api/patient/reports/<int:evaluation_id>/signal', methods=['GET'])
@require_role('patient')
def patient_signal(evaluation_id):
    e = get_db().execute('SELECT * FROM evaluations WHERE id = ? AND patient_id = ? AND released = 1',
                         (evaluation_id, g.patient['id'])).fetchone()
    if e is None:
        return error('Report not found.', 404)
    return _signal_window(e)


@portal.route('/api/doctor/evaluations/<int:evaluation_id>', methods=['PUT'])
@require_role('doctor')
def doctor_update_evaluation(evaluation_id):
    evaluation = own_evaluation_or_404(evaluation_id)
    if evaluation is None:
        return error('Report not found.', 404)
    data = json_body()
    released = bool(data.get('released', evaluation['released']))
    diagnosis = text(data, 'diagnosis', 4000) if 'diagnosis' in data else evaluation['diagnosis']
    if released and not diagnosis:
        return error('Write your diagnosis before releasing the report to the patient.')
    released_at = evaluation['released_at'] or (now() if released else None)
    medicines = evaluation['medicines'] or '[]'
    if 'medicines' in data:
        try:
            medicines = json.dumps(_clean_medicines(data['medicines']))
        except ValueError as ex:
            return error(str(ex))
    follow_up = evaluation['follow_up'] or ''
    if 'follow_up' in data:
        follow_up = text(data, 'follow_up', 10)
        if follow_up:
            try:
                date.fromisoformat(follow_up)
            except ValueError:
                return error('Follow-up date must be a valid date.')
    db = get_db()
    db.execute(
        'UPDATE evaluations SET diagnosis = ?, prescription = ?, private_notes = ?, medicines = ?, follow_up = ?, '
        'released = ?, released_at = ? WHERE id = ?',
        (diagnosis,
         text(data, 'prescription', 4000) if 'prescription' in data else evaluation['prescription'],
         text(data, 'private_notes', 4000) if 'private_notes' in data else evaluation['private_notes'],
         medicines, follow_up,
         int(released), released_at if released else None, evaluation_id))
    db.commit()
    return jsonify({'success': True, 'evaluation': evaluation_dict(
        db.execute('SELECT * FROM evaluations WHERE id = ?', (evaluation_id,)).fetchone())})


MEDICINE_FIELDS = {'name': 120, 'dose': 60, 'frequency': 80, 'duration': 60, 'instructions': 200}


def _clean_medicines(items):
    if not isinstance(items, list):
        raise ValueError('Medicines must be a list.')
    cleaned = []
    for item in items[:MAX_MEDICINES]:
        if not isinstance(item, dict):
            continue
        row = {k: str(item.get(k, '') or '').strip()[:limit] for k, limit in MEDICINE_FIELDS.items()}
        if any(row.values()):
            if not row['name']:
                raise ValueError('Every medicine needs a name.')
            cleaned.append(row)
    return cleaned


@portal.route('/api/doctor/evaluations/<int:evaluation_id>/attachments', methods=['POST'])
@require_role('doctor')
def doctor_add_attachment(evaluation_id):
    """Attach a scanned/photographed handwritten prescription or an EEG lab report."""
    evaluation = own_evaluation_or_404(evaluation_id)
    if evaluation is None:
        return error('Report not found.', 404)
    upload = request.files.get('file')
    if upload is None or not upload.filename:
        return error('Please choose a file.')
    kind = request.form.get('kind', 'other')
    if kind not in ATTACHMENT_KINDS:
        kind = 'other'
    ext = os.path.splitext(upload.filename.lower())[1]
    if ext not in ATTACHMENT_TYPES:
        return error('Upload a PDF or an image (JPG, PNG or WEBP).')
    data_bytes = upload.read(MAX_ATTACHMENT_BYTES + 1)
    if len(data_bytes) > MAX_ATTACHMENT_BYTES:
        return error('File is too large (limit 15 MB).')
    mime, signatures = ATTACHMENT_TYPES[ext]
    if not any(data_bytes.startswith(sig) for sig in signatures) or (ext == '.webp' and data_bytes[8:12] != b'WEBP'):
        return error(f'This file is not a valid {ext.lstrip(".").upper()} file.')
    stored = f'att_{uuid.uuid4().hex}{ext}'
    with open(os.path.join(_state['upload_dir'], stored), 'wb') as f:
        f.write(data_bytes)
    db = get_db()
    db.execute('INSERT INTO attachments (evaluation_id, kind, title, original_filename, stored_filename, mime, size, created_at) '
               'VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
               (evaluation_id, kind, text(request.form, 'title', 120), upload.filename[:200], stored, mime,
                len(data_bytes), now()))
    db.commit()
    return jsonify({'success': True})


@portal.route('/api/doctor/attachments/<int:attachment_id>', methods=['DELETE'])
@require_role('doctor')
def doctor_delete_attachment(attachment_id):
    db = get_db()
    a = db.execute('SELECT a.* FROM attachments a JOIN evaluations e ON e.id = a.evaluation_id '
                   'JOIN patients p ON p.id = e.patient_id '
                   'WHERE a.id = ? AND e.doctor_id = ? AND p.removed_at IS NULL', (attachment_id, g.user['id'])).fetchone()
    if a is None:
        return error('Attachment not found.', 404)
    db.execute('DELETE FROM attachments WHERE id = ?', (attachment_id,))
    db.commit()
    path = os.path.join(_state['upload_dir'], a['stored_filename'])
    if os.path.exists(path):
        os.remove(path)
    return jsonify({'success': True})


@portal.route('/api/attachments/<int:attachment_id>', methods=['GET'])
def view_attachment(attachment_id):
    """The doctor who owns the report, or the patient once it is released."""
    db = get_db()
    a = db.execute('SELECT a.*, e.doctor_id, e.patient_id, e.released, p.removed_at FROM attachments a '
                   'JOIN evaluations e ON e.id = a.evaluation_id JOIN patients p ON p.id = e.patient_id '
                   'WHERE a.id = ?', (attachment_id,)).fetchone()
    user, patient = current_user(), current_patient()
    allowed = a is not None and (
        (user is not None and user['role'] == 'doctor' and user['id'] == a['doctor_id'] and not a['removed_at'])
        or (patient is not None and patient['id'] == a['patient_id'] and a['released']))
    if not allowed:
        return error('Not found.', 404)
    path = os.path.join(_state['upload_dir'], a['stored_filename'])
    if not os.path.exists(path):
        return error('The file is missing on the server.', 404)
    ext = os.path.splitext(a['stored_filename'])[1]
    name = re.sub(r'[^A-Za-z0-9_-]+', '_', ATTACHMENT_KINDS.get(a['kind'], 'document')).strip('_').lower()
    response = send_file(path, mimetype=a['mime'], as_attachment=request.args.get('download') == '1',
                         download_name=f'{name}_{attachment_id}{ext}')
    response.headers['X-Content-Type-Options'] = 'nosniff'
    response.headers['Cache-Control'] = 'private, no-store'
    return response


@portal.route('/api/doctor/evaluations/<int:evaluation_id>/share', methods=['POST', 'DELETE'])
@require_role('doctor')
def doctor_share_evaluation(evaluation_id):
    evaluation = own_evaluation_or_404(evaluation_id)
    if evaluation is None:
        return error('Report not found.', 404)
    db = get_db()
    if request.method == 'DELETE':
        db.execute("UPDATE evaluations SET shared = 0, shared_at = NULL, share_note = '' WHERE id = ?", (evaluation_id,))
    else:
        data = json_body()
        if not data.get('consent'):
            return error('Please confirm the patient has agreed to share their de-identified recording.')
        db.execute('UPDATE evaluations SET shared = 1, shared_at = ?, share_note = ? WHERE id = ?',
                   (now(), text(data, 'note', 2000), evaluation_id))
    db.commit()
    return jsonify({'success': True})


@portal.route('/api/doctor/patients/<int:patient_id>/messages', methods=['POST'])
@require_role('doctor')
def doctor_send_message(patient_id):
    patient = own_patient_or_404(patient_id)
    if patient is None:
        return error('Patient not found.', 404)
    body = text(json_body(), 'body', 4000)
    if not body:
        return error('Message is empty.')
    db = get_db()
    db.execute("INSERT INTO messages (patient_id, doctor_id, sender, body, created_at) VALUES (?, ?, 'doctor', ?, ?)",
               (patient_id, g.user['id'], body, now()))
    db.commit()
    return jsonify({'success': True})


@portal.route('/api/doctor/suggestions', methods=['GET', 'POST'])
@require_role('doctor')
def doctor_suggestions():
    db = get_db()
    if request.method == 'POST':
        data = json_body()
        title, body = text(data, 'title', 200), text(data, 'body', 6000)
        category = text(data, 'category', 60)
        if not title or not body:
            return error('Please add a title and a description.')
        if category not in SUGGESTION_CATEGORIES:
            category = 'Other'
        related = data.get('related_evaluation_id')
        if related not in (None, ''):
            try:
                related = int(related)
            except (TypeError, ValueError):
                return error('That report does not belong to you.')
            if own_evaluation_or_404(related) is None:
                return error('That report does not belong to you.')
        else:
            related = None
        db.execute(
            'INSERT INTO suggestions (doctor_id, category, title, body, related_evaluation_id, created_at, updated_at) '
            'VALUES (?, ?, ?, ?, ?, ?, ?)', (g.user['id'], category, title, body, related, now(), now()))
        db.commit()
        return jsonify({'success': True})
    rows = db.execute('SELECT * FROM suggestions WHERE doctor_id = ? ORDER BY id DESC', (g.user['id'],)).fetchall()
    result = [suggestion_dict(r) for r in rows]
    db.execute('UPDATE suggestions SET doctor_seen_reply = 1 WHERE doctor_id = ?', (g.user['id'],))
    db.commit()
    shared = db.execute(
        "SELECT e.id, e.created_at, p.patient_code FROM evaluations e JOIN patients p ON p.id = e.patient_id "
        "WHERE e.doctor_id = ? AND e.shared = 1 ORDER BY e.id DESC", (g.user['id'],)).fetchall()
    return jsonify({'suggestions': result, 'categories': SUGGESTION_CATEGORIES,
                    'shared_reports': [dict(r) for r in shared]})


# ---------------------------------------------------------------------------
# Patient
# ---------------------------------------------------------------------------

@portal.route('/api/patient/overview', methods=['GET'])
@require_role('patient')
def patient_overview():
    db = get_db()
    p = g.patient
    doctor = db.execute('SELECT * FROM users WHERE id = ?', (p['doctor_id'],)).fetchone()
    evaluations = db.execute('SELECT * FROM evaluations WHERE patient_id = ? AND released = 1 ORDER BY id DESC',
                             (p['id'],)).fetchall()
    messages = db.execute('SELECT * FROM messages WHERE patient_id = ? ORDER BY id', (p['id'],)).fetchall()
    pending = db.execute('SELECT COUNT(*) FROM evaluations WHERE patient_id = ? AND released = 0', (p['id'],)).fetchone()[0]
    db.execute("UPDATE messages SET read_at = ? WHERE patient_id = ? AND sender = 'doctor' AND read_at IS NULL",
               (now(), p['id']))
    db.commit()
    return jsonify({
        'patient': {'name': p['name'], 'patient_code': p['patient_code'], 'age': p['age'], 'sex': p['sex'] or ''},
        'doctor': doctor_public(doctor),
        'reports': [evaluation_dict(e, for_patient=True) for e in evaluations],
        'pending_reports': pending,
        'messages': [message_dict(m) for m in messages],
        'doctor_removed': bool(p['removed_at']),
    })


@portal.route('/api/patient/messages', methods=['POST'])
@require_role('patient')
def patient_send_message():
    if g.patient['removed_at']:
        return error('Your doctor has closed this record, so messages can no longer be sent here. '
                     'Please contact the clinic directly.', 409)
    body = text(json_body(), 'body', 4000)
    if not body:
        return error('Message is empty.')
    db = get_db()
    db.execute("INSERT INTO messages (patient_id, doctor_id, sender, body, created_at) VALUES (?, ?, 'patient', ?, ?)",
               (g.patient['id'], g.patient['doctor_id'], body, now()))
    db.commit()
    return jsonify({'success': True})


# ---------------------------------------------------------------------------
# Developer
# ---------------------------------------------------------------------------

@portal.route('/api/developer/overview', methods=['GET'])
@require_role('developer')
def developer_overview():
    db = get_db()
    suggestions = db.execute(
        """SELECT s.*, u.name AS doctor_name, u.email AS doctor_email, u.hospital AS doctor_hospital,
                  u.specialization AS doctor_specialization
           FROM suggestions s JOIN users u ON u.id = s.doctor_id
           ORDER BY CASE s.status WHEN 'Open' THEN 0 WHEN 'In progress' THEN 1 ELSE 2 END, s.id DESC""").fetchall()
    # Shared cases are de-identified: no patient name, ID, contact or file name
    cases = db.execute(
        """SELECT e.id, e.shared_at, e.share_note, e.total_clips, e.evaluated_clips, e.prob_ad, e.prob_control,
                  e.votes_ad, e.votes_control, e.avg_tar, e.slowing_index, e.dominant_frequency_hz,
                  e.diagnosis, p.name AS patient_name, p.former_names, p.patient_code, p.age, p.sex, u.name AS doctor_name, u.hospital AS doctor_hospital
           FROM evaluations e JOIN patients p ON p.id = e.patient_id JOIN users u ON u.id = e.doctor_id
           WHERE e.shared = 1 ORDER BY e.shared_at DESC""").fetchall()
    shared_cases = []
    for c in cases:
        d = dict(c)
        name = ' '.join([d.pop('patient_name'), *_json_or(d.pop('former_names'), [])])
        code = d.pop('patient_code')
        for field in ('diagnosis', 'share_note'):
            d[field] = _hide_patient(d[field], name, code)
        d['file_type'] = 'csv'  # always the converted, header-free 16-channel signal
        shared_cases.append(d)
    stats = db.execute(
        """SELECT (SELECT COUNT(*) FROM users WHERE role = 'doctor') AS doctors,
                  (SELECT COUNT(*) FROM patients) AS patients,
                  (SELECT COUNT(*) FROM users WHERE role = 'researcher') AS users,
                  (SELECT COUNT(*) FROM users WHERE role = 'developer') AS developers,
                  (SELECT COUNT(*) FROM evaluations) AS evaluations,
                  (SELECT COUNT(*) FROM evaluations WHERE shared = 1) AS shared,
                  (SELECT COUNT(*) FROM suggestions WHERE status IN ('Open', 'In progress')) AS open_suggestions""").fetchone()
    return jsonify({'developer': user_dict(g.user), 'stats': dict(stats),
                    'suggestions': [suggestion_dict(s, include_doctor=True) for s in suggestions],
                    'statuses': SUGGESTION_STATUSES, 'shared_cases': shared_cases})


def _hide_patient(value, name, code):
    """Free text written by the doctor may still name the patient."""
    words = [code] + [w for w in re.split(r'\W+', name) if len(w) > 2]
    return re.sub(r'\b(' + '|'.join(re.escape(w) for w in words) + r')\b', '[patient]', value or '', flags=re.IGNORECASE)


def _session_dict(r, now_ts):
    end = r['logout_at'] or r['last_seen_at']
    online = not r['logout_at'] and now_ts - _ts(r['last_seen_at']) <= ACTIVE_GAP_S
    return {'login_at': r['login_at'], 'logout_at': r['logout_at'], 'last_seen_at': r['last_seen_at'],
            'ended_by': r['ended_by'] or ('' if online else 'no logout'), 'online': online,
            'active_seconds': r['active_seconds'], 'length_seconds': int(_ts(end) - _ts(r['login_at']))}


@portal.route('/api/developer/activity', methods=['GET'])
@require_role('developer')
def developer_activity():
    """Who has an account and when they logged in, logged out and for how long
    they used the system. No reports, recordings or medical details."""
    db = get_db()
    now_ts = time.time()
    sessions = {}
    for r in db.execute('SELECT * FROM login_sessions ORDER BY id DESC'):
        sessions.setdefault((r['account_type'], r['account_id']), []).append(r)

    def with_activity(d, key):
        rows = sessions.get(key, [])
        d.update(login_count=len(rows), total_active_seconds=sum(r['active_seconds'] for r in rows),
                 online=bool(rows) and _session_dict(rows[0], now_ts)['online'],
                 last=_session_dict(rows[0], now_ts) if rows else None,
                 sessions=[_session_dict(r, now_ts) for r in rows[:30]])
        return d

    accounts = {'doctor': [], 'patient': [], 'researcher': [], 'developer': []}
    for u in db.execute('SELECT * FROM users ORDER BY id'):
        d = {'id': u['id'], 'name': u['name'], 'email': u['email'], 'created_at': u['created_at'],
             'detail': u['hospital'] or ''}
        accounts[u['role']].append(with_activity(d, ('user', u['id'])))
    # Patients have no email: they are shown by Patient ID, the contact their doctor saved and their doctor
    for p in db.execute('SELECT p.*, u.name AS doctor_name FROM patients p JOIN users u ON u.id = p.doctor_id ORDER BY p.id'):
        d = {'id': p['id'], 'patient_code': p['patient_code'], 'email': p['contact'] or '', 'created_at': p['created_at'],
             'detail': f"Patient of {p['doctor_name']}" + (' · removed by doctor' if p['removed_at'] else '')}
        accounts['patient'].append(with_activity(d, ('patient', p['id'])))
    for rows in accounts.values():
        rows.sort(key=lambda d: d['last']['login_at'] if d['last'] else '', reverse=True)
    return jsonify({'accounts': accounts, 'server_time': now()})


@portal.route('/api/developer/suggestions/<int:suggestion_id>', methods=['PUT'])
@require_role('developer')
def developer_update_suggestion(suggestion_id):
    db = get_db()
    s = db.execute('SELECT * FROM suggestions WHERE id = ?', (suggestion_id,)).fetchone()
    if s is None:
        return error('Suggestion not found.', 404)
    data = json_body()
    status = text(data, 'status', 30) or s['status']
    if status not in SUGGESTION_STATUSES:
        return error('Unknown status.')
    reply = text(data, 'developer_reply', 6000) if 'developer_reply' in data else s['developer_reply']
    reply_changed = reply != (s['developer_reply'] or '') or status != s['status']
    db.execute('UPDATE suggestions SET status = ?, developer_reply = ?, replied_by = ?, updated_at = ?, '
               'doctor_seen_reply = ? WHERE id = ?',
               (status, reply, g.user['id'], now(), 0 if reply_changed else s['doctor_seen_reply'], suggestion_id))
    db.commit()
    return jsonify({'success': True})


@portal.route('/api/developer/cases/<int:evaluation_id>/download', methods=['GET'])
@require_role('developer')
def developer_download_case(evaluation_id):
    """Developers get the converted signal (16 named channels, 200 Hz, µV) as
    CSV, never the original file: clinical formats such as EDF carry the
    patient's name, birth date and hospital IDs in their header."""
    e = get_db().execute('SELECT * FROM evaluations WHERE id = ? AND shared = 1', (evaluation_id,)).fetchone()
    if e is None:
        return error('This recording is not shared.', 404)
    arr = _signal_array(e)
    if arr is None:
        return error('Recording file is missing on the server.', 404)
    return _csv_response(arr, f'case_{evaluation_id}_16ch_200Hz.csv')


def _csv_response(arr, download_name):
    """The converted signal as CSV: a time column plus the 16 named channels (µV, 200 Hz)."""
    out = io.StringIO()
    out.write('time_s,' + ','.join(_state['eeg_import'].MODEL_CHANNELS) + '\n')
    times = np.arange(len(arr), dtype=np.float64) / 200.0
    np.savetxt(out, np.column_stack([times, np.asarray(arr)]), delimiter=',', fmt='%.3f')
    response = send_file(io.BytesIO(out.getvalue().encode('utf-8')), mimetype='text/csv', as_attachment=True,
                         download_name=download_name)
    response.headers['Cache-Control'] = 'private, no-store'
    return response


# ---------------------------------------------------------------------------
# Launch Studio: everyone's own data
#
# Sources the Studio can open for the logged-in account:
#   evaluation  a doctor's report recording (the doctor who owns it, or the
#               patient once the report is released)
#   recording   an EEG file the account uploaded itself in the Studio
# ---------------------------------------------------------------------------

STUDIO_RAW_HINT = 'EDF/EDF+, BDF, GDF, EEGLAB .set, Neuroscan .cnt, FIF or a BrainVision .zip'
STUDIO_TABLE_EXTENSIONS = ('.csv', '.tsv', '.txt')


def studio_owner():
    """('user', id, row) for a doctor/developer/researcher, ('patient', id, row), or None."""
    user = current_user()
    if user is not None:
        return 'user', user['id'], user
    patient = current_patient()
    if patient is not None:
        return 'patient', patient['id'], patient
    return None


def _subject_level(prob_ad, prob_control, votes_ad, votes_control, evaluated, total):
    if prob_ad is None:
        return None
    label = 1 if prob_ad >= (prob_control or 0) else 0
    evaluated = evaluated or 1
    return {
        'prob_ad': prob_ad, 'prob_control': prob_control, 'pred_label': label,
        'pred_diagnosis': "Alzheimer's Disease (AD)" if label == 1 else 'Healthy Control (HC)',
        'confidence': (prob_ad if label == 1 else prob_control) * 100,
        'evaluated_clips': evaluated, 'total_clips': total,
        'votes_ad': votes_ad or 0, 'votes_control': votes_control or 0,
        'consensus_ratio': max(votes_ad or 0, votes_control or 0) / evaluated * 100,
    }


def _recording_summary(conversion):
    return {k: conversion.get(k) for k in ('source_format', 'source_fs', 'duration_s', 'source_channels', 'engine')}


def _evaluation_source(e, viewer):
    conversion = _json_or(e['conversion'], {})
    d = {
        'key': f'evaluation:{e["id"]}', 'source': 'evaluation', 'id': e['id'], 'created_at': e['created_at'],
        'total_clips': e['total_clips'],
        'prediction': _subject_level(e['prob_ad'], e['prob_control'], e['votes_ad'], e['votes_control'],
                                     e['evaluated_clips'], e['total_clips']),
        'spectral_metrics': {'avg_tar': e['avg_tar'], 'pt_tar': e['pt_tar'], 'slowing_index': e['slowing_index'],
                             'dominant_frequency_hz': e['dominant_frequency_hz']},
        'recording': _recording_summary(conversion),
        'csv_url': f'/api/studio/csv?source=evaluation&id={e["id"]}',
    }
    if viewer == 'doctor':
        d.update(group='Patient reports', patient={'id': e['patient_id'], 'name': e['patient_name'], 'code': e['patient_code']},
                 released=bool(e['released']), filename=e['original_filename'],
                 label=f'{e["patient_name"]} ({e["patient_code"]}) · Report #{e["id"]} · {e["created_at"][:10]}')
    else:
        d.update(group='Reports from my doctor', doctor_name=e['doctor_name'],
                 label=f'My EEG report · {e["created_at"][:10]}')
    return d


def _recording_source(r):
    conversion = _json_or(r['conversion'], {})
    analysis = _json_or(r['analysis'], {})
    pred = analysis.get('prediction')
    return {
        'key': f'recording:{r["id"]}', 'source': 'recording', 'id': r['id'], 'created_at': r['created_at'],
        'group': 'My uploads', 'label': f'{r["original_filename"]} · {r["created_at"][:10]}',
        'filename': r['original_filename'], 'upload_mode': r['upload_mode'], 'total_clips': r['total_clips'],
        'prediction': _subject_level(pred['prob_ad'], pred['prob_control'], pred['votes_ad'], pred['votes_control'],
                                     pred['evaluated_clips'], r['total_clips']) if pred else None,
        'spectral_metrics': analysis.get('spectral_metrics'),
        'recording': _recording_summary(conversion),
        'steps': conversion.get('steps', []), 'warnings': conversion.get('warnings', []),
        'rejected_clips': analysis.get('rejected_clips', 0),
        'csv_url': f'/api/studio/csv?source=recording&id={r["id"]}', 'can_delete': True,
    }


_DOCTOR_EVALUATIONS = ('SELECT e.*, p.name AS patient_name, p.patient_code FROM evaluations e '
                       'JOIN patients p ON p.id = e.patient_id WHERE e.doctor_id = ? AND p.removed_at IS NULL')
_PATIENT_EVALUATIONS = ('SELECT e.*, u.name AS doctor_name FROM evaluations e JOIN users u ON u.id = e.doctor_id '
                        'WHERE e.patient_id = ? AND e.released = 1')


def _studio_lookup(source, source_id):
    """(kind, row, viewer) for a source the logged-in account may open, or (None, None, error response)."""
    owner = studio_owner()
    if owner is None:
        return None, None, error('Please log in to open saved recordings.', 401)
    kind, oid, row = owner
    try:
        source_id = int(source_id)
    except (TypeError, ValueError):
        return None, None, error('Recording not found.', 404)
    db = get_db()
    found = None
    if source == 'recording':
        found = db.execute('SELECT * FROM studio_recordings WHERE id = ? AND owner_role = ? AND owner_id = ?',
                           (source_id, kind, oid)).fetchone()
        viewer = 'owner'
    elif source == 'evaluation':
        if kind == 'patient':
            found = db.execute(_PATIENT_EVALUATIONS + ' AND e.id = ?', (oid, source_id)).fetchone()
            viewer = 'patient'
        elif row['role'] == 'doctor':
            found = db.execute(_DOCTOR_EVALUATIONS + ' AND e.id = ?', (oid, source_id)).fetchone()
            viewer = 'doctor'
    if found is None:
        return None, None, error('Recording not found.', 404)
    return source, found, viewer


def _source_dict(kind, row, viewer):
    return _recording_source(row) if kind == 'recording' else _evaluation_source(row, viewer)


def _source_signal(kind, row):
    if kind == 'evaluation':
        return _signal_array(row)
    path = os.path.join(_state['upload_dir'], row['signal_filename'])
    return np.load(path, mmap_mode='r') if os.path.exists(path) else None


@portal.route('/api/studio/session', methods=['GET'])
def studio_session():
    """Who is using the Studio and which of their own recordings it can open."""
    owner = studio_owner()
    if owner is None:
        return jsonify({'role': None, 'name': None, 'sources': []})
    kind, oid, row = owner
    db = get_db()
    sources = []
    if kind == 'patient':
        role = 'patient'
        for e in db.execute(_PATIENT_EVALUATIONS + ' ORDER BY e.id DESC', (oid,)):
            sources.append(_evaluation_source(e, 'patient'))
    else:
        role = row['role']
        if role == 'doctor':
            for e in db.execute(_DOCTOR_EVALUATIONS + ' ORDER BY e.id DESC LIMIT 100', (oid,)):
                sources.append(_evaluation_source(e, 'doctor'))
    for r in db.execute('SELECT * FROM studio_recordings WHERE owner_role = ? AND owner_id = ? ORDER BY id DESC', (kind, oid)):
        sources.append(_recording_source(r))
    return jsonify({'role': role, 'name': row['name'], 'sources': sources})


@portal.route('/api/studio/source', methods=['GET'])
def studio_source():
    kind, row, viewer = _studio_lookup(request.args.get('source'), request.args.get('id'))
    if kind is None:
        return viewer
    return jsonify({'source': _source_dict(kind, row, viewer)})


@portal.route('/api/studio/clip', methods=['GET'])
def studio_clip():
    """One 1-second clip of a saved recording, in the same shape as /api/load-sample."""
    kind, row, viewer = _studio_lookup(request.args.get('source'), request.args.get('id'))
    if kind is None:
        return viewer
    arr = _source_signal(kind, row)
    if arr is None:
        return error('The recording file is missing on the server.', 404)
    total = max(1, len(arr) // 200)
    try:
        idx = min(max(int(request.args.get('clip_idx', 0)), 0), total - 1)
    except ValueError:
        return error('clip_idx must be a number.')
    clip = np.asarray(arr[idx * 200:(idx + 1) * 200], dtype=np.float32)
    if len(clip) < 200:
        clip = np.pad(clip, ((0, 200 - len(clip)), (0, 0)), mode='edge')
    described = _state['describe_clip'](clip)
    return jsonify({'clip_idx': idx, 'total_clips': total, 'sampling_rate': 200,
                    'channels': list(described['traces'].keys()), **described})


@portal.route('/api/studio/csv', methods=['GET'])
def studio_csv():
    """Download a recording converted to the machine-readable 16-channel CSV."""
    kind, row, viewer = _studio_lookup(request.args.get('source'), request.args.get('id'))
    if kind is None:
        return viewer
    arr = _source_signal(kind, row)
    if arr is None:
        return error('The recording file is missing on the server.', 404)
    if kind == 'recording':
        stem = re.sub(r'[^A-Za-z0-9_-]+', '_', os.path.splitext(row['original_filename'])[0]).strip('_')[:60] or 'recording'
        name = f'{stem}_16ch_200Hz.csv'
    else:
        name = f'eeg_report_{row["id"]}_16ch_200Hz.csv'
    return _csv_response(arr, name)


@portal.route('/api/studio/recordings', methods=['POST'])
def studio_upload():
    """Upload an EEG file to the Studio. mode=raw: a clinical recording that is
    converted to the model's format; mode=csv: an already machine-readable table."""
    owner = studio_owner()
    if owner is None:
        return error('Please log in to upload your own EEG data.', 401)
    kind, oid, _ = owner
    upload = request.files.get('file')
    if upload is None or not upload.filename:
        return error('Please choose an EEG file to upload.')
    converter = _state['eeg_import']
    mode = request.form.get('mode', 'raw')
    ext = os.path.splitext(upload.filename.lower())[1]
    if mode == 'csv':
        if ext not in STUDIO_TABLE_EXTENSIONS:
            return error('Choose a CSV file (or TSV/TXT) with one column per electrode. '
                         'For an EDF or other file straight from an EEG machine, pick "Raw EEG recording".')
    else:
        mode = 'raw'
        if ext not in converter.CLINICAL_EXTENSIONS:
            hint = ' For a CSV file, pick "CSV file".' if ext in converter.TABLE_EXTENSIONS else ''
            return error(f'Choose a raw EEG recording: {STUDIO_RAW_HINT}.{hint}')
    data_bytes = upload.read(MAX_UPLOAD_BYTES + 1)
    if len(data_bytes) > MAX_UPLOAD_BYTES:
        return error(f'File is too large (limit {MAX_UPLOAD_BYTES // (1024 * 1024)} MB).')
    fs_hint = None
    if mode == 'csv' and request.form.get('sampling_rate'):
        try:
            fs_hint = float(request.form['sampling_rate'])
            if not 20 <= fs_hint <= 20000:
                raise ValueError
        except ValueError:
            return error('Sampling rate must be a number of Hz between 20 and 20000.')
    try:
        arr, conversion = converter.convert_recording(upload.filename, data_bytes, fs_hint)
    except converter.EEGImportError as e:
        return error(str(e))
    except Exception as e:
        return error(f'Could not read this recording: {e}')
    if len(arr) < 200:
        return error('The recording is shorter than one second after conversion; the model needs at least 1 s.')
    good_clips, rejected = converter.clip_quality(arr, conversion['clinical'])
    if rejected:
        conversion['steps'].append(f'Skipped {rejected} clip{"s" if rejected != 1 else ""} with artefacts '
                                   '(over 500 µV or a flat channel)')
    try:
        analysis = _state['analyze_eeg_array'](arr, clip_indices=good_clips, max_clips=MAX_ANALYSED_CLIPS)
    except Exception as e:
        return error(f'The AI analysis failed: {e}')
    pred = analysis['prediction']
    if pred is not None:
        conversion['engine'] = analysis['engine']
        conversion['steps'].append(f'AI analysed {pred["evaluated_clips"]} clips spread across the recording (engine: {analysis["engine"]})')

    signal_name = f'studio_{uuid.uuid4().hex}.signal.npy'
    np.save(os.path.join(_state['upload_dir'], signal_name), arr)
    stored_analysis = {'prediction': pred, 'spectral_metrics': analysis['spectral_metrics'], 'rejected_clips': rejected}
    db = get_db()
    cur = db.execute(
        'INSERT INTO studio_recordings (owner_role, owner_id, original_filename, signal_filename, upload_mode, '
        'conversion, analysis, total_clips, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        (kind, oid, upload.filename[:200], signal_name, mode, json.dumps(conversion),
         json.dumps(stored_analysis, default=float), analysis['total_clips'], now()))
    db.commit()
    row = db.execute('SELECT * FROM studio_recordings WHERE id = ?', (cur.lastrowid,)).fetchone()
    return jsonify({'success': True, 'source': _recording_source(row)})


@portal.route('/api/studio/recordings/<int:recording_id>', methods=['DELETE'])
def studio_delete_recording(recording_id):
    kind, row, viewer = _studio_lookup('recording', recording_id)
    if kind is None:
        return viewer
    db = get_db()
    db.execute('DELETE FROM studio_recordings WHERE id = ?', (recording_id,))
    db.commit()
    _remove_uploads([row['signal_filename']])
    return jsonify({'success': True})
