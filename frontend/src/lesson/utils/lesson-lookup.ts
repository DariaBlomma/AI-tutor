/** Выбирает список id заданий для текущего окружения (банки дева и прода разные). */
export function getTaskIdsForEnvironment(
    idsByEnv: Record<'dev' | 'prod', number[]>,
    isProd: boolean,
): number[] {
    return isProd ? idsByEnv.prod : idsByEnv.dev;
}

/** Разбор параметра ?from= (возврат «к уроку» со страниц выполнения/отчёта):
 *  возвращает слаг урока, только если строка непуста; валидность слага проверяет
 *  loader страницы урока (неизвестный слаг — редирект на каталог курсов). */
export function parseLessonFromSearch(value: unknown): string | undefined {
    if (typeof value !== 'string') {
        return undefined;
    }
    const trimmed = value.trim();
    return trimmed !== '' ? trimmed : undefined;
}
