package com.stacknote.blog.security;

import com.stacknote.blog.common.exception.ErrorCode;
import com.stacknote.blog.domain.entity.User;
import com.stacknote.blog.repository.UserRepository;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.Optional;

@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    public static final String JWT_ERROR_ATTR = "stacknote.jwtError";
    public static final String JWT_ERROR_MESSAGE_ATTR = "stacknote.jwtErrorMessage";

    private final JwtTokenProvider tokenProvider;
    private final TokenBlacklist tokenBlacklist;
    private final UserRepository userRepository;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            String token = header.substring(7).trim();
            if (!token.isEmpty()) {
                authenticate(request, token);
            }
        }
        chain.doFilter(request, response);
    }

    private void authenticate(HttpServletRequest request, String token) {
        try {
            Claims claims = tokenProvider.parse(token);
            String jti = claims.getId();
            if (tokenBlacklist.isRevoked(jti)) {
                request.setAttribute(JWT_ERROR_ATTR, ErrorCode.AUTH_TOKEN_REVOKED);
                request.setAttribute(JWT_ERROR_MESSAGE_ATTR, ErrorCode.AUTH_TOKEN_REVOKED.getDefaultMessage());
                return;
            }
            Long userId;
            try {
                userId = Long.parseLong(claims.getSubject());
            } catch (NumberFormatException e) {
                request.setAttribute(JWT_ERROR_ATTR, ErrorCode.AUTH_TOKEN_INVALID);
                return;
            }
            Optional<User> userOpt = userRepository.findById(userId);
            if (userOpt.isEmpty() || !userOpt.get().isEnabled()) {
                request.setAttribute(JWT_ERROR_ATTR, ErrorCode.AUTH_TOKEN_INVALID);
                return;
            }
            User user = userOpt.get();
            String role = user.getRole().name();
            AuthUser authUser = new AuthUser(user.getId(), user.getEmail(), role, user.getDisplayName());
            UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                    authUser, null, List.of(new SimpleGrantedAuthority("ROLE_" + role)));
            SecurityContextHolder.getContext().setAuthentication(authentication);
        } catch (ExpiredJwtException e) {
            request.setAttribute(JWT_ERROR_ATTR, ErrorCode.AUTH_TOKEN_EXPIRED);
            request.setAttribute(JWT_ERROR_MESSAGE_ATTR, ErrorCode.AUTH_TOKEN_EXPIRED.getDefaultMessage());
        } catch (JwtException | IllegalArgumentException e) {
            request.setAttribute(JWT_ERROR_ATTR, ErrorCode.AUTH_TOKEN_INVALID);
            request.setAttribute(JWT_ERROR_MESSAGE_ATTR, ErrorCode.AUTH_TOKEN_INVALID.getDefaultMessage());
        }
    }
}
