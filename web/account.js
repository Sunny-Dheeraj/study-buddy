import { api, brandMark, brandName, button, esc, field, submit, useAuthToken } from './ui.js';
import { loginLimiter } from './login-limiter.js';
import { describeError } from './errors.js';
import { addPasswordToVerifiedUser } from './password-link.js';
import { changeAccountPassword } from './password-change.js';

const signupEmailKey = 'study-buddy-signup-email';
const passwordSetupKey = 'study-buddy-password-setup';

export function account({ render, toast, restore, onSignOut, localCopy, currentState }) {
  const limiter=loginLimiter(); let loggingIn=false;
  const info = {
    hosted: !['localhost', '127.0.0.1'].includes(location.hostname) || new URLSearchParams(location.search).has('hosted'),
    phase: 'loading', mode: 'login', status: '', dirty: false, message: '', email: '', passwordMessage: '', passwordError: false, deleteMessage: '', deleteError: false,
  };
  let sdk, auth, user, timer, draft, saving, savingState, unsubscribeWorkspace, firestore, db, finishingLink = false;
  let lastVerificationSentAt = 0;
  let revision = 0, authGeneration = 0, pendingRemote = null;
  const key = () => `study-buddy-cloud-draft-${user.uid}`;
  const readable = describeError;

  function signal(message, error = false) {
    info.status = message; info.error = error;
    const text = document.querySelector('#cloud-sync');
    if (text) { text.textContent = message; text.dataset.error = String(error); }
    const tools = document.querySelector('#cloud-sync-tools');
    if (tools) tools.hidden = !error;
  }

  function remember() {
    try {
      if (draft) localStorage.setItem(key(), JSON.stringify({ revision, state: draft }));
      else localStorage.removeItem(key());
    } catch { /* The live draft remains available to download if browser storage fills. */ }
  }

  function stage(state) {
    if (!info.hosted || !user) return;
    draft = state; info.dirty = true; remember();
    if (info.conflict) return;
    signal('Saving to Firestore…');
    clearTimeout(timer);
    timer = setTimeout(flush, 350);
  }

  async function flush() {
    if (saving) return saving;
    if (!draft || !user || info.conflict) return;
    const current = draft;
    const generation=authGeneration;
    savingState = current;
    saving = (async () => {
      try {
        const result = await api('workspace', { revision, state: current });
        if(generation!==authGeneration) return;
        revision = result.revision;
        if (draft === current) draft = null;
        info.dirty = Boolean(draft);
        remember();
        signal(draft ? 'Saving to Firestore…' : 'Saved to Firestore');
      } catch (err) {
        info.conflict = err.status === 409;
        signal(info.conflict ? 'A newer version was saved elsewhere. Download this draft before reloading.' : `Sync paused. ${readable(err)}`, true);
      } finally { saving = null; savingState = null; }
      if (draft && draft !== current && !info.conflict) return flush();
    })();
    return saving;
  }

  async function read(keepDraft = true) {
    const generation=authGeneration;
    unsubscribeWorkspace?.(); unsubscribeWorkspace = null;
    info.phase = 'loading'; render();
    try {
      const remote = await api('workspace');
      if(generation!==authGeneration || !user) return;
      revision = remote.revision;
      const old = keepDraft ? JSON.parse(localStorage.getItem(key()) || 'null') : null;
      info.conflict = Boolean(old && old.revision !== revision);
      draft = old?.state || null;
      info.dirty = Boolean(draft);
      if (!info.conflict) remember();
      if (!draft && !remote.state && localCopy()) {
        info.phase = 'import-local'; render(); return;
      }
      info.phase = 'ready';
      signal(info.conflict ? 'A newer version was saved elsewhere. Download this draft before reloading.' : 'Saved to Firestore', info.conflict);
      restore(draft || remote.state);
      const ref=firestore.doc(db,'studentWorkspaces',user.uid);
      const applyRemote = data => {
        if (!data || info.phase !== 'ready' || draft || saving) return;
        const focused = document.activeElement;
        const chatForm = focused?.closest('[data-form="chat-send"]');
        const composing = chatForm?.querySelector('[name="question"]')?.value || '';
        if ((focused?.matches('textarea, input:not([type="hidden"])') && focused.value?.trim() && !chatForm) || document.querySelector('dialog[open]')) return;
        revision = data.revision;
        pendingRemote = null;
        try {
          restore(JSON.parse(data.planner));
          if (chatForm && composing) {
            const nextForm = document.querySelector('[data-form="chat-send"]');
            if (nextForm) {
              nextForm.querySelector('[name="question"]').value = composing;
              for (const name of ['mode','source']) {
                const oldField=chatForm.querySelector(`[name="${name}"]`), nextField=nextForm.querySelector(`[name="${name}"]`);
                if (oldField && nextField) nextField.value=oldField.value;
              }
              nextForm.querySelector('[name="question"]').focus();
            }
          }
          signal('Updated from another device');
        }
        catch(err) { signal(`Could not load the latest planner. ${readable(err)}`,true); }
      };
      const finishEditing = () => setTimeout(() => { if (pendingRemote && generation===authGeneration) applyRemote(pendingRemote); }, 0);
      document.addEventListener('focusout', finishEditing);
      unsubscribeWorkspace=firestore.onSnapshot(ref,snap => {
        if(generation!==authGeneration || !user || info.phase!=='ready') return;
        const data=snap.data(), incomingRevision=data?.revision || 0;
        if(incomingRevision<=revision) return;
        if(savingState && data?.planner===JSON.stringify(savingState)) return;
        if(draft || saving) {
          info.conflict=true;
          signal('This planner changed on another device while your changes were saving. Download your draft before reloading the saved version.',true);
          return;
        }
        pendingRemote=data;
        applyRemote(data);
        if(pendingRemote) signal('New changes arrived. Finish typing to show them.');
      },err => signal(`Live sync paused. ${readable(err)} Reload the page to reconnect.`,true));
      const stopWatch=unsubscribeWorkspace;
      unsubscribeWorkspace=()=>{document.removeEventListener('focusout',finishEditing);pendingRemote=null;stopWatch();};
      if (draft && !info.conflict) stage(draft);
    } catch (err) { info.phase = 'read-error'; info.message = readable(err); render(); }
  }

  function cleanEmailLink() {
    const url = new URL(location.href);
    for (const name of ['mode', 'oobCode', 'apiKey', 'continueUrl', 'lang', 'tenantId']) url.searchParams.delete(name);
    history.replaceState(null, '', url.pathname + url.search + url.hash);
  }

  async function completeLink(email) {
    const address = email.trim().toLowerCase();
    if (!address) throw new Error('Enter the email address that received the one-time link.');
    finishingLink = true;
    info.phase = 'loading'; render();
    try {
      const result = await sdk.signInWithEmailLink(auth, address, location.href);
      sessionStorage.removeItem(signupEmailKey);
      localStorage.setItem(passwordSetupKey, result.user.uid);
      user = result.user;
      cleanEmailLink();
      info.phase = 'password-setup'; info.message = ''; render();
    } catch (err) {
      info.phase = 'confirm-email'; info.message = readable(err); render();
      throw new Error(info.message);
    } finally { finishingLink = false; }
  }

  async function start() {
    try {
      const status = await api('status');
      info.hosted = info.hosted || Boolean(status.hosted);
      if (!info.hosted) { info.phase = 'local'; render(); return; }
      if (!status.hosted || !status.ready || !status.firebase) { info.phase = 'setup'; render(); return; }
      const [core, firebaseAuth, fire] = await Promise.all([
        import('firebase/app'), import('firebase/auth'), import('firebase/firestore'),
      ]);
      sdk = firebaseAuth; auth = sdk.getAuth(core.getApps()[0] || core.initializeApp(status.firebase));
      firestore=fire; db=fire.getFirestore(auth.app);
      useAuthToken(() => auth.currentUser?.getIdToken() || null);
      const hasLink = sdk.isSignInWithEmailLink(auth, location.href);
      finishingLink = hasLink;
      sdk.onAuthStateChanged(auth, active => {
        authGeneration++;
        user = active;
        if (finishingLink) return;
        if (user) {
          if (!user.emailVerified) {
            info.phase = 'verify-email'; info.email = user.email || ''; render();
            void sdk.reload(active).then(() => {
              if (user === active && active.emailVerified) { info.message = ''; void read(); }
            }).catch(error => { if (user === active) { info.message = readable(error); render(); } });
            return;
          }
          if (localStorage.getItem(passwordSetupKey) === user.uid) {
            info.phase = 'password-setup'; render();
          } else void read();
          return;
        }
        draft = null; clearTimeout(timer); info.conflict = false; info.dirty = false;
        unsubscribeWorkspace?.(); unsubscribeWorkspace=null;
        info.passwordMessage = ''; info.passwordError = false;
        info.phase = 'guest'; onSignOut(); render();
      });
      if (hasLink) {
        const saved = sessionStorage.getItem(signupEmailKey);
        info.phase = 'confirm-email'; render();
        if (saved) await completeLink(saved);
      }
    } catch (err) {
      if (info.phase === 'confirm-email') { info.message = readable(err); render(); }
      else { info.phase = 'setup'; info.message = readable(err); render(); }
    }
  }

  function panel() {
    const generic = (title, message, controls = '') => `<main class="account-view"><section class="card"><div class="brand">${brandMark}${brandName}</div><h1>${title}</h1><p>${esc(message)}</p>${controls}</section></main>`;
    if (info.phase === 'loading') return generic('Opening Little Lilac', 'Connecting to your workspace…');
    if (info.phase === 'setup') return generic('Little Lilac setup', info.message || 'Firebase configuration is needed before account sign-in can open.');
    if (info.phase === 'read-error') return generic('Couldn’t load your planner', info.message, button('Retry', 'cloud-read', '', 'primary'));
    if (info.phase === 'import-local') return generic('Bring your study work along?', 'This browser has a local Little Lilac planner. You can copy it into this new account or start with an empty planner. The local copy stays in this browser.',
      `<div class="account-links">${button('Import local planner', 'cloud-import-local', '', 'primary')}${button('Start fresh', 'cloud-start-fresh', '', 'secondary')}</div>`);
    if (info.phase === 'password-setup') return generic('Create your password', 'Your one-time email link is verified. Set a password for future sign-ins.',
      `${info.message ? `<p class="form-error" role="alert">${esc(info.message)}</p>` : ''}` +
      `<form class="stack account-form" data-form="cloud-password-setup">${field('New password', 'password', '', 'password', 'required minlength="8" autocomplete="new-password"')}${field('Confirm password', 'confirm', '', 'password', 'required minlength="8" autocomplete="new-password"')}${submit('Save password')}</form>`);
    if (info.phase === 'verify-email') return generic('Verify your email', `We sent a verification link to ${info.email}. Open it, then come back here to finish signing in.`,
      `${info.message ? `<p class="form-error" role="alert">${esc(info.message)}</p>` : ''}<div class="account-links">${button('I verified my email', 'cloud-check-verification', '', 'primary')}${button('Resend verification link', 'cloud-resend-verification', '', 'secondary')}${button('Log out', 'cloud-signout', '', 'quiet')}</div>`);
    if (info.phase === 'confirm-email') return generic('Confirm your email', info.message || 'Open the one-time link from your Little Lilac email. If you opened it on another device, enter the same email address here.',
      `<form class="stack account-form" data-form="cloud-confirm-email">${field('Email', 'email', '', 'email', 'required autocomplete="email"')}${submit('Complete verification')}</form>${button('Request a new link', 'cloud-mode', 'register', 'quiet')}`);
    if (info.phase === 'email-sent') return generic('Check your email', `We sent a one-time verification link to ${info.email}. Open it to continue, then create your password.`,
      `${button('Use another email', 'cloud-mode', 'register', 'quiet')}${button('Back to sign in', 'cloud-mode', 'login', 'quiet')}`);
    if (info.mode === 'register-password' || info.mode === 'register') return generic('Create your account', 'Set a password, then verify your email.',
      `${info.message ? `<p class="form-error" role="alert">${esc(info.message)}</p>` : ''}` +
      `<form class="stack account-form" data-form="cloud-register-password">${field('Email', 'email', info.email, 'email', 'required autocomplete="email"')}${field('Password', 'password', '', 'password', 'required minlength="8" autocomplete="new-password"')}${field('Confirm password', 'confirm', '', 'password', 'required minlength="8" autocomplete="new-password"')}${submit('Create account and send verification')}</form><div class="account-links">${button('I already have an account', 'cloud-mode', 'login', 'quiet')}</div>`);
    return `<main class="account-view"><section class="card"><div class="brand">${brandMark}${brandName}</div><h1>Welcome back</h1><p>Sign in with your email and password.</p>
      ${info.message ? `<p class="form-error" role="alert">${esc(info.message)}</p>` : ''}
      <form class="stack account-form" data-form="cloud-login">${field('Email', 'email', info.email, 'email', 'required autocomplete="email"')}${field('Password', 'password', '', 'password', 'required autocomplete="current-password"')}${submit('Sign in')}</form>
      <p class="muted">Five failed attempts trigger a 15-minute cooldown in this browser. Firebase also applies service-side abuse protection.</p>
      <div class="account-links">${button('Create account', 'cloud-mode', 'register-password', 'quiet')}${button('Forgot password?', 'cloud-mode', 'reset', 'quiet')}</div>
      ${info.mode === 'reset' ? `<form class="stack account-form" data-form="cloud-reset">${field('Email for password reset', 'email', info.email, 'email', 'required autocomplete="email"')}${submit('Send reset email')}</form>` : ''}
      ${button('Back to buddy picker', 'cloud-back', '', 'quiet')}</section></main>`;
  }

  async function authCall(fn) {
    try { return await fn(); }
    catch (err) { info.message = readable(err); render(); throw new Error(info.message); }
  }

  const actions = {
    'cloud-mode'(mode) { info.mode = ['register','register-password','reset'].includes(mode) ? mode : 'login'; info.phase = 'guest'; info.message = ''; render(); },
    async 'cloud-check-verification'() {
      if (!user) throw new Error('Sign in with the password you created, then check verification again.');
      await sdk.reload(user);
      if (!user.emailVerified) { info.message = 'Your email is not verified yet. Open the newest Firebase verification email, then check again.'; render(); return; }
      await user.getIdToken(true);
      info.message = '';
      await read();
    },
    async 'cloud-resend-verification'() {
      if (!user || user.emailVerified) return;
      if (Date.now() - lastVerificationSentAt < 60_000) throw new Error('A verification email was just sent. Wait one minute before requesting another.');
      await sdk.sendEmailVerification(user, {url: `${location.origin}${location.pathname}`, handleCodeInApp: false});
      lastVerificationSentAt = Date.now();
      info.message = 'A fresh verification link was sent. Check your inbox and spam folder.'; render();
    },
    'cloud-read': () => read(),
    'cloud-import-local'() {
      const copy = localCopy();
      if (!copy) throw new Error('The local planner is no longer available.');
      info.phase = 'ready'; signal('Saving to Firestore…'); restore(copy); stage(copy);
    },
    'cloud-start-fresh'() {
      info.phase = 'ready'; signal('Saved to Firestore'); restore(null);
    },
    'cloud-sync-retry': () => flush(),
    'cloud-sync-reload': () => read(false),
    'cloud-sync-download'() {
      if (!draft) return;
      const address = URL.createObjectURL(new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' }));
      const link = document.createElement('a'); link.href = address; link.download = 'study-buddy-draft.json'; link.click();
      setTimeout(() => URL.revokeObjectURL(address), 1000);
    },
    async 'cloud-signout'() {
      await flush();
      if (info.dirty) throw new Error('Resolve the sync message or download your draft before signing out.');
      await sdk.signOut(auth);
    },
  };
  let changingPassword = false;
  async function changePassword({ currentPassword, newPassword, confirmPassword }) {
    if (changingPassword) return;
    changingPassword = true;
    info.passwordMessage = '';
    info.passwordError = false;
    try {
      limiter.check();
      await changeAccountPassword(sdk, auth, currentPassword, newPassword, confirmPassword);
      limiter.reset();
      info.passwordMessage = 'Password changed. Use your new password next time you sign in.';
      toast(info.passwordMessage);
    } catch (error) {
      if (['auth/invalid-credential', 'auth/wrong-password', 'auth/user-mismatch'].includes(error.code) && limiter.failed() >= 5) {
        info.passwordMessage = 'Too many incorrect current-password attempts. Wait 15 minutes in this browser or use Forgot password.';
      } else info.passwordMessage = readable(error);
      info.passwordError = true;
    } finally {
      changingPassword = false;
      render();
    }
  }
  async function deleteAccount({ confirmation, currentPassword }) {
    if (confirmation !== 'DELETE') throw new Error('Type DELETE exactly to confirm account deletion.');
    if (!user || info.phase !== 'ready') throw new Error('Sign in before deleting your account.');
    info.deleteMessage = ''; info.deleteError = false;
    try {
      const active = user;
      if (active.providerData.some(provider => provider.providerId === 'password')) {
        if (!currentPassword) throw new Error('Enter your current password to confirm deletion.');
        await sdk.reauthenticateWithCredential(active, sdk.EmailAuthProvider.credential(active.email, currentPassword));
      } else {
        const session = await active.getIdTokenResult();
        if (Date.now() - new Date(session.authTime).getTime() > 4 * 60_000)
          throw new Error('For security, log out and sign in with Google again, then delete your account within a few minutes.');
      }
      await flush();
      if (info.dirty || info.conflict) throw new Error('Your planner has unsaved changes. Resolve the sync message or download a backup before deleting your account.');
      // Remove the student's own group posts while their membership still grants access.
      const codes = [...new Set((currentState()?.roomCodes || []).map(item => item.code).filter(code => /^[A-F0-9]{10}$/.test(code)))];
      for (const code of codes) {
        const room = firestore.doc(db, 'sharedRooms', code);
        const member = firestore.doc(room, 'members', active.uid);
        if (!(await firestore.getDoc(member)).exists()) continue;
        const posts = await firestore.getDocs(firestore.query(firestore.collection(room, 'messages'), firestore.where('uid', '==', active.uid)));
        for (const post of posts.docs) await firestore.deleteDoc(post.ref);
        await firestore.deleteDoc(member);
      }
      await firestore.deleteDoc(firestore.doc(db, 'privateGeminiKeys', active.uid));
      await firestore.deleteDoc(firestore.doc(db, 'studentWorkspaces', active.uid));
      await sdk.deleteUser(active);
      localStorage.removeItem(`study-buddy-cloud-draft-${active.uid}`);
      toast('Your account and private study data were deleted.');
    } catch (error) {
      info.deleteMessage = readable(error); info.deleteError = true; render();
      throw new Error(info.deleteMessage);
    }
  }
  const forms = {
    'cloud-register-password': ({ email, password, confirm }) => authCall(async () => {
      const address = email.trim().toLowerCase();
      if (!address) throw new Error('Enter your email address.');
      if (password.length < 8) throw new Error('Use at least 8 characters.');
      if (password !== confirm) throw new Error('The passwords do not match.');
      info.email = address;
      const result = await sdk.createUserWithEmailAndPassword(auth, address, password);
      info.phase = 'verify-email'; info.message = ''; render();
      await sdk.sendEmailVerification(result.user, {url: `${location.origin}${location.pathname}`, handleCodeInApp: false});
      lastVerificationSentAt = Date.now();
      info.message = 'Verification link sent. Open the email, then choose “I verified my email”.'; render();
    }),
    'cloud-register': ({ email }) => authCall(async () => {
      const address = email.trim().toLowerCase();
      if (!address) throw new Error('Enter your email address.');
      const url = new URL(location.href);
      url.hash = '';
      for (const name of ['mode', 'oobCode', 'apiKey', 'continueUrl', 'lang', 'tenantId']) url.searchParams.delete(name);
      await sdk.sendSignInLinkToEmail(auth, address, { url: url.href, handleCodeInApp: true });
      sessionStorage.setItem(signupEmailKey, address);
      info.email = address; info.phase = 'email-sent'; render();
    }),
    'cloud-confirm-email': ({ email }) => completeLink(email),
    'cloud-password-setup': ({ password, confirm }) => authCall(async () => {
      if (!user || localStorage.getItem(passwordSetupKey) !== user.uid) throw new Error('Verify your email again to set a password.');
      if (password.length < 8) throw new Error('Use at least 8 characters.');
      if (password !== confirm) throw new Error('The passwords do not match.');
      const verifiedUser = user;
      await addPasswordToVerifiedUser(verifiedUser, auth.app.options.apiKey, password);
      localStorage.removeItem(passwordSetupKey);
      info.message = '';
      try {
        await sdk.signInWithEmailAndPassword(auth, verifiedUser.email, password);
      } catch (error) {
        info.phase = 'guest';
        info.mode = 'login';
        throw new Error(`Your password was saved, but automatic sign-in failed. Sign in with the new password. ${readable(error)}`);
      }
      toast('Password saved. Use it next time you sign in.');
    }),
    'cloud-login': ({ email, password }) => authCall(async () => {
      if(loggingIn) return;
      limiter.check();loggingIn=true;
      try {const result=await sdk.signInWithEmailAndPassword(auth,email.trim(),password);limiter.reset();return result;}
      catch(error) {
        if(['auth/invalid-credential','auth/wrong-password','auth/user-not-found','auth/too-many-requests'].includes(error.code)) {
          const count=limiter.failed();
          if(count>=5) throw new Error('Too many failed sign-ins. Wait 15 minutes in this browser or use password reset.');
        }
        throw error;
      } finally {loggingIn=false;}
    }),
    'cloud-reset': ({ email }) => authCall(async () => {
      await sdk.sendPasswordResetEmail(auth, email.trim());
      toast('If the account exists, a reset link will arrive by email.');
      info.mode = 'login'; render();
    }),
  };

  window.addEventListener('online', () => { if (info.dirty) void flush(); });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && info.phase === 'verify-email' && user) void actions['cloud-check-verification']().catch(error => { info.message = readable(error); render(); });
  });
  window.addEventListener('beforeunload', event => { if (info.dirty) event.preventDefault(); });
  return { info, start, stage, panel, actions, forms, changePassword, deleteAccount };
}
