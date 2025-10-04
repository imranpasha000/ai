package com.example.Companion.Video.Call.Streaming.controller;

import com.example.Companion.Video.Call.Streaming.model.Room;
import com.example.Companion.Video.Call.Streaming.service.RoomService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;

@RestController
@RequestMapping("/api/video")
public class RoomController {
    private final RoomService roomService;

    public RoomController(RoomService roomService) { this.roomService = roomService; }

    @PostMapping("/rooms")
    public ResponseEntity<Room> createRoom(@RequestBody Map<String, String> body) {
        String companionId = body.get("companionId");
        String userId = body.get("userId");
        Instant expiresAt = Instant.now().plus(1, ChronoUnit.HOURS);
        return ResponseEntity.ok(roomService.createRoom(companionId, userId, expiresAt));
    }

    @GetMapping("/rooms/{roomId}")
    public ResponseEntity<?> getRoom(@PathVariable String roomId) {
        if (roomService.getRoom(roomId).isPresent()) {
            return ResponseEntity.ok(roomService.getRoom(roomId).get());
        } else {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error","not found"));
        }
    }
}

