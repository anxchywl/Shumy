// файл режима сам кладёт себя сюда, страницы обходят список и не знают режимы по именам
const GameModes = {};

// вне лобби и итогов сервер держит фазу выбранного режима
const activeMode = state => ['lobby', 'final'].includes(state.phase) ? undefined : GameModes[state.mode];
const screenOf = state => {
  const mode = activeMode(state);
  return mode ? mode.screen?.(state) ?? state.mode : state.phase;
};
