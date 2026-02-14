let startTime = 0;

// --- BUTTON LISTENERS ---

// 1. Mark Start
document.getElementById("btnMarkStart").addEventListener("click", async () => {
  const tab = await getActiveTab();
  chrome.tabs.sendMessage(tab.id, { action: "getTime" }, (response) => {
    if (chrome.runtime.lastError) {
      document.getElementById("status").innerText = "Error: Refresh the video page!";
      return;
    }
    
    if (response && response.status === "success") {
      startTime = response.time;
      document.getElementById("status").innerText = `Start set at ${formatTime(startTime)}`;
    } else {
      document.getElementById("status").innerText = "No video found on page.";
    }
  });
});

// 2. Mark End & Save
document.getElementById("btnMarkEnd").addEventListener("click", async () => {
  const tab = await getActiveTab();
  chrome.tabs.sendMessage(tab.id, { action: "getTime" }, (response) => {
    if (response && response.status === "success") {
      const endTime = response.time;
      
      // Basic validation: End time must be after start time
      if (endTime <= startTime) {
        document.getElementById("status").innerText = "End time must be after start!";
        return;
      }

      const segment = {
        title: response.title,
        start: startTime,
        end: endTime,
        url: tab.url
      };
      
      saveSegment(segment);
      document.getElementById("status").innerText = "Saved!";
    }
  });
});

// --- HELPER FUNCTIONS ---

async function getActiveTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0];
}

function saveSegment(segment) {
  chrome.storage.sync.get({ segments: [] }, (data) => {
    const newSegments = [...data.segments, segment];
    chrome.storage.sync.set({ segments: newSegments }, renderPlaylist);
  });
}

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

async function playSegment(seg) {
  const tab = await getActiveTab();
  
  // Send message to the page to seek and play
  chrome.tabs.sendMessage(tab.id, { 
    action: "playSegment", 
    startTime: seg.start, 
    endTime: seg.end 
  });
}

// --- RENDER PLAYLIST (From your snippet) ---

function renderPlaylist() {
  chrome.storage.sync.get({ segments: [] }, (data) => {
    const list = document.getElementById("playlist");
    list.innerHTML = "";
    
    if (data.segments.length === 0) {
      list.innerHTML = "<div style='text-align:center; color:#555; font-size:12px; margin-top:20px;'>No segments yet. Go open a video!</div>";
      return;
    }

    data.segments.forEach((seg, index) => {
      const div = document.createElement("div");
      div.className = "segment";
      
      // Delete button added for convenience
      div.innerHTML = `
        <div class="segment-title">${seg.title}</div>
        <div class="segment-time">
          <div class="play-icon"></div>
          ${formatTime(seg.start)} - ${formatTime(seg.end)}
        </div>
      `;
      
      div.onclick = () => playSegment(seg);
      list.appendChild(div);
    });
  });
}

// Initialize on load
document.addEventListener('DOMContentLoaded', renderPlaylist);