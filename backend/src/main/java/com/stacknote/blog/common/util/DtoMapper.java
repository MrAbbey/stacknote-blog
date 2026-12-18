package com.stacknote.blog.common.util;

import com.stacknote.blog.domain.entity.Category;
import com.stacknote.blog.domain.entity.Post;
import com.stacknote.blog.domain.entity.Tag;
import com.stacknote.blog.domain.entity.User;
import com.stacknote.blog.domain.enums.PostStatus;
import com.stacknote.blog.dto.response.*;

import java.util.Comparator;
import java.util.List;

public final class DtoMapper {

    private DtoMapper() {
    }

    public static CategoryRef categoryRef(Category c) {
        return c == null ? null : new CategoryRef(c.getId(), c.getName(), c.getSlug());
    }

    public static AuthorRef authorRef(User u) {
        return u == null ? null : new AuthorRef(u.getId(), u.getDisplayName(), u.getAvatarUrl(), u.getTitle());
    }

    public static AuthorCardDto authorCard(User u, long postCount) {
        return u == null ? null : new AuthorCardDto(u.getId(), u.getDisplayName(), u.getAvatarUrl(), u.getTitle(), u.getBio(), postCount);
    }

    public static CurrentUserDto currentUser(User u) {
        return new CurrentUserDto(u.getId(), u.getEmail(), u.getDisplayName(), u.getAvatarUrl(), u.getTitle(), u.getBio(), u.getRole().name());
    }

    public static List<TagRef> tagRefs(Iterable<Tag> tags) {
        java.util.ArrayList<TagRef> list = new java.util.ArrayList<>();
        if (tags != null) {
            for (Tag t : tags) {
                list.add(new TagRef(t.getId(), t.getName()));
            }
        }
        list.sort(Comparator.comparing(TagRef::id, Comparator.nullsLast(Long::compareTo)));
        return list;
    }

    public static PostCardDto postCard(Post p) {
        return new PostCardDto(
                p.getId(),
                p.getTitle(),
                p.getSlug(),
                p.getSummary(),
                p.getCoverImageUrl(),
                p.getCoverVariant() == null ? null : p.getCoverVariant().name(),
                categoryRef(p.getCategory()),
                categoryRef(p.getSubCategory()),
                authorRef(p.getAuthor()),
                TimeUtils.toOffset(p.getPublishedAt()),
                p.getReadingTimeMinutes()
        );
    }

    /**
     * 后台派生展示状态：DRAFT / REVIEWING / SCHEDULED / PUBLISHED
     */
    public static String displayStatus(Post p) {
        if (p.getStatus() == PostStatus.PUBLISHED) {
            if (p.getPublishedAt() == null && p.getPublishAt() != null) {
                return "SCHEDULED";
            }
            return "PUBLISHED";
        }
        return p.getStatus().name();
    }

    public static AdminPostListItemDto adminListItem(Post p) {
        return new AdminPostListItemDto(
                p.getId(),
                p.getTitle(),
                p.getSlug(),
                p.getSummary(),
                p.getStatus().name(),
                displayStatus(p),
                categoryRef(p.getCategory()),
                categoryRef(p.getSubCategory()),
                tagRefs(p.getTags()),
                authorRef(p.getAuthor()),
                p.getCoverImageUrl(),
                p.getCoverVariant() == null ? null : p.getCoverVariant().name(),
                p.getVisibility().name(),
                p.getViewCount(),
                p.getReadingTimeMinutes(),
                p.getWordCount(),
                TimeUtils.toOffset(p.getPublishAt()),
                TimeUtils.toOffset(p.getPublishedAt()),
                TimeUtils.toOffset(p.getSubmittedAt()),
                TimeUtils.toOffset(p.getCreatedAt()),
                TimeUtils.toOffset(p.getUpdatedAt())
        );
    }

    public static AdminPostDetailDto adminDetail(Post p, String savedMode, java.time.OffsetDateTime savedAt) {
        return new AdminPostDetailDto(
                p.getId(),
                p.getTitle(),
                p.getSlug(),
                p.getSummary(),
                p.getContentMd(),
                p.getStatus().name(),
                displayStatus(p),
                p.getCategory() == null ? null : p.getCategory().getId(),
                p.getSubCategory() == null ? null : p.getSubCategory().getId(),
                categoryRef(p.getCategory()),
                categoryRef(p.getSubCategory()),
                tagRefs(p.getTags()),
                p.getVisibility().name(),
                p.getCoverImageUrl(),
                p.getCoverVariant() == null ? null : p.getCoverVariant().name(),
                p.getSeoDescription(),
                TimeUtils.toOffset(p.getPublishAt()),
                TimeUtils.toOffset(p.getPublishedAt()),
                TimeUtils.toOffset(p.getSubmittedAt()),
                p.getWordCount(),
                p.getReadingTimeMinutes(),
                p.getViewCount(),
                authorRef(p.getAuthor()),
                TimeUtils.toOffset(p.getCreatedAt()),
                TimeUtils.toOffset(p.getUpdatedAt()),
                savedMode,
                savedAt
        );
    }
}
