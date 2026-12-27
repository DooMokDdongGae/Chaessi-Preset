import {createHash} from 'node:crypto';

// One canonical identity at every trust boundary. Never use an ID as a path.
const reserved = /^(?:user|con|prn|aux|nul|com[1-9]|lpt[1-9]|constructor|prototype)$/i;
const allowed = /^[\p{L}\p{Nd}][\p{L}\p{Nd}\p{M}_-]{0,47}$/u;

export function isActor(value) {
  return typeof value === 'string' && value.length <= 96 &&
    value === value.normalize('NFC') && allowed.test(value) &&
    !/\p{Default_Ignorable_Code_Point}/u.test(value) &&
    !reserved.test(value.normalize('NFKC'));
}

export function actorFolder(actor) {
  if (!isActor(actor)) throw new Error('Invalid actor.');
  return 'actor-' + createHash('sha256').update(actor).digest('hex');
}
