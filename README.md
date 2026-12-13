# Kanban DSH tracker — Agent board plugin for DeepSeek Harness

A kanban board of a subagent team inside the DeepSeek Harness Web right sidebar.
Every shared task of the team sits in the column of its stage, every agent has its
own colour, and the board gives you the four gestures that actually move work
forward: answer an agent's question, accept a result, send a task back to work,
and stop or park a task you do not want right now.

Repository: <https://github.com/DanOrLove/KanbanDSHtraker>
Package name: `@local/agent-board`
Tested against: DSH `0.2.2-rc.5` (Desktop profile, Web client)

![A board with five stage columns, agent chips and one task outlined in the colour of the agent working on it](docs/preview.svg)

---

## English

### Installation

Pick any of the three routes. All of them need **DeepSeek Harness** with a Web
profile (the one that shows this browser UI); nothing else is required — the
plugin has no dependencies, no build step and no network calls.

#### 1. From the Plugins page (no commands)

1. Clone or download this repository somewhere permanent, for example:

   ```sh
   git clone https://github.com/DanOrLove/KanbanDSHtraker.git
   ```

2. In DeepSeek Harness open **Settings → Plugins**.
3. Press **Add plugin** and choose the repository folder (the folder that
   contains `package.json`).
4. The row **Agent board** appears in the list. Make sure it is enabled.
5. **Reload the Web page** (`⌘R` / `Ctrl+R`). A plugin that is added while the
   page is open is served from disk only on the next load.
6. Open any conversation and press the right-sidebar button in its header. In the
   panel's entry list you will see **Board** — but only after agent teamwork is
   on (see below).

#### 2. By asking an agent inside DSH

Paste this into a DSH conversation:

> Install the bundle from `<absolute path to the repository folder>` with
> `plugin_manager` `install_bundle`, then enable it.

The agent runs `plugin_manager` with `action: install_bundle`, which adds the
package to the profile, selects the bundle and applies the patch. After it
reports `application: applied`, reload the page.

#### 3. Updating and removing

- **Update:** `git pull` in the repository folder, then reload the Web page.
  (The profile links the folder, so the new files are served immediately after a
  reload.)
- **Remove:** **Settings → Plugins**, open the **Agent board** bundle, disable or
  remove it. Or ask an agent to run `plugin_manager` with
  `action: remove_bundle` and `target: @local/agent-board`.

### Turn agent teamwork on

The board is hidden until the session on screen runs a team:

1. In the root conversation open the model menu (the model name in the composer).
2. Switch **Enable agent teamwork** on.
3. Open the right sidebar and pick **Board**.

The entry is registered only while teamwork is enabled for the session in the
main column, so a session without a team shows no board entry at all. Deselecting
it keeps tasks and subagents, and an already-open board tab shows a reminder
instead of disappearing.

### What the board shows

| Column | Rule |
|---|---|
| **Queued** | the task is pending (blocked tasks carry a dependency badge) |
| **In progress** | an agent claimed the task and is running on it |
| **In review** | an agent claimed the task and is not running on it |
| **Done** | the task is completed, or you accepted it from the waiting column |
| **Waiting for user** | the owner asks you something or waits for an approval |
| **Cancelled** | you stopped the agent working on it, or parked the task |

**Agents.** The roster above the columns lists the root agent and every
discovered descendant, each with its own colour. Click a chip to rename the agent
(only on the board) or pick another colour from eight; double-click it to open
that agent's conversation.

**Live cards.** While an agent is running or waiting for you, its card leaves the
task record and shows the conversation instead: the card title is the conversation
title, and the brief under it is the newest message you wrote into that chat. That
is why writing into an agent's chat moves its card to **In progress** straight
away. The task the card belongs to stays named on its own line, and the card
returns to its own stage and its own text as soon as the agent goes idle. Agents
that own no task still appear as live cards while they work. The brief is read
from conversations this browser already holds (the chat open in the middle
column); for any other agent the card shows the task's own description.

**Cards.** Each card shows its subject, then a fixed three-line meta block: the
agent (colour dot + name), the agent's activity, and the dependency warning —
always on separate lines, whatever the panel width. A card's border turns into the
agent's colour while that agent actively works on it, and a task that changes
column flashes once so you can see the move.

### Actions

| Gesture | What it does |
|---|---|
| **Answer** / **Send answer** on a waiting card | shows the agent's question, its options and a free-text field; sends the whole batch through the question the product already holds, so the answer also lands in the agent's chat |
| Drag a waiting card into **Done**, or press **Accept** | the agent stops waiting; the card moves to Done and the agent is asked to close the task itself |
| **Return to work** (called **Re-check** inside the working column) | from any column: stops the agent's current turn or question, moves the card to *In progress*, and asks the agent to check its own decision again, reopening the task first if it must change something |
| **Stop** | ends the agent's current turn and parks the task in *Cancelled* |
| **Restore** on a cancelled card | puts the task back into the exact stage it was cancelled from and gives it to the agent again as a new message |
| Double-click a task card | opens the owner's conversation; a waiting task opens on the agent's question itself |
| Click an agent chip | renames it and changes its colour |

**How pinning works.** The browser cannot write a task record — the team board
service exposes no Remote mutation — so the board pins the *view* and lets the
agent own the record:

- *Cancelled* and *accepted* cards keep a local pin until you restore them or the
  task really completes.
- *Return to work* pins the card to *In progress* together with the task revision
  it was pressed at; the agent's own next mutation (reopen, edit, complete) bumps
  the revision, retires the pin, and the board follows the real stage again.
- Every action that needs the agent sends it a normal message, which you can read
  in that agent's chat.

Renames, colours and all pins live in this browser's `localStorage` under
`dsh.agent-board.v1`. They are not shared between browsers or Hosts.

### Requirements

- DeepSeek Harness `0.2.2-rc.5` (Desktop or web profile) or a compatible release.
- A Web client with the right sidebar — the plugin contributes a right-sidebar tab
  page and one guide entry.
- Agent Teams enabled for the session whose board you want to see.

### How it is built

The plugin is a DSH bundle with an inert Host half and one plain-JavaScript
browser module; there is no build step, no bundler and no dependency.

| File | Role |
|---|---|
| `package.json` | bundle manifest: `dsh.bundle.patch` plus the `dsh.client` browser section |
| `cordis.patch.yml` | inserts the `agent-board` Host row |
| `index.js` | inert Host half — the board lives entirely in the browser |
| `client.js` | the whole UI: tab type, guide entry, board, roster, editor, actions |
| `locale/*.json` | Plugin Manager title, description and detail image per language |
| `docs/DETAIL.md` | detail document shown by Plugin Manager |
| `icon.svg` | plugin icon |

In the browser it reads the `agentTeam` and `subagentCatalog` Session projections
and the unified Session UI status, and it registers two tab types for the same
`agent-board` kind: an always-present base type (so an open tab survives teamwork
being switched off) and an offered type that carries the **Board** guide entry and
is registered only while teamwork is on. Its three server actions use the same
paths the product itself uses: the pending question's own `answer()`,
`subagents.interruptByUser` for Stop, and `subagents.prompt` for every message it
sends.

### Safety

The board is contained: a render fault is caught by its own error boundary (the
panel shows a short note), and a startup fault is caught inside the plugin, so the
rest of the application keeps working. It never opens a Session history, never
starts a background request and never retains a Session on its own.

### Known limitations

- **No drag between the other columns.** Reordering, claiming and completing stay
  with the agents' own team task tools; only waiting → Done is a mouse gesture.
- **Pins are per browser.** A second browser (or a fresh profile) shows the raw
  task states.
- **The board never edits a task record.** When an action needs the agent, it
  sends a message; if the agent never acts on it, the card says it is waiting.
- **No scroll-to-node API.** Double-click opens the conversation; for a waiting
  task it lands on the question, for other stages the conversation opens at its
  latest position.
- Renaming an agent changes the board only — the agent's real name in the rest of
  the product stays as it was.

### Tests

The plugin ships a dependency-free test bench: a small React stand-in (hooks,
effects, a render driver that fails the way React fails on an update loop), a
stubbed Cordis context and a stubbed browser. Ten suites cover the columns, the
agent roster and editor, every card action, live conversation cards, navigation,
the card-meta layout rule and the render-loop guard.

```sh
npm test          # builds tests/*.test.cjs from tests/steps/* and runs them all
```

### Localization

The board UI is translated in `client.js` (English and Russian dictionaries in the
`agentBoard` locale namespace). Plugin Manager metadata is translated in
`locale/*.json`. Adding a language means adding one dictionary object and one
locale file.

### License

MIT — see [LICENSE](LICENSE).

---

## Русский

Kanban-доска команды субагентов в правой боковой панели DeepSeek Harness.
Каждая общая задача команды стоит в колонке своей стадии, у каждого агента свой
цвет, а на доске есть четыре действия, которые реально двигают работу: ответить
на вопрос агента, принять результат, вернуть задачу в работу и остановить или
отложить задачу, которая сейчас не нужна.

Репозиторий: <https://github.com/DanOrLove/KanbanDSHtraker>
Имя пакета: `@local/agent-board`
Проверено на: DSH `0.2.2-rc.5` (профиль Desktop, веб-клиент)

### Установка

Любой из трёх способов. Всем нужен **DeepSeek Harness** с веб-профилем (тем, в
котором открывается этот интерфейс в браузере); больше ничего не требуется —
у плагина нет зависимостей, сборки и сетевых запросов.

#### 1. Через страницу плагинов (без команд)

1. Склонируйте или скачайте репозиторий в постоянную папку, например:

   ```sh
   git clone https://github.com/DanOrLove/KanbanDSHtraker.git
   ```

2. В DeepSeek Harness откройте **Настройки → Плагины**.
3. Нажмите **Добавить плагин** и выберите папку репозитория (ту, в которой лежит
   `package.json`).
4. В списке появится строка **Доска агентов**. Убедитесь, что она включена.
5. **Обновите веб-страницу** (`⌘R` / `Ctrl+R`). Плагин, добавленный при открытой
   странице, отдаётся с диска только при следующей загрузке.
6. Откройте любой диалог и нажмите кнопку правой панели в его шапке. В списке
   страниц панели появится **«Доска»** — но только когда включена совместная
   работа агентов (см. ниже).

#### 2. Через агента внутри DSH

Вставьте в диалог с DSH:

> Установи бандл из `<абсолютный путь к папке репозитория>` через
> `plugin_manager` `install_bundle` и включи его.

Агент вызовет `plugin_manager` с `action: install_bundle`: пакет добавится в
профиль, бандл будет выбран, патч применён. После ответа
`application: applied` обновите страницу.

#### 3. Обновление и удаление

- **Обновление:** `git pull` в папке репозитория, затем обновить веб-страницу.
  (Профиль ссылается на папку, поэтому новые файлы подхватываются сразу после
  перезагрузки.)
- **Удаление:** **Настройки → Плагины**, открыть бандл **Доска агентов**,
  отключить или удалить. Либо попросить агента выполнить `plugin_manager` с
  `action: remove_bundle` и `target: @local/agent-board`.

### Включение совместной работы агентов

Доска скрыта, пока в сессии не работает команда:

1. В корневом диалоге откройте меню модели (название модели в композере).
2. Включите **Enable agent teamwork**.
3. Откройте правую панель и выберите **«Доска»**.

Пункт регистрируется только пока совместная работа включена для сессии, которая
открыта в центральной колонке, поэтому у сессии без команды пункта нет вовсе.
Если режим выключить, задачи и субагенты сохраняются, а уже открытая вкладка
доски показывает напоминание вместо исчезновения.

### Что показывает доска

| Колонка | Правило |
|---|---|
| **В очереди** | задача в ожидании (заблокированные несут пометку о зависимости) |
| **В работе** | агент заявил задачу и сейчас на ней работает |
| **На проверке** | агент заявил задачу, но сейчас на ней не работает |
| **Готово** | задача завершена, либо вы приняли её из колонки ожидания |
| **Ждёт решения** | владелец что-то спрашивает у вас или ждёт подтверждения |
| **Отменённые** | вы остановили агента на этой задаче или отложили её сами |

**Агенты.** Над колонками идёт состав команды: корневой агент и все найденные
потомки, у каждого свой цвет. Щелчок по агенту открывает редактор имени (только
на доске) и цвета из восьми, двойной щелчок — диалог с этим агентом.

**Живые карточки.** Пока агент работает или ждёт вас, его карточка показывает не
запись задачи, а разговор: заголовок карточки — тема диалога, а бриф под ним —
последнее сообщение, которое вы написали в этот чат. Поэтому после вашего
сообщения карточка сразу переезжает в **«В работе»**. Задача, к которой относится
карточка, остаётся названной отдельной строкой, а когда агент освобождается,
карточка возвращается в свою стадию и показывает собственный текст задачи. Агенты
без задачи тоже видны живыми карточками, пока работают. Бриф берётся только из
разговоров, которые этот браузер уже держит (чат, открытый в центральной
колонке); для остальных агентов карточка показывает описание задачи.

**Карточки.** На карточке: заголовок задачи, затем жёстко три строки метаданных —
агент (точка цвета + имя), его активность и предупреждение о зависимости. Всегда
на разных строках, независимо от ширины панели. Рамка карточки окрашивается в
цвет агента, пока он работает над задачей, а при смене колонки карточка один раз
подсвечивается, чтобы переход был виден.

### Действия

| Жест | Что делает |
|---|---|
| **«Ответить»** / **«Отправить ответ»** на карточке ожидания | показывает вопрос агента, его варианты и поле своего ответа; отправляет весь батч через тот же вопрос, который уже держит продукт, — поэтому ответ попадает и в чат агента |
| Перетащить карточку ожидания в **«Готово»** или нажать **«Принять»** | агент перестаёт ждать; карточка уходит в «Готово», а агенту отправляется просьба закрыть задачу самому |
| **«В работу»** (в самой колонке «В работе» — **«Перепроверить»**) | из любой колонки: прерывает текущий ход агента или висящий вопрос, ставит карточку в «В работе» и просит агента заново проверить своё решение, при необходимости переоткрыв задачу |
| **«Остановить»** | прекращает текущий ход агента и убирает задачу в «Отменённые» |
| **«Вернуть»** на отменённой карточке | возвращает задачу ровно в ту стадию, из которой её отменили, и снова отдаёт её агенту сообщением |
| Двойной щелчок по карточке задачи | открывает диалог владельца; задача из ожидания открывается на самом вопросе агента |
| Щелчок по имени агента | переименование и смена цвета |

**Как устроено закрепление.** Браузер не может изменить запись задачи — у службы
доски агентов нет Remote-метода для правки, — поэтому доска закрепляет
*представление*, а запись остаётся за агентом:

- карточки в «Отменённых» и принятые из ожидания держат локальную пометку, пока
  вы не вернёте задачу или пока она действительно не завершится;
- «В работу» закрепляет карточку в «В работе» вместе с ревизией задачи, на
  которой кнопку нажали; следующая же правка задачи агентом (переоткрытие,
  изменение, закрытие) меняет ревизию, закрепление снимается, и доска снова
  показывает настоящую стадию;
- каждое действие, которому нужен агент, отправляет ему обычное сообщение — вы
  увидите его в чате этого агента.

Новые имена, цвета и все пометки хранятся в `localStorage` этого браузера под
ключом `dsh.agent-board.v1` и не разделяются между браузерами и хостами.

### Требования

- DeepSeek Harness `0.2.2-rc.5` (Desktop или веб-профиль) либо совместимый релиз.
- Веб-клиент с правой боковой панелью — плагин добавляет туда страницу и один
  пункт в списке страниц.
- Включённая совместная работа агентов для той сессии, чью доску вы хотите видеть.

### Как это устроено

Плагин — это бандл DSH с пустой Host-половиной и одним браузерным модулем на
чистом JavaScript; сборки, бандлера и зависимостей нет.

| Файл | Роль |
|---|---|
| `package.json` | манифест бандла: `dsh.bundle.patch` и браузерная секция `dsh.client` |
| `cordis.patch.yml` | вставляет Host-строку `agent-board` |
| `index.js` | пустая Host-половина — вся доска живёт в браузере |
| `client.js` | весь интерфейс: тип вкладки, пункт в списке страниц, доска, состав агентов, редактор, действия |
| `locale/*.json` | название, описание и картинка подробностей для менеджера плагинов |
| `docs/DETAIL.md` | документ подробностей для менеджера плагинов |
| `icon.svg` | иконка плагина |

В браузере он читает проекции сессии `agentTeam` и `subagentCatalog` и общий
статус UI сессии, и регистрирует два типа вкладки для одного вида
`agent-board`: постоянный базовый (чтобы открытая вкладка выживала при выключении
совместной работы) и предлагаемый, который несёт пункт **«Доска»** и
регистрируется только при включённой совместной работе. Три серверных действия
используют те же пути, что и сам продукт: собственный `answer()` висящего
вопроса, `subagents.interruptByUser` для остановки и `subagents.prompt` для
каждого отправляемого сообщения.

### Безопасность

Доска изолирована: ошибка отрисовки перехватывается собственным границами
ошибок (панель показывает короткую заметку), а ошибка запуска — внутри плагина,
поэтому остальное приложение продолжает работать. Плагин не открывает историю
сессий, не запускает фоновых запросов и не удерживает сессии сам.

### Известные ограничения

- **Перетаскивания между остальными колонками нет.** Переупорядочивание, заявка и
  завершение остаются за инструментами доски задач у агентов; мышкой двигается
  только «ожидание → Готово».
- **Пометки живут в одном браузере.** В другом браузере (или в новом профиле)
  видны исходные состояния задач.
- **Доска не меняет запись задачи.** Когда действию нужен агент, отправляется
  сообщение; если агент его не отработал, карточка так и говорит, что ждёт.
- **Нет API прокрутки к узлу.** Двойной щелчок открывает диалог: для задачи из
  ожидания — на самом вопросе, для остальных стадий — на актуальном месте.
- Переименование агента меняет только доску: настоящее имя агента в остальном
  продукте остаётся прежним.

### Тесты

В плагине есть тестовый стенд без зависимостей: небольшой заменитель React
(хуки, эффекты и драйвер рендера, который падает так же, как React при
зацикливании обновлений), заглушка Cordis-контекста и заглушка браузера. Десять
наборов проверяют колонки, состав агентов и редактор, все действия на карточках,
живые карточки диалогов, навигацию, правило раскладки метаданных и защиту от
цикла рендера.

```sh
npm test          # собирает tests/*.test.cjs из tests/steps/* и прогоняет всё
```

### Локализация

Интерфейс доски переводится в `client.js` (английский и русский словари в
пространстве имён `agentBoard`). Метаданные менеджера плагинов — в
`locale/*.json`. Чтобы добавить язык, нужен один объект словаря и один файл
локали.

### Лицензия

MIT — см. [LICENSE](LICENSE).
