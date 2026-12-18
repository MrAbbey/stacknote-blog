package com.stacknote.blog.service;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.stacknote.blog.common.exception.BizException;
import com.stacknote.blog.common.exception.ErrorCode;
import com.stacknote.blog.common.util.DtoMapper;
import com.stacknote.blog.common.util.TimeUtils;
import com.stacknote.blog.config.JwtProperties;
import com.stacknote.blog.domain.entity.User;
import com.stacknote.blog.dto.request.LoginRequest;
import com.stacknote.blog.dto.response.CurrentUserDto;
import com.stacknote.blog.dto.response.LoginResponse;
import com.stacknote.blog.dto.response.LogoutResponse;
import com.stacknote.blog.repository.UserRepository;
import com.stacknote.blog.security.AuthUser;
import com.stacknote.blog.security.JwtTokenProvider;
import com.stacknote.blog.security.TokenBlacklist;
import io.jsonwebtoken.Claims;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;
    private final JwtProperties jwtProperties;
    private final TokenBlacklist tokenBlacklist;

    /** 同一邮箱 1 分钟内连续失败 5 次临时锁定（内存实现） */
    private final Cache<String, Integer> loginFailures = Caffeine.newBuilder()
            .expireAfterWrite(Duration.ofMinutes(1))
            .maximumSize(10_000)
            .build();

    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");

    @Transactional
    public LoginResponse login(LoginRequest request) {
        // 先去首尾空格并统一小写，再做格式校验与匹配（契约 A1）
        String email = request.getEmail() == null ? "" : request.getEmail().trim().toLowerCase(Locale.ROOT);
        if (email.isEmpty() || email.length() > 120 || !EMAIL_PATTERN.matcher(email).matches()) {
            List<Map<String, String>> errors = new ArrayList<>();
            errors.add(Map.of("field", "email", "message", "邮箱格式不正确"));
            throw new BizException(ErrorCode.COMMON_VALIDATION_FAILED, "参数校验失败", Map.of("fieldErrors", errors));
        }
        Integer failures = loginFailures.getIfPresent(email);
        if (failures != null && failures >= 5) {
            throw new BizException(ErrorCode.AUTH_INVALID_CREDENTIALS, "邮箱或密码错误");
        }
        User user = userRepository.findByEmailIgnoreCase(email).orElse(null);
        if (user == null || !passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            loginFailures.put(email, failures == null ? 1 : failures + 1);
            throw new BizException(ErrorCode.AUTH_INVALID_CREDENTIALS, "邮箱或密码错误");
        }
        if (!user.isEnabled()) {
            throw new BizException(ErrorCode.AUTH_ACCOUNT_DISABLED, "账号已被禁用");
        }
        loginFailures.invalidate(email);
        boolean rememberMe = Boolean.TRUE.equals(request.getRememberMe());
        long ttl = rememberMe ? jwtProperties.rememberMeTtlSeconds() : jwtProperties.ttlSeconds();
        JwtTokenProvider.TokenInfo tokenInfo = tokenProvider.generate(
                user.getId(), user.getEmail(), user.getRole().name(), ttl);
        user.setLastLoginAt(TimeUtils.nowLocal());
        userRepository.save(user);
        return new LoginResponse(
                tokenInfo.token(),
                "Bearer",
                ttl,
                tokenInfo.expiresAt().atOffset(TimeUtils.OFFSET),
                DtoMapper.currentUser(user));
    }

    public LogoutResponse logout(String authorizationHeader) {
        if (authorizationHeader != null && authorizationHeader.startsWith("Bearer ")) {
            String token = authorizationHeader.substring(7).trim();
            try {
                Claims claims = tokenProvider.parse(token);
                if (claims.getId() != null && claims.getExpiration() != null) {
                    tokenBlacklist.revoke(claims.getId(), claims.getExpiration().toInstant());
                }
            } catch (Exception ignored) {
                // 令牌已失效或无效时登出保持幂等
            }
        }
        return new LogoutResponse(true);
    }

    @Transactional(readOnly = true)
    public CurrentUserDto me(AuthUser authUser) {
        User user = userRepository.findById(authUser.id())
                .orElseThrow(() -> new BizException(ErrorCode.AUTH_TOKEN_INVALID));
        return DtoMapper.currentUser(user);
    }
}
