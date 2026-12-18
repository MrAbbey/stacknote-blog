# StackNote 后端多阶段构建镜像
# 构建：docker build -t stacknote-backend:1.0.0 ./backend
# 运行所需配置全部通过环境变量注入（见 README「容器部署」与 application.yml），
# 镜像内不包含 application-local.yml 等本地敏感配置。

# ========== 构建阶段 ==========
FROM maven:3.9-eclipse-temurin-21 AS builder

# 可选：Maven 镜像源地址（如 https://maven.aliyun.com/repository/public），默认为 Maven Central
ARG MAVEN_MIRROR_URL=
RUN if [ -n "$MAVEN_MIRROR_URL" ]; then \
      mkdir -p /root/.m2 && \
      printf '<settings><mirrors><mirror><id>build-mirror</id><mirrorOf>*</mirrorOf><url>%s</url></mirror></mirrors></settings>\n' "$MAVEN_MIRROR_URL" > /root/.m2/settings.xml; \
    fi

WORKDIR /build

# 先只复制 pom.xml 拉取依赖，利用 Docker 层缓存（仅改源码时无需重新下载依赖）
COPY pom.xml ./
RUN mvn -B -DskipTests -Dmaven.repo.local=/root/.m2/repository dependency:go-offline

# 再复制源码并打包（.dockerignore 已排除 application-local.yml；此处再显式清理一次兜底）
COPY src ./src
RUN rm -f src/main/resources/application-local.yml \
    && mvn -B -DskipTests -Dmaven.repo.local=/root/.m2/repository package

# ========== 运行阶段 ==========
FROM eclipse-temurin:21-jre

ENV TZ=Asia/Shanghai \
    LANG=C.UTF-8 \
    UPLOAD_DIR=/app/uploads \
    JAVA_OPTS="-Xms128m -Xmx384m -XX:MaxMetaspaceSize=192m"

# Java2D 种子图片（中文头像首字、示意图）依赖 fontconfig 与中文字体。
# 字体安装失败不阻塞镜像构建：SeedImageGenerator 已做容错，最坏情况仅种子图片缺失。
RUN (apt-get update \
        && apt-get install -y --no-install-recommends fontconfig fonts-wqy-zenhei \
        && rm -rf /var/lib/apt/lists/*) \
    || echo "WARN: 字体安装失败，种子头像可能无法绘制中文，不影响服务启动"

WORKDIR /app
COPY --from=builder /build/target/stacknote-backend-1.0.0.jar /app/app.jar

# 非 root 运行（uid/gid 1001），/app/uploads 归该用户所有以便写入种子图片与上传图片
RUN groupadd --gid 1001 stacknote \
    && useradd --uid 1001 --gid stacknote --home-dir /app --no-create-home --shell /usr/sbin/nologin stacknote \
    && mkdir -p /app/uploads \
    && chown -R stacknote:stacknote /app

USER stacknote

EXPOSE 8080

# 通过 sh -c 展开 JAVA_OPTS，方便 compose 通过 environment 覆盖内存参数
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -Djava.awt.headless=true -jar /app/app.jar"]
