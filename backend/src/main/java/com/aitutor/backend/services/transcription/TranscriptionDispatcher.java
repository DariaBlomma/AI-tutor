package com.aitutor.backend.services.transcription;

import com.aitutor.backend.configs.AppConfig;
import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.task.TaskRejectedException;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Быстрый путь запуска расшифровки: задача запускается сразу после commit транзакции, в которой
 * появилась, — без ожидания планового опроса ({@link TranscriptionPoller}). Исполнитель свой,
 * однопоточный: общий планировщик тоже однопоточный и обслуживает expire/cleanup, а единственный
 * Executor-бин в контексте забрал бы у Spring роль applicationTaskExecutor.
 */
@Component
@Slf4j
public class TranscriptionDispatcher {

    private final TranscriptionWorker worker;
    private final ThreadPoolTaskExecutor executor;

    public TranscriptionDispatcher(TranscriptionWorker worker, AppConfig appConfig) {
        this.worker = worker;
        this.executor = new ThreadPoolTaskExecutor();
        this.executor.setCorePoolSize(1);
        this.executor.setMaxPoolSize(1);
        this.executor.setThreadNamePrefix("transcription-");
        this.executor.initialize();
        logConfiguration(appConfig.getTranscription());
    }

    /**
     * Одна строка при старте: без адреса, ключа или модели записи молча не расшифровываются,
     * и на экране это выглядит как пустое поле. Значение ключа не выводится — только имена переменных.
     */
    private static void logConfiguration(AppConfig.Transcription transcription) {
        if (transcription.configured()) {
            log.info("Автоматическая расшифровка записей включена (модель {})", transcription.getModel());
            return;
        }
        if (!transcription.isEnabled()) {
            log.warn("Автоматическая расшифровка записей выключена: app.transcription.enabled=false");
            return;
        }
        log.warn("Автоматическая расшифровка записей выключена: не заданы переменные окружения {} — "
                + "записи учеников не расшифровываются", transcription.missingVariables());
    }

    /** Задача создана или сброшена в транзакции — запускаем только после её commit. */
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onRequested(TranscriptionRequested event) {
        enqueue(event.jobId());
    }

    /** Ставит задачу в исполнитель; дубликаты безопасны — воркер берёт только задачи в PENDING. */
    public void enqueue(Long jobId) {
        try {
            executor.execute(() -> worker.process(jobId));
        } catch (TaskRejectedException e) {
            // Очередь исполнителя переполнена или он останавливается — задачу подхватит плановый опрос.
            log.warn("Исполнитель расшифровки не принял задачу {}: подхватит плановый опрос", jobId);
        }
    }

    @PreDestroy
    void shutdown() {
        executor.shutdown();
    }
}
