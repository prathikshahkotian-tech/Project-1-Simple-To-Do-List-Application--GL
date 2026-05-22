"""
Sentinel Ledger — Python Flask Backend
Helpline: 8073879370
Twilio webhook receiver + grievance API

Setup:
  pip install flask flask-cors twilio
  python server.py

For real Twilio integration:
  1. Sign up at twilio.com
  2. Buy/configure a number and point its Voice webhook to:
     http://<your-ngrok-url>/twilio/incoming
  3. Set TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN below
"""

import json
import os
import datetime
import time
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS

# ── CONFIG ──────────────────────────────────────────
HELPLINE      = '8073879370'
TWILIO_SID    = os.getenv('TWILIO_ACCOUNT_SID', 'YOUR_TWILIO_SID')
TWILIO_TOKEN  = os.getenv('TWILIO_AUTH_TOKEN',  'YOUR_TWILIO_TOKEN')
DATA_FILE     = 'grievances.json'
CALLS_FILE    = 'calls.json'

app = Flask(__name__, static_folder='.')
CORS(app)

# ── FILE HELPERS ─────────────────────────────────────
def load(f):
    if not os.path.exists(f):
        return []
    with open(f) as fp:
        return json.load(fp)

def save(f, data):
    with open(f, 'w') as fp:
        json.dump(data, fp, indent=2)

def gen_hash():
    import random
    a = ['blue','gold','teal','rose','amber','coral','jade','slate','ivory','dusk']
    b = ['water','river','cloud','stone','forest','valley','peak','wind','flame','rain']
    c = ['swift','steady','calm','bright','clear','bold','wise','sure','quiet','keen']
    d = ['eagle','bear','crane','wolf','hawk','tiger','fox','lion','dove','stag']
    return f"{random.choice(a)}-{random.choice(b)}-{random.choice(c)}-{random.choice(d)}"

def detect_category(text):
    t = text.lower()
    if any(w in t for w in ['water','pipe','supply','drain','flood','sewage']): return 'water'
    if any(w in t for w in ['electric','power','light','current','voltage']):   return 'electricity'
    if any(w in t for w in ['road','pothole','traffic','bridge','footpath']):   return 'road'
    if any(w in t for w in ['garbage','waste','trash','clean','sanit','dump']): return 'sanitation'
    if any(w in t for w in ['hospital','health','medicine','doctor','clinic']):  return 'health'
    return 'other'

# ── GRIEVANCE API ─────────────────────────────────────
@app.route('/api/grievances', methods=['GET'])
def get_grievances():
    return jsonify(load(DATA_FILE))

@app.route('/api/grievances', methods=['POST'])
def add_grievance():
    body = request.json
    g = {**body,
         'id': 'SL-' + str(int(time.time()*1000)),
         'trustHash': gen_hash(),
         'status': 'reported',
         'viewed': False,
         'timestamp': int(time.time()*1000),
         'dateStr': datetime.datetime.now().strftime('%d/%m/%Y, %H:%M:%S'),
         'proofNote': None,
         'source': body.get('source','web')}
    data = load(DATA_FILE); data.insert(0, g); save(DATA_FILE, data)
    return jsonify(g), 201

@app.route('/api/grievances/<gid>', methods=['PATCH'])
def update_grievance(gid):
    data = load(DATA_FILE)
    data = [{**g, **request.json} if g['id']==gid else g for g in data]
    save(DATA_FILE, data)
    return jsonify({'ok': True})

# ── CALLS API ─────────────────────────────────────────
@app.route('/api/calls', methods=['GET'])
def get_calls():
    return jsonify(load(CALLS_FILE))

@app.route('/api/calls', methods=['POST'])
def add_call():
    body = request.json
    c = {**body,
         'id': 'CALL-'+str(int(time.time()*1000)),
         'timestamp': int(time.time()*1000),
         'dateStr': datetime.datetime.now().strftime('%d/%m/%Y, %H:%M:%S'),
         'status': 'received'}
    data = load(CALLS_FILE); data.insert(0, c); save(CALLS_FILE, data)
    return jsonify(c), 201

# ── TWILIO WEBHOOKS ───────────────────────────────────
@app.route('/twilio/incoming', methods=['POST'])
def twilio_incoming():
    """Called by Twilio when someone calls 8073879370"""
    caller = request.form.get('From','Unknown')
    twiml = f"""<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="Polly.Aditi" language="hi-IN">
    Welcome to Sentinel Ledger community helpline. 
    After the beep, please describe your problem clearly. 
    Press hash when done.
  </Say>
  <Record maxLength="120" finishOnKey="#" 
          transcribe="true"
          transcribeCallback="/twilio/transcription"
          action="/twilio/recorded"/>
</Response>"""
    # Log the incoming call
    calls = load(CALLS_FILE)
    call = {'id': 'CALL-'+str(int(time.time()*1000)),
            'callerPhone': caller, 'callerName': 'Voice Caller',
            'transcript': '', 'detectedCategory': None,
            'timestamp': int(time.time()*1000),
            'dateStr': datetime.datetime.now().strftime('%d/%m/%Y, %H:%M:%S'),
            'status': 'recording', 'callSid': request.form.get('CallSid','')}
    calls.insert(0, call); save(CALLS_FILE, calls)
    return twiml, 200, {'Content-Type': 'text/xml'}

@app.route('/twilio/transcription', methods=['POST'])
def twilio_transcription():
    """Twilio sends transcript here after recording ends"""
    transcript = request.form.get('TranscriptionText','')
    call_sid   = request.form.get('CallSid','')
    category   = detect_category(transcript)

    # Find matching call
    calls = load(CALLS_FILE)
    for c in calls:
        if c.get('callSid') == call_sid:
            c['transcript'] = transcript
            c['detectedCategory'] = category

    # Auto-file grievance
    g = {'name':'Voice Caller','phone':next((c['callerPhone'] for c in calls if c.get('callSid')==call_sid),'Unknown'),
         'location':f'Via Helpline {HELPLINE}','category':category,
         'description':transcript,'source':'call'}
    data = load(DATA_FILE)
    g.update({'id':'SL-'+str(int(time.time()*1000)),'trustHash':gen_hash(),
              'status':'reported','viewed':False,'timestamp':int(time.time()*1000),
              'dateStr':datetime.datetime.now().strftime('%d/%m/%Y, %H:%M:%S'),'proofNote':None})
    data.insert(0,g); save(DATA_FILE, data)

    # Link call to grievance
    for c in calls:
        if c.get('callSid') == call_sid:
            c['grievanceId'] = g['id']; c['status'] = 'filed'
    save(CALLS_FILE, calls)
    return '', 204

@app.route('/twilio/recorded', methods=['POST'])
def twilio_recorded():
    """Confirmation after recording completes"""
    twiml = """<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="Polly.Aditi" language="hi-IN">
    Thank you. Your complaint has been recorded and will be reviewed by our team shortly.
    You will receive an update on your phone. Thank you for calling Sentinel Ledger.
  </Say>
  <Hangup/>
</Response>"""
    return twiml, 200, {'Content-Type': 'text/xml'}

# ── STATIC FILES ──────────────────────────────────────
@app.route('/')
def index():
    return send_from_directory('.', 'index.html')

@app.route('/<path:p>')
def static_files(p):
    return send_from_directory('.', p)

if __name__ == '__main__':
    print(f"\n{'='*50}")
    print(f"  Sentinel Ledger Backend")
    print(f"  Helpline: {HELPLINE}")
    print(f"  Running at: http://localhost:3000")
    print(f"  Twilio webhook: http://<ngrok>/twilio/incoming")
    print(f"{'='*50}\n")
    app.run(port=3000, debug=True)
