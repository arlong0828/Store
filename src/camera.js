const ERRORS = {
  NotAllowedError: '相機權限遭拒，請在瀏覽器網址列允許相機後重新整理。',
  NotFoundError: '找不到相機。',
  NotReadableError: '相機正被其他程式使用，請關閉後再試。',
};

let stream;

export function stopCamera() {
  stream?.getTracks().forEach((track) => track.stop());
  stream = undefined;
}

export async function startCamera(video, facingMode) {
  stopCamera();
  try {
    const opened = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode, width: { ideal: 1280 }, height: { ideal: 960 } },
    });
    if (!video.isConnected) { // left the page while the permission prompt was open
      opened.getTracks().forEach((track) => track.stop());
      return false;
    }
    stream = opened;
    video.srcObject = stream;
    await video.play();
    return true;
  } catch (error) {
    if (!video.isConnected) return false;
    throw new Error(ERRORS[error.name] ?? '無法啟動相機，請使用 HTTPS 網址並更新瀏覽器。');
  }
}

/** Copies the current frame, cropped to `aspect` (width / height) around the centre. */
export function capture(video, aspect = video.videoWidth / video.videoHeight, maxHeight = 960) {
  const width = Math.min(video.videoWidth, video.videoHeight * aspect);
  const height = width / aspect;
  const scale = Math.min(1, maxHeight / height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext('2d').drawImage(video, (video.videoWidth - width) / 2, (video.videoHeight - height) / 2, width, height, 0, 0, canvas.width, canvas.height);
  return canvas;
}
