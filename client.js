/**
 * Agent board — a kanban view of one agent team inside the right sidebar.
 *
 * A plain browser module for the DSH Web client loader: no JSX, no imports
 * beyond React from the module table, and one package-owned stylesheet.
 *
 * The board owns nothing durable except this browser's per-agent name and colour
 * choices. Tasks and agents come from the Session projections the rest of the
 * product already publishes, so the board never writes a task.
 */
window.__ModuleLoader__.load({
  id: '@local/agent-board',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    /** Locale namespace of every board string. */
    const NS = 'agentBoard'
    /**
     * Always-registered tab type. It offers no guide entry, so it is only ever
     * reached by a board tab that was already open; keeping it registered is what
     * lets that tab render while agent teamwork is off.
     */
    const BASE_ID = '@local/agent-board'
    /**
     * Tab type in force while agent teamwork is enabled. It carries the guide
     * entry, and the registry prefers it over the base type for this kind.
     */
    const OFFERED_ID = '@local/agent-board/offered'
    /** Page kind named by the right Sidebar controller when the guide entry is picked. */
    const KIND = 'agent-board'
    /** Guide position: after the file tree (10) and before the terminal (20). */
    const GUIDE_ORDER = 15
    /** Where this browser keeps the per-agent name and colour choices. */
    const STORE_KEY = 'dsh.agent-board.v1'
    /** Colours offered by the editor, in assignment order; `key` names the swatch for assistive technology. */
    const PALETTE = [
      { hex: '#4C8DFF', key: 'color.blue' },
      { hex: '#A855F7', key: 'color.purple' },
      { hex: '#F59E0B', key: 'color.amber' },
      { hex: '#10B981', key: 'color.green' },
      { hex: '#EF4444', key: 'color.red' },
      { hex: '#06B6D4', key: 'color.cyan' },
      { hex: '#EC4899', key: 'color.pink' },
      { hex: '#84CC16', key: 'color.lime' },
    ]
    /** The five stages, in the order the board draws them. */
    const COLUMNS = [
      { id: 'queue', key: 'column.queue', accent: 'var(--dsw-alias-state-idle-primary)' },
      { id: 'work', key: 'column.work', accent: 'var(--dsw-alias-brand-primary-new-colorprimary-new-color, var(--dsw-alias-label-primary))' },
      { id: 'review', key: 'column.review', accent: 'var(--dsw-alias-state-warn-primary)' },
      { id: 'done', key: 'column.done', accent: 'var(--dsw-alias-state-success-primary)' },
      { id: 'decision', key: 'column.decision', accent: 'var(--dsw-alias-state-error-primary)' },
      { id: 'cancelled', key: 'column.cancelled', accent: 'var(--dsw-alias-label-tertiary)' },
    ]
    /** How long a task keeps the "moved" highlight, in ms. */
    const MOVE_HIGHLIGHT_MS = 1600
    /** How long to wait before asking a second time for a projection that never arrived, in ms. */
    const RETRY_READ_MS = 3000

    const EN = {
      'tab.title': 'Board',
      'guide.title': 'Board',
      'guide.description': 'Agents and shared tasks across every stage.',
      'board.title': 'Agent board',
      'board.count': 'tasks: {tasks} · agents: {agents}',
      'agents.title': 'Agents',
      'agent.edit': 'Edit agent {name}',
      'agent.openHint': 'Double-click to open the conversation',
      'agent.name': 'Name',
      'agent.color': 'Colour',
      'agent.save': 'Save',
      'agent.cancel': 'Cancel',
      'agent.reset': 'Use default',
      'agent.root': 'Lead agent',
      'agent.unowned': 'Unowned',
      'column.queue': 'Queued',
      'column.work': 'In progress',
      'column.review': 'In review',
      'column.done': 'Done',
      'column.decision': 'Waiting for user',
      'column.empty': 'Nothing here',
      'board.empty': 'No shared tasks yet. Agents add them with the team task tools.',
      'board.loading': 'Loading the board…',
      'board.crash': 'The board could not be drawn. Reload the page to try again; the rest of the application is unaffected.',
      'board.off.title': 'Agent teamwork is off',
      'board.off.body': 'Turn on Enable agent teamwork in the root conversation\u2019s model menu, then open the board again.',
      'board.failure': 'Invalid saved task record: {message}',
      'board.noSession': 'Open a conversation to see its agent board.',
      'task.blocked': 'Blocked',
      'task.blockedHint': 'Blocked by dependencies',
      'task.scopes': 'Touches {scopes}',
      'task.expand': 'Details for {subject}',
      'task.untitled': 'Untitled task',
      'card.taskNote': 'Task: {subject}',
      'card.liveUntitled': 'Conversation',
      'task.owner': 'Owner',
      'status.running': 'working',
      'status.waiting': 'waiting for you',
      'status.idle': 'idle',
      'status.unknown': 'not reported yet',
      'column.cancelled': 'Cancelled',
      'card.accept': 'Accept',
      'card.openHint': 'Double-click on the task to open the agent\u2019s conversation',
      'card.rework': 'Return to work',
      'card.recheck': 'Re-check',
      'card.reworkDone': 'Back in work: the agent will re-check its decision.',
      'card.reworkFailed': 'Could not return the task: {message}',
      'card.reworkMessage': 'The user returned task {id} "{subject}" to work. Re-check your decision: look at the result again, fix what is wrong (reopen the task if you need to), and close it when you are sure.',
      'card.reworkPending': 'Back in work — waiting for the agent to re-check',
      'card.acceptHint': 'Drag into Done if you have already checked the result',
      'card.accepted': 'Accepted: the agent is no longer waiting and will close the task.',
      'card.acceptedByUser': 'Accepted by you — the agent is closing it',
      'card.acceptFailed': 'Could not accept the task: {message}',
      'card.acceptMessage': 'The user checked the result of task {id} "{subject}" and accepted it. Do not wait for an answer any more: close the task with the team task tool.',
      'column.dropHint': 'Drop here',

      'card.answer': 'Answer',
      'card.sendAnswer': 'Send answer',
      'card.customAnswer': 'Your answer',
      'card.stop': 'Stop',
      'card.restore': 'Restore',
      'card.cancelledFrom': 'Cancelled from {stage}',
      'card.answerFailed': 'Could not send the answer: {message}',
      'card.stopFailed': 'Could not stop the agent: {message}',
      'card.restoreFailed': 'The task is back, but the agent was not notified: {message}',
      'card.restored': 'The task is back in {stage}; the agent was notified.',
      'card.restoredNoAgent': 'The task is back, but it has no agent to notify.',
      'card.redispatch': 'Task {id} "{subject}" is back on the board. Continue it from where you stopped and close it with the team task tool when it is done.',
      'color.blue': 'Blue',
      'color.purple': 'Purple',
      'color.amber': 'Amber',
      'color.green': 'Green',
      'color.red': 'Red',
      'color.cyan': 'Cyan',
      'color.pink': 'Pink',
      'color.lime': 'Lime',
    }

    const RU = {
      'tab.title': 'Доска',
      'guide.title': 'Доска',
      'guide.description': 'Агенты и общие задачи на всех стадиях.',
      'board.title': 'Доска агентов',
      'board.count': 'задач: {tasks} · агентов: {agents}',
      'agents.title': 'Агенты',
      'agent.edit': 'Изменить агента {name}',
      'agent.openHint': 'Двойной щелчок — открыть диалог',
      'agent.name': 'Имя',
      'agent.color': 'Цвет',
      'agent.save': 'Сохранить',
      'agent.cancel': 'Отмена',
      'agent.reset': 'По умолчанию',
      'agent.root': 'Ведущий агент',
      'agent.unowned': 'Не назначено',
      'column.queue': 'В очереди',
      'column.work': 'В работе',
      'column.review': 'На проверке',
      'column.done': 'Готово',
      'column.decision': 'Ждёт решения',
      'column.empty': 'Пусто',
      'board.empty': 'Общих задач пока нет. Агенты добавляют их инструментами доски задач.',
      'board.loading': 'Загрузка доски…',
      'board.crash': 'Доску не удалось отрисовать. Перезагрузите страницу, чтобы попробовать снова; остальное приложение работает.',
      'board.off.title': 'Совместная работа агентов выключена',
      'board.off.body': 'Включите «Включить совместную работу агентов» в меню модели корневого диалога и откройте доску снова.',
      'board.failure': 'Недопустимая сохранённая запись задачи: {message}',
      'board.noSession': 'Откройте диалог, чтобы увидеть доску его агентов.',
      'task.blocked': 'Заблокировано',
      'task.blockedHint': 'Заблокировано зависимостями',
      'task.scopes': 'Затрагивает {scopes}',
      'task.expand': 'Подробности задачи {subject}',
      'task.untitled': 'Без названия',
      'card.taskNote': 'Задача: {subject}',
      'card.liveUntitled': 'Диалог',
      'task.owner': 'Владелец',
      'status.running': 'работает',
      'status.waiting': 'ждёт ответа',
      'status.idle': 'простаивает',
      'status.unknown': 'нет данных',
      'column.cancelled': 'Отменённые',
      'card.accept': 'Принять',
      'card.openHint': 'Двойной щелчок по задаче — открыть диалог агента',
      'card.rework': 'В работу',
      'card.recheck': 'Перепроверить',
      'card.reworkDone': 'Задача снова в работе: агент перепроверит своё решение.',
      'card.reworkFailed': 'Не удалось вернуть задачу: {message}',
      'card.reworkMessage': 'Пользователь вернул задачу {id} «{subject}» в работу. Перепроверь своё решение: ещё раз посмотри результат, исправь, что не так (при необходимости переоткрой задачу), и закрой её, когда будешь уверен.',
      'card.reworkPending': 'Снова в работе — ждём повторной проверки агента',
      'card.acceptHint': 'Перетащите в «Готово», если результат уже проверен',
      'card.accepted': 'Принято: агент больше не ждёт ответа и закрывает задачу.',
      'card.acceptedByUser': 'Принято вами — агент закрывает задачу',
      'card.acceptFailed': 'Не удалось принять задачу: {message}',
      'card.acceptMessage': 'Пользователь проверил результат задачи {id} «{subject}» и принял его. Не жди ответа: закрой задачу инструментом доски задач.',
      'column.dropHint': 'Отпустите здесь',

      'card.answer': 'Ответить',
      'card.sendAnswer': 'Отправить ответ',
      'card.customAnswer': 'Свой ответ',
      'card.stop': 'Остановить',
      'card.restore': 'Вернуть',
      'card.cancelledFrom': 'Отменено из «{stage}»',
      'card.answerFailed': 'Не удалось отправить ответ: {message}',
      'card.stopFailed': 'Не удалось остановить агента: {message}',
      'card.restoreFailed': 'Задача вернулась, но агент не уведомлён: {message}',
      'card.restored': 'Задача снова в «{stage}», агент уведомлён.',
      'card.restoredNoAgent': 'Задача вернулась, но агента для уведомления нет.',
      'card.redispatch': 'Задача {id} «{subject}» снова на доске. Продолжи её с того места, где остановился, и закрой инструментом доски задач, когда закончишь.',
      'color.blue': 'Синий',
      'color.purple': 'Фиолетовый',
      'color.amber': 'Янтарный',
      'color.green': 'Зелёный',
      'color.red': 'Красный',
      'color.cyan': 'Голубой',
      'color.pink': 'Розовый',
      'color.lime': 'Лаймовый',
    }

    const CSS = `
.ab-root {
  box-sizing: border-box;
  container-type: inline-size;
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  height: 100%;
  padding: 10px 0 0;
  color: var(--dsw-alias-label-primary);
  font-size: var(--dsh-content-font-size-secondary, 13px);
  line-height: 1.5;
}
.ab-head {
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex-wrap: wrap;
  padding: 0 12px 8px;
}
.ab-head-title {
  margin: 0;
  font-size: 13px;
  font-weight: 500;
  line-height: 20px;
}
.ab-head-count {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
.ab-rostral {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 0 12px 10px;
}
.ab-rostral-label {
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  letter-spacing: 0.02em;
}
.ab-agents {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.ab-chip {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  padding: 3px 8px 3px 7px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 999px;
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
}
.ab-chip:focus-visible {
  outline: 2px solid var(--dsw-alias-label-primary);
  outline-offset: 1px;
}
@media (hover: hover) {
  .ab-chip:hover { border-color: var(--dsw-alias-label-secondary); }
}
.ab-chip[data-editing='true'] {
  border-color: var(--dsw-alias-label-primary);
}
.ab-chip-name {
  max-width: 150px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ab-chip-pencil {
  flex: none;
  color: var(--dsw-alias-label-secondary);
  opacity: 0;
}
.ab-chip:hover .ab-chip-pencil,
.ab-chip:focus-visible .ab-chip-pencil,
.ab-chip[data-editing='true'] .ab-chip-pencil {
  opacity: 1;
}
.ab-dot {
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
.ab-dot[data-small='true'] { width: 6px; height: 6px; }
.ab-mark {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--dsw-alias-state-idle-primary);
}
.ab-mark[data-state='running'] { background: var(--dsw-alias-state-success-primary); }
.ab-mark[data-state='waiting'] { background: var(--dsw-alias-state-warn-primary); }
.ab-mark[data-state='idle'] { background: var(--dsw-alias-state-idle-primary); }
.ab-editor {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0 12px 10px;
  padding: 10px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-1);
}
.ab-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.ab-field-label {
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
}
.ab-input {
  box-sizing: border-box;
  width: 100%;
  padding: 5px 8px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
}
.ab-input:focus-visible {
  outline: 2px solid var(--dsw-alias-label-primary);
  outline-offset: 1px;
}
.ab-swatches {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.ab-swatch {
  box-sizing: border-box;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 50%;
  cursor: pointer;
}
.ab-swatch:focus-visible {
  outline: 2px solid var(--dsw-alias-label-primary);
  outline-offset: 2px;
}
.ab-swatch[aria-checked='true'] {
  outline: 2px solid var(--dsw-alias-label-primary);
  outline-offset: 2px;
}
.ab-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.ab-button {
  padding: 4px 10px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-md);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
}
.ab-button:focus-visible {
  outline: 2px solid var(--dsw-alias-label-primary);
  outline-offset: 1px;
}
.ab-button[data-tone='primary'] {
  border-color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-label-primary);
  color: var(--dsw-alias-bg-base);
}
.ab-board {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 10px;
  min-height: 0;
  padding: 0 12px 12px;
  overflow-y: auto;
  overscroll-behavior-y: contain;
}
.ab-column {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  min-width: 0;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-md);
}
.ab-column-head {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 9px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
}
.ab-column-dot {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--ab-accent, var(--dsw-alias-label-secondary));
}
.ab-column-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ab-column-count {
  flex: none;
  min-width: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
  text-align: center;
  font-variant-numeric: tabular-nums;
}
.ab-cards {
  display: flex;
  flex-direction: column;
  gap: 7px;
  min-height: 0;
  margin: 0;
  padding: 8px;
  list-style: none;
}
.ab-card-wrap { min-width: 0; }
.ab-empty {
  margin: 0;
  padding: 4px 9px 9px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
}
.ab-card {
  box-sizing: border-box;
  min-width: 0;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-interactive-bg-hover);
  overflow: hidden;
}
.ab-card[data-active='true'] {
  border-color: var(--ab-agent, var(--dsw-alias-border-l2));
  box-shadow: 0 0 0 1px var(--ab-agent, var(--dsw-alias-border-l2));
}
.ab-card[draggable='true'] {
  cursor: grab;
}
.ab-card[data-dragging='true'] {
  opacity: 0.55;
}
.ab-column[data-drop='ready'] {
  border-color: var(--dsw-alias-label-secondary);
}
.ab-column[data-drop='over'] {
  border-color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-interactive-bg-hover);
}
.ab-drop-hint {
  margin: 0;
  padding: 0 9px 9px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
}
/* One muted line under the meta block explains the card's pinned state. */
/* The live conversation of the card's agent, clamped until the card is opened. */
.ab-card-brief {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  overflow: hidden;
  margin: 0;
  padding: 0 9px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 17px;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
.ab-card[data-expanded='true'] .ab-card-brief {
  display: block;
  overflow: visible;
}
.ab-card-note {
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 15px;
}
.ab-card[data-moved='true'] {
  animation: ab-dropped ${MOVE_HIGHLIGHT_MS}ms ease-out;
}
@keyframes ab-dropped {
  0% { background: var(--dsw-alias-interactive-bg-hover-solid, var(--dsw-alias-interactive-bg-hover)); }
  100% { background: var(--dsw-alias-interactive-bg-hover); }
}
@media (prefers-reduced-motion: reduce) {
  .ab-card[data-moved='true'] { animation: none; }
}
.ab-card-head {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 5px;
  width: 100%;
  padding: 8px 9px;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.ab-card-head:focus-visible {
  outline: 2px solid var(--dsw-alias-label-primary);
  outline-offset: -2px;
}
@media (hover: hover) {
  .ab-card-head:hover { background: var(--dsw-alias-interactive-bg-hover-solid, transparent); }
}
.ab-card-subject {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  overflow: hidden;
  font-size: 12px;
  line-height: 17px;
  overflow-wrap: anywhere;
}
.ab-card[data-expanded='true'] .ab-card-subject {
  display: block;
  overflow: visible;
}
/*
 * Layout rule of a card's meta block: one fact per line, always.
 * Line 1 is the agent (colour dot + name), line 2 is its activity word, line 3
 * is the dependency warning. The rule does not depend on the available width:
 * the block is a column, so nothing ever shares a line with the agent name and
 * a rename can never push the status into a different position.
 */
.ab-card-meta {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  min-width: 0;
}
.ab-card-agent {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  min-width: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 15px;
}
.ab-card-agent-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ab-card-activity {
  max-width: 100%;
  min-width: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 15px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ab-card-blocked {
  align-self: flex-start;
  max-width: 100%;
  min-width: 0;
  padding: 0 5px;
  overflow: hidden;
  border: 1px solid var(--dsw-alias-state-warn-primary);
  border-radius: 999px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ab-card-detail {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 0 9px 9px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
  overflow-wrap: anywhere;
}
.ab-card-detail p { margin: 0; white-space: pre-wrap; }
.ab-card-warning { color: var(--dsw-alias-state-error-primary); }
.ab-note {
  margin: 0 12px 12px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  overflow-wrap: anywhere;
}
.ab-note-block {
  margin: 0 12px 12px;
}
.ab-note-title {
  margin: 0 0 4px;
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
}
.ab-note-body {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  overflow-wrap: anywhere;
}
.ab-alert {
  display: flex;
  gap: 6px;
  margin: 0 12px 10px;
  padding: 7px 9px;
  border: 1px solid var(--dsw-alias-state-error-primary);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-interactive-bg-hover-danger, transparent);
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  line-height: 17px;
  overflow-wrap: anywhere;
}
.ab-card-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 0 9px 9px;
}
.ab-button[data-size='small'] {
  padding: 3px 9px;
  font-size: 11px;
  line-height: 16px;
}
.ab-card-answer {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 0 9px 9px;
}
.ab-question {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}
.ab-question-text {
  margin: 0;
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  line-height: 17px;
  overflow-wrap: anywhere;
}
.ab-question-detail {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
  overflow-wrap: anywhere;
}
.ab-options {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.ab-option {
  max-width: 100%;
  padding: 4px 9px;
  overflow: hidden;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 11px;
  line-height: 16px;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
}
.ab-option:focus-visible {
  outline: 2px solid var(--dsw-alias-label-primary);
  outline-offset: 1px;
}
.ab-option[aria-pressed='true'] {
  border-color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-interactive-bg-hover-solid, var(--dsw-alias-interactive-bg-hover));
}

.ab-notice {
  display: flex;
  gap: 6px;
  margin: 0 12px 10px;
  padding: 7px 9px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  line-height: 17px;
  overflow-wrap: anywhere;
}
.ab-notice[data-tone='error'] {
  border-color: var(--dsw-alias-state-error-primary);
}
@container (min-width: 700px) {
  .ab-board {
    flex-direction: row;
    gap: 10px;
    overflow-x: auto;
    overflow-y: hidden;
    overscroll-behavior-x: contain;
    scroll-snap-type: x proximity;
  }
  .ab-column {
    flex: 1 0 196px;
    min-width: 196px;
    min-height: 0;
    background: var(--dsw-alias-bg-layer-1);
    scroll-snap-align: start;
  }
  .ab-cards {
    overflow-y: auto;
    overscroll-behavior-y: contain;
  }
}
`

    // ---- per-agent preferences kept in this browser -------------------------

    /** Read a JSON object of string values, ignoring anything else. */
    function stringMap(value) {
      const out = {}
      if (value !== null && typeof value === 'object') {
        for (const [key, entry] of Object.entries(value)) {
          if (typeof entry === 'string' && entry !== '') out[key] = entry
        }
      }
      return out
    }

    /** Cancelled tasks kept for this browser: `<root session>:<task>` → the stage it left. */
    function cancelledMap(value) {
      const out = {}
      if (value !== null && typeof value === 'object') {
        for (const [key, entry] of Object.entries(value)) {
          if (entry === null || typeof entry !== 'object') continue
          const from = typeof entry.from === 'string' ? entry.from : ''
          if (from === '') continue
          out[key] = {
            from,
            at: typeof entry.at === 'number' ? entry.at : 0,
            ...(entry.restored === true ? { restored: true } : {}),
          }
        }
      }
      return out
    }

    /** Identity of one task's cancellation: a board is per Session, and task ids repeat across Sessions. */
    function cancelledKey(rootId, taskId) {
      return String(rootId) + ':' + String(taskId)
    }

    /** Tasks the user accepted straight into Done: `<root session>:<task>` → when. */
    function acceptedMap(value) {
      const out = {}
      if (value !== null && typeof value === 'object') {
        for (const [key, entry] of Object.entries(value)) {
          if (entry === null || typeof entry !== 'object') continue
          out[key] = { at: typeof entry.at === 'number' ? entry.at : 0 }
        }
      }
      return out
    }

    /** Tasks the user sent back to work: `<root session>:<task>` → stage, time, and task revision. */
    function reworkMap(value) {
      const out = {}
      if (value !== null && typeof value === 'object') {
        for (const [key, entry] of Object.entries(value)) {
          if (entry === null || typeof entry !== 'object') continue
          const from = typeof entry.from === 'string' ? entry.from : ''
          if (from === '') continue
          out[key] = {
            from,
            at: typeof entry.at === 'number' ? entry.at : 0,
            revision: typeof entry.revision === 'number' ? entry.revision : -1,
          }
        }
      }
      return out
    }

    function readPrefs() {
      try {
        const raw = window.localStorage.getItem(STORE_KEY)
        if (raw === null) return { names: {}, colors: {}, cancelled: {}, accepted: {}, rework: {} }
        const parsed = JSON.parse(raw)
        return {
          names: stringMap(parsed === null ? undefined : parsed.names),
          colors: stringMap(parsed === null ? undefined : parsed.colors),
          cancelled: cancelledMap(parsed === null ? undefined : parsed.cancelled),
          accepted: acceptedMap(parsed === null ? undefined : parsed.accepted),
          rework: reworkMap(parsed === null ? undefined : parsed.rework),
        }
      } catch (error) {
        console.error('[agent-board] could not read the stored board state:', error)
        return { names: {}, colors: {}, cancelled: {}, accepted: {}, rework: {} }
      }
    }

    let prefs = readPrefs()
    const prefsListeners = new Set()

    function subscribePrefs(listener) {
      prefsListeners.add(listener)
      return () => { prefsListeners.delete(listener) }
    }

    function prefsSnapshot() {
      return prefs
    }

    /** Replace the preferences, persist them, and wake every open board. */
    function commitPrefs(mutate) {
      const next = {
        names: { ...prefs.names },
        colors: { ...prefs.colors },
        cancelled: { ...prefs.cancelled },
        accepted: { ...prefs.accepted },
        rework: { ...prefs.rework },
      }
      mutate(next)
      prefs = next
      try {
        window.localStorage.setItem(STORE_KEY, JSON.stringify(next))
      } catch (error) {
        console.error('[agent-board] could not store the agent colours:', error)
      }
      for (const listener of [...prefsListeners]) listener()
    }

    /** Park one task in the cancelled column, remembering the stage it left. */
    function cancelTask(rootId, taskId, from) {
      commitPrefs((next) => {
        const key = cancelledKey(rootId, taskId)
        delete next.accepted[key]
        delete next.rework[key]
        next.cancelled[key] = { from, at: Date.now() }
      })
    }

    /**
     * Send one task back to work. The pin remembers the task revision it was
     * created for, so the agent's next task mutation (reopen, edit, complete)
     * retires it and the board returns to the task's real state.
     */
    function markRework(rootId, taskId, from, revision) {
      commitPrefs((next) => {
        const key = cancelledKey(rootId, taskId)
        delete next.cancelled[key]
        delete next.accepted[key]
        next.rework[key] = { from, at: Date.now(), revision }
      })
    }

    /**
     * Take one task out of the cancelled column. The entry stays as a pin to the
     * stage it left, so the card returns exactly there until its agent runs again.
     */
    function restoreCancellation(rootId, taskId, from) {
      commitPrefs((next) => {
        const key = cancelledKey(rootId, taskId)
        delete next.rework[key]
        next.cancelled[key] = { from, at: Date.now(), restored: true }
      })
    }

    /** Record that the user accepted a waiting task; the agent finishes closing it. */
    function markAccepted(rootId, taskId) {
      commitPrefs((next) => {
        const key = cancelledKey(rootId, taskId)
        delete next.rework[key]
        next.accepted[key] = { at: Date.now() }
      })
    }

    function saveAgentName(id) {
      return (name) => {
        commitPrefs((next) => {
          const trimmed = name.trim()
          if (trimmed === '') delete next.names[id]
          else next.names[id] = trimmed
        })
      }
    }

    function saveAgentColor(id) {
      return (color) => {
        commitPrefs((next) => {
          if (typeof color === 'string' && color !== '') next.colors[id] = color
          else delete next.colors[id]
        })
      }
    }

    // ---- projection reads --------------------------------------------------

    /** Ask the Host for a Session's projections again; failures are already visible in the UI. */
    let refreshProjections = () => {}
    /** Bring an Agent's conversation to the main column; the Plugin body supplies the door. */
    let openConversation = () => {}
    /** Stop one Agent's current turn on the user's behalf; the Plugin body supplies the door. */
    let interruptAgent = async () => {
      throw new Error('agent controls are unavailable in this window')
    }
    /** Deliver a browser-authored message to one continuable child; the Plugin body supplies the door. */
    let promptAgent = async () => {
      throw new Error('agent delivery is unavailable in this window')
    }
    /**
     * Open one agent's conversation at the place that answers about its task:
     * the waiting question first, falling back to the conversation itself.
     */
    let openTaskConversation = () => {}
    /** Raise the panel of a pending question in one Session; false when the seat is not there yet. */
    let revealQuestionPanel = () => false
    /**
     * The newest user message of a Session the client already holds, for a live
     * card's brief. This only borrows an existing binding: it never opens a
     * history, starts a request, or retains anything, so a board with many agents
     * costs nothing.
     */
    let readRetainedBrief = () => undefined
    /** How long to wait before raising a question panel that needs the Session on screen first. */
    const QUESTION_REVEAL_RETRY_MS = 400

    /** The newest user message text inside an already-retained Session binding. */
    function lastUserTextOf(binding) {
      const source = binding === undefined || binding === null ? undefined : binding.eventSource
      const window = source === undefined ? undefined : source.getSnapshot()
      const entries = window === undefined || window.entries === undefined ? [] : window.entries
      for (let index = entries.length - 1; index >= 0; index -= 1) {
        const entry = entries[index]
        if (entry === null || entry === undefined || entry.type !== 'event') continue
        const event = entry.event
        if (event === undefined || event === null || event.type !== 'user/message') continue
        const content = event.data === undefined ? undefined : event.data.content
        if (Array.isArray(content) === false) continue
        const text = content
          .filter(block => block !== null && block !== undefined
            && block.type === 'text' && typeof block.text === 'string')
          .map(block => block.text)
          .join('\n')
          .trim()
        if (text !== '') return text
      }
      return undefined
    }

    /** Unwrap one Remote answer into a value or a thrown error, so callers report one message. */
    function settled(result) {
      if (result !== null && typeof result === 'object' && typeof result.ok === 'boolean') {
        if (result.ok) return result.value
        const failure = result.error
        throw new Error(failure !== null && typeof failure === 'object' && typeof failure.message === 'string'
          ? failure.message
          : 'the request was rejected')
      }
      return result
    }

    /** A fresh request identity for one browser-authored message. */
    function mintRequestId() {
      const api = window.crypto
      if (api !== undefined && typeof api.randomUUID === 'function') return api.randomUUID()
      return 'agent-board-' + String(Date.now()) + '-' + Math.random().toString(16).slice(2)
    }

    function timeZoneOf() {
      try {
        const zone = new Intl.DateTimeFormat().resolvedOptions().timeZone
        return typeof zone === 'string' && zone !== '' ? zone : undefined
      } catch (error) {
        return undefined
      }
    }

    function shortId(id) {
      const text = String(id === undefined || id === null ? '' : id)
      return text.length > 10 ? text.slice(0, 8) : text
    }

    /** Walk the durable parent chain so the board always describes the whole team. */
    function resolveRootId(list, sessionId) {
      let id = sessionId
      const seen = new Set()
      while (typeof id === 'string' && !seen.has(id)) {
        seen.add(id)
        const summary = list === undefined ? undefined : list.byId[id]
        if (summary === undefined || summary.origin !== 'subagent' || summary.parentSessionId === undefined) return id
        id = summary.parentSessionId
      }
      return sessionId
    }

    /** The root's direct children, then their children, then owners only the task board knows. */
    function collectAgents(list, rootId, team, rootLabel) {
      const agents = []
      const seen = new Set()
      const add = (id, label) => {
        if (typeof id !== 'string' || id === '' || seen.has(id)) return false
        seen.add(id)
        agents.push({ id, label })
        return true
      }
      if (rootId !== undefined) {
        add(rootId, rootLabel)
        const visit = (parentId, depth) => {
          if (depth > 8) return
          const snapshot = list === undefined ? undefined : list.projectionsBySession[parentId]
          const catalog = snapshot === undefined || snapshot.values === undefined
            ? []
            : snapshot.values.subagentCatalog === undefined ? [] : snapshot.values.subagentCatalog
          for (const entry of catalog) {
            const named = typeof entry.name === 'string' && entry.name !== ''
            const labelled = typeof entry.label === 'string' && entry.label !== ''
            const label = named ? entry.name : labelled ? entry.label : shortId(entry.id)
            if (!add(entry.id, label)) continue
            if (entry.mode !== 'external') visit(entry.id, depth + 1)
          }
        }
        visit(rootId, 0)
      }
      for (const task of team === undefined ? [] : team.tasks) {
        if (typeof task.ownerId === 'string' && !seen.has(task.ownerId)) {
          const label = typeof task.ownerName === 'string' && task.ownerName !== ''
            ? task.ownerName
            : shortId(task.ownerId)
          add(task.ownerId, label)
        }
      }
      return agents.map((agent, index) => ({ ...agent, index }))
    }

    /**
     * Live activity of one agent: a pending question outranks running state, and an
     * agent nobody has reported yet stays `unknown` rather than being called idle.
     */
    function activityOf(statuses, list, id) {
      const status = statuses === undefined ? undefined : statuses.get(id)
      if (status !== undefined && status.pendingInteraction !== undefined) return 'waiting'
      const running = status !== undefined && status.running !== undefined
        ? status.running
        : list === undefined ? undefined : list.byId[id] === undefined ? undefined : list.byId[id].running
      if (running === true) return 'running'
      if (running === false) return 'idle'
      return 'unknown'
    }

    /** Which stage column one task belongs to; only positive evidence moves work to review. */
    function columnOf(task, activity) {
      if (task.status === 'completed') return 'done'
      if (activity === 'waiting') return 'decision'
      if (task.status === 'pending') return 'queue'
      if (task.ownerId === undefined) return 'work'
      return activity === 'idle' ? 'review' : 'work'
    }

    /** The activity a status glyph shows; an unreported agent looks idle. */
    function markOf(activity) {
      return activity === 'running' || activity === 'waiting' ? activity : 'idle'
    }

    /** The localized word for one activity. */
    function activityKey(activity) {
      return activity === 'running' ? 'status.running' : activity === 'waiting' ? 'status.waiting' : activity === 'idle' ? 'status.idle' : 'status.unknown'
    }

    /** Task number from `task-<n>`, so columns keep creation order. */
    function taskOrder(task) {
      const match = /^task-(\d+)$/u.exec(String(task.id))
      return match === null ? Number.MAX_SAFE_INTEGER : Number(match[1])
    }

    /** The answerable question a Session currently waits on, or undefined for every other interaction. */
    function pendingQuestionOf(statuses, sessionId) {
      const status = statuses === undefined ? undefined : statuses.get(sessionId)
      const pending = status === undefined ? undefined : status.pendingInteraction
      if (pending === undefined || pending === null || typeof pending !== 'object') return undefined
      if (pending.kind !== 'question' && pending.kind !== 'plan-review') return undefined
      if (Array.isArray(pending.questions) === false) return undefined
      if (pending.questions.length === 0) return undefined
      if (typeof pending.answer !== 'function') return undefined
      return pending
    }

    /**
     * Group every card by stage.
     *
     * Precedence, strongest first: the user's cancelled pin, the accepted pin, the
     * "return to work" pin while its task revision still matches, the agent's live
     * conversation, and finally the task record itself. A live conversation wins
     * over the record so writing into an agent's chat is visible on the board at
     * once; it never overrides an explicit user pin.
     *
     * @param agents - roster in board order.
     * @param team - the team projection value, or undefined before it loads.
     * @param statuses - unified Session UI status map.
     * @param list - Session list state, for per-Session running fallbacks.
     * @param rootId - board owner Session, for the pins.
     * @param cancelled - cancelled pins.
     * @param accepted - accepted pins.
     * @param rework - return-to-work pins.
     * @param live - per-agent conversation snapshot: theme text and last user brief.
     * @returns one array of items per column, in COLUMNS order.
     */
    function buildColumns(agents, team, statuses, list, rootId, cancelled, accepted, rework, live) {
      const known = new Map(agents.map(agent => [agent.id, agent]))
      const columns = {}
      for (const column of COLUMNS) columns[column.id] = []
      const tasks = (team === undefined ? [] : team.tasks)
        .filter(task => task.status !== 'deleted')
        .sort((left, right) => taskOrder(left) - taskOrder(right))

      // The newest card of an agent is the one its live conversation may move:
      // older cards keep the stage their own record describes.
      const newest = new Map()
      for (const task of tasks) {
        if (typeof task.ownerId !== 'string') continue
        const number = taskOrder(task)
        const current = newest.get(task.ownerId)
        if (current === undefined || number > current) newest.set(task.ownerId, number)
      }
      const snapshotOf = (agent) => {
        if (agent === undefined || live === undefined) return undefined
        return live[agent.id]
      }
      const ownedTasks = new Set()

      for (const task of tasks) {
        const agent = typeof task.ownerId === 'string' ? known.get(task.ownerId) : undefined
        const activity = agent === undefined ? undefined : activityOf(statuses, list, agent.id)
        if (agent !== undefined) ownedTasks.add(agent.id)
        const parked = rootId === undefined ? undefined : cancelled[cancelledKey(rootId, task.id)]
        // A task an agent finished after all belongs in Done, whatever the user parked earlier.
        if (parked !== undefined && task.status !== 'completed') {
          if (parked.restored === true) {
            // A restored task keeps the stage it was cancelled from until its
            // agent is running on it again; then the ordinary rules resume.
            if (activity !== 'running' && columns[parked.from] !== undefined) {
              columns[parked.from].push({ key: task.id, task, agent, activity, active: false, restored: true })
              continue
            }
          } else {
            columns.cancelled.push({
              key: task.id, task, agent, activity, active: false, from: parked.from, cancelled: true,
            })
            continue
          }
        }
        // A task the user accepted from the waiting column shows in Done until
        // the agent records the completion itself.
        const acceptedAt = rootId === undefined ? undefined : accepted[cancelledKey(rootId, task.id)]
        if (acceptedAt !== undefined && task.status === 'in_progress') {
          columns.done.push({ key: task.id, task, agent, activity, active: false, acceptedByUser: true })
          continue
        }
        // A task the user sent back to work shows there until the agent's own next
        // task mutation bumps the revision; then the board follows the real state.
        const reworked = rootId === undefined ? undefined : rework[cancelledKey(rootId, task.id)]
        const derived = columnOf(task, activity)
        if (reworked !== undefined
          && reworked.revision === task.revision
          && derived !== 'work'
          && columns.work !== undefined) {
          columns.work.push({ key: task.id, task, agent, activity, active: false, reworked: true })
          continue
        }
        // The agent's live conversation: a running agent works, a waiting one asks,
        // and the card says what the conversation is about right now.
        const snapshot = snapshotOf(agent)
        const liveHere = agent !== undefined
          && (activity === 'running' || activity === 'waiting')
          && newest.get(agent.id) === taskOrder(task)
        if (liveHere && snapshot !== undefined) {
          const column = activity === 'waiting' ? 'decision' : 'work'
          columns[column].push({
            key: task.id,
            task,
            agent,
            activity,
            active: activity === 'running',
            live: true,
            theme: snapshot.theme,
            brief: snapshot.brief,
          })
          continue
        }
        columns[derived].push({
          key: task.id,
          task, agent, activity, active: task.status === 'in_progress' && activity === 'running',
        })
      }

      // An agent without any task still works: show its conversation while it is
      // actually doing something, in the column that activity belongs to.
      for (const agent of agents) {
        if (ownedTasks.has(agent.id)) continue
        const activity = activityOf(statuses, list, agent.id)
        if (activity !== 'running' && activity !== 'waiting') continue
        const snapshot = snapshotOf(agent)
        const column = activity === 'waiting' ? 'decision' : 'work'
        columns[column].push({
          key: 'live:' + String(agent.id),
          task: undefined,
          agent,
          activity,
          active: activity === 'running',
          live: true,
          theme: snapshot === undefined ? undefined : snapshot.theme,
          brief: snapshot === undefined ? undefined : snapshot.brief,
        })
      }
      return columns
    }

    // ---- view --------------------------------------------------------------

    /** Short pencil mark: the chip edits the agent it names. */
    function PencilGlyph() {
      return h('svg', {
        className: 'ab-chip-pencil',
        width: 10,
        height: 10,
        viewBox: '0 0 10 10',
        fill: 'none',
        'aria-hidden': true,
        focusable: 'false',
      },
        h('path', {
          d: 'M1.4 8.6 1.8 6.6 6.6 1.8a1.2 1.2 0 0 1 1.6 0l.1.1a1.2 1.2 0 0 1 0 1.6L3.4 8.2 1.4 8.6Z',
          stroke: 'currentColor',
          'stroke-width': 1,
          'stroke-linejoin': 'round',
        }))
    }

    function AgentChip({ agent, color, activity, editing, canOpen, onEdit, onOpen, t }) {
      const word = t(activityKey(activity))
      return h('button', {
        type: 'button',
        className: 'ab-chip',
        'data-editing': editing ? 'true' : undefined,
        'data-agent-chip': agent.id,
        'aria-expanded': editing,
        'aria-label': t('agent.edit', { name: agent.label }) + ' · ' + word,
        title: canOpen
          ? agent.label + ' · ' + word + ' · ' + t('agent.openHint')
          : agent.label + ' · ' + word,
        onClick: onEdit,
        onDoubleClick: canOpen ? onOpen : undefined,
      },
        h('span', { className: 'ab-dot', style: { background: color }, 'aria-hidden': true }),
        h('span', { className: 'ab-chip-name' }, agent.label),
        h('span', { className: 'ab-mark', 'data-state': markOf(activity), 'aria-hidden': true }),
        h(PencilGlyph))
    }

    function AgentEditor({ agent, color, defaultColor, onClose, t }) {
      const [name, setName] = React.useState(agent.label)
      const [picked, setPicked] = React.useState(color)
      const input = React.useRef(null)
      React.useEffect(() => {
        const node = input.current
        if (node === null) return
        node.focus()
        node.select()
      }, [])
      const commit = () => {
        saveAgentName(agent.id)(name)
        saveAgentColor(agent.id)(picked)
        onClose()
      }
      return h('div', {
        className: 'ab-editor',
        role: 'group',
        'aria-label': t('agent.edit', { name: agent.label }),
        onKeyDown: (event) => {
          if (event.key !== 'Escape') return
          event.preventDefault()
          onClose()
        },
      },
        h('label', { className: 'ab-field' },
          h('span', { className: 'ab-field-label' }, t('agent.name')),
          h('input', {
            ref: input,
            className: 'ab-input',
            type: 'text',
            value: name,
            spellCheck: false,
            onChange: (event) => { setName(event.target.value) },
            onKeyDown: (event) => {
              if (event.key !== 'Enter') return
              event.preventDefault()
              commit()
            },
          })),
        h('div', { className: 'ab-field' },
          h('span', { className: 'ab-field-label' }, t('agent.color')),
          h('div', { className: 'ab-swatches', role: 'radiogroup', 'aria-label': t('agent.color') },
            PALETTE.map(candidate => h('button', {
              key: candidate.hex,
              type: 'button',
              className: 'ab-swatch',
              role: 'radio',
              style: { background: candidate.hex },
              'aria-checked': picked === candidate.hex,
              'aria-label': t(candidate.key),
              onClick: () => { setPicked(candidate.hex) },
            })))),
        h('div', { className: 'ab-actions' },
          h('button', { type: 'button', className: 'ab-button', 'data-tone': 'primary', onClick: commit }, t('agent.save')),
          h('button', {
            type: 'button',
            className: 'ab-button',
            onClick: () => {
              setName(agent.defaultLabel)
              setPicked(defaultColor)
            },
          }, t('agent.reset')),
          h('button', { type: 'button', className: 'ab-button', onClick: onClose }, t('agent.cancel'))))
    }

    /** One question of a pending request: its text, its options, and a free-form answer. */
    function AnswerBox({ question, busy, onAnswer, t }) {
      const questions = question.questions
      const [picked, setPicked] = React.useState({})
      const [typed, setTyped] = React.useState({})
      const complete = questions.every((item) => {
        const chosen = picked[item.id] === undefined ? [] : picked[item.id]
        const text = typed[item.id] === undefined ? '' : typed[item.id]
        return chosen.length > 0 || text.trim() !== ''
      })
      const toggle = (item, optionLabel) => {
        setPicked((current) => {
          const chosen = current[item.id] === undefined ? [] : current[item.id]
          const next = item.multiSelect === true
            ? (chosen.includes(optionLabel) ? chosen.filter((entry) => entry !== optionLabel) : [...chosen, optionLabel])
            : [optionLabel]
          return { ...current, [item.id]: next }
        })
      }
      const submit = () => {
        if (busy === true || complete === false) return
        onAnswer({
          answers: questions.map((item) => {
            const chosen = picked[item.id] === undefined ? [] : picked[item.id]
            const text = typed[item.id] === undefined ? '' : typed[item.id].trim()
            return {
              id: item.id,
              selected: chosen,
              ...(text === '' ? {} : { custom: text }),
            }
          }),
        })
      }
      return h('div', { className: 'ab-card-answer', 'data-answer': '' },
        questions.map((item, index) => h('div', { key: item.id === undefined ? String(index) : item.id, className: 'ab-question' },
          item.header === undefined ? null : h('span', { className: 'ab-card-activity' }, item.header),
          h('p', { className: 'ab-question-text' }, item.question),
          item.detail === undefined ? null : h('p', { className: 'ab-question-detail' }, item.detail),
          item.options === undefined || item.options.length === 0
            ? null
            : h('div', { className: 'ab-options' }, item.options.map((option) => {
              const chosen = picked[item.id] === undefined ? [] : picked[item.id]
              return h('button', {
                key: option.label,
                type: 'button',
                className: 'ab-option',
                title: option.description,
                'aria-pressed': chosen.includes(option.label),
                onClick: () => { toggle(item, option.label) },
              }, option.label)
            })),
          h('input', {
            className: 'ab-input',
            type: 'text',
            value: typed[item.id] === undefined ? '' : typed[item.id],
            'aria-label': t('card.customAnswer'),
            placeholder: t('card.customAnswer'),
            spellCheck: false,
            onChange: (event) => {
              const value = event.target.value
              setTyped((current) => ({ ...current, [item.id]: value }))
            },
          }))),
        h('div', { className: 'ab-card-actions' },
          h('button', {
            type: 'button',
            className: 'ab-button',
            'data-size': 'small',
            'data-tone': 'primary',
            disabled: busy === true || complete === false,
            onClick: submit,
          }, t('card.sendAnswer'))))
    }

    function TaskCard(props) {
      const {
        item, color, label, expanded, moved, busy, question, stageLabel,
        draggable, dragging, canAccept, acceptedByUser, canOpenTask, canRework, reworked,
        reworkLabel, onToggle, onAnswer, onStop, onRestore, onAccept, onRework,
        onDragStart, onDragEnd, onOpenTask, t,
      } = props
      const { task, agent, activity } = item
      const live = item.live === true
      const subject = task === undefined || typeof task.subject !== 'string' ? '' : task.subject.trim()
      const theme = live && typeof item.theme === 'string' ? item.theme.trim() : ''
      const brief = live && typeof item.brief === 'string' ? item.brief.trim() : ''
      // A live card names the conversation; the task it belongs to stays visible
      // on its own line, and a card without any conversation keeps the task title.
      const title = theme !== '' ? theme : subject !== '' ? subject : label === undefined ? t('card.liveUntitled') : label
      const blocked = task !== undefined && task.status === 'pending' && task.ready === false
      const scopes = task === undefined || task.writeScopes === undefined || task.writeScopes.length === 0
        ? null
        : task.writeScopes.join(', ')
      const warnings = task === undefined || task.writeScopeWarnings === undefined ? [] : task.writeScopeWarnings
      // Stop says "stop this agent": it is offered whenever the agent is working
      // on something or parked on a question, wherever the task itself sits.
      const canStop = agent !== undefined && (activity === 'running' || activity === 'waiting')
      return h('li', { className: 'ab-card-wrap' },
        h('div', {
          className: 'ab-card',
          'data-active': item.active ? 'true' : undefined,
          'data-moved': moved ? 'true' : undefined,
          'data-expanded': expanded ? 'true' : undefined,
          'data-cancelled': item.cancelled ? 'true' : undefined,
          'data-live': live ? 'true' : undefined,
          'data-dragging': dragging ? 'true' : undefined,
          draggable: draggable ? 'true' : undefined,
          title: draggable ? t('card.acceptHint') : undefined,
          onDragStart: draggable ? onDragStart : undefined,
          onDragEnd: draggable ? onDragEnd : undefined,
          style: { '--ab-agent': color },
        },
          h('button', {
            type: 'button',
            className: 'ab-card-head',
            'aria-expanded': expanded,
            'aria-label': t('task.expand', { subject: title }),
            title: canOpenTask ? t('card.openHint') : undefined,
            onClick: (event) => {
              // The second click of a double click opens the conversation instead.
              if (event !== undefined && typeof event.detail === 'number' && event.detail > 1) return
              onToggle()
            },
            onDoubleClick: canOpenTask ? onOpenTask : undefined,
          },
            h('span', { className: 'ab-card-subject' }, title),
            h('span', { className: 'ab-card-meta' },
              agent === undefined
                ? h('span', { className: 'ab-card-agent' }, t('agent.unowned'))
                : h('span', { className: 'ab-card-agent' },
                  h('span', { className: 'ab-dot', 'data-small': 'true', style: { background: color }, 'aria-hidden': true }),
                  h('span', { className: 'ab-card-agent-name' }, label)),
              agent !== undefined && (activity === 'running' || activity === 'waiting')
                ? h('span', { className: 'ab-card-activity' }, t(activityKey(activity)))
                : null,
              blocked
                ? h('span', {
                  className: 'ab-card-blocked',
                  title: t('task.blockedHint'),
                  'aria-label': t('task.blockedHint'),
                }, t('task.blocked'))
                : null)),
          brief === ''
            ? null
            : h('p', { className: 'ab-card-brief' }, brief),
          live && subject !== ''
            ? h('p', { className: 'ab-card-note' }, t('card.taskNote', { subject }))
            : null,
          item.cancelled
            ? h('p', { className: 'ab-card-note' }, t('card.cancelledFrom', { stage: stageLabel }))
            : null,
          acceptedByUser
            ? h('p', { className: 'ab-card-note' }, t('card.acceptedByUser'))
            : null,
          reworked
            ? h('p', { className: 'ab-card-note' }, t('card.reworkPending'))
            : null,
          question === undefined
            ? null
            : h(AnswerBox, { question, busy, onAnswer, t }),
          canStop || item.cancelled || canAccept || canRework
            ? h('div', { className: 'ab-card-actions' },
              canRework
                ? h('button', {
                  type: 'button',
                  className: 'ab-button',
                  'data-size': 'small',
                  disabled: busy === true,
                  onClick: onRework,
                }, t(reworkLabel))
                : null,
              canAccept
                ? h('button', {
                  type: 'button',
                  className: 'ab-button',
                  'data-size': 'small',
                  'data-tone': 'primary',
                  disabled: busy === true,
                  onClick: onAccept,
                }, t('card.accept'))
                : null,
              canStop
                ? h('button', {
                  type: 'button',
                  className: 'ab-button',
                  'data-size': 'small',
                  disabled: busy === true,
                  onClick: onStop,
                }, t('card.stop'))
                : null,
              item.cancelled
                ? h('button', {
                  type: 'button',
                  className: 'ab-button',
                  'data-size': 'small',
                  'data-tone': 'primary',
                  disabled: busy === true,
                  onClick: onRestore,
                }, t('card.restore'))
                : null)
            : null,
          expanded && task !== undefined
            ? h('div', { className: 'ab-card-detail' },
              task.description === '' ? null : h('p', null, task.description),
              scopes === null ? null : h('p', null, t('task.scopes', { scopes })),
              warnings.map((warning, index) => h('p', { key: index, className: 'ab-card-warning' }, warning)))
            : null))
    }

    /**
     * Contain any render fault of the board: the panel shows a short note and the
     * rest of the application keeps working instead of losing the slot.
     */
    class BoardBoundary extends React.Component {
      constructor(props) {
        super(props)
        this.state = { failed: false }
      }

      static getDerivedStateFromError() {
        return { failed: true }
      }

      componentDidCatch(error) {
        console.error('[agent-board] the board could not be rendered:', error)
      }

      render() {
        if (this.state.failed) {
          return h('div', { className: 'ab-root' },
            h('div', { className: 'ab-alert', role: 'alert' }, this.props.message))
        }
        return this.props.children
      }
    }

    /** Slot entry: the board behind its own error boundary. */
    function BoardSurface(props) {
      return h(BoardBoundary, { message: props.t('board.crash') }, h(BoardBody, props))
    }

    function BoardBody(props) {
      const { sessionId, useSessions, useSessionStatus, t } = props
      const list = useSessions(state => state)
      const statuses = useSessionStatus(state => state)
      const stored = React.useSyncExternalStore(subscribePrefs, prefsSnapshot)
      const [editingId, setEditingId] = React.useState(null)
      const [expandedId, setExpandedId] = React.useState(null)
      const [movedAt, setMovedAt] = React.useState({})
      const [busy, setBusy] = React.useState({})
      const [dragging, setDragging] = React.useState(null)
      const [dropOver, setDropOver] = React.useState(false)
      const [notice, setNotice] = React.useState(null)
      const chipFocus = React.useRef(null)
      const closeEditor = React.useCallback(() => {
        setEditingId(null)
        const chip = chipFocus.current
        chipFocus.current = null
        if (chip !== null && typeof chip.focus === 'function') chip.focus()
      }, [])
      const askedRef = React.useRef(new Map())
      const stageRef = React.useRef(new Map())
      const movedRef = React.useRef({})

      const rootId = React.useMemo(() => (sessionId === undefined ? undefined : resolveRootId(list, sessionId)), [list, sessionId])
      const rootSnapshot = rootId === undefined ? undefined : list.projectionsBySession[rootId]
      const team = rootSnapshot === undefined || rootSnapshot.values === undefined ? undefined : rootSnapshot.values.agentTeam
      const rootLabel = t('agent.root')
      const agents = React.useMemo(
        () => collectAgents(list, rootId, team, rootLabel),
        [list, rootId, team, rootLabel],
      )
      // What each agent's conversation is about right now: its title and the last
      // thing the user wrote into it.
      const live = React.useMemo(() => {
        const snapshot = {}
        for (const agent of agents) {
          const entry = list.projectionsBySession[agent.id]
          const values = entry === undefined || entry.values === undefined ? undefined : entry.values
          const theme = values === undefined ? undefined : values.title
          const activity = activityOf(statuses, list, agent.id)
          // Only a live card shows a brief, so an idle agent costs no read at all.
          const brief = activity === 'running' || activity === 'waiting'
            ? readRetainedBrief(agent.id)
            : undefined
          snapshot[agent.id] = {
            theme: typeof theme === 'string' && theme.trim() !== '' ? theme.trim() : undefined,
            brief,
          }
        }
        return snapshot
      }, [agents, list, statuses])
      const columns = React.useMemo(
        () => buildColumns(
          agents, team, statuses, list, rootId,
          stored.cancelled, stored.accepted, stored.rework, live,
        ),
        [agents, team, statuses, list, rootId, stored, live],
      )
      const defaultColorOf = React.useCallback(
        (agent) => PALETTE[agent.index % PALETTE.length].hex,
        [],
      )
      const colorOf = React.useCallback((agent) => {
        const chosen = stored.colors[agent.id]
        if (typeof chosen === 'string' && chosen !== '') return chosen
        return PALETTE[agent.index % PALETTE.length].hex
      }, [stored])
      const labelOf = React.useCallback((agent) => {
        const chosen = stored.names[agent.id]
        if (typeof chosen === 'string' && chosen !== '') return chosen
        return agent.label
      }, [stored])

      const markBusy = (taskId, value) => {
        setBusy((current) => {
          if (value === (current[taskId] === true)) return current
          const next = { ...current }
          if (value) next[taskId] = true
          else delete next[taskId]
          return next
        })
      }
      const fail = (key, error) => {
        const message = error instanceof Error ? error.message : String(error)
        setNotice({ tone: 'error', text: t(key, { message }) })
      }
      const findColumnKey = (columnId) => {
        const column = COLUMNS.find((candidate) => candidate.id === columnId)
        return column === undefined ? columnId : column.key
      }
      /** Stop the owning agent and park the task in the cancelled column. */
      const stopTask = async (item, columnId) => {
        if (item.agent === undefined) return
        setNotice(null)
        markBusy(item.key, true)
        try {
          await interruptAgent(item.agent.id)
          // A card that is only a live conversation has no task to park.
          if (rootId !== undefined && item.task !== undefined) cancelTask(rootId, item.task.id, columnId)
        } catch (error) {
          fail('card.stopFailed', error)
        } finally {
          markBusy(item.key, false)
        }
      }
      /** Give the task back to its stage and tell the agent about it again. */
      const restoreTask = async (item) => {
        const taskId = item.task === undefined ? undefined : item.task.id
        if (rootId === undefined || taskId === undefined) return
        setNotice(null)
        markBusy(item.key, true)
        try {
          restoreCancellation(rootId, taskId, item.from === undefined ? 'queue' : item.from)
          if (item.agent === undefined) {
            setNotice({ tone: 'info', text: t('card.restoredNoAgent') })
            return
          }
          const subject = typeof item.task.subject === 'string' ? item.task.subject.trim() : ''
          const text = t('card.redispatch', { id: taskId, subject: subject === '' ? t('task.untitled') : subject })
          await promptAgent(item.agent.id, text, item.activity === 'running' ? 'steer' : 'queue')
          setNotice({ tone: 'info', text: t('card.restored', { stage: t(findColumnKey(item.from)) }) })
        } catch (error) {
          fail('card.restoreFailed', error)
        } finally {
          markBusy(item.key, false)
        }
      }
      /**
       * Send a task back to work from any stage and have the agent re-check its
       * own decision. The board only pins the card; the agent owns the record.
       */
      const reworkTask = async (item, columnId) => {
        const taskId = item.task === undefined ? undefined : item.task.id
        if (rootId === undefined || taskId === undefined) return
        setNotice(null)
        markBusy(item.key, true)
        try {
          // Stop the current turn or the waiting question, so the agent can take
          // the task up again instead of staying parked on it.
          if (item.agent !== undefined) await interruptAgent(item.agent.id)
          markRework(rootId, taskId, columnId, item.task.revision)
          if (item.agent === undefined) {
            setNotice({ tone: 'info', text: t('card.reworkPending') })
            return
          }
          const subject = typeof item.task.subject === 'string' ? item.task.subject.trim() : ''
          await promptAgent(item.agent.id, t('card.reworkMessage', {
            id: taskId,
            subject: subject === '' ? t('task.untitled') : subject,
          }), 'queue')
          setNotice({ tone: 'info', text: t('card.reworkDone') })
        } catch (error) {
          fail('card.reworkFailed', error)
        } finally {
          markBusy(item.key, false)
        }
      }

      /**
       * Accept a waiting task straight into Done: the agent stops waiting for an
       * answer and is told to close the task itself.
       */
      const acceptTask = async (item) => {
        const taskId = item.task === undefined ? undefined : item.task.id
        if (rootId === undefined || taskId === undefined || item.agent === undefined) return
        setNotice(null)
        markBusy(item.key, true)
        try {
          await interruptAgent(item.agent.id)
          markAccepted(rootId, taskId)
          const subject = typeof item.task.subject === 'string' ? item.task.subject.trim() : ''
          const text = t('card.acceptMessage', {
            id: taskId,
            subject: subject === '' ? t('task.untitled') : subject,
          })
          await promptAgent(item.agent.id, text, item.activity === 'running' ? 'steer' : 'queue')
          setNotice({ tone: 'info', text: t('card.accepted') })
        } catch (error) {
          fail('card.acceptFailed', error)
        } finally {
          markBusy(item.key, false)
        }
      }
      /** Drop target resolution: only a card of the waiting column may land in Done. */
      const acceptDropped = (taskId) => {
        const waiting = columns.decision === undefined ? [] : columns.decision
        const item = waiting.find((entry) => entry.task !== undefined && entry.task.id === taskId)
        if (item !== undefined) void acceptTask(item)
      }

      /** Send the user's answer to the agent waiting on it. */
      const answerTask = async (item, answer) => {
        const question = item.agent === undefined ? undefined : pendingQuestionOf(statuses, item.agent.id)
        if (question === undefined) return
        setNotice(null)
        markBusy(item.key, true)
        try {
          await question.answer(answer)
          setNotice({ tone: 'info', text: t('card.answerHint') })
        } catch (error) {
          fail('card.answerFailed', error)
        } finally {
          markBusy(item.key, false)
        }
      }

      // Read the root's projections when they are absent or failed, and each
      // discovered agent's own catalog once, so the roster can grow past one level.
      React.useEffect(() => {
        if (rootId === undefined) return
        if (rootSnapshot !== undefined && rootSnapshot.state !== 'error') return
        const now = Date.now()
        const last = askedRef.current.get(rootId)
        if (last !== undefined && now - last < RETRY_READ_MS) return
        askedRef.current.set(rootId, now)
        refreshProjections(rootId)
      }, [rootId, rootSnapshot])
      React.useEffect(() => {
        for (const agent of agents) {
          if (askedRef.current.has(agent.id)) continue
          const snapshot = list.projectionsBySession[agent.id]
          const values = snapshot === undefined || snapshot.values === undefined ? undefined : snapshot.values
          if (values !== undefined
            && values.subagentCatalog !== undefined
            && values.title !== undefined) continue
          askedRef.current.set(agent.id, Date.now())
          refreshProjections(agent.id)
        }
      }, [agents, list])
      // One stable string per stage mapping: the highlight effect re-runs only when
      // a card actually changed column, not on every projection frame. Without
      // this, a streaming agent re-renders the board many times a second and the
      // effect would keep setting state.
      const stageSignature = React.useMemo(
        () => COLUMNS.map((column) => columns[column.id]
          .map((item) => item.key + '=' + column.id)
          .join(',')).join('|'),
        [columns],
      )
      const clearTimer = React.useRef(null)
      // Flag the cards whose stage just changed, so a task visibly lands in its new column.
      React.useEffect(() => {
        const next = new Map()
        const changed = []
        for (const column of COLUMNS) {
          for (const item of columns[column.id]) {
            next.set(item.key, column.id)
            const previous = stageRef.current.get(item.key)
            if (previous !== undefined && previous !== column.id) changed.push(item.key)
          }
        }
        stageRef.current = next
        if (changed.length === 0) return
        const stamp = Date.now()
        setMovedAt((current) => {
          let touched = false
          const out = { ...current }
          for (const id of changed) {
            if (out[id] === stamp) continue
            out[id] = stamp
            touched = true
          }
          return touched ? out : current
        })
        if (clearTimer.current !== null) window.clearTimeout(clearTimer.current)
        clearTimer.current = window.setTimeout(() => {
          clearTimer.current = null
          setMovedAt((current) => {
            let touched = false
            const out = { ...current }
            for (const id of changed) {
              if (out[id] !== stamp) continue
              delete out[id]
              touched = true
            }
            return touched ? out : current
          })
        }, MOVE_HIGHLIGHT_MS)
      }, [stageSignature])
      // Only unloading the board cancels a pending highlight.
      React.useEffect(() => () => {
        if (clearTimer.current !== null) window.clearTimeout(clearTimer.current)
      }, [])

      if (sessionId === undefined) {
        return h('div', { className: 'ab-root' }, h('p', { className: 'ab-note' }, t('board.noSession')))
      }
      if (team === undefined) {
        if (rootSnapshot !== undefined && rootSnapshot.state === 'error') {
          return h('div', { className: 'ab-root' },
            h('div', { className: 'ab-alert', role: 'alert' }, t('board.failure', { message: String(rootSnapshot.error) })))
        }
        return h('div', { className: 'ab-root' }, h('p', { className: 'ab-note' }, t('board.loading')))
      }
      if (team.enabled !== true) {
        return h('div', { className: 'ab-root' },
          h('div', { className: 'ab-note-block' },
            h('p', { className: 'ab-note-title' }, t('board.off.title')),
            h('p', { className: 'ab-note-body' }, t('board.off.body'))))
      }

      const total = COLUMNS.reduce((sum, column) => sum + columns[column.id].length, 0)
      const editing = editingId === null ? undefined : agents.find(agent => agent.id === editingId)
      return h('div', { className: 'ab-root', 'data-agent-board': '' },
        h('div', { className: 'ab-head' },
          h('h3', { className: 'ab-head-title' }, t('board.title')),
          h('span', { className: 'ab-head-count' }, t('board.count', { tasks: total, agents: agents.length }))),
        team.failure === undefined
          ? null
          : h('div', { className: 'ab-alert', role: 'alert' }, t('board.failure', { message: team.failure })),
        notice === null
          ? null
          : h('div', {
            className: 'ab-notice',
            'data-tone': notice.tone,
            role: notice.tone === 'error' ? 'alert' : 'status',
          }, notice.text),
        agents.length === 0
          ? null
          : h('div', { className: 'ab-rostral' },
            h('span', { className: 'ab-rostral-label' }, t('agents.title')),
            h('div', { className: 'ab-agents' }, agents.map(agent => h(AgentChip, {
              key: agent.id,
              agent: { ...agent, label: labelOf(agent) },
              color: colorOf(agent),
              activity: activityOf(statuses, list, agent.id),
              editing: editingId === agent.id,
              canOpen: list.byId[agent.id] !== undefined,
              onEdit: (event) => {
                // The second click of a double click opens the conversation instead.
                if (event !== undefined && typeof event.detail === 'number' && event.detail > 1) return
                if (editingId === agent.id) {
                  chipFocus.current = null
                  setEditingId(null)
                  return
                }
                chipFocus.current = event === undefined ? null : event.currentTarget
                setEditingId(agent.id)
              },
              onOpen: (event) => {
                if (event !== undefined && typeof event.preventDefault === 'function') event.preventDefault()
                chipFocus.current = null
                setEditingId(null)
                openConversation(agent.id)
              },
              t,
            })))),
        editing === undefined
          ? null
          : h(AgentEditor, {
            key: editing.id,
            agent: { ...editing, label: labelOf(editing), defaultLabel: editing.label },
            color: colorOf(editing),
            defaultColor: defaultColorOf(editing),
            onClose: closeEditor,
            t,
          }),
        total === 0
          ? h('p', { className: 'ab-note' }, t('board.empty'))
          : h('div', { className: 'ab-board' }, COLUMNS.map(column => h('section', {
            key: column.id,
            className: 'ab-column',
            style: { '--ab-accent': column.accent },
            'data-column': column.id,
            'data-drop': column.id === 'done' && dragging !== null
              ? (dropOver ? 'over' : 'ready')
              : undefined,
            'aria-label': t(column.key),
            ...(column.id === 'done'
              ? {
                onDragOver: (event) => {
                  if (dragging === null) return
                  event.preventDefault()
                  if (event.dataTransfer !== null && event.dataTransfer !== undefined) {
                    event.dataTransfer.dropEffect = 'move'
                  }
                  if (dropOver === false) setDropOver(true)
                },
                onDragLeave: () => { if (dropOver) setDropOver(false) },
                onDrop: (event) => {
                  event.preventDefault()
                  setDropOver(false)
                  setDragging(null)
                  const transfer = event.dataTransfer
                  const taskId = transfer === null || transfer === undefined ? '' : transfer.getData('text/plain')
                  if (taskId !== '') acceptDropped(taskId)
                },
              }
              : {}),
          },
            h('div', { className: 'ab-column-head' },
              h('span', { className: 'ab-column-dot', 'aria-hidden': true }),
              h('span', { className: 'ab-column-title' }, t(column.key)),
              h('span', { className: 'ab-column-count' }, String(columns[column.id].length))),
            column.id === 'done' && dragging !== null
              ? h('p', { className: 'ab-drop-hint' }, t('column.dropHint'))
              : null,
            columns[column.id].length === 0
              ? h('p', { className: 'ab-empty' }, t('column.empty'))
              : h('ul', { className: 'ab-cards' }, columns[column.id].map((item) => {
                const waiting = column.id === 'decision' && item.agent !== undefined
                  ? pendingQuestionOf(statuses, item.agent.id)
                  : undefined
                const canOpenTask = item.agent !== undefined && list.byId[item.agent.id] !== undefined
                const hasTask = item.task !== undefined && item.agent !== undefined
                const moved = movedAt[item.key];
                return h(TaskCard, {
                  key: item.key + ':' + String(moved === undefined ? 0 : moved),
                  item,
                  color: item.agent === undefined ? 'var(--dsw-alias-state-idle-primary)' : colorOf(item.agent),
                  label: item.agent === undefined ? undefined : labelOf(item.agent),
                  expanded: expandedId === item.key,
                  moved: moved !== undefined,
                  busy: busy[item.key] === true,
                  stageLabel: t(findColumnKey(item.from === undefined ? column.id : item.from)),
                  acceptedByUser: item.acceptedByUser === true,
                  question: waiting,
                  draggable: waiting !== undefined && hasTask,
                  dragging: dragging === item.key,
                  canAccept: waiting !== undefined && hasTask,
                  canOpenTask,
                  canRework: hasTask,
                  reworked: item.reworked === true,
                  reworkLabel: column.id === 'work' ? 'card.recheck' : 'card.rework',
                  onRework: () => { void reworkTask(item, column.id) },
                  onDragStart: (event) => {
                    if (item.task === undefined) return
                    setDragging(item.key)
                    if (event.dataTransfer !== null && event.dataTransfer !== undefined) {
                      event.dataTransfer.effectAllowed = 'move'
                      event.dataTransfer.setData('text/plain', item.task.id)
                    }
                  },
                  onDragEnd: () => { setDragging(null); setDropOver(false) },
                  onAccept: () => { void acceptTask(item) },
                  onToggle: () => { setExpandedId(current => (current === item.key ? null : item.key)) },
                  onAnswer: (answer) => { void answerTask(item, answer) },
                  onStop: () => { void stopTask(item, column.id) },
                  onRestore: () => { void restoreTask(item) },
                  onOpenTask: (event) => {
                    if (event !== undefined && typeof event.preventDefault === 'function') event.preventDefault()
                    if (item.agent === undefined) return
                    openTaskConversation(item.agent.id, waiting)
                  },
                  t,
                })
              }))))))
    }

    // ---- guide entry glyph -------------------------------------------------

    function BoardGlyph({ size }) {
      const extent = typeof size === 'number' ? size : 16
      return h('svg', {
        width: extent,
        height: extent,
        viewBox: '0 0 16 16',
        fill: 'none',
        'aria-hidden': true,
        focusable: 'false',
      },
        h('rect', { x: 1.5, y: 2, width: 3.2, height: 9, rx: 1, fill: 'currentColor', opacity: 0.55 }),
        h('rect', { x: 6.4, y: 2, width: 3.2, height: 12, rx: 1, fill: 'currentColor' }),
        h('rect', { x: 11.3, y: 2, width: 3.2, height: 6, rx: 1, fill: 'currentColor', opacity: 0.35 }),
        h('rect', { x: 5.4, y: 4.5, width: 5.2, height: 2.6, rx: 0.9, fill: 'currentColor' }))
    }

    function insertStyles(ctx) {
      ctx.effect(() => {
        if (typeof document === 'undefined') return () => {}
        const tag = document.createElement('style')
        tag.dataset.plugin = '@local/agent-board'
        tag.textContent = CSS
        document.head.appendChild(tag)
        return () => { tag.remove() }
      }, 'agent-board: styles')
    }

    /** The tab type that offers the guide entry, present only while teamwork is on. */
    function offeredDefinition(t) {
      return {
        id: OFFERED_ID,
        kind: KIND,
        title: () => t('tab.title'),
        guide: [{
          id: 'board',
          order: GUIDE_ORDER,
          title: () => t('guide.title'),
          description: () => t('guide.description'),
          icon: BoardGlyph,
        }],
      }
    }

    /** The always-present tab type, so an open board survives teamwork being switched off. */
    function baseDefinition(t) {
      return { id: BASE_ID, kind: KIND, priority: 'builtin', title: () => t('tab.title') }
    }

    /**
     * Start the board, and let a startup fault stay inside the plugin: the client
     * keeps its other modules and the panel simply shows nothing.
     */
    function apply(ctx) {
      try {
        start(ctx)
      } catch (error) {
        console.error('[agent-board] the board could not start:', error)
      }
    }

    function start(ctx) {
      const t = ctx.locale.bind(NS)
      openConversation = (id) => {
        const workspace = ctx.uiWorkspace
        if (workspace === undefined || typeof workspace.openSession !== 'function') return
        try {
          workspace.openSession(id)
        } catch (error) {
          console.error('[agent-board] could not open the agent conversation:', error)
        }
      }
      readRetainedBrief = (id) => {
        try {
          const sessions = ctx.sessions
          if (sessions === undefined || sessions === null || typeof sessions.binding !== 'function') return undefined
          const binding = sessions.binding(id)
          if (binding === undefined || binding === null) return undefined
          const text = lastUserTextOf(binding)
          return typeof text === 'string' && text.trim() !== '' ? text.trim() : undefined
        } catch (error) {
          console.error('[agent-board] could not read the agent conversation:', error)
          return undefined
        }
      }
      revealQuestionPanel = (sessionId, callId) => {
        const panels = ctx.get('userQuestionPanels')
        if (panels === undefined || panels === null || typeof panels.reveal !== 'function') return false
        try {
          return panels.reveal(sessionId, callId) === true
        } catch (error) {
          console.error('[agent-board] could not reveal the pending question:', error)
          return false
        }
      }
      openTaskConversation = (id, question) => {
        openConversation(id)
        const callId = question === undefined || question.callId === undefined ? undefined : String(question.callId)
        if (callId === undefined) return
        // The question panel lives in the agent's own composer seat, so it can
        // only be raised after the switch; try now and once more once it lands.
        if (revealQuestionPanel(id, callId)) return
        window.setTimeout(() => { revealQuestionPanel(id, callId) }, QUESTION_REVEAL_RETRY_MS)
      }
      refreshProjections = (id) => {
        const sessions = ctx.sessions
        if (sessions === undefined || typeof sessions.refreshProjections !== 'function') return
        Promise.resolve(sessions.refreshProjections(id)).catch((error) => {
          console.error('[agent-board] could not refresh the session projections:', error)
        })
      }

      ctx.effect(() => {
        const offEnglish = ctx.locale.register(NS, 'en', EN)
        const offRussian = ctx.locale.register(NS, 'ru', RU)
        return () => {
          offRussian()
          offEnglish()
        }
      }, 'agent-board: dictionaries')

      // Agent controls arrive with their Remote namespaces; without them the
      // board still renders, and its action buttons report the failure.
      ctx.inject(['remote', 'remote.subagents'], (scope) => {
        interruptAgent = async (id) => settled(await scope.remote.subagents.interruptByUser(id))
        promptAgent = async (id, text, delivery) => {
          const zone = timeZoneOf()
          const request = {
            requestId: mintRequestId(),
            childSessionId: id,
            delivery,
            content: [{ type: 'text', text }],
            ...(zone === undefined ? {} : { clientTimeZone: zone }),
          }
          return settled(await scope.remote.subagents.prompt(request, new AbortController().signal))
        }
      })

      insertStyles(ctx)

      // Bodies for both types: whichever one is in force for the kind draws the board.
      ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
        name: 'sidebar.right.pane.tab', key: BASE_ID, locale: NS,
      }, BoardSurface)), 'agent-board: body')
      ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
        name: 'sidebar.right.pane.tab', key: OFFERED_ID, locale: NS,
      }, BoardSurface)), 'agent-board: offered body')

      ctx.effect(() => ctx.sidebarRightTabs.register(baseDefinition(t)), 'agent-board: base type')

      // Offer the board exactly while the Session on screen belongs to an
      // agent team that is switched on.
      ctx.effect(() => {
        let offered = undefined
        const setOffered = (wanted) => {
          if (wanted === (offered !== undefined)) return
          if (wanted) {
            try {
              offered = ctx.sidebarRightTabs.register(offeredDefinition(t))
            } catch (error) {
              console.error('[agent-board] could not offer the board:', error)
              offered = undefined
            }
            return
          }
          const dispose = offered
          offered = undefined
          if (dispose === undefined) return
          try {
            dispose()
          } catch (error) {
            console.error('[agent-board] could not withdraw the board:', error)
          }
        }
        const sync = () => {
          const mounted = ctx.sidebarRight.mounted.getSnapshot()
          const state = ctx.sessions.list.getSnapshot()
          const id = mounted === undefined ? undefined : resolveRootId(state, mounted)
          const snapshot = id === undefined ? undefined : state.projectionsBySession[id]
          const team = snapshot === undefined || snapshot.values === undefined ? undefined : snapshot.values.agentTeam
          setOffered(team !== undefined && team.enabled === true)
        }
        const stopMounted = ctx.sidebarRight.mounted.subscribe(sync)
        const stopList = ctx.sessions.list.subscribe(sync)
        sync()
        return () => {
          stopList()
          stopMounted()
          setOffered(false)
        }
      }, 'agent-board: teamwork watch')
    }

    return { inject: ['slots', 'locale', 'sessions', 'uiWorkspace', 'sidebarRight', 'sidebarRightTabs'], apply }
  },
})
