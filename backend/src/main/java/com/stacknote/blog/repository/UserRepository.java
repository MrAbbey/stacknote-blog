package com.stacknote.blog.repository;

import com.stacknote.blog.domain.entity.User;
import com.stacknote.blog.domain.enums.Role;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmailIgnoreCase(String email);

    Optional<User> findFirstByRoleOrderByIdAsc(Role role);
}
