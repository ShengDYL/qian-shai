const { createApp } = require("./app");
const { env } = require("./config/env");

const app = createApp();
const host = env.allowLan ? "0.0.0.0" : env.host;

app.listen(env.port, host, () => {
  console.log(`本地后端已启动: http://${env.host}:${env.port}`);
  console.log(`健康检查: http://${env.host}:${env.port}/api/health`);
});
