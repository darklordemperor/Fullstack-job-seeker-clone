package com.darklordempeor.jobsdb.infrastructure.cache;

import com.darklordempeor.jobsdb.application.port.CachePort;
import java.io.BufferedInputStream;
import java.io.BufferedOutputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(prefix = "cache.redis", name = "enabled", havingValue = "true")
public class RespRedisCacheAdapter implements CachePort {
    private final String host;
    private final int port;
    private final int timeoutMs;

    public RespRedisCacheAdapter(
            @Value("${cache.redis.host:localhost}") String host,
            @Value("${cache.redis.port:6379}") int port,
            @Value("${cache.redis.timeout-ms:2000}") int timeoutMs) {
        this.host = host;
        this.port = port;
        this.timeoutMs = timeoutMs;
    }

    @Override
    public Optional<String> get(String key) {
        String resp = send("GET", key);
        return Optional.ofNullable(resp);
    }

    @Override
    public void put(String key, String value, Duration ttl) {
        long seconds = Math.max(1L, ttl.toSeconds());
        send("SET", key, value, "EX", String.valueOf(seconds));
    }

    @Override
    public void evict(String key) {
        send("DEL", key);
    }

    @Override
    public long incrementWindow(String key, Duration window) {
        String countStr = send("INCR", key);
        long count = countStr == null ? 1L : Long.parseLong(countStr);
        if (count == 1L) {
            send("EXPIRE", key, String.valueOf(Math.max(1L, window.toSeconds())));
        }
        return count;
    }

    static byte[] encodeRespArray(String... parts) {
        StringBuilder sb = new StringBuilder();
        sb.append('*').append(parts.length).append("\r\n");
        for (String part : parts) {
            byte[] utf8 = part.getBytes(StandardCharsets.UTF_8);
            sb.append('$').append(utf8.length).append("\r\n").append(part).append("\r\n");
        }
        return sb.toString().getBytes(StandardCharsets.UTF_8);
    }

    private String send(String... command) {
        try (Socket socket = new Socket()) {
            socket.connect(new InetSocketAddress(host, port), timeoutMs);
            socket.setSoTimeout(timeoutMs);
            BufferedOutputStream out = new BufferedOutputStream(socket.getOutputStream());
            out.write(encodeRespArray(command));
            out.flush();
            BufferedInputStream in = new BufferedInputStream(socket.getInputStream());
            return readRespReply(in);
        } catch (IOException ex) {
            return null;
        }
    }

    private String readRespReply(BufferedInputStream in) throws IOException {
        int prefix = in.read();
        if (prefix == -1) return null;
        String line = readLine(in);
        if (prefix == '+' || prefix == ':') return line;
        if (prefix == '$') {
            int len = Integer.parseInt(line);
            if (len < 0) return null;
            byte[] buf = in.readNBytes(len);
            in.read();
            in.read();
            return new String(buf, StandardCharsets.UTF_8);
        }
        return null;
    }

    private String readLine(BufferedInputStream in) throws IOException {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        int b;
        while ((b = in.read()) != -1) {
            if (b == '\r') {
                in.read();
                break;
            }
            baos.write(b);
        }
        return baos.toString(StandardCharsets.UTF_8);
    }
}
