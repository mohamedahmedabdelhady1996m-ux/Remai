// Films with transparency are for the web app; the phone app has its own entrance.
export const stillness = () => false;
export const film = (_box: unknown, _src: string, _: { from?: number; tick: (t: number, ended: boolean) => void; fail: () => void }) => () => {};
