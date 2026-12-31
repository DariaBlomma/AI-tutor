import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTasksBank, type UseTasksBankResult } from './useTasksBank.ts';
import { useExamMechanics } from './useExamMechanics.ts';
import { useTeacherStudents } from '@/teacher/hooks';
import { TasksBankService } from '@/task/services/TasksBankService.ts';
import { buildStudentFilterOptions, buildTasksQueryParams, getStudentSelectState } from '@/task/utils';
import type { TasksBankFiltersState } from '@/task/types';
import type { ExamType, TaskMechanic } from '@/task/types';
import type { CefrLevel } from '@/shared/data';

const SEARCH_DEBOUNCE_MS = 300;
// Галочка «Включать смешанные задания» включена по умолчанию: иначе созданное задание
// с двумя и более грамматическими типами не попадает в банк и выглядит потерянным.
const DEFAULT_INCLUDE_MIXED = true;

/**
 * Данные страницы «Банк заданий»: состояние фильтров сайдбара и список банка по ним.
 * Серверные фильтры (поиск, грамматический тип, механика, уровни, экзамен, курсы, смешанные,
 * «не выполнено учеником») собираются в параметры GET /api/tasks; темы — временный клиентский
 * фильтр в пределах страницы (на бэке параметра topicId пока нет), его значение отдаём наверх.
 */
export function useTasksBankPage(): TasksBankFiltersState & UseTasksBankResult {
    // Поиск: input обновляется сразу, запрос — с дебаунсом.
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [grammarTypeId, setGrammarTypeId] = useState<number | null>(null);
    const [mechanic, setMechanic] = useState<TaskMechanic | null>(null);
    const [levels, setLevels] = useState<CefrLevel[]>([]);
    const [examType, setExamType] = useState<ExamType | null>(null);
    // Конкретная экзамен-механика фильтра (id exam_mechanics): точный фильтр по выбранной
    // механике экзамена; несколько экзамен-механик могут мапиться на один tasks.mechanic.
    const [examMechanicId, setExamMechanicId] = useState<number | null>(null);
    const [topicId, setTopicId] = useState<number | null>(null);
    // Фильтр по курсам (мультиселект BaseSelectMulti — та же react-select, что сингл-селекты).
    // Значение храним строками (value селекта), в запрос конвертируем в number[].
    const [courseIdsFilter, setCourseIdsFilter] = useState<string[]>([]);
    // Галочка «Включать смешанные задания»: по умолчанию включена (DEFAULT_INCLUDE_MIXED).
    // Значение всегда уходит в запрос явным параметром — дефолт бэкенда не используется.
    const [includeMixed, setIncludeMixed] = useState(DEFAULT_INCLUDE_MIXED);
    // Источник задания (миграция 044): код фиксированного, «CUSTOM» (свой вариант) или null.
    const [source, setSource] = useState<string | null>(null);
    // Фильтр «Не выполнено учеником» (серверный, excludePerformedByStudentId): скрывает задания,
    // назначенные ученику (ASSIGNED / IN_PROGRESS) или выполненные им (COMPLETED).
    const [excludeStudentId, setExcludeStudentId] = useState<number | null>(null);

    const fetcher = useCallback(
        (page: number, size: number) => TasksBankService.getTasks(buildTasksQueryParams({
            search: debouncedSearch,
            grammarTypeId,
            mechanic,
            levels,
            examType,
            examMechanicId,
            courseIdsFilter,
            includeMixed,
            excludeStudentId,
            source,
        }, page, size)),
        [debouncedSearch, grammarTypeId, mechanic, levels, examType, examMechanicId, courseIdsFilter, includeMixed, excludeStudentId, source],
    );

    // Список перезагружается сам при монтировании и при каждой смене fetcher (см. useTasksBank),
    // в том числе после возврата со страницы редактирования/удаления — отдельный reload не нужен.
    const { setPage, reload, ...list } = useTasksBank(fetcher);

    // Смена фильтра возвращает на первую страницу: иначе при галочке/фильтре остаётся
    // старый page, а новых страниц может не быть — бэк отдаёт пустую страницу, UI выглядит сломанным.
    // Скролл при этом НЕ трогаем: пользователь кликнул чип/галочку там, где ему удобно
    // (обычно в блоке фильтров или у пагинации внизу) — прыжок в начало только мешает.
    const applyFilter = <T,>(setter: (value: T) => void) => (value: T) => {
        setter(value);
        setPage(0);
    };
    const changeGrammarType = applyFilter(setGrammarTypeId);
    const changeMechanic = applyFilter(setMechanic);
    const changeLevels = applyFilter(setLevels);
    // Смена экзамена сбрасывает выбранную механику: иначе в запрос уйдёт механика от другого экзамена
    // (как в форме создания — handleExamTypeChange).
    const changeExamType = (value: ExamType | null) => {
        setExamType(value);
        setExamMechanicId(null);
        setPage(0);
    };
    const changeExamMechanic = applyFilter(setExamMechanicId);
    const changeTopic = applyFilter(setTopicId);
    const changeIncludeMixed = applyFilter(setIncludeMixed);
    const changeSource = applyFilter(setSource);
    // Мультиселект курсов: тот же сброс на первую страницу, что у остальных фильтров.
    const changeCourseIds = applyFilter(setCourseIdsFilter);
    // Селект ученика: value — строка (id ученика), '' — фильтр сброшен.
    const changeStudent = (value: string) => applyFilter(setExcludeStudentId)(value ? Number(value) : null);

    const applySearch = (value: string) => {
        setSearchInput(value);
        setPage(0);
    };

    // Дебаунс поиска: таймер перезапускается на каждый новый ввод, поэтому в запрос уходит
    // только значение, на котором пользователь задержался, а не каждая промежуточная буква.
    useEffect(() => {
        const timerId = window.setTimeout(() => setDebouncedSearch(searchInput), SEARCH_DEBOUNCE_MS);
        return () => window.clearTimeout(timerId);
    }, [searchInput]);

    // Глобальный сброс всех фильтров.
    // Объявлен после useTasksBank: setPage читается в deps сразу при рендере.
    const clearAllFilters = useCallback(() => {
        setGrammarTypeId(null);
        setMechanic(null);
        setLevels([]);
        setExamType(null);
        setExamMechanicId(null);
        setTopicId(null);
        setCourseIdsFilter([]);
        setIncludeMixed(DEFAULT_INCLUDE_MIXED);
        setSource(null);
        setExcludeStudentId(null);
        setPage(0);
    }, [setPage]);

    // Экзамен-механики фильтра: как в форме создания — при выбранном ОГЭ/ЕГЭ грузим его
    // ACTIVE-механики, для обычных заданий (null) список пуст и запрос не отправляется.
    const { mechanics: examMechanics, isLoading: examMechanicsLoading, error: examMechanicsError } =
        useExamMechanics(examType);

    // Ученики учителя для фильтра «Не выполнено учеником» (GET /api/teacher/students, кэш react-query).
    const { students, isLoading: studentsLoading, isError: studentsLoadError } = useTeacherStudents();
    const studentOptions = useMemo(() => buildStudentFilterOptions(students), [students]);
    const studentSelect = getStudentSelectState({
        isLoading: studentsLoading,
        isError: studentsLoadError,
        isEmpty: students.length === 0,
    });

    return {
        ...list,
        setPage,
        reload,
        searchInput,
        applySearch,
        grammarTypeId,
        changeGrammarType,
        mechanic,
        changeMechanic,
        levels,
        changeLevels,
        examType,
        changeExamType,
        examMechanicId,
        changeExamMechanic,
        examMechanics,
        examMechanicsLoading,
        examMechanicsError,
        topicId,
        changeTopic,
        courseIdsFilter,
        changeCourseIds,
        includeMixed,
        changeIncludeMixed,
        source,
        changeSource,
        excludeStudentId,
        changeStudent,
        studentOptions,
        studentFilterDisabled: studentSelect.isDisabled,
        studentFilterPlaceholder: studentSelect.placeholder,
        clearAllFilters,
    };
}
