import { CronJob } from 'cron';
import { createModuleLogger } from './logger.js';

const logger = createModuleLogger('scheduler');

export default class Scheduler {
  constructor(config) {
    this.config = config;
    this.jobs = new Map();
    this.isRunning = false;
  }

  addJob(name, cronExpression, jobFunction, options = {}) {
    const { timezone = this.config.scheduler.timezone } = options;
    
    logger.info(`Adding scheduled job: ${name} with cron: ${cronExpression}`);
    
    try {
      const job = new CronJob(
        cronExpression,
        async () => {
          logger.info(`Executing scheduled job: ${name}`);
          try {
            await jobFunction();
            logger.info(`Scheduled job completed: ${name}`);
          } catch (error) {
            logger.error(`Scheduled job failed: ${name}`, { error: error.message });
          }
        },
        null,
        false,
        timezone
      );
      
      this.jobs.set(name, {
        job,
        cronExpression,
        nextRun: job.nextDate(),
      });
      
      return true;
    } catch (error) {
      logger.error(`Failed to add job ${name}`, { error: error.message });
      return false;
    }
  }

  removeJob(name) {
    if (this.jobs.has(name)) {
      const { job } = this.jobs.get(name);
      job.stop();
      this.jobs.delete(name);
      logger.info(`Removed scheduled job: ${name}`);
      return true;
    }
    return false;
  }

  startJob(name) {
    if (this.jobs.has(name)) {
      const { job } = this.jobs.get(name);
      job.start();
      logger.info(`Started scheduled job: ${name}`);
      return true;
    }
    return false;
  }

  stopJob(name) {
    if (this.jobs.has(name)) {
      const { job } = this.jobs.get(name);
      job.stop();
      logger.info(`Stopped scheduled job: ${name}`);
      return true;
    }
    return false;
  }

  startAll() {
    logger.info('Starting all scheduled jobs...');
    
    for (const [name, { job }] of this.jobs) {
      job.start();
      logger.info(`Started job: ${name}`);
    }
    
    this.isRunning = true;
    logger.info(`All ${this.jobs.size} scheduled jobs started`);
  }

  stopAll() {
    logger.info('Stopping all scheduled jobs...');
    
    for (const [name, { job }] of this.jobs) {
      job.stop();
      logger.info(`Stopped job: ${name}`);
    }
    
    this.isRunning = false;
    logger.info('All scheduled jobs stopped');
  }

  getJobStatus(name) {
    if (this.jobs.has(name)) {
      const { job, cronExpression } = this.jobs.get(name);
      return {
        name,
        cronExpression,
        isRunning: job.running,
        nextRun: job.nextDate().toISOString(),
      };
    }
    return null;
  }

  getAllJobStatuses() {
    const statuses = [];
    
    for (const [name] of this.jobs) {
      const status = this.getJobStatus(name);
      if (status) {
        statuses.push(status);
      }
    }
    
    return statuses;
  }

  executeJobNow(name) {
    if (this.jobs.has(name)) {
      logger.info(`Manually executing job: ${name}`);
      const { job } = this.jobs.get(name);
      job.fireOnTick();
      return true;
    }
    return false;
  }

  validateCronExpression(expression) {
    try {
      new CronJob(expression, () => {});
      return true;
    } catch {
      return false;
    }
  }
}

// Helper: common cron expressions
export const cronExpressions = {
  everyMinute: '* * * * *',
  every5Minutes: '*/5 * * * *',
  every15Minutes: '*/15 * * * *',
  everyHour: '0 * * * *',
  every2Hours: '0 */2 * * *',
  every6Hours: '0 */6 * * *',
  everyDayAt9AM: '0 9 * * *',
  everyDayAt6PM: '0 18 * * *',
  everyMonday: '0 9 * * 1',
  everyWeekday: '0 9 * * 1-5',
  everyMonth: '0 9 1 * *',
};
