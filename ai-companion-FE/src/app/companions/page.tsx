"use client";

import React, { useEffect, useState } from "react";
import VideoCallModal from "../../components/VideoCallModal";

export default function CompanionsPage() {
  const [companions, setCompanions] = useState<any[]>([]);
  const [roomInfo, setRoomInfo] = useState<{ roomId: string } | null>(null);
  const [selected, setSelected] = useState<any | null>(null);

  useEffect(() => {
    const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080/api';
    console.log('API Base URL:', apiBaseUrl);
    console.log('Environment variable:', process.env.NEXT_PUBLIC_API_BASE_URL);

    fetch(`${apiBaseUrl}/companions`)
      .then(r => {
        if (!r.ok) {
          throw new Error(`HTTP error! status: ${r.status}`);
        }
        return r.json();
      })
      .then(setCompanions)
      .catch(error => {
        console.error('Error fetching companions:', error);
      });
  }, []);

  const start = async (companion: any) => {
    const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080/api';

    try {
      const res = await fetch(`${apiBaseUrl}/video/rooms`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companionId: companion.id, userId: "user-" + Math.random().toString(36).slice(2, 8) })
      });

      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }

      const body = await res.json();
      setRoomInfo(body);
      setSelected(companion);
    } catch (error) {
      console.error('Error creating room:', error);
    }
  };

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">Choose a companion</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {companions.map(c => (
          <div key={c.id} className="card border rounded-lg p-4 shadow-md">
            <img src={c.avatarUrl} alt={c.name} width={120} className="rounded-full mx-auto mb-2" />
            <h3 className="text-lg font-semibold text-center">{c.name}</h3>
            <p className="text-sm text-gray-600 text-center mb-4">{c.description}</p>
            <button
              onClick={() => start(c)}
              className="w-full bg-blue-500 text-white py-2 px-4 rounded hover:bg-blue-600"
            >
              Call
            </button>
          </div>
        ))}
      </div>
      {roomInfo && selected && (
        <VideoCallModal
          roomId={roomInfo.roomId}
          userId={"user-" + Math.random().toString(36).slice(2, 8)}
          companion={{ id: selected.id, name: selected.name, avatarUrl: selected.avatarUrl }}
          onEnd={(blob) => { setRoomInfo(null); setSelected(null); if (blob) console.log("recording available", blob); }}
        />
      )}
    </div>
  );
}
