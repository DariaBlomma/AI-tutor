import { useCallback, useMemo, useState } from 'react';
import { AuthService } from '@/auth/services/AuthService.ts';
import { BaseInputText } from '@/shared/ui-kit/BaseInputText/BaseInputText.tsx';
import { BaseSelectMultiCreatable } from '@/shared/ui-kit/BaseSelectMultiCreatable/BaseSelectMultiCreatable.tsx';
import { BaseSelectMulti } from '@/shared/ui-kit/BaseSelectMulti/BaseSelectMulti.tsx';
import { BaseSelectSingle } from '@/shared/ui-kit/BaseSelectSingle/BaseSelectSingle.tsx';
import { TaskCourseSelectMulti } from '@/task/ui/widgets/TaskCourseSelectMulti/TaskCourseSelectMulti.tsx';
import { TaskInstructionSection } from '@/task/ui/widgets/TaskInstructionSection/TaskInstructionSection.tsx';
import { TaskMechanicSelect } from '@/task/ui/widgets/TaskMechanicSelect/TaskMechanicSelect.tsx';
import { TaskExamFormatFields } from '@/task/ui/widgets/TaskExamFormatFields/TaskExamFormatFields.tsx';
import { TaskSpeakingQuestionsFields } from '@/task/ui/widgets/TaskSpeakingQuestionsFields/TaskSpeakingQuestionsFields.tsx';
import { TaskSpeakingInterviewFields } from '@/task/ui/widgets/TaskSpeakingInterviewFields/TaskSpeakingInterviewFields.tsx';
import { TaskSpeakingMonologueFields } from '@/task/ui/widgets/TaskSpeakingMonologueFields/TaskSpeakingMonologueFields.tsx';
import { TaskManualTextFields } from '@/task/ui/widgets/TaskManualTextFields/TaskManualTextFields.tsx';
import { TaskEssayFields } from '@/task/ui/widgets/TaskEssayFields/TaskEssayFields.tsx';
import { TaskGapFillFields } from '@/task/ui/widgets/TaskGapFillFields/TaskGapFillFields.tsx';
import { TaskTextSection } from '@/task/ui/widgets/TaskTextSection/TaskTextSection.tsx';
import { TaskItemCard } from '@/task/ui/widgets/TaskItemCard/TaskItemCard.tsx';
import type { CreateTaskFormState, TaskAudioSource, TaskExamContext, TaskFormProps } from '@/task/types';
import { TASK_SOURCE_CUSTOM, TASK_SOURCE_OPTIONS, type TaskSourceSelectValue } from '@/task/types';
import { useExamMechanics, useTaskRefs } from '@/task/hooks';
import { useAudioUrlCheck } from '@/shared/hooks';
import { useTeacherCourses } from '@/teacher/hooks';
import {
    audioCheckErrorMessage,
    audioSubmitBlockedMessage,
    audioUrlForSource,
    createEmptyItem,
    createEmptyItems,
    examInstructionFor,
    inferMechanicFallback,
    initialAudioSource,
    monologueImagesCount,
    monologueImagesRequired,
    needsText,
    parseExamFormatRules,
    sortExamMechanicsForDropdown,
    validateTaskForm,
} from '@/task/utils';
import { INSTRUCTION_MAX_LENGTH, TASK_NAME_MAX_LENGTH, TASK_SOURCE_MAX_LENGTH, TASK_SOURCE_URL_MAX_LENGTH } from '@/task/data';
import { EXAM_TYPE_OPTIONS } from '@/task/types';
import { CEFR_LEVEL_OPTIONS } from '@/shared/data';
import type { CefrLevel } from '@/shared/data';
import type { ExamFormatRules, ExamMechanicDropdownItem, ExamType, GapFillHintsMode, TaskMechanic, TaskItemDraft } from '@/task/types';
import styles from './TaskForm.module.scss';

/**
 * Форма конструктора задания — одно и то же тело для экранов создания и редактирования.
 * Обычное задание (examType=NONE): селект механики задания (TaskMechanic) + карточки пунктов.
 * Экзамен (ОГЭ/ЕГЭ): селект экзамен-механики, поля формата (пары / цифры / пункты) по format_rules.
 * Аудирование: аудио — внешняя ссылка или файл, загруженный на сервер (переключатель в полях формата).
 */
export function TaskForm({
    initial,
    editMode = false,
    itemsLocked = false,
    submitLabel,
    submittingLabel,
    isSubmitting,
    serverError,
    onSubmit,
    onCancel,
}: TaskFormProps) {
    // Лексические темы — общий справочник: создавать «на лету» может только админ.
    const isAdmin = AuthService.hasAdminAccess();
    const [name, setName] = useState(initial.name);
    const [instruction, setInstruction] = useState(initial.instruction);
    const [topicIds, setTopicIds] = useState<number[]>(initial.topicIds);
    const [grammarTypeIds, setGrammarTypeIds] = useState<number[]>(initial.grammarTypeIds);
    const [mechanic, setMechanic] = useState<TaskMechanic>(initial.mechanic);
    const [levels, setLevels] = useState<CefrLevel[]>(initial.levels);
    const [examType, setExamType] = useState<ExamType>(initial.examType);
    const [examMechanicId, setExamMechanicId] = useState<number | null>(initial.examMechanicId);
    // Источник задания: фиксированный вариант или «свой» (имя + обязательная ссылка).
    const [source, setSource] = useState<TaskSourceSelectValue>(initial.source);
    const [sourceName, setSourceName] = useState(initial.sourceName);
    const [sourceUrl, setSourceUrl] = useState(initial.sourceUrl);
    // materialTitle без сеттера: поле «Заголовок текста» из формы убрано (достаточно названия задания),
    // но сохранённое значение держим и переносим в пейлоад при сохранении, чтобы не терять данные старых заданий.
    const [materialTitle] = useState(initial.materialTitle);
    const [materialText, setMaterialText] = useState(initial.materialText);
    const [audioUrl, setAudioUrl] = useState(initial.audioUrl);
    // Режим поля аудио (ссылка или файл на сервере): для сохранённого задания распознаётся по URL.
    const [audioSource, setAudioSource] = useState<TaskAudioSource>(() => initialAudioSource(initial.audioUrl));
    const [audioUploading, setAudioUploading] = useState(false);
    const [transcript, setTranscript] = useState(initial.transcript);
    const [matchingStatements, setMatchingStatements] = useState(initial.matchingStatements);
    const [matchingAnswers, setMatchingAnswers] = useState(initial.matchingAnswers);
    // Вопросы устного «Диалог-расспроса» (по одному на строку) — становятся пунктами prompt.
    const [speakingQuestions, setSpeakingQuestions] = useState(initial.speakingQuestions);
    // Устный «Монолог»: rich-описание задания + картинки по слотам (у ЕГЭ ровно 2, у ОГЭ нет).
    const [monologueDescription, setMonologueDescription] = useState(initial.monologueDescription);
    const [monologueImageUrls, setMonologueImageUrls] = useState<string[]>(initial.monologueImageUrls);
    const [monologueImagesUploading, setMonologueImagesUploading] = useState(false);
    // Чтение вслух / личное письмо: rich-текст задания (HTML из BaseRichTextEditor).
    const [manualText, setManualText] = useState(initial.manualText);
    // Эссе: два варианта (таблица/график) — описания + картинки.
    const [essayTableDescription, setEssayTableDescription] = useState(initial.essayTableDescription);
    const [essayChartDescription, setEssayChartDescription] = useState(initial.essayChartDescription);
    const [essayImageUrls, setEssayImageUrls] = useState<string[]>(initial.essayImageUrls);
    const [essayImagesUploading, setEssayImagesUploading] = useState(false);
    // Gap fill (обычное задание): режим подсказок + textarea предложений/ответов/банка/пояснений.
    const [gapFillMode, setGapFillMode] = useState<GapFillHintsMode>(initial.gapFillMode);
    const [gapFillSentences, setGapFillSentences] = useState(initial.gapFillSentences);
    const [gapFillAnswers, setGapFillAnswers] = useState(initial.gapFillAnswers);
    const [gapFillWordBank, setGapFillWordBank] = useState(initial.gapFillWordBank);
    const [gapFillExplanations, setGapFillExplanations] = useState(initial.gapFillExplanations);
    const [items, setItems] = useState<TaskItemDraft[]>(initial.items);
    const [showErrors, setShowErrors] = useState(false);
    // Пользователь нажал «Сохранить», пока аудио не готово — показываем причину рядом с кнопками.
    const [submitBlocked, setSubmitBlocked] = useState(false);

    // Курсы: мультиселект всех курсов учителя с предвыбранными из initial.courseIds.
    const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>(initial.courseIds.map(String));

    const { courses: teacherCourses, createCourse } = useTeacherCourses(true);

    const courseOptions = useMemo(
        () => teacherCourses.map((c) => ({ value: String(c.id), label: c.name })),
        [teacherCourses],
    );

    const refs = useTaskRefs();

    // Drop-down экзамен-механик (только ACTIVE для выбранного экзамена) + резолв выбранной механики.
    const { mechanics: examMechanics, isLoading: mechanicsLoading, error: mechanicsError } = useExamMechanics(examType);

    const selectedMechanic = useMemo<ExamMechanicDropdownItem | null>(() => {
        if (examType === 'NONE' || examMechanicId == null) return null;
        const found = examMechanics.find((m) => m.id === examMechanicId);
        if (found) return found;
        // Fallback для режима редактирования: механика недоступна в дропдауне (например, ARCHIVED)
        // или ещё не загрузилась — восстанавливаем минимальные правила по механике задания.
        return inferMechanicFallback(examMechanicId, mechanic, items.length);
    }, [examType, examMechanicId, examMechanics, mechanic, items.length]);

    const rules = useMemo<ExamFormatRules | null>(
        () => (selectedMechanic ? parseExamFormatRules(selectedMechanic.formatRules) : null),
        [selectedMechanic],
    );

    const isExam = examType !== 'NONE';
    const layout = rules?.layout ?? null;
    const isMatchingExam = isExam && layout === 'matching';
    const isPerItemExam = isExam && layout === 'per_item';
    // Устная часть ЕГЭ: «Диалог-расспрос» (вопросы), «Интервью» (аудио) и «Монолог» (описание + картинки).
    // Чтение вслух и письмо — manual_text (rich-текст), эссе — два варианта с картинками.
    const isSpeakingQuestions = isExam && layout === 'speaking_questions';
    const isSpeakingInterview = isExam && layout === 'speaking_interview';
    const isSpeakingMonologue = isExam && layout === 'speaking_monologue';
    const isManualText = isExam && layout === 'manual_text';
    const isEssay = isExam && layout === 'essay';

    // Проба аудио (аудирование и устное «Интервью»): неработающая ссылка или невоспроизводимый
    // файл видны сразу и блокируют сохранение.
    const audioCheckStatus = useAudioUrlCheck(isMatchingExam || isSpeakingInterview ? audioUrl : '');
    const audioCheckError = audioCheckStatus === 'error' ? audioCheckErrorMessage(audioSource) : undefined;
    // Механика задания: для экзамена — mechanic выбранной экзамен-механики.
    const effectiveMechanic = selectedMechanic?.mechanic ?? mechanic;
    // Обычный gap fill: пункты вводятся textarea (предложения/ответы/пояснения + банк слов).
    const isGapFill = !isExam && effectiveMechanic === 'GAP_FILL';

    const form = useMemo<CreateTaskFormState>(
        () => ({
            name,
            instruction,
            topicIds,
            grammarTypeIds,
            mechanic: effectiveMechanic,
            levels,
            examType,
            examMechanicId,
            isPrimary: true,
            parentTaskId: null,
            source,
            sourceName,
            sourceUrl,
            materialTitle,
            materialText,
            audioUrl,
            transcript,
            matchingStatements,
            matchingAnswers,
            speakingQuestions,
            monologueDescription,
            monologueImageUrls,
            manualText,
            essayTableDescription,
            essayChartDescription,
            essayImageUrls,
            gapFillMode,
            gapFillSentences,
            gapFillAnswers,
            gapFillWordBank,
            gapFillExplanations,
            items,
            courseIds: selectedCourseIds.map(Number),
        }),
        [name, instruction, topicIds, grammarTypeIds, effectiveMechanic, levels, examType, examMechanicId, materialTitle, materialText, audioUrl, transcript, matchingStatements, matchingAnswers, speakingQuestions, monologueDescription, monologueImageUrls, manualText, essayTableDescription, essayChartDescription, essayImageUrls, gapFillMode, gapFillSentences, gapFillAnswers, gapFillWordBank, gapFillExplanations, items, selectedCourseIds, source, sourceName, sourceUrl],
    );

    const examContext = useMemo<TaskExamContext>(() => ({ mechanic: selectedMechanic, rules }), [selectedMechanic, rules]);

    const errors = validateTaskForm(form, examContext);
    // Текст нужен: обычным TFNS/MATCHING и экзамен-чтение (per_item TFNS). Аудирование — вместо текста.
    const textRequired = isExam ? isPerItemExam && needsText(effectiveMechanic) : needsText(mechanic);
    const selectedTypesCount = grammarTypeIds.length;

    const resetExamFields = () => {
        setAudioUrl('');
        setAudioSource('link');
        setTranscript('');
        setMatchingStatements('');
        setMatchingAnswers('');
        setSpeakingQuestions('');
        setMonologueDescription('');
        setMonologueImageUrls([]);
        setMonologueImagesUploading(false);
        setManualText('');
        setEssayTableDescription('');
        setEssayChartDescription('');
        setEssayImageUrls([]);
        setEssayImagesUploading(false);
        setGapFillMode('word_bank');
        setGapFillSentences('');
        setGapFillAnswers('');
        setGapFillWordBank('');
        setGapFillExplanations('');
    };

    // Смена механики задания (обычное задание) пересобирает пункты под новый тип.
    const handleTaskMechanicChange = (next: TaskMechanic) => {
        setMechanic(next);
        setItems((prev) => (prev.length ? prev.map((item) => ({ ...createEmptyItem(), id: item.id })) : prev));
    };

    // Смена экзамена: сбрасываем механику, поля формата и инструкцию (пока механика не выбрана).
    const handleExamTypeChange = (next: ExamType) => {
        setExamType(next);
        setExamMechanicId(null);
        resetExamFields();
        setInstruction('');
        if (next === 'NONE') {
            setMechanic('WORD_FORMATION');
            setItems([createEmptyItem()]);
        } else {
            setItems([]);
        }
    };

    // Выбор экзамен-механики: механика задания = mechanic выбранной экзамен-механики; per_item — фиксированное число пунктов.
    const handleMechanicChange = (value: string) => {
        const id = value ? Number(value) : null;
        setExamMechanicId(id);
        resetExamFields();
        const examMechanic = examMechanics.find((m) => m.id === id) ?? null;
        if (!examMechanic) {
            setItems([]);
            return;
        }
        const base = examMechanic.mechanic ?? 'WORD_FORMATION';
        setMechanic(base);
        const mechRules = parseExamFormatRules(examMechanic.formatRules);
        if (mechRules?.layout === 'per_item') {
            setItems(createEmptyItems(mechRules.items?.count ?? 1));
        } else {
            // matching и устные механики: карточек пунктов нет — вопросы «Диалог-расспроса»
            // собираются из textarea (как утверждения matching), у «Интервью» пунктов нет.
            setItems([]);
        }
        // Авто-подстановка инструкции под выбранный экзамен-формат (перезаписываем поле; нет текста — очищаем).
        setInstruction(examInstructionFor(examType, examMechanic.examTaskNumber) ?? '');
    };

    // Смена источника аудио: значение другого режима (ссылка <-> файл на сервере) сбрасывается.
    const handleAudioSourceChange = (next: TaskAudioSource) => {
        setAudioSource(next);
        setAudioUrl((current) => audioUrlForSource(next, current));
    };

    // Смена источника задания: пустое значение чистки селекта нет (не clearable), fallback — «Наш сайт».
    const handleSourceChange = (value: string) => {
        setSource((value || 'OUR_SITE') as TaskSourceSelectValue);
    };

    // «Убрать файл»: аудио сбрасывается, форма возвращается к режиму ссылки с пустым полем.
    const handleAudioRemove = useCallback(() => {
        setAudioUrl('');
        setAudioSource('link');
    }, []);

    // Картинки монолога: слоты фиксированные (по required count), позиции совпадают с полями формы.
    // Пустые строки в массиве — незаполненные слоты; buildMonologueContext их отфильтрует.
    const handleMonologueImageUploaded = (slot: number, url: string) => {
        setMonologueImageUrls((prev) => {
            const next = [...prev];
            while (next.length <= slot) next.push('');
            next[slot] = url;
            return next;
        });
    };

    const handleMonologueImageRemoved = (slot: number) => {
        setMonologueImageUrls((prev) => {
            const next = [...prev];
            next[slot] = '';
            return next;
        });
    };

    // Эссе: слоты фиксированные (0 — таблица, 1 — график), как у монолога.
    const handleEssayImageUploaded = (slot: number, url: string) => {
        setEssayImageUrls((prev) => {
            const next = [...prev];
            while (next.length <= slot) next.push('');
            next[slot] = url;
            return next;
        });
    };

    const handleEssayImageRemoved = (slot: number) => {
        setEssayImageUrls((prev) => {
            const next = [...prev];
            next[slot] = '';
            return next;
        });
    };

    const handleItemChange = (id: number, patch: Partial<TaskItemDraft>) => {
        setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
    };

    const handleCourseChange = useCallback((values: string[]) => {
        setSelectedCourseIds(values);
    }, []);

    // Создание темы прямо из селекта: возвращаем String(id) для автовыбора, null (ошибка) —
    // текст показываем у поля тем (refs.error уже свежий). Грам-типы создаёт только админ.
    const [refsErrorField, setRefsErrorField] = useState<'topics' | null>(null);
    const { createTopic } = refs;

    const handleCreateTopic = useCallback(
        async (name: string) => {
            const topic = await createTopic(name);
            setRefsErrorField(topic ? null : 'topics');
            return topic ? String(topic.id) : null;
        },
        [createTopic],
    );

    const moveItem = (index: number, target: number) => {
        setItems((prev) => {
            if (target < 0 || target >= prev.length) return prev;
            const next = [...prev];
            [next[index], next[target]] = [next[target], next[index]];
            return next;
        });
    };

    const handleSubmit = () => {
        setShowErrors(true);
        // Аудио ещё не готово (грузится или проверяется) или не воспроизводится — не сохраняем:
        // причина видна под полем аудио и рядом с кнопками. Картинки монолога/эссе — то же правило.
        if (
            audioUploading
            || monologueImagesUploading
            || essayImagesUploading
            || audioCheckStatus === 'checking'
            || audioCheckStatus === 'error'
        ) {
            setSubmitBlocked(true);
            return;
        }
        setSubmitBlocked(false);
        onSubmit(form, examContext);
    };

    const examMechanicOptions = sortExamMechanicsForDropdown(examMechanics).map((m) => ({ value: String(m.id), label: m.name }));

    return (
        <>
            <div className={styles.sectionTitle}>Название</div>

            <div className={styles.field}>
                <BaseInputText
                    id="task-name"
                    value={name}
                    maxLength={TASK_NAME_MAX_LENGTH}
                    placeholder="Например: Phrasal verbs — Travel"
                    error={showErrors ? errors.name : undefined}
                    onChange={(e) => setName(e.target.value)}
                />
                <div className={`${styles.counter} ${name.length > TASK_NAME_MAX_LENGTH ? styles.over : ''}`}>
                    {name.length} / {TASK_NAME_MAX_LENGTH}
                </div>
            </div>

            {/* ЭКЗАМЕН: NONE / ОГЭ / ЕГЭ + выбор механики */}
            <div className={styles.section}>
                <div className={styles.sectionTitle}>Экзамен</div>

                <div className={styles.field}>
                    <BaseSelectSingle
                        options={EXAM_TYPE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
                        value={examType === 'NONE' ? '' : examType}
                        onChange={(v) => handleExamTypeChange((v || 'NONE') as ExamType)}
                        placeholder=""
                        isClearable
                        isDisabled={itemsLocked || editMode}
                        label="Экзамен"
                    />
                </div>

                {isExam && (
                    <div className={styles.field}>
                        <BaseSelectSingle
                            options={examMechanicOptions}
                            value={examMechanicId != null ? String(examMechanicId) : ''}
                            onChange={handleMechanicChange}
                            placeholder={mechanicsLoading ? 'Загрузка…' : 'Выберите механику'}
                            isDisabled={mechanicsLoading || editMode || itemsLocked}
                            isClearable={!editMode && !itemsLocked}
                            label="Экзамен-механика"
                            isRequired
                        />
                        {showErrors && errors.examMechanic && <div className={styles.fieldError}>{errors.examMechanic}</div>}
                        {mechanicsError && <div className={styles.fieldError}>{mechanicsError}</div>}
                        {editMode && (
                            <div className={styles.warning}>Экзамен-механику нельзя изменить после создания задания.</div>
                        )}
                        {!mechanicsLoading && !mechanicsError && !examMechanics.length && (
                            <div className={styles.warning}>Для выбранного экзамена нет активных механик.</div>
                        )}
                    </div>
                )}
            </div>

            {/* ТИП ЗАДАНИЯ — только для обычных заданий (экзамен задаёт механику через выбранную экзамен-механику) */}
            {!isExam && (
                <div className={styles.section}>
                    <div className={styles.sectionTitle}>Тип задания</div>
                        <TaskMechanicSelect value={mechanic} onChange={handleTaskMechanicChange} disabled={editMode} label="Тип задания" isRequired />
                    {editMode && (
                        <div className={styles.warning}>Механику задания нельзя изменить после создания — она задаёт набор полей пунктов.</div>
                    )}
                </div>
            )}

            {itemsLocked && (
                <div className={styles.warning}>
                    ⚠ Задание уже назначено ученикам или кем-то решено — пункты и текст материала защищены от правки
                    (название, инструкция, расшифровка записи, уровни, экзамен, темы и грамматические типы можно менять).
                </div>
            )}

            {/* ИНСТРУКЦИЯ — необязательное ТЗ для ученика, есть у любого типа заданий */}
            <TaskInstructionSection
                value={instruction}
                maxLength={INSTRUCTION_MAX_LENGTH}
                onChange={setInstruction}
                error={showErrors ? errors.instruction : undefined}
            />

            <div className={styles.section}>
                <div className={styles.field}>
                    <BaseSelectMulti
                        options={CEFR_LEVEL_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
                        value={levels}
                        onChange={setLevels}
                        placeholder="Выберите уровни"
                        isClearable
                        error={showErrors ? errors.levels : undefined}
                        label="Уровень языка"
                        isRequired
                    />
                </div>

                <div className={styles.field}>
                    {/* Inline-создание темы — только админ (справочник общий, бэк отдаёт 403 не-админу). */}
                    {isAdmin ? (
                        <BaseSelectMultiCreatable
                            options={refs.topics.map((t) => ({ value: String(t.id), label: t.name }))}
                            value={topicIds.map(String)}
                            onChange={(ids) => setTopicIds(ids.map(Number))}
                            placeholder="Выберите темы или введите новую"
                            isClearable
                            label="Лексические темы"
                            createLabel="тему"
                            onCreate={handleCreateTopic}
                        />
                    ) : (
                        <BaseSelectMulti
                            options={refs.topics.map((t) => ({ value: String(t.id), label: t.name }))}
                            value={topicIds.map(String)}
                            onChange={(ids) => setTopicIds(ids.map(Number))}
                            placeholder="Выберите темы"
                            isClearable
                            label="Лексические темы"
                        />
                    )}
                    {refsErrorField === 'topics' && refs.error && <div className={styles.fieldError}>{refs.error}</div>}
                </div>

                <div className={styles.field}>
                    <BaseSelectMulti
                        options={refs.grammarTypes.map((g) => ({ value: String(g.id), label: g.name }))}
                        value={grammarTypeIds.map(String)}
                        onChange={(ids) => setGrammarTypeIds(ids.map(Number))}
                        placeholder="Выберите типы"
                        isClearable
                        error={showErrors && selectedTypesCount === 0 ? 'Выберите хотя бы один грамматический тип' : undefined}
                        label="Грамматические типы"
                        isRequired
                    />
                    {selectedTypesCount > 1 && (
                        <div className={styles.warning}>
                            ⚠ Выбрано несколько грамматических типов — задание будет смешанным (Mixed).
                        </div>
                    )}
                </div>

                {/* Курсы — мультиселект с возможностью создания нового курса */}
                <div className={styles.field}>
                    <TaskCourseSelectMulti
                        options={courseOptions}
                        value={selectedCourseIds}
                        onChange={handleCourseChange}
                        placeholder={examMechanics.length ? 'Выберите курсы' : 'Сначала создайте курс'}
                        isDisabled={mechanicsLoading}
                        ariaLabel="Курсы для задания"
                        onCreateCourse={createCourse}
                        label="Курсы"
                    />
                </div>

                {/* Источник задания: фиксированные варианты (ссылка каноническая) или «свой» —
                    с обязательными именем и ссылкой. Значения не чистим при уходе с «своего»
                    варианта: buildTaskPayload отправляет их только при TASK_SOURCE_CUSTOM. */}
                <div className={styles.field}>
                    <BaseSelectSingle
                        options={TASK_SOURCE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
                        value={source}
                        onChange={handleSourceChange}
                        placeholder="Выберите источник"
                        label="Источник"
                    />
                </div>
                {source === TASK_SOURCE_CUSTOM && (
                    <>
                        <div className={styles.field}>
                            <BaseInputText
                                id="task-source-name"
                                value={sourceName}
                                maxLength={TASK_SOURCE_MAX_LENGTH}
                                placeholder="Название источника"
                                error={showErrors ? errors.source : undefined}
                                onChange={(e) => setSourceName(e.target.value)}
                            />
                        </div>
                        <div className={styles.field}>
                            <BaseInputText
                                id="task-source-url"
                                value={sourceUrl}
                                maxLength={TASK_SOURCE_URL_MAX_LENGTH}
                                placeholder="Ссылка на источник (https://…)"
                                error={showErrors ? errors.sourceUrl : undefined}
                                onChange={(e) => setSourceUrl(e.target.value)}
                            />
                        </div>
                    </>
                )}
            </div>

            {/* ТЕКСТ — обычные TFNS/MATCHING и экзамен-чтение (TFNS); для аудирования вместо него — поля аудио.
                Сохранённый materialTitle в поле не показывается (решение: достаточно названия задания),
                но при сохранении бесшумно переносится в пейлоад, чтобы не терять данные старых заданий. */}
            {textRequired && (
                <TaskTextSection
                    text={materialText}
                    onTextChange={setMaterialText}
                    error={showErrors ? errors.text : undefined}
                    disabled={itemsLocked}
                />
            )}

            {/* АУДИО + РАСШИФРОВКА + УТВЕРЖДЕНИЯ + ОТВЕТЫ — для matching-аудирования */}
            {isMatchingExam && selectedMechanic && rules && (
                <TaskExamFormatFields
                    mechanic={selectedMechanic}
                    rules={rules}
                    audioUrl={audioUrl}
                    audioSource={audioSource}
                    audioUploading={audioUploading}
                    transcript={transcript}
                    statementsText={matchingStatements}
                    answersText={matchingAnswers}
                    onAudioUrlChange={setAudioUrl}
                    onAudioSourceChange={handleAudioSourceChange}
                    onAudioUploadingChange={setAudioUploading}
                    onAudioRemove={handleAudioRemove}
                    onTranscriptChange={setTranscript}
                    onStatementsTextChange={setMatchingStatements}
                    onAnswersTextChange={setMatchingAnswers}
                    audioError={audioCheckError ?? (showErrors ? errors.audio : undefined)}
                    audioCheckStatus={audioCheckStatus}
                    transcriptError={showErrors ? errors.transcript : undefined}
                    statementsError={showErrors ? errors.statements : undefined}
                    answersError={showErrors ? errors.answers : undefined}
                    disabled={itemsLocked}
                />
            )}

            {/* УСТНАЯ ЧАСТЬ — «Задать вопросы»: вопросы по одному на строку (становятся пунктами prompt) */}
            {isSpeakingQuestions && (
                <TaskSpeakingQuestionsFields
                    value={speakingQuestions}
                    onChange={setSpeakingQuestions}
                    error={showErrors ? errors.questions : undefined}
                    disabled={itemsLocked}
                />
            )}

            {/* УСТНАЯ ЧАСТЬ — «Интервью»: аудио (ссылка или файл) + расшифровка записи */}
            {isSpeakingInterview && (
                <TaskSpeakingInterviewFields
                    audioUrl={audioUrl}
                    audioSource={audioSource}
                    audioUploading={audioUploading}
                    transcript={transcript}
                    audioError={audioCheckError ?? (showErrors ? errors.audio : undefined)}
                    audioCheckStatus={audioCheckStatus}
                    transcriptError={showErrors ? errors.transcript : undefined}
                    disabled={itemsLocked}
                    onAudioUrlChange={setAudioUrl}
                    onAudioSourceChange={handleAudioSourceChange}
                    onAudioUploadingChange={setAudioUploading}
                    onAudioRemove={handleAudioRemove}
                    onTranscriptChange={setTranscript}
                />
            )}

            {/* УСТНАЯ ЧАСТЬ — «Монолог»: rich-описание задания + картинки (у ЕГЭ ровно 2 рядом) */}
            {isSpeakingMonologue && (
                <TaskSpeakingMonologueFields
                    description={monologueDescription}
                    imageUrls={monologueImageUrls}
                    imagesCount={monologueImagesCount(rules)}
                    imagesRequired={monologueImagesRequired(rules)}
                    descriptionError={showErrors ? errors.monologueDescription : undefined}
                    imagesError={showErrors ? errors.monologueImages : undefined}
                    disabled={itemsLocked}
                    onDescriptionChange={setMonologueDescription}
                    onImageUploaded={handleMonologueImageUploaded}
                    onImageRemoved={handleMonologueImageRemoved}
                    onUploadingChange={setMonologueImagesUploading}
                />
            )}

            {/* ЧТЕНИЕ ВСЛУХ И ЛИЧНОЕ ПИСЬМО: rich-текст задания */}
            {isManualText && (
                <TaskManualTextFields
                    value={manualText}
                    error={showErrors ? errors.manualText : undefined}
                    disabled={itemsLocked}
                    onChange={setManualText}
                />
            )}

            {/* ЭССЕ: два варианта (таблица/график) — rich-описание + картинка каждый */}
            {isEssay && (
                <TaskEssayFields
                    tableDescription={essayTableDescription}
                    chartDescription={essayChartDescription}
                    imageUrls={essayImageUrls}
                    descriptionsError={showErrors ? errors.essayDescriptions : undefined}
                    imagesError={showErrors ? errors.essayImages : undefined}
                    disabled={itemsLocked}
                    onTableDescriptionChange={setEssayTableDescription}
                    onChartDescriptionChange={setEssayChartDescription}
                    onImageUploaded={handleEssayImageUploaded}
                    onImageRemoved={handleEssayImageRemoved}
                    onUploadingChange={setEssayImagesUploading}
                />
            )}

            {/* GAP_FILL (обычное задание) — предложения/ответы/пояснения textarea + банк слов */}
            {isGapFill && (
                <TaskGapFillFields
                    mode={gapFillMode}
                    sentences={gapFillSentences}
                    answers={gapFillAnswers}
                    wordBank={gapFillWordBank}
                    explanations={gapFillExplanations}
                    sentencesError={showErrors ? errors.gapFillSentences : undefined}
                    answersError={showErrors ? errors.gapFillAnswers : undefined}
                    wordBankError={showErrors ? errors.gapFillWordBank : undefined}
                    explanationsError={showErrors ? errors.gapFillExplanations : undefined}
                    disabled={itemsLocked}
                    onModeChange={setGapFillMode}
                    onSentencesChange={setGapFillSentences}
                    onAnswersChange={setGapFillAnswers}
                    onWordBankChange={setGapFillWordBank}
                    onExplanationsChange={setGapFillExplanations}
                />
            )}

            {/* ПУНКТЫ ЗАДАНИЯ — обычные задания и экзамен per_item (matching, speaking и gap fill собираются выше) */}
            {(!isExam || isPerItemExam) && !isGapFill && (
                <div className={styles.section}>
                    <div className={styles.sectionTitle}>Пункты задания</div>

                    {items.map((item, index) => (
                        <TaskItemCard
                            key={item.id}
                            item={item}
                            index={index}
                            isFirst={index === 0}
                            isLast={index === items.length - 1}
                            mechanic={effectiveMechanic}
                            error={showErrors ? errors.items[item.id] : undefined}
                            onChange={handleItemChange}
                            onMoveUp={(i) => moveItem(i, i - 1)}
                            onMoveDown={(i) => moveItem(i, i + 1)}
                            onRemove={(i) => setItems((prev) => prev.filter((_, idx) => idx !== i))}
                            disabled={itemsLocked}
                            removable={!isPerItemExam}
                        />
                    ))}

                    {showErrors && isPerItemExam && errors.itemsCount && <div className={styles.fieldError}>{errors.itemsCount}</div>}
                    {showErrors && !isExam && !items.length && <div className={styles.fieldError}>Добавьте хотя бы один пункт задания</div>}

                    {!isExam && (
                        <button type="button" className={styles.addBtn} disabled={itemsLocked} onClick={() => setItems((prev) => [...prev, createEmptyItem()])}>
                            + Добавить пункт
                        </button>
                    )}
                </div>
            )}

            {serverError && <div className={styles.serverError}>{serverError}</div>}
            {submitBlocked && audioUploading && (
                <div className={styles.warning}>{audioSubmitBlockedMessage(audioSource, 'uploading')}</div>
            )}
            {submitBlocked && monologueImagesUploading && (
                <div className={styles.warning}>Картинка ещё загружается — подождите немного и сохраните снова.</div>
            )}
            {submitBlocked && essayImagesUploading && (
                <div className={styles.warning}>Картинка ещё загружается — подождите немного и сохраните снова.</div>
            )}
            {submitBlocked && audioCheckStatus === 'checking' && (
                <div className={styles.warning}>{audioSubmitBlockedMessage(audioSource, 'checking')}</div>
            )}
            {submitBlocked && audioCheckStatus === 'error' && (
                <div className={styles.serverError}>{audioSubmitBlockedMessage(audioSource, 'error')}</div>
            )}

            {/* ДЕЙСТВИЯ */}
            <div className={styles.actions}>
                <button type="button" className={styles.btn} disabled={isSubmitting} onClick={handleSubmit}>
                    {isSubmitting ? submittingLabel : submitLabel}
                </button>
                <button type="button" className={styles.btnSecondary} disabled={isSubmitting} onClick={onCancel}>
                    Отмена
                </button>
            </div>
        </>
    );
}
