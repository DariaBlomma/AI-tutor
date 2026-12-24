package com.aitutor.backend.services.image;

import com.aitutor.backend.entities.ImageFile;

import java.util.Set;

/**
 * Проверщик «на картинку ещё ссылается живая сущность» — источник файлов. Все бины-реализации
 * собираются в ImageFileService: удаление файла и cleanup опрашивают каждый из них, поэтому
 * новый источник (student_work и т.п.) добавляется своим бином, без правки cleanup-джобы.
 * Зеркалит AudioReferenceChecker.
 */
public interface ImageReferenceChecker {

    /** Ссылается ли живая сущность этого источника на файл. */
    boolean isReferenced(ImageFile file);

    /** URL всех файлов этого источника, на которые есть живые ссылки (пакетовая проверка в cleanup). */
    Set<String> findReferencedUrls();
}
