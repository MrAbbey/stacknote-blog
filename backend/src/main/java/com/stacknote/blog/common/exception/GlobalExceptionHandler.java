package com.stacknote.blog.common.exception;

import com.stacknote.blog.common.api.ApiResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.ConstraintViolationException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.validation.BindException;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;
import org.springframework.web.servlet.NoHandlerFoundException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static ResponseEntity<ApiResponse<Object>> build(ErrorCode code, String message, Object data) {
        return ResponseEntity.status(code.getHttpStatus()).body(ApiResponse.error(code, message, data));
    }

    private static List<Map<String, String>> fieldErrors(List<FieldError> errors) {
        List<Map<String, String>> list = new ArrayList<>();
        for (FieldError fe : errors) {
            Map<String, String> m = new LinkedHashMap<>();
            m.put("field", fe.getField());
            m.put("message", fe.getDefaultMessage() == null ? "参数不合法" : fe.getDefaultMessage());
            list.add(m);
        }
        return list;
    }

    @ExceptionHandler(BizException.class)
    public ResponseEntity<ApiResponse<Object>> handleBiz(BizException ex) {
        ErrorCode code = ex.getErrorCode();
        String msg = ex.getMessage() == null || ex.getMessage().isBlank() ? code.getDefaultMessage() : ex.getMessage();
        return build(code, msg, ex.getData());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<Object>> handleInvalid(MethodArgumentNotValidException ex) {
        Map<String, Object> data = Map.of("fieldErrors", fieldErrors(ex.getBindingResult().getFieldErrors()));
        return build(ErrorCode.COMMON_VALIDATION_FAILED, "参数校验失败", data);
    }

    @ExceptionHandler(BindException.class)
    public ResponseEntity<ApiResponse<Object>> handleBind(BindException ex) {
        Map<String, Object> data = Map.of("fieldErrors", fieldErrors(ex.getBindingResult().getFieldErrors()));
        return build(ErrorCode.COMMON_VALIDATION_FAILED, "参数校验失败", data);
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ApiResponse<Object>> handleConstraint(ConstraintViolationException ex) {
        List<Map<String, String>> list = new ArrayList<>();
        for (ConstraintViolation<?> v : ex.getConstraintViolations()) {
            Map<String, String> m = new LinkedHashMap<>();
            String path = v.getPropertyPath() == null ? "" : v.getPropertyPath().toString();
            int idx = path.lastIndexOf('.');
            m.put("field", idx >= 0 ? path.substring(idx + 1) : path);
            m.put("message", v.getMessage());
            list.add(m);
        }
        return build(ErrorCode.COMMON_VALIDATION_FAILED, "参数校验失败", Map.of("fieldErrors", list));
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MissingServletRequestParameterException.class,
            MethodArgumentTypeMismatchException.class, MissingServletRequestPartException.class})
    public ResponseEntity<ApiResponse<Object>> handleBadRequest(Exception ex) {
        return build(ErrorCode.COMMON_BAD_REQUEST, "请求参数错误", null);
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ApiResponse<Object>> handleTooLarge(MaxUploadSizeExceededException ex) {
        return build(ErrorCode.UPLOAD_FILE_TOO_LARGE, ErrorCode.UPLOAD_FILE_TOO_LARGE.getDefaultMessage(), null);
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ApiResponse<Object>> handleMethod(HttpRequestMethodNotSupportedException ex) {
        return build(ErrorCode.COMMON_METHOD_NOT_ALLOWED, "请求方法不支持", null);
    }

    @ExceptionHandler(HttpMediaTypeNotSupportedException.class)
    public ResponseEntity<ApiResponse<Object>> handleMediaType(HttpMediaTypeNotSupportedException ex) {
        return build(ErrorCode.COMMON_UNSUPPORTED_MEDIA_TYPE, "不支持的媒体类型", null);
    }

    @ExceptionHandler({NoResourceFoundException.class, NoHandlerFoundException.class})
    public ResponseEntity<ApiResponse<Object>> handleNotFound(Exception ex) {
        return build(ErrorCode.COMMON_NOT_FOUND, "资源不存在", null);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiResponse<Object>> handleDenied(AccessDeniedException ex) {
        return build(ErrorCode.AUTH_FORBIDDEN, "无权访问该资源", null);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<Object>> handleOther(Exception ex, HttpServletRequest request) {
        log.error("未处理异常 {} {}", request.getMethod(), request.getRequestURI(), ex);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(ApiResponse.error(ErrorCode.COMMON_INTERNAL_ERROR, "服务器内部错误", null));
    }
}
