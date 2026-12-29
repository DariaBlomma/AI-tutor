import styles from './LessonSnowfall.module.scss';

// Конфигурации снежинок: позиция по горизонтали, размер, скорость падения и старт
// (отрицательный delay — часть снежинок уже в полёте при открытии страницы).
const SNOWFLAKES = [
    { left: '4%', size: 14, duration: 12, delay: -3 },
    { left: '12%', size: 10, duration: 15, delay: -8 },
    { left: '19%', size: 18, duration: 10, delay: -5 },
    { left: '27%', size: 12, duration: 14, delay: -11 },
    { left: '34%', size: 16, duration: 11, delay: -1 },
    { left: '41%', size: 10, duration: 16, delay: -7 },
    { left: '49%', size: 14, duration: 12, delay: -4 },
    { left: '56%', size: 18, duration: 10, delay: -9 },
    { left: '64%', size: 12, duration: 14, delay: -2 },
    { left: '71%', size: 16, duration: 11, delay: -12 },
    { left: '78%', size: 10, duration: 15, delay: -6 },
    { left: '85%', size: 14, duration: 12, delay: -10 },
    { left: '92%', size: 18, duration: 10, delay: -3 },
    { left: '97%', size: 12, duration: 13, delay: -7 },
];

// Новогодняя анимация урока: падающие снежинки поверх контента. Без логики —
// базовый компонент; клики проходят сквозь (pointer-events: none).
export function LessonSnowfall() {
    return (
        <div className={styles.snowfall} aria-hidden="true">
            {SNOWFLAKES.map((flake, index) => (
                <span
                    key={index}
                    className={styles.flake}
                    style={{
                        left: flake.left,
                        fontSize: flake.size,
                        animationDuration: `${flake.duration}s`,
                        animationDelay: `${flake.delay}s`,
                    }}
                >
                    ❄
                </span>
            ))}
        </div>
    );
}
