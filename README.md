# 🦞 GigaChat OpenAI Proxy

![Node.js](https://img.shields.io/badge/Node.js-v18+-green?style=for-the-badge&logo=node.js)
![Apache](https://img.shields.io/badge/Apache-2.4-red?style=for-the-badge&logo=apache)
![Ubuntu](https://img.shields.io/badge/Ubuntu-24.04/26.04-orange?style=for-the-badge&logo=ubuntu)

Мощный прослойка-сервер для интеграции **GigaChat API (Sber)** в инфраструктуру, заточенную под стандарт **OpenAI**. Идеально подходит для AI-агентов (например, **OpenClaw**), которым нужен стабильный стриминг и работа внутри РФ.

## 🛠 Системный стек
*   **ОС:** Ubuntu Server (тестировалось на 24.04 / 26.04 LTS).
*   **Web-сервер:** **Apache2** (используется для проксирования сайтов и доступа к phpMyAdmin/IDE).
*   **Runtime:** Node.js (v18 и выше).
*   **Модель:** GigaChat-2-Max (поддерживается нативно).

## 🔥 Возможности
*   **OpenAI Compatibility:** Эмулирует эндпоинт `/v1/chat/completions`.
*   **Fake Stream:** Генерирует идеальный SSE-поток для стабильной работы интерфейсов агентов.
*   **Role Mapper:** Автоматически конвертирует современные роли (например, `developer`) в формат, поддерживаемый GigaChat.
*   **Security:** Работает без необходимости установки сертификатов НУЦ Минцифры в систему.
*   **Auto-Auth:** Самостоятельное обновление OAuth-токенов в фоновом режиме.

## 📦 Установка

### 1. Подготовка прокси
Склонируйте репозиторий и разместите файл `gigachat-proxy.js` в рабочей директории (например, `/var/www/html/`).

**Важно:** Откройте файл и замените значение переменной `AUTH_KEY` на ваш ключ в формате Base64 из личного кабинета разработчика Сбера.
```javascript
const AUTH_KEY = '<ВАШ_BASE64_КЛЮЧ>';
```

### 2. Настройка Apache2
Убедитесь, что Apache запущен и настроен для работы с вашими проектами. Прокси будет работать локально на порту `8500`, а сайты — на стандартных портах через Apache.

### 3. Настройка службы (systemd)
Для работы в режиме 24/7 создайте файл службы:
```bash
sudo nano /etc/systemd/system/gigaproxy.service
```
Вставьте конфигурацию из файла `gigaproxy.service`, заменив `User=` на имя вашего системного пользователя.

Запустите службу:
```bash
sudo systemctl daemon-reload
sudo systemctl enable gigaproxy --now
```

## 🦞 Настройка OpenClaw
В мастере настройки `openclaw onboard` укажите:
*   **Base URL:** `http://127.0.0.1:8500/v1`
*   **API Key:** любая строка (прокси игнорирует её).
*   **Model ID:** `GigaChat-2-Max`

## 🛡 Безопасность
*   Внешний доступ к порту 8500 закрыт по умолчанию (рекомендуется использовать SSH-туннели).
*   Все API-ключи хранятся локально в коде прокси.
