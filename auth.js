// Accounts (Firebase Authentication). The login screen itself is screens.login in app.js.
// app.js remembers who is signed in (ME), so the app still opens offline when this file can't load.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {
    getAuth,
    onAuthStateChanged,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signInWithPopup,
    GoogleAuthProvider,
    sendPasswordResetEmail,
    updateProfile,
    signOut,
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';

// These values only identify the project. They are meant to be public and are safe to commit.
const auth = getAuth(
    initializeApp({
        projectId: 'tangee-app-2dcb',
        appId: '1:312531213332:web:36c7f107f393fd91d09b01',
        apiKey: 'AIzaSyCTDO7NMy0WeyXXwdhCwNQlOTtD2JNSC44',
        authDomain: 'tangee-app-2dcb.firebaseapp.com',
        messagingSenderId: '312531213332',
    }),
);
auth.useDeviceLanguage();

// Anything saved before accounts existed goes to the first person who signs in on this browser.
function adoptOldData(uid, name) {
    for (const key of ['untangle.v1', 'untangle.sim']) {
        const old = localStorage.getItem(key);
        if (!old || localStorage.getItem(`${key}.${uid}`)) continue;
        try {
            const data = JSON.parse(old);
            if (name && data.settings) data.settings.name = name;
            localStorage.setItem(`${key}.${uid}`, JSON.stringify(data));
        } catch (e) {
            continue; // unreadable or no room: leave the original alone
        }
        localStorage.removeItem(key);
    }
}

function enter(user) {
    const name = (user.displayName || '').trim().split(/\s+/)[0];
    try {
        adoptOldData(user.uid, name);
        localStorage.setItem(ME_KEY, JSON.stringify({ uid: user.uid, email: user.email, name }));
    } catch (e) {
        return loginError('This browser is blocking storage, so Tandem can’t save anything. Turn off private browsing and try again.');
    }
    location.reload(); // start again with this person's data
}

let joining = false; // signing up: wait until the name is saved before entering
onAuthStateChanged(auth, user => {
    if (joining || (user?.uid || '') === ME.uid) return;
    if (user) return enter(user);
    localStorage.removeItem(ME_KEY);
    location.reload();
});

window.tandemAuth = {
    // Proves to the server who is asking. Lasts an hour, and Firebase gets a new one when it needs to.
    async token() {
        await auth.authStateReady();
        return auth.currentUser?.getIdToken();
    },
    signIn: (email, password) => signInWithEmailAndPassword(auth, email, password),
    async signUp(name, email, password) {
        joining = true;
        try {
            const { user } = await createUserWithEmailAndPassword(auth, email, password);
            await updateProfile(user, { displayName: name }).catch(() => {});
            enter(user);
        } finally {
            joining = false;
        }
    },
    google: () => signInWithPopup(auth, new GoogleAuthProvider()),
    reset: email => sendPasswordResetEmail(auth, email),
    signOut: () => signOut(auth),
};
