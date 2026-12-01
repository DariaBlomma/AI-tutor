import { useCallback, useMemo, useState } from 'react';
import { BaseInputText } from '@/shared/ui-kit/BaseInputText/BaseInputText';
import { BaseSelectMulti } from '@/shared/ui-kit/BaseSelectMulti/BaseSelectMulti';
import { BaseSelectSingle } from '@/shared/ui-kit/BaseSelectSingle/BaseSelectSingle';
import { TaskCourseSelectMulti } from '@/task/ui/widgets/TaskCourseSelectMulti/TaskCourseSelectMulti.tsx';
import { TaskInstructionSection } from '@/task/ui/widgets/TaskInstructionSection/TaskInstructionSection.tsx';
import { TaskItemTypeSelect } from '@/task/ui/widgets/TaskItemTypeSelect/TaskItemTypeSelect.tsx';
import { TaskExamFormatFields } from '@/task/ui/widgets/TaskExamFormatFields/TaskExamFormatFields.tsx';
import { TextSection } from '@/shared/widgets/TextSection/TextSection.tsx';
import { TaskItemCard } from '@/task/ui/widgets/TaskItemCard/TaskItemCard';
import type { CreateTaskFormState, TaskExamContext } from '@/task/hooks/useCreateTask';
import { useTaskRefs } from '@/task/hooks/useTaskRefs';
import { useExamMechanics } from '@/task/hooks/useExamMechanics';
import { useAudioUrlCheck } from '@/shared/hooks';
import { useTeacherCourses } from '@/teacher/hooks/useTeacherCourses';
import { needsText, validateTaskForm } from '@/task/utils/validateTaskForm';
import { createEmptyItem, createEmptyItems } from '@/task/utils/taskItem';
import { examInstructionFor, inferMechanicFallback, parseExamFormatRules, tfnsChipOptions } from '@/task/utils/examFormat';
import { INSTRUCTION_MAX_LENGTH, TASK_NAME_MAX_LENGTH } from '@/task/data';
import { CEFR_LEVEL_OPTIONS, EXAM_TYPE_OPTIONS } from '@/task/types';
import type { CefrLevel, ExamFormatRules, ExamMechanicDropdownItem, ExamType, ItemType, TaskItemDraft } from '@/task/types';
import styles from './TaskForm.module.scss';

export interface TaskFormProps {
    /** Начальное состояние: пустая форма (создание) или предзаполненная карточка (редактирование). */
    initial: CreateTaskFormState;
    /** Режим редактирования: механика задания фиксируется (задаётся только при создании). */
    editMode?: boolean;
    /**
     * Задание уже назначено кому-то или кем-то решено (GET .../usage): пункты и текст материала
     * блокируются — править можно название, инструкцию, уровни, экзамен, темы, грамматические типы.
     * Бэкенд дублирует проверку на PUT (400).
     */
    itemsLocked?: boolean;
    /** Текст кнопки сохранения (отличается в режимах). */
    submitLabel: string;
    submittingLabel: string;
    isSubmitting: boolean;
    /** Сообщение об ошибке бэка (400 от TaskContentValidator, 403 и т.п.). */
    serverError: string | null;
    /** Отправка: форма + контекст экзамен-механики (для валидации и сборки payload). */
    onSubmit: (form: CreateTaskFormState, exam: TaskExamContext) => void;
    onCancel: () => void;
}

/**
 * Форма конструктора задания — одно и то же тело для экранов создания и редактирования.
 * Обычное задание (examType=NONE): селект механики пункта (ItemType) + карточки пунктов.
 * Экзамен (ОГЭ/ЕГЭ): селект экзамен-механики, поля формата (пары / цифры / пункты) по format_rules.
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
    const [name, setName] = useState(initial.name);
    const [instruction, setInstruction] = useState(initial.instruction);
    const [topicIds, setTopicIds] = useState<number[]>(initial.topicIds);
    const [grammarTypeIds, setGrammarTypeIds] = useState<number[]>(initial.grammarTypeIds);
    const [itemType, setItemType] = useState<ItemType>(initial.itemType);
    const [levels, setLevels] = useState<CefrLevel[]>(initial.levels);
    const [examType, setExamType] = useState<ExamType>(initial.examType);
    const [examMechanicId, setExamMechanicId] = useState<number | null>(initial.examMechanicId);
    const [materialTitle, setMaterialTitle] = useState(initial.materialTitle);
    const [materialText, setMaterialText] = useState(initial.materialText);
    const [audioUrl, setAudioUrl] = useState(initial.audioUrl);
    const [examStatements, setExamStatements] = useState<string[]>(initial.examStatements);
    const [pairsAnswer, setPairsAnswer] = useState(initial.pairsAnswer);
    const [sequenceAnswer, setSequenceAnswer] = useState(initial.sequenceAnswer);
    const [items, setItems] = useState<TaskItemDraft[]>(initial.items);
    const [showErrors, setShowErrors] = useState(false);
    // Пользователь нажал «Сохранить» при заблокированной проверке ссылки — показываем причину рядом с кнопками.
    const [submitBlocked, setSubmitBlocked] = useState(false);

    // Курсы: мультиселект всех курсов учителя с предвыбранными из initial.courseIds.
    const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>(initial.courseIds.map(String));

    const { courses: teacherCourses, isLoading: coursesLoading, createCourse } = useTeacherCourses(true);

    const courseOptions = useMemo(
        () => teacherCourses.map((c) => ({ value: String(c.id), label: c.name })),
        [teacherCourses],
    );

    const refs = useTaskRefs();

    // Drop-down экзамен-механик (только ACTIVE для выбранного экзамена) + резолв выбранной механики.
    const { mechanics, isLoading: mechanicsLoading, error: mechanicsError } = useExamMechanics(examType);

    const selectedMechanic = useMemo<ExamMechanicDropdownItem | null>(() => {
        if (examType === 'NONE' || examMechanicId == null) return null;
        const found = mechanics.find((m) => m.id === examMechanicId);
        if (found) return found;
        // Fallback для режима редактирования: механика недоступна в дропдауне (например, ARCHIVED)
        // или ещё не загрузилась — восстанавливаем минимальные правила по механике пункта.
        return inferMechanicFallback(examMechanicId, itemType, items.length);
    }, [examType, examMechanicId, mechanics, itemType, items.length]);

    const rules = useMemo<ExamFormatRules | null>(
        () => (selectedMechanic ? parseExamFormatRules(selectedMechanic.formatRules) : null),
        [selectedMechanic],
    );

    const isExam = examType !== 'NONE';
    const layout = rules?.layout ?? null;
    const isSingleAnswerFormat = layout === 'pairs_input' || layout === 'sequence_input';
    const isPerItemExam = isExam && layout === 'per_item';

    // Проба аудио-URL (только для аудирования): битая ссылка видна сразу и блокирует сохранение.
    const audioCheckStatus = useAudioUrlCheck(isExam && isSingleAnswerFormat ? audioUrl : '');
    const audioCheckError =
        audioCheckStatus === 'error' ? 'Ссылка не валидна: аудио не загружается. Проверьте, что файл доступен всем, у кого есть ссылка.' : undefined;
    // Механика пункта: для экзамена — base_item_type выбранной механики.
    const effectiveItemType = selectedMechanic?.baseItemType ?? itemType;

    const form = useMemo<CreateTaskFormState>(
        () => ({
            name,
            instruction,
            topicIds,
            grammarTypeIds,
            itemType: effectiveItemType,
            levels,
            examType,
            examMechanicId,
            isPrimary: true,
            parentTaskId: null,
            materialTitle,
            materialText,
            audioUrl,
            examStatements,
            pairsAnswer,
            sequenceAnswer,
            items,
            courseIds: selectedCourseIds.map(Number),
        }),
        [name, instruction, topicIds, grammarTypeIds, effectiveItemType, levels, examType, examMechanicId, materialTitle, materialText, audioUrl, examStatements, pairsAnswer, sequenceAnswer, items, selectedCourseIds],
    );

    const examContext = useMemo<TaskExamContext>(() => ({ mechanic: selectedMechanic, rules }), [selectedMechanic, rules]);

    const errors = validateTaskForm(form, examContext);
    // Текст нужен: обычным TFNS/MATCHING и экзамен-чтению (per_item TFNS). Аудирование — вместо текста.
    const textRequired = isExam ? isPerItemExam && needsText(effectiveItemType) : needsText(itemType);
    const selectedTypesCount = grammarTypeIds.length;

    const resetExamFields = () => {
        setAudioUrl('');
        setExamStatements([]);
        setPairsAnswer('');
        setSequenceAnswer('');
    };

    // Смена механики пункта (обычное задание) пересобирает пункты под новый тип.
    const handleItemTypeChange = (next: ItemType) => {
        setItemType(next);
        setItems((prev) => (prev.length ? prev.map((item) => ({ ...createEmptyItem(next), id: item.id })) : prev));
    };

    // Смена экзамена: сбрасываем механику, поля формата и инструкцию (пока механика не выбрана).
    const handleExamTypeChange = (next: ExamType) => {
        setExamType(next);
        setExamMechanicId(null);
        resetExamFields();
        setInstruction('');
        if (next === 'NONE') {
            setItemType('WORD_FORMATION');
            setItems([createEmptyItem('WORD_FORMATION')]);
        } else {
            setItems([]);
        }
    };

    // Выбор экзамен-механики: механика пункта = base_item_type; per_item — фиксированное число пунктов.
    const handleMechanicChange = (value: string) => {
        const id = value ? Number(value) : null;
        setExamMechanicId(id);
        resetExamFields();
        const mechanic = mechanics.find((m) => m.id === id) ?? null;
        if (!mechanic) {
            setItems([]);
            return;
        }
        const base = mechanic.baseItemType ?? 'WORD_FORMATION';
        setItemType(base);
        const mechRules = parseExamFormatRules(mechanic.formatRules);
        if (mechRules?.layout === 'per_item') {
            setItems(createEmptyItems(base, mechRules.items?.count ?? 1));
            setExamStatements([]);
        } else {
            setItems([]);
            // pairs_input (EGE Listening #1): ровно N утверждений из format_rules.statements.
            setExamStatements(mechRules?.layout === 'pairs_input' ? Array(mechRules.statements ?? 7).fill('') : []);
        }
        // Авто-подстановка инструкции под выбранный экзамен-формат (перезаписываем поле; нет текста — очищаем).
        setInstruction(examInstructionFor(examType, mechanic.examTaskNumber) ?? '');
    };

    const handleItemChange = (id: number, patch: Partial<TaskItemDraft>) => {
        setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
    };

    const handleStatementChange = (index: number, value: string) => {
        setExamStatements((prev) => {
            const next = [...prev];
            next[index] = value;
            return next;
        });
    };

    const handleCourseChange = useCallback((values: string[]) => {
        setSelectedCourseIds(values);
    }, []);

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
        // Битая или ещё не проверенная ссылка не сохраняется: причина видна под полем URL аудио.
        if (audioCheckStatus === 'checking' || audioCheckStatus === 'error') {
            setSubmitBlocked(true);
            return;
        }
        setSubmitBlocked(false);
        onSubmit(form, examContext);
    };

    const examMechanicOptions = mechanics.map((m) => ({ value: String(m.id), label: m.name }));
    const tfnsChips = isPerItemExam && effectiveItemType === 'TFNS' ? tfnsChipOptions(rules) : undefined;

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
                        {!mechanicsLoading && !mechanicsError && !mechanics.length && (
                            <div className={styles.warning}>Для выбранного экзамена нет активных механик.</div>
                        )}
                    </div>
                )}
            </div>

            {/* ТИП ЗАДАНИЯ — только для обычных заданий (экзамен задаёт механику через base_item_type) */}
            {!isExam && (
                <div className={styles.section}>
                    <div className={styles.sectionTitle}>Тип задания</div>
                    <TaskItemTypeSelect value={itemType} onChange={handleItemTypeChange} disabled={editMode} label="Тип задания" isRequired />
                    {editMode && (
                        <div className={styles.warning}>Механику задания нельзя изменить после создания — она задаёт набор полей пунктов.</div>
                    )}
                </div>
            )}

            {itemsLocked && (
                <div className={styles.warning}>
                    ⚠ Задание уже назначено ученикам или кем-то решено — пункты и текст материала защищены от правки
                    (название, инструкция, уровни, экзамен, темы и грамматические типы можно менять).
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
                    <BaseSelectMulti
                        options={refs.topics.map((t) => ({ value: String(t.id), label: t.name }))}
                        value={topicIds.map(String)}
                        onChange={(ids) => setTopicIds(ids.map(Number))}
                        placeholder="Выберите темы"
                        isClearable
                        label="Лексические темы"
                    />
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
                            ⚠ Выбрано несколько грамматических типов — задание будет смешанным (Mixed). Смешивайте типы только если это нужно.
                        </div>
                    )}
                </div>

                {/* Курсы — мультиселект с возможностью создания нового курса */}
                <div className={styles.field}>
                    <TaskCourseSelectMulti
                        options={courseOptions}
                        value={selectedCourseIds}
                        onChange={handleCourseChange}
                        placeholder={teacherCourses.length ? 'Выберите курсы' : 'Сначала создайте курс'}
                        isDisabled={coursesLoading}
                        ariaLabel="Курсы для задания"
                        onCreateCourse={createCourse}
                        label="Курсы"
                    />
                </div>
            </div>

            {/* ТЕКСТ — обычные TFNS/MATCHING и экзамен-чтение (TFNS); для аудирования вместо него — поля аудио */}
            {textRequired && (
                <TextSection
                    title={materialTitle}
                    text={materialText}
                    onTitleChange={setMaterialTitle}
                    onTextChange={setMaterialText}
                    required
                    error={showErrors ? errors.text : undefined}
                    disabled={itemsLocked}
                />
            )}

            {/* АУДИО + ОТВЕТ — для пар/последовательности (pairs_input / sequence_input) */}
            {isExam && isSingleAnswerFormat && selectedMechanic && rules && (
                <TaskExamFormatFields
                    mechanic={selectedMechanic}
                    rules={rules}
                    audioUrl={audioUrl}
                    statements={examStatements}
                    pairsAnswer={pairsAnswer}
                    sequenceAnswer={sequenceAnswer}
                    onAudioUrlChange={setAudioUrl}
                    onStatementChange={handleStatementChange}
                    onPairsAnswerChange={setPairsAnswer}
                    onSequenceAnswerChange={setSequenceAnswer}
                    audioError={audioCheckError ?? (showErrors ? errors.audio : undefined)}
                    audioCheckStatus={audioCheckStatus}
                    statementsError={showErrors ? errors.statements : undefined}
                    answerError={showErrors ? errors.answer : undefined}
                    disabled={itemsLocked}
                />
            )}

            {/* ПУНКТЫ ЗАДАНИЯ — обычные задания и экзамен per_item (пары/цифры рендерятся выше) */}
            {(!isExam || isPerItemExam) && (
                <div className={styles.section}>
                    <div className={styles.sectionTitle}>Пункты задания</div>

                    {items.map((item, index) => (
                        <TaskItemCard
                            key={item.id}
                            item={item}
                            index={index}
                            isFirst={index === 0}
                            isLast={index === items.length - 1}
                            error={showErrors ? errors.items[item.id] : undefined}
                            onChange={handleItemChange}
                            onMoveUp={(i) => moveItem(i, i - 1)}
                            onMoveDown={(i) => moveItem(i, i + 1)}
                            onRemove={(i) => setItems((prev) => prev.filter((_, idx) => idx !== i))}
                            disabled={itemsLocked}
                            removable={!isPerItemExam}
                            tfnsOptions={tfnsChips}
                        />
                    ))}

                    {showErrors && isPerItemExam && errors.itemsCount && <div className={styles.fieldError}>{errors.itemsCount}</div>}
                    {showErrors && !isExam && !items.length && <div className={styles.fieldError}>Добавьте хотя бы один пункт задания</div>}

                    {!isExam && (
                        <button type="button" className={styles.addBtn} disabled={itemsLocked} onClick={() => setItems((prev) => [...prev, createEmptyItem(itemType)])}>
                            + Добавить пункт
                        </button>
                    )}
                </div>
            )}

            {serverError && <div className={styles.serverError}>{serverError}</div>}
            {submitBlocked && audioCheckStatus === 'checking' && (
                <div className={styles.warning}>Сохранение недоступно: дождитесь завершения проверки ссылки.</div>
            )}
            {submitBlocked && audioCheckStatus === 'error' && (
                <div className={styles.serverError}>Сохранение недоступно: исправьте URL аудио — ссылка не работает.</div>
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
