#!/bin/sh
set -e

SOURCE_DIR="/source"
# Меняем имя на более общее, так как теперь там и аудио, и картинки
BACKUP_NAME="data_backup_$(date +%Y-%m-%d).tar.gz"
TEMP_ARCHIVE="/tmp/$BACKUP_NAME"
REMOTE_NAME="yandex"
REMOTE_PATH="${REMOTE_NAME}:/${YANDEX_DISK_BACKUP_PATH}"

# RCLONE_CONFIG_*_PASS ждёт пароль в формате rclone obscure, а не открытым текстом.
# Шифруем значение из переменной окружения на месте, перед первым вызовом rclone.
RCLONE_CONFIG_YANDEX_PASS="$(rclone obscure "$RCLONE_CONFIG_YANDEX_PASS")"
export RCLONE_CONFIG_YANDEX_PASS

echo "=== Начало процесса бэкапа данных (аудио + картинки) ==="

# 1. Создаем архив ВСЕГО содержимого папки /source (включая подпапки audio и images)
echo "1. Создание архива: $BACKUP_NAME"
tar -czf "$TEMP_ARCHIVE" -C "$SOURCE_DIR" .

# 2. Загружаем архив на Яндекс.Диск
echo "2. Загрузка в облако..."
rclone copy "$TEMP_ARCHIVE" "$REMOTE_PATH" --progress

# 3. Проверяем успешность загрузки
if rclone lsf "$REMOTE_PATH" | grep -q "$BACKUP_NAME"; then
    echo "3. Загрузка успешно подтверждена."
else
    echo "ОШИБКА: Файл не найден в облаке после загрузки!"
    exit 1
fi

# 4. Ротация: оставляем только 3 последних архива с новым именем data_backup_*.tar.gz
echo "4. Очистка старых бэкапов (оставляем 3 последних)..."
rclone lsf "$REMOTE_PATH" --include "data_backup_*.tar.gz" --files-only | sort -r | tail -n +4 | while read -r old_file; do
    echo "   -> Удаление старого бэкапа: $old_file"
    rclone delete "$REMOTE_PATH/$old_file"
done

# 5. Удаляем временный архив
rm "$TEMP_ARCHIVE"

echo "=== Бэкап успешно завершен ==="