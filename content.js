chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  const video = document.querySelector("video");

  if (!video) {
    sendResponse({ status: "error", message: "No player found" });
    return true; 
  }

  if (request.action === "getTime") {
    // Return current playback time and video title
    const title = document.title.replace(" - YouTube", "");
    sendResponse({ status: "success", time: video.currentTime, title: title });
  } 
  else if (request.action === "playSegment") {
    video.currentTime = request.startTime;
    
    video.play().then(() => {
      // Create a checker to stop the video at the end time
      const checkEnd = setInterval(() => {
        if (video.currentTime >= request.endTime) {
          video.pause();
          clearInterval(checkEnd);
        }
      }, 1000);
    }).catch(e => console.log("Autoplay blocked or error:", e));
    
    sendResponse({ status: "playing" });
  }
  return true; // Keeps the message channel open for async responses
});