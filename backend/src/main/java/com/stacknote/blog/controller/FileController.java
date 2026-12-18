package com.stacknote.blog.controller;

import com.stacknote.blog.common.api.ApiResponse;
import com.stacknote.blog.common.exception.ErrorCode;
import com.stacknote.blog.config.UploadProperties;
import com.stacknote.blog.service.FileStorageService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;
import java.util.concurrent.TimeUnit;

@RestController
@RequiredArgsConstructor
@Tag(name = "静态文件")
public class FileController {

    private final FileStorageService fileStorageService;
    private final UploadProperties uploadProperties;

    @GetMapping("/files/**")
    @Operation(summary = "访问本地上传的图片（/api/files/**）")
    public ResponseEntity<Object> serve(HttpServletRequest request) {
        String uri = request.getRequestURI();
        String ctx = request.getContextPath();
        String path = uri.startsWith(ctx) ? uri.substring(ctx.length()) : uri;
        if (!path.startsWith("/files/")) {
            return notFound();
        }
        path = path.substring("/files/".length());
        try {
            path = URLDecoder.decode(path, StandardCharsets.UTF_8);
        } catch (Exception e) {
            return notFound();
        }
        if (path.isBlank() || path.contains("..") || path.contains("\\") || path.indexOf('\0') >= 0) {
            return notFound();
        }
        Path root = fileStorageService.getRoot();
        Path target;
        try {
            target = root.resolve(path).normalize();
        } catch (Exception e) {
            return notFound();
        }
        if (!target.startsWith(root) || !Files.isRegularFile(target)) {
            return notFound();
        }
        String fileName = target.getFileName().toString();
        int dot = fileName.lastIndexOf('.');
        String ext = dot < 0 ? "" : fileName.substring(dot + 1);
        String contentType = FileStorageService.contentTypeForExtension(ext);
        if (contentType == null) {
            return notFound();
        }
        Resource resource = new FileSystemResource(target);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .cacheControl(CacheControl.maxAge(uploadProperties.contentMaxAgeSeconds(), TimeUnit.SECONDS).cachePublic())
                .header("X-Content-Type-Options", "nosniff")
                .body(resource);
    }

    private static ResponseEntity<Object> notFound() {
        ErrorCode code = ErrorCode.FILE_NOT_FOUND;
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .contentType(MediaType.APPLICATION_JSON)
                .body(ApiResponse.error(code, code.getDefaultMessage(), null));
    }
}
