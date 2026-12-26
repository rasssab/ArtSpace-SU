# Защита ArtSpace SU — 8–10 минут

## 1. Вступление (2 минуты, английский)

Hello, my name is Rasul Sabitov. My project is ArtSpace, a full-stack platform for virtual art exhibitions. Traditional exhibitions require a physical location. My application gives students and artists the opportunity to create an exhibition, upload original artworks, customize a virtual room and share it with other visitors.

The frontend is an HTML, CSS and JavaScript single-page application. It uses Fetch to communicate with an Express REST API. Three.js creates a real interactive 3D gallery with walls, lighting, framed artwork and camera controls. PostgreSQL stores users, galleries, artworks and favorite exhibitions. I use bcrypt to hash passwords and JWT to protect private operations.

## 2. Живая демонстрация (4–5 минут)

1. Открой главную страницу. Выбери фильтр Abstract, введи поиск.
2. Нажми Enter featured exhibition. Покажи 3D зал: перетаскивание мышью, Next, Previous, Room view, WASD или стрелки при выбранном 3D canvas. Нажми на картину, чтобы приблизиться.
3. Sign in → Try as Rasul. Сохрани выставку и открой Saved exhibitions.
4. Create exhibition → название, описание, категория, тема → Create exhibition. Пока выставка приватная.
5. Add artwork → выбери одну из картинок client/assets/ → название, автор, описание → Upload artwork. Покажи работу в 3D.
6. Edit exhibition → поменяй название или тему → Publish for public visitors → Save exhibition. Покажи её в Explore.
7. Удали свою картину или выставку, подтвердив удаление.
8. Покажи npm test, файл server/db/schema.sql, и один запрос в Thunder Client (GET /api/galleries).

## 3. Вопросы преподавателя

| Вопрос | Ответ (English) |
|---|---|
| What problem does your application solve? | It helps students share art and create exhibitions without needing a physical gallery. |
| What is CRUD? | Create, Read, Update and Delete. In my project these actions manage galleries and artworks. |
| What happens when I create a gallery? | The browser sends a POST request. The middleware verifies JWT, the controller validates the input and inserts the gallery into PostgreSQL. The API returns 201. |
| What is REST API? | An HTTP-based interface that uses methods and resource URLs to exchange data, usually JSON. |
| How is the database structured? | A user owns many galleries. A gallery has many artworks. Users save many galleries using the favorites junction table. |
| What is a primary key? | A unique identifier for each row. |
| What is a foreign key? | A field that references a valid row in another table. |
| Why JWT? | A signed token identifies the logged-in user. The middleware verifies it and the controller checks ownership. |
| Why bcrypt? | It stores salted password hashes instead of plaintext passwords. |
| How do you stop other users from editing a gallery? | The controller checks gallery.owner_id against the authenticated user ID. A different user receives 403. |
| What is a private gallery? | It is visible only to its owner. API queries filter by published status or ownership. |
| How does the 3D room work? | Three.js creates meshes for the walls, floor and frames. Artwork images are loaded as textures. The camera moves through the room. |
| How do you select artworks in 3D? | A raycaster projects the mouse coordinates into the scene and finds the intersected artwork plane. |
| How do you prevent uploads of unsupported files? | Client and server enforce accepted formats and file size; the server checks the file signature and only accepts PNG, JPEG or WebP data URIs. |
| What is CORS? | It controls cross-origin access. Express serves both the client and API on the same origin, so our app doesn't require a wildcard CORS configuration. |
| How do you avoid SQL injection? | I use parameterized SQL placeholders such as $1 and $2 rather than concatenating user input. |
| What is PGlite? | An embedded PostgreSQL engine for local demos. The app also supports a standard PostgreSQL server using pg and DATABASE_URL. |
| What happens when a gallery is deleted? | Foreign keys with ON DELETE CASCADE remove related artwork and favorites. |
| Why a transaction? | A row lock ensures concurrent uploads cannot exceed the room limit of six artworks. |
| What did you test? | Auth, private-gallery access, CRUD, owner checks, image validation, capacity, favorites, duplicate prevention and deletion. |

## 4. Какие файлы знать

- client/index.html — структура главной страницы, навигация, диалог
- client/styles.css — адаптивный дизайн, карточки, выставочная композиция
- client/app.js — состояние, API, CRUD, загрузка файлов, обработка ошибок
- client/tour.js — WebGL, сцена, камера, стены, рамки, свет, texture и raycasting
- server/index.js — Express, middleware, маршруты, static
- server/middleware/auth.js — JWT и protected routes
- server/controllers/auth.js — регистрация, bcrypt, вход
- server/controllers/galleries.js — валидация, SQL, доступ владельца
- server/db/schema.sql — схема связанных таблиц
- server/db/seed.sql — демонстрационные данные
- tests/api.test.js — test suite

## Перед сдачей

Прочитай все файлы и самостоятельно повтори демонстрацию. По критериям курса AI-помощь допустима, однако студент должен самостоятельно объяснить каждый файл и функцию. Проверь требования преподавателя к реальному PostgreSQL серверу и при необходимости подключи PostgreSQL через DATABASE_URL. Создай публичный GitHub-репозиторий и отправь ссылку до дедлайна. 
