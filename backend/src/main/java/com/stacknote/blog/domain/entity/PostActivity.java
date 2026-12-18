package com.stacknote.blog.domain.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "post_activities")
@Getter
@Setter
@NoArgsConstructor
public class PostActivity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id")
    private Long userId;

    @Column(name = "post_id")
    private Long postId;

    @Column(name = "post_title", length = 200)
    private String postTitle;

    @Column(nullable = false, length = 30)
    private String type;

    @Column(nullable = false, length = 300)
    private String message;

    @Column(nullable = false, length = 20)
    private String badge;

    @Column(name = "badge_tone", nullable = false, length = 20)
    private String badgeTone;

    @Column(name = "occurred_at", nullable = false)
    private LocalDateTime occurredAt;
}
