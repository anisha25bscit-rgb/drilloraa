import Activity from '../models/Activity.js';

export async function logActivity({ type, action, message, actorName = 'Drillora Control', severity = 'info' }) {
  try {
    await Activity.create({ type, action, message, actorName, severity });
  } catch (error) {
    console.error('Unable to record activity:', error.message);
  }
}
