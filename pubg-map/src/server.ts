import path from 'node:path';
import { createApp } from './app.ts';
import { getEnvNumber, getEnvString } from './validate.ts';

const rootDir = path.join(import.meta.dirname, '..');

const port = getEnvNumber('PORT', 3000);
const dataFile = getEnvString(
    'DATA_FILE',
    path.join(rootDir, 'data', 'spawns.json')
);

const server = createApp({
    publicDir: path.join(rootDir, 'public'),
    dataFile
});


server.listen(port, () => {
    console.log(`http://localhost:${port}`);
});

function shutdown(signal: string) {
  console.log(`${signal}: закрываю сервер...`);
  server.close(() => {                       // новые соединения не принимаем, ждём текущие
    console.log('Сервер остановлен');
    process.exit(0);
  });
  server.closeIdleConnections();             // простаивающие keep-alive закрыть сразу
  setTimeout(() => {
    console.error('Не успели за 10 с — выходим принудительно');
    process.exit(1);
  }, 10_000).unref();
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));