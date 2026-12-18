package com.stacknote.blog.controller;

import com.stacknote.blog.common.api.ApiResponse;
import com.stacknote.blog.dto.request.SubscribeRequest;
import com.stacknote.blog.dto.response.SubscriptionResponse;
import com.stacknote.blog.service.SubscriptionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/public/subscriptions")
@RequiredArgsConstructor
@Tag(name = "公开站-订阅")
public class SubscriptionController {

    private final SubscriptionService subscriptionService;

    @PostMapping
    @Operation(summary = "提交订阅（UPDATE / TOPIC / WEEKLY，幂等）")
    public ApiResponse<SubscriptionResponse> subscribe(@RequestBody SubscribeRequest request) {
        return ApiResponse.ok(subscriptionService.subscribe(request));
    }
}
