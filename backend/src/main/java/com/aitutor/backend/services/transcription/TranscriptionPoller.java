package com.aitutor.backend.services.transcription;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Страховка очереди расшифровки — плановый опрос: запускает задачи, не запущенные быстрым путём
 * (событие после commit потеряно при рестарте), повторы после задержки и зависшие попытки.
 * Тяжёлой работы здесь нет — только выборка из базы и постановка в исполнитель: поток плановщика
 * один и общий с expire/cleanup.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class TranscriptionPoller {

    private final TranscriptionJobService jobService;
    private final TranscriptionDispatcher dispatcher;

    @Scheduled(fixedDelayString = "${app.transcription.poll-interval:PT60S}")
    public void poll() {
        jobService.requeueStale();
        jobService.findDueIds().forEach(dispatcher::enqueue);
    }
}
