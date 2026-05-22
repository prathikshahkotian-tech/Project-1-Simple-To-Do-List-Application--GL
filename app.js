// ── SYSTEM SETTINGS (localStorage) ────────────────
const Settings = {
  defaults: { helpline: '8073879370', officerId: 'officer', officerPass: '1234' },
  get()  { return { ...this.defaults, ...JSON.parse(localStorage.getItem('sl_settings') || '{}') }; },
  save(obj) {
    const cur = this.get();
    localStorage.setItem('sl_settings', JSON.stringify({ ...cur, ...obj }));
    refreshHelplineDisplay();
  },
  getHelpline() { return this.get().helpline; },
  getOfficerCreds() { const s = this.get(); return { id: s.officerId, pass: s.officerPass }; }
};

function refreshHelplineDisplay() {
  const num = Settings.getHelpline();
  const els = ['home-helpline-number','officer-helpline-number','settings-phone-value'];
  els.forEach(id => { const el = document.getElementById(id); if (el) el.textContent = num; });
  const meta = document.getElementById('settings-phone-meta');
  if (meta) meta.innerHTML = `<span class="phone-registered"><i class="fas fa-check-circle"></i> Active · Last saved: ${new Date().toLocaleString()}</span>`;
  const stats = document.getElementById('settings-data-stats');
  if (stats) {
    const g = Ledger.get().length, c = CallLog.get().length;
    stats.innerHTML = `📋 ${g} Grievances &nbsp;·&nbsp; 📞 ${c} Calls logged`;
  }
}

const HELPLINE = { toString() { return Settings.getHelpline(); } };

// ── TRUST HASH ───────────────────────────────────
const W = {
  a:['blue','gold','teal','rose','amber','coral','jade','slate','ivory','dusk'],
  b:['water','river','cloud','stone','forest','valley','peak','wind','flame','rain'],
  c:['swift','steady','calm','bright','clear','bold','wise','sure','quiet','keen'],
  d:['eagle','bear','crane','wolf','hawk','tiger','fox','lion','dove','stag']
};
function genHash(){
  const p=a=>a[Math.floor(Math.random()*a.length)];
  return`${p(W.a)}-${p(W.b)}-${p(W.c)}-${p(W.d)}`;
}

// ── LEDGER (localStorage) ─────────────────────────
const Ledger={
  get:()=>JSON.parse(localStorage.getItem('sl_g')||'[]'),
  save(l){localStorage.setItem('sl_g',JSON.stringify(l))},
  add(item){
    const l=this.get();
    const g={...item,id:'SL-'+Date.now(),trustHash:genHash(),status:'reported',
      viewed:false,timestamp:Date.now(),dateStr:new Date().toLocaleString(),
      proofNote:null,source:item.source||'web'};
    l.unshift(g);this.save(l);return g;
  },
  update(id,u){const l=this.get().map(g=>g.id===id?{...g,...u}:g);this.save(l)},
  byHash(h){return this.get().find(g=>g.trustHash.toLowerCase()===h.toLowerCase())}
};

// ── CALLS LOG (localStorage) ──────────────────────
const CallLog={
  get:()=>JSON.parse(localStorage.getItem('sl_calls')||'[]'),
  save(l){localStorage.setItem('sl_calls',JSON.stringify(l))},
  add(item){
    const l=this.get();
    const c={...item,id:'CALL-'+Date.now(),timestamp:Date.now(),
      dateStr:new Date().toLocaleString(),status:'received'};
    l.unshift(c);this.save(l);return c;
  },
  link(callId,grievanceId){
    const l=this.get().map(c=>c.id===callId?{...c,grievanceId,status:'filed'}:c);
    this.save(l);
  }
};

// ── ROUTING ───────────────────────────────────────
window.showView=function(id){
  document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));
  const t=document.getElementById(id);
  if(t){
    t.classList.add('active');
    if(id==='view-track')renderPublicBoard();
    if(id==='view-officer-dash'){renderGrievanceTab();renderCallsTab();}
  }
};

// ── FORM STEPPER ──────────────────────────────────
let curHash='', voiceTxt='';

window.formNext=function(n){
  if(n===2){
    if(!$('f-name').value.trim()||!$('f-location').value.trim()||!$('f-phone').value.trim())
      return alert('Please fill all identity fields.');
  }
  if(n===3){
    if(!document.querySelector('input[name="cat"]:checked'))
      return alert('Please select a category.');
  }
  if(n===4){
    if(!$('f-desc').value.trim()&&!voiceTxt)
      return alert('Please add a description or record a voice note.');
    curHash=genHash();
    $('trust-hash-display').textContent=curHash;
  }
  document.querySelectorAll('.fstep').forEach(s=>s.classList.remove('active'));
  document.getElementById('fstep-'+n).classList.add('active');
  document.querySelectorAll('.spill').forEach(p=>p.classList.toggle('active',+p.dataset.s===n));
};

function resetForm(){
  document.getElementById('grievance-form').reset();
  voiceTxt='';curHash='';
  $('f-desc').value='';
  window.formNext(1);
}

$('grievance-form').addEventListener('submit',e=>{
  e.preventDefault();
  const cat=document.querySelector('input[name="cat"]:checked').value;
  const g=Ledger.add({
    name:$('f-name').value.trim(),
    location:$('f-location').value.trim(),
    phone:$('f-phone').value.trim(),
    category:cat,
    description:$('f-desc').value.trim()||voiceTxt,
    source:'web'
  });
  $('success-hash-display').textContent=g.trustHash;
  resetForm();
  showView('view-success');
});

// ── TRACK ─────────────────────────────────────────
window.trackGrievance=function(){
  const h=$('track-input').value.trim();
  const g=Ledger.byHash(h);
  const el=$('track-result');
  el.innerHTML=g?buildGrievanceCard(g,false):'<div class="grievance-card">❌ No grievance found. Check your Trust Hash.</div>';
  el.classList.remove('hidden');
};

// ── PUBLIC BOARD ──────────────────────────────────
function renderPublicBoard(){
  const el=$('public-board');if(!el)return;
  const list=Ledger.get();
  el.innerHTML=list.length
    ?list.slice(0,8).map(g=>buildGrievanceCard(g,false)).join('')
    :'<p style="color:var(--muted)">No grievances yet.</p>';
}

// ── CARD BUILDER ──────────────────────────────────
function buildGrievanceCard(g,full){
  const stage={reported:0,verified:1,resolved:2}[g.status]??0;
  const labels=['Reported','Verified','Resolved'];
  const tracker=[0,1,2].map(i=>`
    <div class="pt-stage">
      <div class="pt-dot ${i<stage?'done':i===stage?'active':''}">${i<stage?'✓':i+1}</div>
      <div class="pt-label">${labels[i]}</div>
    </div>${i<2?`<div class="pt-line ${i<stage?'done':''}"></div>`:''}`).join('');

  const srcBadge=g.source==='call'
    ?`<span class="ai-tag"><i class="fas fa-phone"></i> Via Call</span>`:'';

  return`<div class="grievance-card">
    <div class="gc-top">
      <div><div class="gc-id">${g.id} · ${g.dateStr}${srcBadge}</div>
      ${full?`<div style="font-size:.8rem;margin-top:.2rem">📍 ${g.location||'N/A'}</div>`:''}</div>
      <div class="gc-cat">${g.category.toUpperCase()}</div>
    </div>
    <div class="gc-desc">${g.description}</div>
    <div class="progress-tracker">${tracker}</div>
    ${g.proofNote?`<div class="proof-badge"><i class="fas fa-check-circle"></i> ${g.proofNote.slice(0,80)}</div>`:''}
    <div class="gc-meta">
      <span>🔐 ${g.trustHash}</span>
      ${full?`<span>👤 ${g.name} · ${g.phone}</span>`:''}
    </div>
  </div>`;
}

// ── OFFICER ───────────────────────────────────────
let officerIn=false, pendingProofId=null;

window.officerLogin=function(){
  const creds = Settings.getOfficerCreds();
  if($('o-id').value.trim()===creds.id && $('o-pass').value.trim()===creds.pass){
    officerIn=true;$('login-error').classList.add('hidden');
    showView('view-officer-dash');
  }else{$('login-error').classList.remove('hidden');}
};
window.officerLogout=function(){officerIn=false;showView('view-home');};

// ── SETTINGS TAB ──────────────────────────────────
window.switchTab=function(tab){
  document.querySelectorAll('.dash-tab').forEach(t=>t.classList.remove('active'));
  document.querySelectorAll('.tab-panel').forEach(p=>p.classList.remove('active'));
  document.getElementById('tab-'+tab).classList.add('active');
  document.getElementById('panel-'+tab).classList.add('active');
  if(tab==='calls')renderCallsTab();
  if(tab==='grievances')renderGrievanceTab();
  if(tab==='settings')renderSettingsTab();
};

function renderSettingsTab(){
  refreshHelplineDisplay();
  const s = Settings.get();
  if($('settings-officer-id')) $('settings-officer-id').placeholder = `Current: ${s.officerId}`;
}

// ── PHONE SETTINGS MODAL ──────────────────────────
window.showPhoneSettingsModal=function(){
  const current = Settings.getHelpline();
  $('phone-setting-input').value = current;
  $('phone-preview').textContent = `Preview: +91 ${current}`;
  $('phone-save-msg').classList.add('hidden');
  $('phone-settings-modal').classList.remove('hidden');
};

window.hidePhoneSettingsModal=function(){
  $('phone-settings-modal').classList.add('hidden');
};

// Live preview as user types
document.getElementById('phone-setting-input').addEventListener('input', function(){
  const val = this.value.replace(/\D/g,'');
  $('phone-preview').textContent = val.length > 0 ? `Preview: +91 ${val}` : 'Preview: —';
});

window.saveHelplineNumber=function(){
  const raw = $('phone-setting-input').value.replace(/\D/g,'');
  if(raw.length < 8 || raw.length > 12){
    alert('Please enter a valid phone number (8–12 digits).');
    return;
  }
  Settings.save({ helpline: raw });
  const msg = $('phone-save-msg');
  msg.innerHTML = `<i class="fas fa-check-circle"></i> Helpline number <strong>${raw}</strong> saved & activated!`;
  msg.classList.remove('hidden');
  setTimeout(hidePhoneSettingsModal, 1800);
};

// ── OFFICER CREDENTIALS UPDATE ─────────────────────
window.saveOfficerCredentials=function(){
  const newId   = $('settings-officer-id').value.trim();
  const newPass = $('settings-officer-pass').value.trim();
  const updates = {};
  if(newId)   updates.officerId   = newId;
  if(newPass) updates.officerPass = newPass;
  if(!newId && !newPass){ alert('Enter at least one field to update.'); return; }
  Settings.save(updates);
  const msg = $('settings-cred-msg');
  msg.textContent = '✅ Credentials updated successfully!';
  msg.classList.remove('hidden');
  $('settings-officer-id').value = '';
  $('settings-officer-pass').value = '';
  setTimeout(()=>msg.classList.add('hidden'), 3000);
};

// ── DATA EXPORT ────────────────────────────────────
window.exportData=function(){
  const payload = { grievances: Ledger.get(), calls: CallLog.get(), settings: Settings.get(), exported: new Date().toISOString() };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `sentinel-ledger-export-${Date.now()}.json`;
  a.click();
};

window.renderGrievanceTab=function(){
  if(!officerIn)return;
  const dept=$('officer-dept').value;
  const all=Ledger.get();
  const list=dept==='all'?all:all.filter(g=>g.category===dept);

  // auto-mark viewed/verified
  list.forEach(g=>{
    if(!g.viewed)Ledger.update(g.id,{viewed:true,status:g.status==='reported'?'verified':g.status});
  });
  const fresh=dept==='all'?Ledger.get():Ledger.get().filter(g=>g.category===dept);

  const st={total:fresh.length,verified:fresh.filter(g=>g.status==='verified').length,
    resolved:fresh.filter(g=>g.status==='resolved').length,calls:CallLog.get().length};

  $('officer-stats').innerHTML=`
    <div class="stat-box"><div class="stat-num">${st.total}</div><div class="stat-lbl">Total</div></div>
    <div class="stat-box"><div class="stat-num">${st.verified}</div><div class="stat-lbl">In Progress</div></div>
    <div class="stat-box"><div class="stat-num">${st.resolved}</div><div class="stat-lbl">Resolved</div></div>
    <div class="stat-box"><div class="stat-num">${st.calls}</div><div class="stat-lbl">📞 Calls</div></div>`;

  $('officer-list').innerHTML=fresh.length
    ?fresh.map(g=>`
      <div class="officer-card-item">
        <div class="gc-top">
          <div><div class="gc-id">${g.id} ${g.source==='call'?'<span class="ai-tag"><i class="fas fa-phone"></i> Via Call</span>':''}</div>
            <div class="oc-user">👤 ${g.name||'Anonymous'} · ${g.phone||'N/A'} · 📍 ${g.location||'N/A'}</div></div>
          <span class="gc-cat">${g.category.toUpperCase()}</span>
        </div>
        <div class="gc-desc">${g.description}</div>
        <div class="progress-tracker">${buildTrackerHTML(g)}</div>
        ${g.proofNote?`<div class="proof-badge"><i class="fas fa-check-circle"></i> ${g.proofNote}</div>`:''}
        <div class="oc-actions">
          ${g.status==='verified'?`<button class="btn-orange" onclick="setStatus('${g.id}','verified')"><i class="fas fa-play"></i> In Progress</button>`:'' }
          ${g.status==='verified'||g.status==='reported'?`<button class="btn-green" onclick="openProofModal('${g.id}')"><i class="fas fa-check"></i> Mark Resolved</button>`:''}
          ${g.status==='resolved'?'<span class="badge" style="padding:.4rem .8rem;font-size:.85rem">✅ Resolved</span>':''}
        </div>
      </div>`).join('')
    :'<p style="color:var(--muted)">No grievances for this department.</p>';
};

// ── CALLS TAB ─────────────────────────────────────
function renderCallsTab(){
  const calls=CallLog.get();
  const filed=calls.filter(c=>c.status==='filed').length;

  $('call-stats').innerHTML=`
    <div class="stat-box"><div class="stat-num">${calls.length}</div><div class="stat-lbl">Total Calls</div></div>
    <div class="stat-box"><div class="stat-num">${filed}</div><div class="stat-lbl">Auto-Filed</div></div>
    <div class="stat-box"><div class="stat-num">${calls.length-filed}</div><div class="stat-lbl">Pending Review</div></div>
    <div class="stat-box"><div class="stat-num">${HELPLINE}</div><div class="stat-lbl">Helpline No.</div></div>`;

  $('calls-list').innerHTML=calls.length
    ?calls.map(c=>`
      <div class="call-card ${c.status==='filed'?'filed':'incoming'}">
        <div class="call-top">
          <div class="call-number"><i class="fas fa-phone-volume"></i>${c.callerPhone||'Unknown'}
            ${c.callerName?`<span style="font-size:.85rem;color:var(--muted)">· ${c.callerName}</span>`:''}
            <span class="ai-tag"><i class="fas fa-robot"></i> AI Recorded</span>
          </div>
          <div class="call-time">${c.dateStr}</div>
        </div>
        <div class="call-transcript">"${c.transcript}"</div>
        ${c.detectedCategory?`<div style="font-size:.78rem;color:var(--muted);margin-bottom:.4rem">🏷️ Detected: <strong>${c.detectedCategory.toUpperCase()}</strong></div>`:''}
        <div class="call-filed-tag ${c.status==='filed'?'':'pending'}">
          ${c.status==='filed'
            ?`<i class="fas fa-check-circle"></i> Complaint Auto-Filed · ${c.grievanceId||''}`
            :`<i class="fas fa-clock"></i> Awaiting Auto-Filing`}
        </div>
        ${c.status!=='filed'?`<button class="btn-green" style="margin-top:.75rem" onclick="manualFileCall('${c.id}')"><i class="fas fa-file-circle-plus"></i> File Complaint Now</button>`:''}
      </div>`).join('')
    :'<div style="color:var(--muted);text-align:center;padding:2rem">No calls recorded yet. Click "Simulate Incoming Call" to test.</div>';
}

window.manualFileCall=function(callId){
  const call=CallLog.get().find(c=>c.id===callId);
  if(!call)return;
  const cat=call.detectedCategory||'other';
  const g=Ledger.add({
    name:call.callerName||'Voice Caller',
    phone:call.callerPhone||'Unknown',
    location:'Via Helpline Call',
    category:cat,
    description:call.transcript,
    source:'call'
  });
  CallLog.link(callId,g.id);
  renderCallsTab();
  alert(`Filed as ${g.id} with Trust Hash: ${g.trustHash}`);
};

// ── PROOF MODAL ───────────────────────────────────
window.openProofModal=function(id){
  pendingProofId=id;
  $('proof-note').value='';$('proof-img').value='';
  $('proof-img-preview').innerHTML='';$('proof-img-preview').classList.add('hidden');
  $('proof-modal').classList.remove('hidden');
};
window.hideProofModal=function(){$('proof-modal').classList.add('hidden');pendingProofId=null;};

$('proof-img').addEventListener('change',function(){
  const file=this.files[0];if(!file)return;
  const r=new FileReader();
  r.onload=e=>{const p=$('proof-img-preview');p.innerHTML=`<img src="${e.target.result}"/>`;p.classList.remove('hidden');};
  r.readAsDataURL(file);
});

window.submitProof=function(){
  const note=$('proof-note').value.trim();
  if(!note)return alert('Please add a completion note.');
  Ledger.update(pendingProofId,{status:'resolved',proofNote:note});
  hideProofModal();renderGrievanceTab();
};

window.setStatus=function(id,s){Ledger.update(id,{status:s});renderGrievanceTab();};

// ── VOICE RECORDING (Shared) ──────────────────────
let activeRecognition=null, isRecording=false;

window.toggleVoiceRecord=function(btnId,statusId,waveId,transId,targetId){
  const btn=$(btnId),st=$(statusId),wave=$(waveId),tr=$(transId);
  if(isRecording){
    activeRecognition&&activeRecognition.stop();
    isRecording=false;
    btn.className='vbtn';btn.innerHTML='<i class="fas fa-microphone"></i> Start Recording';
    wave.classList.add('hidden');st.textContent='Recording stopped.';
    return;
  }
  if(!('SpeechRecognition' in window||'webkitSpeechRecognition' in window)){
    st.textContent='Voice not supported — please type.';return;
  }
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  activeRecognition=new SR();
  activeRecognition.continuous=true;activeRecognition.interimResults=true;activeRecognition.lang='en-IN';
  activeRecognition.onstart=()=>{
    isRecording=true;btn.className='vbtn recording';
    btn.innerHTML='<i class="fas fa-stop"></i> Stop Recording';
    wave.classList.remove('hidden');st.textContent='Listening...';tr.classList.add('hidden');
  };
  activeRecognition.onresult=e=>{
    let fin='',interim='';
    for(let i=e.resultIndex;i<e.results.length;i++){
      if(e.results[i].isFinal)fin+=e.results[i][0].transcript;
      else interim+=e.results[i][0].transcript;
    }
    if(fin){voiceTxt+=' '+fin;if($(targetId))$(targetId).value=voiceTxt.trim();}
    tr.textContent='"'+(voiceTxt+interim).trim()+'"';tr.classList.remove('hidden');
  };
  activeRecognition.onerror=err=>{
    st.textContent='Error: '+err.error+'. Please type instead.';
    isRecording=false;wave.classList.add('hidden');
    btn.className='vbtn';btn.innerHTML='<i class="fas fa-microphone"></i> Start Recording';
  };
  activeRecognition.onend=()=>{if(isRecording)activeRecognition.start();};
  activeRecognition.start();
};

// ── VOICE-LINK MODAL (Call Simulation) ───────────
let vlRecognition=null, vlCallId=null, vlTranscript='';

window.showVoiceLinkModal=function(){
  $('voicelink-modal').classList.remove('hidden');
  resetVLSim();
};
window.hideVoiceLinkModal=function(){
  $('voicelink-modal').classList.add('hidden');
  vlRecognition&&vlRecognition.abort();
};
window.resetVLSim=function(){
  $('vl-step-1').classList.remove('hidden');
  $('vl-step-2').classList.add('hidden');
  $('vl-step-3').classList.add('hidden');
  $('vl-filed-card').classList.add('hidden');
  $('vl-live-transcript').textContent='';
  vlTranscript='';vlCallId=null;
};

window.startVLSim=function(){
  $('vl-step-1').classList.add('hidden');
  $('vl-step-2').classList.remove('hidden');
  vlTranscript='';

  if(!('SpeechRecognition' in window||'webkitSpeechRecognition' in window)){
    vlTranscript='There is no water supply in my area for 3 days. The pipes are broken near the main road.';
    $('vl-live-transcript').textContent='"'+vlTranscript+'"';
    setTimeout(endVLCall,1500);
    return;
  }

  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  vlRecognition=new SR();
  vlRecognition.continuous=true;vlRecognition.interimResults=true;vlRecognition.lang='en-IN';
  vlRecognition.onresult=e=>{
    let fin='',interim='';
    for(let i=e.resultIndex;i<e.results.length;i++){
      if(e.results[i].isFinal)fin+=e.results[i][0].transcript;
      else interim+=e.results[i][0].transcript;
    }
    if(fin)vlTranscript+=' '+fin;
    $('vl-live-transcript').textContent='"'+(vlTranscript+interim).trim()+'"';
  };
  vlRecognition.onerror=()=>endVLCall();
  vlRecognition.onend=()=>{if(vlTranscript)endVLCall();};
  vlRecognition.start();
};

window.stopVLCall=function(){
  vlRecognition&&vlRecognition.stop();
  if(vlTranscript)setTimeout(endVLCall,500);
};

function endVLCall(){
  vlRecognition&&vlRecognition.abort();
  if(!vlTranscript.trim())vlTranscript='[No speech detected — manual review required]';

  const callerPhone=$('vl-caller-phone').value.trim()||'Unknown';
  const callerName=$('vl-caller-name').value.trim()||'Voice Caller';
  const cat=detectCategory(vlTranscript);

  // Log the call
  const call=CallLog.add({callerPhone,callerName,transcript:vlTranscript.trim(),detectedCategory:cat});
  vlCallId=call.id;

  // Auto-file grievance
  const g=Ledger.add({
    name:callerName,phone:callerPhone,
    location:'Via Helpline '+HELPLINE,
    category:cat,description:vlTranscript.trim(),source:'call'
  });
  CallLog.link(call.id,g.id);

  // Show result
  $('vl-step-2').classList.add('hidden');
  $('vl-step-3').classList.remove('hidden');

  $('vl-response').innerHTML=`
    ✅ <strong>Call Recorded.</strong> AI has detected this as a <strong>${cat.toUpperCase()}</strong> issue and filed a complaint automatically.<br><br>
    "Thank you ${callerName}. Your complaint has been registered. Your reference number is <strong>${g.id}</strong>. 
    You can track it using the code: <strong>${g.trustHash}</strong>."`;

  $('vl-filed-card').innerHTML=`
    <strong>🗂️ Auto-Filed Complaint</strong><br>
    ID: ${g.id}<br>Trust Hash: <strong>${g.trustHash}</strong><br>
    Category: ${cat.toUpperCase()}<br>Description: ${vlTranscript.trim().slice(0,100)}...`;
  $('vl-filed-card').classList.remove('hidden');

  // Speak response
  if('speechSynthesis' in window){
    const utt=new SpeechSynthesisUtterance(
      `Thank you ${callerName}. Your complaint has been registered as ${cat} issue. 
       Your reference number is ${g.id}. Track it using the trust hash: ${g.trustHash}.`);
    utt.lang='en-IN';utt.rate=0.9;
    speechSynthesis.cancel();speechSynthesis.speak(utt);
  }

  // Refresh call center if open
  if(document.getElementById('panel-calls').classList.contains('active'))renderCallsTab();
}

// ── AI CATEGORY DETECTION ─────────────────────────
function detectCategory(text){
  const t=text.toLowerCase();
  if(/water|pipe|supply|drain|flood|sewage/.test(t))return'water';
  if(/electric|power|light|current|voltage|transformer/.test(t))return'electricity';
  if(/road|pothole|traffic|bridge|footpath|signal/.test(t))return'road';
  if(/garbage|waste|trash|clean|sanit|dump/.test(t))return'sanitation';
  if(/hospital|health|medicine|doctor|clinic|sick/.test(t))return'health';
  return'other';
}

// ── TRACKER HTML ──────────────────────────────────
function buildTrackerHTML(g){
  const stage={reported:0,verified:1,resolved:2}[g.status]??0;
  const labels=['Reported','Verified','Resolved'];
  return[0,1,2].map(i=>`
    <div class="pt-stage">
      <div class="pt-dot ${i<stage?'done':i===stage?'active':''}">${i<stage?'✓':i+1}</div>
      <div class="pt-label">${labels[i]}</div>
    </div>${i<2?`<div class="pt-line ${i<stage?'done':''}"></div>`:''}`).join('');
}

// ── UTILS ─────────────────────────────────────────
function $(id){return document.getElementById(id);}
window.renderOfficerDash=renderGrievanceTab;
$('officer-dept').addEventListener('change',renderGrievanceTab);

// ── BOOT ──────────────────────────────────────────
showView('view-home');
