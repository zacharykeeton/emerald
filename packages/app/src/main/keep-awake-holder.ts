// The keep-awake holder (M9 fix 1262): the app's exe started by the daemon
// with no window, to hold the computer from its idle sleep while a session
// works and no window is open. powerSaveBlocker is an Electron main
// process's alone, which the daemon is not. It opens no pipe, takes no lock
// and shows nothing; the daemon's ipc channel is its whole life, so it goes
// when the daemon lets go of it or ends.
import { app, powerSaveBlocker } from 'electron';

const send = (msg: { held: number; started: boolean } | { error: string }, then?: () => void): void => {
  process.send?.(msg, undefined, undefined, () => then?.());
};

if (typeof process.send !== 'function') {
  // Started by hand: nothing would ever end it.
  app.exit(0);
} else if (powerSaveBlocker === undefined) {
  send({ error: 'not an Electron main process' }, () => process.exit(1));
} else {
  // One process rather than three: no GPU process and no network utility,
  // 77 MB against 170 on the probe.
  app.disableHardwareAcceleration();
  app.commandLine.appendSwitch('in-process-gpu');
  app.commandLine.appendSwitch('enable-features', 'NetworkServiceInProcess2');
  process.on('disconnect', () => app.quit());
  void app.whenReady().then(() => {
    const id = powerSaveBlocker.start('prevent-app-suspension');
    send({ held: id, started: powerSaveBlocker.isStarted(id) });
  });
}
