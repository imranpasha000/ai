package com.example.Companion.Video.Call.Streaming.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
    @NoArgsConstructor
    @AllArgsConstructor
    public class Room {
        private String roomId;
        private String companionId;
        private String userId;
        private Instant expiresAt;
        private String status = "active";
    }

