package com.stacknote.blog.service;

import com.stacknote.blog.common.api.PageResult;
import com.stacknote.blog.common.util.DtoMapper;
import com.stacknote.blog.common.util.TimeUtils;
import com.stacknote.blog.config.SiteProperties;
import com.stacknote.blog.domain.entity.Post;
import com.stacknote.blog.domain.entity.User;
import com.stacknote.blog.domain.enums.PostStatus;
import com.stacknote.blog.domain.enums.PostVisibility;
import com.stacknote.blog.domain.enums.Role;
import com.stacknote.blog.dto.response.*;
import com.stacknote.blog.repository.CategoryRepository;
import com.stacknote.blog.repository.PostRepository;
import com.stacknote.blog.repository.PostSpecifications;
import com.stacknote.blog.repository.TagRepository;
import com.stacknote.blog.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PublicSiteService {

    private final SiteProperties siteProperties;
    private final PostRepository postRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final TagRepository tagRepository;

    @Transactional(readOnly = true)
    public SiteResponse getSite() {
        LocalDateTime now = TimeUtils.nowLocal();
        return new SiteResponse(siteProperties.name(), siteProperties.slogan(), siteProperties.description(), buildStats(now));
    }

    @Transactional(readOnly = true)
    public HomeResponse getHome(int page, int size) {
        int p = Math.max(1, page);
        // 契约 P2：首页 size 默认 3、最大 12；最小 1，超限统一夹取到边界值
        int s = Math.min(Math.max(1, size), 12);
        LocalDateTime now = TimeUtils.nowLocal();

        SiteInfoDto site = new SiteInfoDto(siteProperties.name(), siteProperties.slogan(), siteProperties.description());
        SiteStatsDto stats = buildStats(now);

        PostCardDto featured = postRepository
                .findFeaturedPublic(PostStatus.PUBLISHED, PostVisibility.PUBLIC, now, PageRequest.of(0, 1))
                .stream().findFirst().map(DtoMapper::postCard).orElse(null);

        Page<Post> latestPage = postRepository.findAll(
                PostSpecifications.publicVisible(now),
                PageRequest.of(p - 1, s, Sort.by(Sort.Order.desc("publishedAt"), Sort.Order.desc("id"))));
        List<PostCardDto> latestItems = latestPage.getContent().stream().map(DtoMapper::postCard).toList();
        PageResult<PostCardDto> latest = PageResult.of(latestItems, latestPage);

        AuthorCardDto author = userRepository.findFirstByRoleOrderByIdAsc(Role.ADMIN)
                .map(u -> DtoMapper.authorCard(u, postRepository.countPublicVisibleByAuthor(
                        u.getId(), PostStatus.PUBLISHED, PostVisibility.PUBLIC, now)))
                .orElse(null);

        List<TagCountDto> hotTags = tagRepository.findHotTags(now, 10).stream()
                .map(o -> new TagCountDto(((Number) o[0]).longValue(), (String) o[1], ((Number) o[2]).longValue()))
                .toList();

        return new HomeResponse(site, stats, featured, latest, author, hotTags);
    }

    private SiteStatsDto buildStats(LocalDateTime now) {
        long postCount = postRepository.countPublicVisible(PostStatus.PUBLISHED, PostVisibility.PUBLIC, now);
        long topicCount = categoryRepository.countByParentIdIsNull();
        long categoryCount = categoryRepository.count();
        return new SiteStatsDto(postCount, topicCount, categoryCount, siteProperties.updateFrequency());
    }

    @Transactional(readOnly = true)
    public List<TagCountDto> hotTags(int limit) {
        int l = Math.min(Math.max(1, limit), 30);
        LocalDateTime now = TimeUtils.nowLocal();
        return tagRepository.findHotTags(now, l).stream()
                .map(o -> new TagCountDto(((Number) o[0]).longValue(), (String) o[1], ((Number) o[2]).longValue()))
                .toList();
    }

    @SuppressWarnings("unused")
    private static String authorTitle(User u) {
        return u.getTitle();
    }
}
