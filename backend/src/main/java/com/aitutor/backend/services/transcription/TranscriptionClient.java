package com.aitutor.backend.services.transcription;

import java.nio.file.Path;

/**
 * Распознавание речи внешним провайдером. Воркер зависит только от этой абстракции:
 * другой провайдер подключается новой реализацией без правок очереди и исполнителя.
 */
public interface TranscriptionClient {

    /**
     * Отправляет файл провайдеру и возвращает текст. Файл читается с диска стримом.
     *
     * @throws TranscriptionException провайдер недоступен или отклонил запрос
     */
    TranscriptionResult transcribe(Path audio, String mimeType, String fileName);
}
