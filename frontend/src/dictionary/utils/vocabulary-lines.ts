/** Разбор блока словарика: содержимое textarea → список строк (чистый текст без разметки).
 *  Переносы строк сохраняются структурно — каждая непустая строка становится элементом списка,
 *  пустые строки (только пробелы) пропускаются. \r\n нормализуется в \n. */
export function splitVocabularyLines(value: string): string[] {
    return value
        .replace(/\r\n/g, '\n')
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line !== '');
}
