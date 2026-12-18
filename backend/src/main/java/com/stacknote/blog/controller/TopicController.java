package com.stacknote.blog.controller;

import com.stacknote.blog.common.api.ApiResponse;
import com.stacknote.blog.dto.response.TopicDto;
import com.stacknote.blog.service.TopicService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/public/topics")
@RequiredArgsConstructor
@Tag(name = "公开站-专题")
public class TopicController {

    private final TopicService topicService;

    @GetMapping
    @Operation(summary = "全部一级专题（含文章数与子分类）")
    public ApiResponse<Map<String, List<TopicDto>>> list() {
        return ApiResponse.ok(Map.of("items", topicService.listTopics()));
    }

    @GetMapping("/{slug}")
    @Operation(summary = "单个专题信息")
    public ApiResponse<TopicDto> detail(@PathVariable String slug) {
        return ApiResponse.ok(topicService.getTopic(slug));
    }
}
