package com.example.Companion.Video.Call.Streaming.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.reactive.function.client.WebClient;

@RestController
@RequestMapping("/api")
public class CompanionsController {
    private final WebClient webClient;
    @Value("${persona.fetcher.url}")
    private String fetcherUrl;

    public CompanionsController(WebClient.Builder builder) {
        this.webClient = builder.build();
    }

    @GetMapping("/companions")
    public ResponseEntity<String> companions() {
        String body = webClient.get().uri(fetcherUrl).retrieve().bodyToMono(String.class).block();
        return ResponseEntity.ok(body);
    }
}
