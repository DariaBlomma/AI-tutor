import { BackLink } from '@/shared/widgets/BackLink/BackLink.tsx';
import { BaseButton } from '@/shared/ui-kit/BaseButton/BaseButton.tsx';
import { Loader } from '@/shared/ui-kit/Loader/Loader.tsx';
import { IconChart } from '@/shared/icons';
import { DICTIONARY_LIST_ROUTE, DICTIONARY_LIST_SEARCH_ALL } from '@/dictionary/data';
import { useDictionaryStatisticsFilters, useVocabularyStatisticsPage } from '@/dictionary/hooks';
import { studentDisplayName } from '@/shared/utils';
import { VocabularyScope } from '@/dictionary/types';
import { DictionaryStatisticsFilters } from '@/dictionary/ui/widgets/DictionaryStatisticsFilters/DictionaryStatisticsFilters.tsx';
import { DictionaryStatisticsTable } from '@/dictionary/ui/widgets/DictionaryStatisticsTable/DictionaryStatisticsTable.tsx';
import type { DictionaryStatisticsViewProps } from '@/dictionary/types';

import styles from './DictionaryStatisticsView.module.scss';

// Страница истории и статистики словаря (учитель, дизайн dictionary_history_statistics.md):
// «← Назад к списку словарей», заголовок с иконкой, строка курса и урока, фильтр ученика
// и таблица по месяцам. У индивидуального словаря ровно один ученик — фильтр не показываем.
// Данные загружает хук страницы, фильтр живёт в URL.
export function DictionaryStatisticsView({ dictionaryId }: DictionaryStatisticsViewProps) {
    const { studentId, updateFilters } = useDictionaryStatisticsFilters();
    const { statistics, isLoading, error, reload } = useVocabularyStatisticsPage(dictionaryId, studentId);

    if (isLoading && !statistics) {
        return <Loader />;
    }

    if (error || !statistics) {
        return (
            <div className={styles.page}>
                <BackLink to={DICTIONARY_LIST_ROUTE} label="Назад к списку словарей" search={DICTIONARY_LIST_SEARCH_ALL} />
                <div className={styles.error}>
                    <p>Не удалось загрузить статистику</p>
                    {error && <p className={styles.errorDetail}>{error}</p>}
                    <BaseButton onClick={reload}>Повторить</BaseButton>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.page}>
            <BackLink to={DICTIONARY_LIST_ROUTE} label="Назад к списку словарей" search={DICTIONARY_LIST_SEARCH_ALL} />
            <header className={styles.header}>
                <h1 className={styles.title}>
                    <IconChart width={20} height={20} className={styles.titleIcon} />
                    {statistics.title}
                </h1>
                <p className={styles.meta}>
                    <span>Курс: {statistics.courseName}</span>
                    {statistics.lessonTitle && <span>{statistics.lessonTitle}</span>}
                </p>
            </header>
            {statistics.scope === VocabularyScope.SHARED && (
                <DictionaryStatisticsFilters
                    studentId={studentId}
                    options={statistics.students.map((student) => ({
                        value: String(student.id),
                        label: studentDisplayName(student),
                    }))}
                    onChange={updateFilters}
                />
            )}
            <DictionaryStatisticsTable statistics={statistics} />
        </div>
    );
}
