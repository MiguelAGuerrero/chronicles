// @layer shell
// @instance: the reminders list's reads, on the app's ports
import { ports } from '../ports';
import { createReminders } from './shell';

export const reminders = createReminders(ports);
