package com.aitutor.backend.services.lesson;

import java.text.Normalizer;
import java.util.regex.Pattern;

/**
 * Генерация слага урока из названия: транслитерация кириллицы, не-буквы → «-»,
 * повторные дефисы схлопываются. Результат — стабильный человекочитаемый id,
 * по которому фронт решает, какую вьюху рисовать («lesson-1-all-tenses» и т.п.).
 */
public final class SlugGenerator {

    private static final Pattern NON_ALNUM = Pattern.compile("[^a-z0-9]+");
    private static final int MAX_LENGTH = 120;

    private SlugGenerator() {
    }

    public static String fromTitle(String title) {
        // Регистр выравниваем ДО транслитерации: карта кириллицы только для строчных букв
        String latin = transliterate(title == null ? "" : title.toLowerCase(java.util.Locale.ROOT));
        String slug = NON_ALNUM.matcher(latin).replaceAll("-")
                .replaceAll("^-+|-+$", "");
        return slug.length() > MAX_LENGTH ? slug.substring(0, MAX_LENGTH) : slug;
    }

    private static String transliterate(String value) {
        StringBuilder result = new StringBuilder();
        // NFD отделяет диакритику от латинских букв (é → e + ́)
        String normalized = Normalizer.normalize(value, Normalizer.Form.NFD);
        for (char ch : normalized.toCharArray()) {
            if (ch == '\u0301' || (ch >= '\u0300' && ch <= '\u036f')) {
                continue; // диакритические знаки из NFD
            }
            String mapped = CYRILLIC_MAP.get(ch);
            result.append(mapped != null ? mapped : ch);
        }
        return result.toString();
    }

    private static final java.util.Map<Character, String> CYRILLIC_MAP = java.util.Map.ofEntries(
            java.util.Map.entry('а', "a"), java.util.Map.entry('б', "b"), java.util.Map.entry('в', "v"),
            java.util.Map.entry('г', "g"), java.util.Map.entry('д', "d"), java.util.Map.entry('е', "e"),
            java.util.Map.entry('ё', "e"), java.util.Map.entry('ж', "zh"), java.util.Map.entry('з', "z"),
            java.util.Map.entry('и', "i"), java.util.Map.entry('й', "y"), java.util.Map.entry('к', "k"),
            java.util.Map.entry('л', "l"), java.util.Map.entry('м', "m"), java.util.Map.entry('н', "n"),
            java.util.Map.entry('о', "o"), java.util.Map.entry('п', "p"), java.util.Map.entry('р', "r"),
            java.util.Map.entry('с', "s"), java.util.Map.entry('т', "t"), java.util.Map.entry('у', "u"),
            java.util.Map.entry('ф', "f"), java.util.Map.entry('х', "h"), java.util.Map.entry('ц', "ts"),
            java.util.Map.entry('ч', "ch"), java.util.Map.entry('ш', "sh"), java.util.Map.entry('щ', "sch"),
            java.util.Map.entry('ъ', ""), java.util.Map.entry('ы', "y"), java.util.Map.entry('ь', ""),
            java.util.Map.entry('э', "e"), java.util.Map.entry('ю', "yu"), java.util.Map.entry('я', "ya"),
            java.util.Map.entry('і', "i"), java.util.Map.entry('ї', "yi"), java.util.Map.entry('є', "ye"),
            java.util.Map.entry('ґ', "g")
    );
}
