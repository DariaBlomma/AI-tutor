import type { BaseSelectOption } from '@/shared/ui-kit/BaseSelectSingle/types';
import type { CefrLevel } from '@/shared/data';
import type { ExamMechanicDropdownItem, ExamType, TaskMechanic } from '@/task/types/models';

/** Значения серверных фильтров банка заданий — из них собираются параметры GET /api/tasks. */
export interface TasksBankQueryFilters {
    /** Поиск по названию или publicId — уже дебаунсированное значение поля. */
    search: string;
    /** Грамматический тип; имя query-параметра бэкенда — taskTypeId. */
    grammarTypeId: number | null;
    /** Механика задания (tasks.mechanic). */
    mechanic: TaskMechanic | null;
    levels: CefrLevel[];
    examType: ExamType | null;
    /** Выбранная экзамен-механика (id exam_mechanics); null — фильтр не выбран. */
    examMechanicId: number | null;
    /** Выбранные курсы — value селекта (строки id), в запрос уходят number[]. */
    courseIdsFilter: string[];
    /** Галочка «Включать смешанные задания»: по умолчанию включена (сброс фильтров тоже её включает). */
    includeMixed: boolean;
    /** Источник задания: код фиксированного, «CUSTOM» (свой вариант) или null — фильтр не выбран. */
    source: string | null;
    /** Ученик фильтра «Не выполнено учеником»; null — фильтр выключен. */
    excludeStudentId: number | null;
}

/**
 * Фильтры сайдбара банка заданий: значения, обработчики и данные селекта ученика.
 * Отдаёт хук useTasksBankPage; смена любого фильтра возвращает список на первую страницу.
 */
export interface TasksBankFiltersState {
    /** Текст поля поиска (name/publicId): обновляется сразу, в запрос уходит с дебаунсом. */
    searchInput: string;
    applySearch: (value: string) => void;

    grammarTypeId: number | null;
    changeGrammarType: (value: number | null) => void;
    /** Механика задания (tasks.mechanic). */
    mechanic: TaskMechanic | null;
    changeMechanic: (value: TaskMechanic | null) => void;
    levels: CefrLevel[];
    changeLevels: (value: CefrLevel[]) => void;
    examType: ExamType | null;
    changeExamType: (value: ExamType | null) => void;
    /** Выбранная экзамен-механика (id exam_mechanics); null — не выбрана (обычные задания). */
    examMechanicId: number | null;
    /** Смена экзамен-механики: value селекта (строка с id), '' — сбросить. */
    changeExamMechanic: (value: number | null) => void;
    /** ACTIVE-механики выбранного экзамена; пусто для обычных заданий (examType null). */
    examMechanics: ExamMechanicDropdownItem[];
    /** Загрузка/ошибка списка экзамен-механик фильтра. */
    examMechanicsLoading: boolean;
    examMechanicsError: string | null;
    /** Тема — временный клиентский фильтр в пределах страницы (на бэке параметра topicId нет). */
    topicId: number | null;
    changeTopic: (value: number | null) => void;
    courseIdsFilter: string[];
    changeCourseIds: (value: string[]) => void;
    includeMixed: boolean;
    changeIncludeMixed: (value: boolean) => void;

    /** Источник задания: код фиксированного, «CUSTOM» (свой вариант) или null — фильтр не выбран. */
    source: string | null;
    changeSource: (value: string | null) => void;

    /** Ученик фильтра «Не выполнено учеником»; null — фильтр выключен. */
    excludeStudentId: number | null;
    /** Смена ученика: value селекта (строка с id), '' — сбросить фильтр. */
    changeStudent: (value: string) => void;
    /** Опции селекта ученика: «Все ученики» (фильтр выключен) + ученики учителя. */
    studentOptions: BaseSelectOption<string>[];
    /** Селект ученика выключен, пока список грузится, не загрузился или пуст. */
    studentFilterDisabled: boolean;
    studentFilterPlaceholder: string;

    clearAllFilters: () => void;
}

/** Состояние загрузки списка учеников для селекта фильтра «Не выполнено учеником». */
export interface StudentFilterListState {
    isLoading: boolean;
    isError: boolean;
    isEmpty: boolean;
}

/** Props сайдбара фильтров банка заданий (TasksBankFilters) — чистая верстка, состояние в useTasksBankPage. */
export interface TasksBankFiltersProps {
    grammarTypes: { id: number; name: string }[];
    topicsForFilter: { id: number; name: string }[];
    grammarTypeId: number | null;
    /** Механика задания (tasks.mechanic). */
    mechanic: TaskMechanic | null;
    levels: CefrLevel[];
    examType: ExamType | null;
    /** Выбранная экзамен-механика (id exam_mechanics); null — не выбрана (обычные задания). */
    examMechanicId: number | null;
    /** ACTIVE-механики выбранного экзамена; пусто для обычных заданий (examType null). */
    examMechanics: ExamMechanicDropdownItem[];
    /** Загрузка/ошибка списка экзамен-механик фильтра. */
    examMechanicsLoading: boolean;
    examMechanicsError: string | null;
    topicId: number | null;
    courseIdsFilter: string[];
    includeMixed: boolean;
    /** Источник задания: код фиксированного, «CUSTOM» (свой вариант) или null — не выбран. */
    source: string | null;
    courseOptions: { value: string; label: string }[];
    teacherCoursesLoading: boolean;
    onCreateCourse: (name: string) => Promise<string | null>;
    onChangeGrammarType: (value: number | null) => void;
    changeMechanic: (value: TaskMechanic | null) => void;
    changeLevels: (value: CefrLevel[]) => void;
    changeExamType: (value: ExamType | null) => void;
    /** Смена экзамен-механики фильтра: id или null (сброс). */
    changeExamMechanic: (value: number | null) => void;
    changeTopic: (value: number | null) => void;
    changeCourseIds: (value: string[]) => void;
    changeIncludeMixed: (value: boolean) => void;
    /** Смена фильтра источника: код фиксированного, «CUSTOM» или null (сброс). */
    changeSource: (value: string | null) => void;
    /** Опции селекта ученика фильтра «Не выполнено учеником»: «Все ученики» + ученики учителя. */
    studentOptions: BaseSelectOption<string>[];
    /** Выбранный ученик; null — фильтр выключен. */
    excludeStudentId: number | null;
    studentFilterDisabled: boolean;
    studentFilterPlaceholder: string;
    /** Смена ученика: value селекта, '' — сбросить фильтр. */
    changeStudent: (value: string) => void;
    onClearAll?: () => void;
    manageGrammarTypesTo?: '/tasks-bank/grammar-types';
    manageTopicsTo?: '/tasks-bank/topics';
}
