import winston from 'winston';

/**
 * Winston 日志配置
 * 开发环境输出到控制台，生产环境可扩展为文件或云服务
 */
const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  defaultMeta: {
    service: 'backend-starter',
  },
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    process.env.NODE_ENV === 'production'
      ? winston.format.json()
      : winston.format.combine(
          winston.format.colorize(),
          winston.format.printf(({ level, message, timestamp, stack, ...meta }) => {
            let log = `${timestamp} [${level}]: ${message}`;
            if (Object.keys(meta).length > 0) {
              log += ` ${JSON.stringify(meta)}`;
            }
            if (stack) {
              log += `\n${stack}`;
            }
            return log;
          })
        )
  ),
  transports: [
    new winston.transports.Console(),
  ],
});

export { logger };