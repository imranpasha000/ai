package com.example.Companion.Video.Call.Streaming.handler;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.IOException;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

@Component
public class SignalingHandler extends TextWebSocketHandler {
    private final ObjectMapper mapper = new ObjectMapper();
    // roomId -> (userId -> session)
    private final ConcurrentMap<String, ConcurrentMap<String, WebSocketSession>> rooms = new ConcurrentHashMap<>();

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        JsonNode root = mapper.readTree(message.getPayload());
        String event = root.path("event").asText();
        JsonNode payload = root.path("payload");

        if ("join".equals(event)) {
            String roomId = payload.path("roomId").asText();
            String userId = payload.path("userId").asText();
            rooms.computeIfAbsent(roomId, k -> new ConcurrentHashMap<>()).put(userId, session);
            // broadcast join to others
            broadcast(roomId, message.getPayload(), session);
            return;
        }

        // forward message to other participants
        String roomId = payload.path("roomId").asText("");
        forwardToRoom(roomId, message.getPayload(), session);
    }

    private void forwardToRoom(String roomId, String raw, WebSocketSession sender) {
        var map = rooms.get(roomId);
        if (map == null) return;
        for (WebSocketSession s : map.values()) {
            if (s.isOpen() && s != sender) {
                try { s.sendMessage(new TextMessage(raw)); } catch (IOException ignored) {}
            }
        }
    }

    private void broadcast(String roomId, String raw, WebSocketSession except) {
        var map = rooms.get(roomId);
        if (map == null) return;
        for (WebSocketSession s : map.values()) {
            if (s.isOpen() && s != except) { try { s.sendMessage(new TextMessage(raw)); } catch (IOException ignored) {} }
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) throws Exception {
        rooms.forEach((roomId, map) -> map.entrySet().removeIf(en -> en.getValue().getId().equals(session.getId())));
    }
}
