package com.stacknote.blog.service;

import com.stacknote.blog.common.exception.BizException;
import com.stacknote.blog.common.exception.ErrorCode;
import com.stacknote.blog.config.UploadProperties;
import com.stacknote.blog.dto.response.UploadResponse;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.*;
import java.util.Locale;
import java.util.UUID;

/**
 * 本地图片存储：uploads/{yyyy}/{MM}/{uuid}.{ext}，通过 /api/files/** 访问
 */
@Slf4j
@Service
public class FileStorageService {

    private final UploadProperties properties;
    private final Path root;

    public FileStorageService(UploadProperties properties) {
        this.properties = properties;
        this.root = Paths.get(properties.dir()).toAbsolutePath().normalize();
    }

    @PostConstruct
    public void init() {
        try {
            Files.createDirectories(root);
            Files.createDirectories(root.resolve("seed"));
        } catch (IOException e) {
            throw new IllegalStateException("无法创建上传目录: " + root, e);
        }
    }

    public Path getRoot() {
        return root;
    }

    public UploadResponse storeImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BizException(ErrorCode.UPLOAD_FILE_EMPTY, "请选择要上传的文件");
        }
        if (file.getSize() > properties.maxSizeBytes()) {
            throw new BizException(ErrorCode.UPLOAD_FILE_TOO_LARGE, "图片大小不能超过 5MB");
        }
        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new BizException(ErrorCode.UPLOAD_FAILED, "图片保存失败");
        }
        if (bytes.length == 0) {
            throw new BizException(ErrorCode.UPLOAD_FILE_EMPTY, "请选择要上传的文件");
        }
        String[] type = detectImageType(bytes);
        if (type == null) {
            throw new BizException(ErrorCode.UPLOAD_UNSUPPORTED_TYPE, "仅支持 JPG、PNG、WebP、GIF 图片");
        }
        String ext = type[0];
        String contentType = type[1];

        Integer width = null;
        Integer height = null;
        try (InputStream in = new ByteArrayInputStream(bytes)) {
            BufferedImage img = ImageIO.read(in);
            if (img != null) {
                width = img.getWidth();
                height = img.getHeight();
            }
        } catch (Exception ignored) {
            // 无法解析尺寸（如 WebP）时为 null
        }

        String uuid = UUID.randomUUID().toString().replace("-", "");
        java.time.LocalDate today = java.time.LocalDate.now(java.time.ZoneId.of("Asia/Shanghai"));
        String relativeDir = String.format("%04d/%02d", today.getYear(), today.getMonthValue());
        Path dir = root.resolve(relativeDir);
        Path temp = null;
        try {
            Files.createDirectories(dir);
            Path dest = dir.resolve(uuid + "." + ext);
            temp = Files.createTempFile(dir, "upload-", ".tmp");
            Files.write(temp, bytes, StandardOpenOption.TRUNCATE_EXISTING);
            try {
                Files.move(temp, dest, StandardCopyOption.ATOMIC_MOVE);
            } catch (AtomicMoveNotSupportedException e) {
                Files.move(temp, dest, StandardCopyOption.REPLACE_EXISTING);
            }
            temp = null;
            String url = "/api/files/" + relativeDir + "/" + uuid + "." + ext;
            return new UploadResponse(url, file.getOriginalFilename(), bytes.length, contentType, width, height);
        } catch (IOException e) {
            log.error("保存上传图片失败", e);
            throw new BizException(ErrorCode.UPLOAD_FAILED, "图片保存失败");
        } finally {
            if (temp != null) {
                try {
                    Files.deleteIfExists(temp);
                } catch (IOException ignored) {
                    // ignore
                }
            }
        }
    }

    /**
     * 按文件魔数识别图片类型，返回 [扩展名, contentType]；不支持返回 null
     */
    private static String[] detectImageType(byte[] b) {
        if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return new String[]{"jpg", "image/jpeg"};
        }
        if (b.length >= 8 && (b[0] & 0xFF) == 0x89 && b[1] == 0x50 && b[2] == 0x4E && b[3] == 0x47
                && b[4] == 0x0D && b[5] == 0x0A && b[6] == 0x1A && b[7] == 0x0A) {
            return new String[]{"png", "image/png"};
        }
        if (b.length >= 6 && b[0] == 'G' && b[1] == 'I' && b[2] == 'F' && b[3] == '8'
                && (b[4] == '7' || b[4] == '9') && b[5] == 'a') {
            return new String[]{"gif", "image/gif"};
        }
        if (b.length >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') {
            return new String[]{"webp", "image/webp"};
        }
        return null;
    }

    public static String contentTypeForExtension(String ext) {
        return switch (ext.toLowerCase(Locale.ROOT)) {
            case "png" -> "image/png";
            case "jpg", "jpeg" -> "image/jpeg";
            case "webp" -> "image/webp";
            case "gif" -> "image/gif";
            default -> null;
        };
    }
}
