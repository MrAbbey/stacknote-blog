package com.stacknote.blog.controller;

import com.stacknote.blog.common.api.ApiResponse;
import com.stacknote.blog.common.exception.BizException;
import com.stacknote.blog.common.exception.ErrorCode;
import com.stacknote.blog.dto.response.UploadResponse;
import com.stacknote.blog.service.FileStorageService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/admin/uploads")
@RequiredArgsConstructor
@Tag(name = "作者后台-上传")
@SecurityRequirement(name = "bearerAuth")
public class AdminUploadController {

    private final FileStorageService fileStorageService;

    @PostMapping(value = "/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "上传图片（封面/正文），≤5MB，jpg/png/webp/gif")
    public ApiResponse<UploadResponse> uploadImage(@RequestParam("file") MultipartFile file,
                                                   @RequestParam(required = false) String scene) {
        if (file == null || file.isEmpty()) {
            throw new BizException(ErrorCode.UPLOAD_FILE_EMPTY, "请选择要上传的文件");
        }
        return ApiResponse.ok(fileStorageService.storeImage(file));
    }
}
