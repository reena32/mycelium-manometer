export function fullscreenRequest(element, doc) {
  if (doc.fullscreenEnabled && element.requestFullscreen) return () => element.requestFullscreen();
  if (doc.webkitFullscreenEnabled && element.webkitRequestFullscreen) return () => element.webkitRequestFullscreen();
  return null;
}

export async function toggleFullscreen(element, doc) {
  try {
    if (doc.fullscreenElement || doc.webkitFullscreenElement) {
      const exit = doc.exitFullscreen || doc.webkitExitFullscreen;
      if (!exit) return false;
      await exit.call(doc);
    } else {
      const request = fullscreenRequest(element, doc);
      if (!request) return false;
      await request();
    }
    return true;
  } catch {
    return false;
  }
}
