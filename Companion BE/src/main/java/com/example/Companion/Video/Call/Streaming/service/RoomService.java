package com.example.Companion.Video.Call.Streaming.service;

import com.example.Companion.Video.Call.Streaming.model.Room;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

@Service
public class RoomService {
    private final RedisTemplate<String, Object> redisTemplate;
    private final String PREFIX = "room:";

    public RoomService(RedisTemplate<String, Object> redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    public Room createRoom(String companionId, String userId, Instant expiresAt) {
        String roomId = UUID.randomUUID().toString();
        Room room = new Room(roomId, companionId, userId, expiresAt, "active");
        redisTemplate.opsForValue().set(PREFIX + roomId, room);
        return room;
    }

    public Optional<Room> getRoom(String roomId) {
        return Optional.ofNullable((Room) redisTemplate.opsForValue().get(PREFIX + roomId));
    }
}
