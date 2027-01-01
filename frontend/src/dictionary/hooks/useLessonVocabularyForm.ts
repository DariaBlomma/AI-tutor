import { useCallback, useState } from 'react';

import { extractErrorMessage } from '@/core/api/utils/errors';
import { DictionaryService } from '@/dictionary/services';
import { VocabularyMode, VocabularyScope } from '@/dictionary/types';
import type {
    DictionaryWordsInput,
    UseLessonVocabularyFormResult,
    VocabularyWordInput,
} from '@/dictionary/types';
import { isWordsInputEmpty, parseVocabularyColumns, DICTIONARY_NEW_WORDS_MIN_ROWS } from '@/dictionary/utils';
import { useDictionaryCourseStudents } from './useDictionaryCourseStudents.ts';

const EMPTY_WORDS: DictionaryWordsInput = { wordsText: '', transcriptionText: '', translationText: '' };

type BlockKey = 'newWords' | 'pronunciation';

interface BlockErrors {
    newWords: string | null;
    pronunciation: string | null;
    common: string | null;
}

const NO_ERRORS: BlockErrors = { newWords: null, pronunciation: null, common: null };

/**
 * Короткая форма словарика на странице урока: два блока («Новые слова», «Произношение») по три
 * textarea + один ученик. Ученики — только из курса урока: назначить словарь можно только
 * ученику, состоящему в курсе. Каждый непустой блок сохраняется отдельным индивидуальным словарём
 * (курс бэк берёт из урока, название — автотитул); блоки уходят по очереди, сохранённые очищаются,
 * у не сохранившегося остаётся текст и ошибка.
 */
export function useLessonVocabularyForm(lessonId: number, courseId: number): UseLessonVocabularyFormResult {
    const { options: studentOptions, isLoading: isStudentsLoading } = useDictionaryCourseStudents(String(courseId));
    const [values, setValues] = useState<Record<BlockKey, DictionaryWordsInput>>({
        newWords: EMPTY_WORDS,
        pronunciation: EMPTY_WORDS,
    });
    const [studentId, setStudentId] = useState('');
    const [errors, setErrors] = useState<BlockErrors>(NO_ERRORS);
    const [savedTitles, setSavedTitles] = useState<string[] | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    const setBlock = useCallback((key: BlockKey, patch: Partial<DictionaryWordsInput>) => {
        setValues((prev) => ({ ...prev, [key]: { ...prev[key], ...patch } }));
    }, []);

    const handleSave = useCallback(async () => {
        setSavedTitles(null);
        const nextErrors: BlockErrors = { ...NO_ERRORS };
        if (studentId === '') {
            nextErrors.common = 'Выберите ученика';
        }

        const blocks: { key: BlockKey; mode: VocabularyMode; rows: VocabularyWordInput[] }[] = [];
        const sources: { key: BlockKey; mode: VocabularyMode }[] = [
            { key: 'newWords', mode: VocabularyMode.NEW_WORDS },
            { key: 'pronunciation', mode: VocabularyMode.PRONUNCIATION },
        ];
        for (const source of sources) {
            const input = values[source.key];
            if (isWordsInputEmpty(input)) {
                continue;
            }
            const parsed = parseVocabularyColumns(input);
            if (parsed.error !== null || parsed.rows === null) {
                nextErrors[source.key] = parsed.error;
            } else if (source.mode === VocabularyMode.NEW_WORDS
                    && parsed.rows.length < DICTIONARY_NEW_WORDS_MIN_ROWS) {
                // Перед вписыванием — мэтчинг знакомства: вариантам нужно не меньше 8 слов в словаре.
                nextErrors[source.key] =
                    `В словаре «Новые слова» должно быть не меньше ${DICTIONARY_NEW_WORDS_MIN_ROWS} слов`;
            } else {
                blocks.push({ ...source, rows: parsed.rows });
            }
        }
        if (blocks.length === 0 && nextErrors.common === null) {
            nextErrors.common = 'Заполните хотя бы один блок словарика';
        }
        setErrors(nextErrors);
        // С ошибкой в любом блоке не сохраняем ничего: иначе один блок ушёл бы, а второй остался с ошибкой.
        const hasBlockErrors = nextErrors.newWords !== null || nextErrors.pronunciation !== null;
        if (nextErrors.common !== null || hasBlockErrors || blocks.length === 0) {
            return;
        }

        setIsSaving(true);
        const titles: string[] = [];
        for (const block of blocks) {
            try {
                const created = await DictionaryService.createVocabulary({
                    title: '',
                    scope: VocabularyScope.INDIVIDUAL,
                    mode: block.mode,
                    lessonId,
                    studentIds: [Number(studentId)],
                    words: block.rows,
                });
                titles.push(created.title);
                setValues((prev) => ({ ...prev, [block.key]: EMPTY_WORDS }));
            } catch (e) {
                nextErrors[block.key] = extractErrorMessage(e as Error);
            }
        }
        setErrors({ ...nextErrors });
        setSavedTitles(titles.length > 0 ? titles : null);
        setIsSaving(false);
    }, [lessonId, studentId, values]);

    return {
        newWords: {
            value: values.newWords,
            error: errors.newWords,
            set: (patch) => setBlock('newWords', patch),
        },
        pronunciation: {
            value: values.pronunciation,
            error: errors.pronunciation,
            set: (patch) => setBlock('pronunciation', patch),
        },
        studentId,
        setStudentId,
        studentOptions,
        isStudentsLoading,
        error: errors.common,
        savedTitles,
        isSaving,
        handleSave,
    };
}
