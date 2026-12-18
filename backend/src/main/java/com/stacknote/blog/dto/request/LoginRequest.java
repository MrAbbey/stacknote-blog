package com.stacknote.blog.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class LoginRequest {

    /**
     * 邮箱：格式校验放在 AuthService 中「去首尾空格 + 转小写」之后执行，
     * 这样 " You@StackNote.dev " 之类带空格/大小写混合的合法邮箱也能正常登录。
     */
    @NotBlank(message = "邮箱不能为空")
    @Size(max = 200, message = "邮箱长度不能超过120")
    private String email;

    @NotBlank(message = "密码不能为空")
    @Size(max = 100, message = "密码长度不能超过100")
    private String password;

    private Boolean rememberMe;

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public Boolean getRememberMe() {
        return rememberMe;
    }

    public void setRememberMe(Boolean rememberMe) {
        this.rememberMe = rememberMe;
    }
}
