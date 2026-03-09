
const chat = document.getElementById('chat');
const input = document.getElementById('searchInput');
const sendBtn = document.getElementById('sendBtn');
const micBtn = document.getElementById('micBtn');

function addMessage(text, who = 'user', html = false) {
  const wrap = document.createElement('div');
  wrap.className = `msg ${who}`;
  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  if (html) {
    bubble.innerHTML = text;
  } else {
    bubble.textContent = text;
  }
  wrap.appendChild(bubble);
  chat.appendChild(wrap);
  chat.scrollTop = chat.scrollHeight;
}

function addTyping() {
  const wrap = document.createElement('div');
  wrap.className = 'msg bot typing';
  wrap.innerHTML = `<div class="bubble">
    <span class="dot"></span><span class="dot"></span><span class="dot"></span>
  </div>`;
  chat.appendChild(wrap);
  chat.scrollTop = chat.scrollHeight;
  return wrap;
}

async function searchLocation(query) {
  addMessage(query, 'user'); // show user input

  try {
    const res = await fetch("http://localhost:3000/api/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query })
    });

    const data = await res.json();
    addMessage(data.value, 'bot'); // show DB value in chat
  } catch (err) {
    addMessage("Error: " + err.message, 'bot');
  }
}
function speakText(text) {
  if (!('speechSynthesis' in window)) return;
  const utter = new SpeechSynthesisUtterance(text);
  utter.rate = 1.0;
  utter.pitch = 1.0;
  utter.lang = 'en-US';
  speechSynthesis.speak(utter);
}

sendBtn.addEventListener('click', () => {
  const q = input.value.trim();
  if (q) {
    console.log(q);
    searchLocation(q);
    input.value = '';
  }
});
input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const q = input.value.trim();
    if (q) {
      searchLocation(q);
      input.value = '';
    }
  }
});

micBtn.addEventListener('click', () => {
  if (!('webkitSpeechRecognition' in window)) {
    alert('Voice recognition not supported in this browser.');
    return;
  }
  const rec = new webkitSpeechRecognition();
  rec.lang = 'en-US';
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  rec.start();
  micBtn.classList.add('listening');
  rec.onresult = (e) => {
    const spoken = e.results.transcript;
    input.value = spoken;
    searchLocation(spoken);
  };
  rec.onerror = () => {
    addMessage('Voice recognition error. Please try again.', 'bot');
  };
  rec.onend = () => {
    micBtn.classList.remove('listening');
  };
});
// script.js

// Utility: append a message bubble to the chat
function appendMsg(sender, html) {
  const chat = document.getElementById('chat');
  const wrapper = document.createElement('div');
  wrapper.className = `msg ${sender}`;
  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.innerHTML = html;
  wrapper.appendChild(bubble);
  chat.appendChild(wrapper);
  chat.scrollTop = chat.scrollHeight;
}

// Map geolocation errors to friendly text
function formatGeoError(err) {
  // err.code: 1 PERMISSION_DENIED, 2 POSITION_UNAVAILABLE, 3 TIMEOUT
  switch (err.code) {
    case 1:
      return 'Location permission is blocked or was denied. Enable it in the site settings and try again.';
    case 2:
      return 'Location is currently unavailable. Move closer to a window or check device location services.';
    case 3:
      return 'Getting location took too long. Try again, or allow a longer timeout/high accuracy.';
    default:
      return `Location error: ${err.message || 'unknown cause'}`;
  }
}

// Request a single position with sensible defaults
function requestLocationOnce(options = {}) {
  const merged = {
    enableHighAccuracy: false, // toggle true only when needed
    timeout: 15000,            // reduce TIMEOUT errors while avoiding long waits
    maximumAge: 0,             // avoid stale positions for navigation
    ...options,
  };

  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Geolocation is not available in this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, merged);
  });
}

// Check permission state and listen for changes
async function getGeoPermissionStatus() {
  if (!('permissions' in navigator) || !navigator.permissions.query) return null;
  try {
    const status = await navigator.permissions.query({ name: 'geolocation' });
    return status;
  } catch {
    return null;
  }
}

async function ensurePermissionAndLocate() {
  const status = await getGeoPermissionStatus();

  if (status && status.state === 'denied') {
    appendMsg('bot', '<p>Location permission is denied for this site. Please enable it in browser settings and try again.</p>');
    return null;
  }

  try {
    // Attempt to fetch current position
    const pos = await requestLocationOnce({
      // Consider enabling high accuracy only for turn-by-turn navigation
      enableHighAccuracy: false,
      timeout: 15000,
      maximumAge: 0,
    });

    const { latitude, longitude, accuracy } = pos.coords;
    appendMsg(
      'bot',
      `<p>Got current location:</p><p><strong>Lat:</strong> ${latitude.toFixed(6)}, <strong>Lng:</strong> ${longitude.toFixed(6)} (±${Math.round(accuracy)}m)</p>`
    );
    return pos;
  } catch (err) {
    appendMsg('bot', `<p>${formatGeoError(err)}</p>`);
    return null;
  }
}

// Wire up UI
window.addEventListener('DOMContentLoaded', async () => {
  const micBtn = document.getElementById('micBtn');
  const sendBtn = document.getElementById('sendBtn');
  const searchInput = document.getElementById('searchInput');
  const locBtn = document.getElementById('locBtn'); // optional, see HTML hook below

  // Listen for permission changes to keep UI in sync
  const status = await getGeoPermissionStatus();
  if (status) {
    status.onchange = () => {
      appendMsg('bot', `<p>Location permission changed to: <strong>${status.state}</strong>.</p>`);
    };
  }

  // Optional: trigger geolocation when pressing a "Use location" button
  if (locBtn) {
    locBtn.addEventListener('click', () => {
      appendMsg('bot', '<p>Fetching current location…</p>');
      ensurePermissionAndLocate();
    });
  }

  // Example: when search is empty but user taps Search, try location to help suggest nearby places
  if (sendBtn) {
    sendBtn.addEventListener('click', async () => {
      const query = (searchInput.value || '').trim();
      if (!query) {
        appendMsg('bot', '<p>No query entered. Using current location to suggest nearby places…</p>');
        const pos = await ensurePermissionAndLocate();
        if (!pos) return;
        // TODO: pass pos.coords to campus POI search
      } else {
        // TODO: handle normal text search for on-campus locations
      }
    });
  }
});
