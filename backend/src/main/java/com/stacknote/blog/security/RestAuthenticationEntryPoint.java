package com.stacknote.blog.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.stacknote.blog.common.api.ApiResponse;
import com.stacknote.blog.common.exception.ErrorCode;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

@Component
@RequiredArgsConstructor
public class RestAuthenticationEntryPoint implements AuthenticationEntryPoint {

    private final ObjectMapper objectMapper;

    @Override
    public void commence(HttpServletRequest request, HttpServletResponse response, AuthenticationException authException)
            throws IOException {
        Object attr = request.getAttribute(JwtAuthenticationFilter.JWT_ERROR_ATTR);
        ErrorCode code = attr instanceof ErrorCode ec ? ec : ErrorCode.AUTH_TOKEN_MISSING;
        Object msgAttr = request.getAttribute(JwtAuthenticationFilter.JWT_ERROR_MESSAGE_ATTR);
        String message = msgAttr instanceof String s && !s.isBlank() ? s : code.getDefaultMessage();
        response.setStatus(code.getHttpStatus().value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        objectMapper.writeValue(response.getWriter(), ApiResponse.error(code, message, null));
    }
}
