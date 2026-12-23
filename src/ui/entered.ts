/**
 * Whether the title screen stands in front of the game: once a visit, when the app is opened on its front door. A
 * refresh, and a link to one of its screens, go straight to where they point.
 */
const KEY = 'afls-entered';
let entered = false;

const visited = () => {
  try {
    return sessionStorage.getItem(KEY) !== null;
  } catch {
    // Storage blocked: the title shows again after a refresh.
    return false;
  }
};

/** Past the title screen, until the tab or the app is closed. */
export function enter() {
  entered = true;
  try {
    sessionStorage.setItem(KEY, '1');
  } catch {
    // As above.
  }
}

/** `hash` is the address's own as the page opened, before the app writes Home's into it. */
export const showsTitle = (hash: string): boolean => !entered && !visited() && /^#?\/?$/.test(hash);
