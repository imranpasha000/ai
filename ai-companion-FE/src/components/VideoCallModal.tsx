import React, { useEffect, useRef, useState } from "react";
import { useWebRTC } from "../hooks/useWebRTC";

type Props = {
  roomId: string;
  userId: string;
  companion: { id: string; name: string; avatarUrl: string };
  onEnd: (recordingBlob?: Blob) => void;
  captions?: boolean;
};

export default function VideoCallModal({ roomId, userId, companion, onEnd }: Props) {
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const { joinRoom, startLocalMedia, startRecording, stopRecording, endCall, toggleMic, toggleCamera, isMicOn, isCamOn } = useWebRTC(userId, (stream) => {
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = stream;
  });
  const [recording, setRecording] = useState(false);

  useEffect(() => {
    (async () => {
      const stream = await startLocalMedia({ audio: true, video: true });
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      await joinRoom(roomId, "user");
    })();
    // cleanup not required here because endCall handles it
  }, [roomId]);

  const handleStartRecord = () => { startRecording(); setRecording(true); };
  const handleStopRecord = async () => {
    const blob = await stopRecording();
    setRecording(false);
    // upload blob if needed, or return to parent
    if (blob) {
      // optional upload
      const fd = new FormData();
      fd.append("file", blob, "recording.webm");
      fd.append("roomId", roomId);
      fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/video/recordings`, { method: "POST", body: fd })
        .then(r => r.json()).then(console.log).catch(console.error);
      onEnd(blob);
    } else {
      onEnd();
    }
  };

  return (
    <div className="modal p-4 bg-white rounded shadow-lg">
      <div className="videos flex gap-2">
        <video ref={localVideoRef} autoPlay muted playsInline style={{ width: 240 }} />
        <video ref={remoteVideoRef} autoPlay playsInline style={{ width: 480 }} />
      </div>
      <div className="controls mt-2 flex gap-2">
        <button onClick={() => toggleMic(!isMicOn)}>{isMicOn ? "Mute" : "Unmute"}</button>
        <button onClick={() => toggleCamera(!isCamOn)}>{isCamOn ? "Camera Off" : "Camera On"}</button>
        {!recording ? <button onClick={handleStartRecord}>Start Rec</button> : <button onClick={handleStopRecord}>Stop Rec</button>}
        <button onClick={async () => { await endCall(); onEnd(); }}>End Call</button>
      </div>
    </div>
  );
}
