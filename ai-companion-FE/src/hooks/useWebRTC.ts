import { useRef, useState } from "react";

type Role = 'user' | 'companion';
type MessageHandler = (msg: { from: 'user' | 'companion'; text: string }) => void;

export function useWebRTC(userId: string, onRemoteStream?: (stream: MediaStream) => void) {
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const [isMicOn, setMicOn] = useState(true);
  const [isCamOn, setCamOn] = useState(true);

  const createRoom = async (companionId?: string) => {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/video/rooms`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ companionId, userId })
    });
    return res.json(); // { roomId, companionId, userId, expiresAt }
  };

  const startLocalMedia = async (constraints?: MediaStreamConstraints) => {
    const stream = await navigator.mediaDevices.getUserMedia(constraints || { audio: true, video: true });
    localStreamRef.current = stream;
    return stream;
  };

  const initPeer = async (iceServers: RTCIceServer[] = [{ urls: "stun:stun.l.google.com:19302" }]) => {
    pcRef.current = new RTCPeerConnection({ iceServers });
    pcRef.current.ontrack = (ev) => {
      if (ev.streams && ev.streams[0]) onRemoteStream?.(ev.streams[0]);
    };
    pcRef.current.onicecandidate = (ev) => {
      if (ev.candidate) {
        sendSignaling({ event: "candidate", payload: { roomId: currentRoomIdRef.current, from: userId, candidate: ev.candidate } });
      }
    };
    return pcRef.current;
  };

  const currentRoomIdRef = useRef<string | null>(null);

  const connectSignaling = (roomId: string, role: Role) => {
    const ws = new WebSocket(process.env.NEXT_PUBLIC_SIGNALING_WS || "ws://localhost:8080/signal");
    wsRef.current = ws;
    ws.onopen = () => {
      ws.send(JSON.stringify({ event: "join", payload: { roomId, userId, role } }));
    };
    ws.onmessage = async (msgEv) => {
      const msg = JSON.parse(msgEv.data);
      const { event, payload } = msg;
      if (event === "offer" && payload.from !== userId) {
        await handleRemoteOffer(payload);
      } else if (event === "answer" && payload.from !== userId) {
        await pcRef.current?.setRemoteDescription(new RTCSessionDescription(payload.sdp));
      } else if (event === "candidate" && payload.from !== userId) {
        try { await pcRef.current?.addIceCandidate(payload.candidate); } catch { }
      } else if (event === "chat") {
        // optional: deliver chat to UI
      }
    };
  };

  const sendSignaling = (obj: any) => {
    try { wsRef.current?.send(JSON.stringify(obj)); } catch { }
  };

  const joinRoom = async (roomId: string, role: Role) => {
    currentRoomIdRef.current = roomId;
    // fetch ice config
    const cfgR = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/webrtc/config`);
    const cfg = await cfgR.json();
    await initPeer(cfg.iceServers);
    connectSignaling(roomId, role);
    if (!localStreamRef.current) await startLocalMedia();
    // add local tracks
    localStreamRef.current!.getTracks().forEach(t => pcRef.current!.addTrack(t, localStreamRef.current!));

    if (role === 'user') {
      const offer = await pcRef.current!.createOffer();
      await pcRef.current!.setLocalDescription(offer);
      sendSignaling({ event: "offer", payload: { roomId, from: userId, sdp: offer } });
    }
    // companion waits for offer -> will respond with answer
  };

  const handleRemoteOffer = async (payload: any) => {
    await pcRef.current?.setRemoteDescription(new RTCSessionDescription(payload.sdp));
    const answer = await pcRef.current!.createAnswer();
    await pcRef.current!.setLocalDescription(answer);
    sendSignaling({ event: "answer", payload: { roomId: payload.roomId, from: userId, sdp: answer } });
  };

  const toggleMic = (enabled: boolean) => {
    localStreamRef.current?.getAudioTracks().forEach(t => t.enabled = enabled);
    setMicOn(enabled);
  };
  const toggleCamera = (enabled: boolean) => {
    localStreamRef.current?.getVideoTracks().forEach(t => t.enabled = enabled);
    setCamOn(enabled);
  };

  const startRecording = () => {
    if (!localStreamRef.current) return;
    recordedChunksRef.current = [];
    recorderRef.current = new MediaRecorder(localStreamRef.current, { mimeType: "video/webm;codecs=vp8,opus" });
    recorderRef.current.ondataavailable = (e) => { if (e.data.size) recordedChunksRef.current.push(e.data); };
    recorderRef.current.start();
  };

  const stopRecording = async (): Promise<Blob | null> => {
    return new Promise((res) => {
      if (!recorderRef.current) return res(null);
      recorderRef.current.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: "video/webm" });
        res(blob);
      };
      recorderRef.current.stop();
    });
  };

  const endCall = async () => {
    pcRef.current?.close();
    wsRef.current?.close();
    localStreamRef.current?.getTracks().forEach(t => t.stop());
    pcRef.current = null;
    wsRef.current = null;
    localStreamRef.current = null;
  };

  return {
    createRoom,
    joinRoom,
    startLocalMedia,
    toggleMic,
    toggleCamera,
    startRecording,
    stopRecording,
    endCall,
    isMicOn,
    isCamOn
  };
}
