package com.aitutor.backend.services.audio;

import com.aitutor.backend.entities.AudioFile;

import java.util.Set;

/**
 * Проверщик «на аудиофайл ещё ссылается живая сущность» — источник файлов. Все бины-реализации
 * собираются в AudioFileService: удаление файла и cleanup опрашивают каждый из них, поэтому
 * новый источник (student_work и т.п.) добавляется своим бином, без правки cleanup-джобы.
 */
public interface AudioReferenceChecker {

    /** Ссылается ли живая сущность этого источника на файл. */
    boolean isReferenced(AudioFile file);

    /** URL всех файлов этого источника, на которые есть живые ссылки (пакетовая проверка в cleanup). */
    Set<String> findReferencedUrls();
}
