package com.stageflow;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

@SpringBootApplication
@EnableAsync
public final class StageflowApplication {

    private StageflowApplication() {
    }

    /**
     * Starts the StageFlow backend.
     *
     * @param args application arguments
     */
    public static void main(final String[] args) {
        SpringApplication.run(StageflowApplication.class, args);
    }
}
