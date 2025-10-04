package com.example.Companion.Video.Call.Streaming.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/webrtc")
public class WebRTCConfigController {
    @Value("${webrtc.stun}")
    private String stun;

    @Value("${twilio.turn.username:}")
    private String turnUser;
    @Value("${twilio.turn.credential:}")
    private String turnCred;

    @GetMapping("/config")
    public Map<String, Object> getConfig() {
        List<Map<String,Object>> ice = new ArrayList<>();
        ice.add(Map.of("urls", List.of(stun)));
        if (!turnUser.isBlank()) {
            ice.add(Map.of("urls", List.of("turn:global.turn.twilio.com:3478"), "username", turnUser, "credential", turnCred));
        }
        return Map.of("iceServers", ice);
    }
}
