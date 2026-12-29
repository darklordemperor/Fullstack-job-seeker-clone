package com.darklordempeor.jobsdb.application.usecase.notification;

import com.darklordempeor.jobsdb.application.port.RealtimeEventPort;
import java.util.UUID;
import java.util.function.Consumer;
import org.springframework.stereotype.Service;

@Service
public class RealtimeStreamUseCase {
    private final RealtimeEventPort realtime;

    public RealtimeStreamUseCase(RealtimeEventPort realtime) {
        this.realtime = realtime;
    }

    public AutoCloseable subscribe(UUID userId, Consumer<RealtimeEventPort.Event> listener) {
        return realtime.subscribe(userId, listener);
    }
}
