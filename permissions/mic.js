const grantBtn = document.getElementById('grantBtn');
const statusEl = document.getElementById('status');

async function requestMic() {
  statusEl.className = 'status';
  statusEl.textContent = 'Requesting microphone permission…';
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    for (const track of stream.getTracks()) {
      track.stop();
    }
    statusEl.className = 'status ok';
    statusEl.textContent =
      'Microphone granted! You can close this tab and use VoiceGuide AI in the Side Panel. / മൈക്രോഫോൺ അനുമതി ലഭിച്ചു!';
    chrome.runtime.sendMessage({ type: 'VG_MIC_GRANTED' }).catch(() => {});
    setTimeout(() => {
      window.close();
    }, 1500);
  } catch (err) {
    statusEl.className = 'status err';
    statusEl.textContent = `Permission denied or unavailable: ${err?.message || err}`;
  }
}

grantBtn.addEventListener('click', requestMic);
// Try immediately on load in case Chrome allows direct prompt
requestMic();

