package com.aitutor.backend.services.transcription;

/**
 * Транспорт одного вызова к провайдеру. Вынесен за интерфейс, чтобы разбор ответа и повторы
 * клиента проверялись тестами без сети и без HTTP-двойника.
 */
@FunctionalInterface
public interface TranscriptionHttpCall {

    /**
     * Выполняет запрос и возвращает статус с телом при любом исходе.
     *
     * @throws TranscriptionException сеть или таймаут — ответа от провайдера нет
     */
    TranscriptionResponse send(TranscriptionRequest request);
}
